import backend from "./public-backend.json";
import { parsePlaceContact, week } from "./place-details";
import type { Review } from "./community-places";

/* Les trouvailles de la Bande : ce que la carte calcule à partir des vrais avis et de la base publique. */

const counted = (review: Review) => review.source.kind === "spawt" || review.source.kind === "testimony" || review.source.kind === "team";
const round1 = (value: number) => Math.round(value * 10) / 10;

/** La note de la Bande : moyenne des avis SPAWT, témoignages et avis de l’équipe montrés. Ni avis externe ni exemple n’y entre. */
const tripleNote = ["Cuisine", "Cadre", "Service"];

export function bandStats(reviews: Review[]) {
  const own = reviews.filter(counted);
  const scored = own.flatMap(review => review.score === null ? [] : [review.score]);
  const score = scored.length ? round1(scored.reduce((a, b) => a + b, 0) / scored.length) : null;
  // Toujours dans l’ordre de l’app : cuisine, cadre, service, quel que soit l’ordre des avis.
  const rank = (label: string) => { const i = tripleNote.indexOf(label); return i < 0 ? tripleNote.length : i; };
  const labels = [...new Set(own.flatMap(review => review.ratings.map(rating => rating.label)))].sort((a, b) => rank(a) - rank(b));
  const ratings = labels.map(label => {
    const values = own.flatMap(review => review.ratings.filter(r => r.label === label).map(r => r.value));
    return { label, value: round1(values.reduce((a, b) => a + b, 0) / values.length) };
  });
  const tagCount = new Map<string, number>();
  for (const tag of own.flatMap(review => review.tags)) tagCount.set(tag, (tagCount.get(tag) ?? 0) + 1);
  const tags = [...tagCount].sort((a, b) => b[1] - a[1]).map(([label, count]) => ({ label, count }));
  return { count: own.length, score, ratings, tags };
}

export const formatScore = (value: number) => value.toLocaleString("fr-FR", { maximumFractionDigits: 1 });

/** La première phrase d’un avis, mise en avant ; le reste suit en texte courant. */
export function splitLead(text: string) {
  const match = /^(.+?[.!?…])\s+(\S[\s\S]*)$/.exec(text.trim());
  return match ? { lead: match[1], rest: match[2] } : { lead: text.trim(), rest: "" };
}

/* ---------- Ouvert ou fermé, d’après les horaires (heure d’Abidjan = UTC, sans heure d’été) ----------
   La précision tient en deux lignes dans une case du bandeau : « jusqu’à 23 h », « ouvre à 18 h 30 », « demain à 12 h ». */
type Hours = ReturnType<typeof parsePlaceContact>["hours"];
const dayNames = Object.values(week); // lundi … dimanche
const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5));
export const clockLabel = (clock: string) => {
  const [h, m] = [Number(clock.slice(0, 2)), clock.slice(3, 5)];
  return h + " h" + (m === "00" ? "" : " " + m);
};

export function openingState(hours: Hours, now: Date) {
  if (!hours.length) return null;
  const byDay = new Map(hours.map(entry => [entry.day, entry.intervals]));
  const todayIndex = (now.getUTCDay() + 6) % 7; // lundi = 0
  const nowMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const today = byDay.get(dayNames[todayIndex]) ?? [];
  const current = today.find(slot => minutes(slot.open) <= nowMinutes && nowMinutes < (minutes(slot.close) || 24 * 60));
  if (current) return { open: true, main: "Ouvert", sub: "jusqu’à " + clockLabel(current.close) };
  const later = today.find(slot => minutes(slot.open) > nowMinutes);
  if (later) return { open: false, main: "Fermé", sub: "ouvre à " + clockLabel(later.open) };
  for (let step = 1; step <= 7; step += 1) {
    const index = (todayIndex + step) % 7;
    const first = (byDay.get(dayNames[index]) ?? [])[0];
    if (first) return { open: false, main: "Fermé", sub: (step === 1 ? "demain" : dayNames[index].toLowerCase()) +" à " + clockLabel(first.open) };
  }
  return null;
}

export function hoursSummary(hours: Hours) {
  const days = hours.filter(entry => entry.intervals.length);
  if (!days.length) return null;
  const slots = (entry: Hours[number]) => entry.intervals.map(slot => clockLabel(slot.open) + "–" + clockLabel(slot.close)).join(" et ");
  const same = days.every(entry => slots(entry) === slots(days[0]));
  return (same && days.length === 7 ? "Tous les jours" : same ? days.map(d => d.day.toLowerCase()).join(", ") : "Selon les jours") + ", " + slots(days[0]);
}

export const formatXof = (value: number) => value.toLocaleString("fr-FR").replace(/\s/g, " ");

/* ---------- Le budget en billets, à la place du ticket chiffré ---------- */
export type Budget = 1 | 2 | 3 | 4;
export const budgetLabels: Record<Budget, string> = { 1: "Petit budget", 2: "Budget moyen", 3: "Gros budget", 4: "Budget de suspendu" };
export const budgetIcon = (level: Budget) => "/brand/budget/budget-" + level + ".webp";

/* ---------- Le trajet depuis le visiteur, estimé comme sur la fiche de l’app ----------
   Distance à vol d’oiseau majorée de 25 %, 4,5 km/h à pied, 25 km/h en voiture ; à pied tant que la marche reste
   sous 15 min. Au-delà de 50 km, seule la distance est dite. */
export type Point = { lat: number; lng: number };
export function distanceKm(from: Point, to: Point) {
  const rad = (value: number) => value * Math.PI / 180;
  const arc = Math.sin(rad(to.lat - from.lat) / 2) ** 2 + Math.cos(rad(from.lat)) * Math.cos(rad(to.lat)) * Math.sin(rad(to.lng - from.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, arc)));
}
export function distanceLabel(km: number) {
  if (km < 1) return Math.max(50, Math.round(km * 1000 / 50) * 50) + " m";
  const value = km < 10 ? (Math.round(km * 10) / 10).toLocaleString("fr-FR") : Math.round(km).toLocaleString("fr-FR");
  return value.replace(/\s/g, " ") + " km";
}
export function trip(from: Point, to: Point) {
  const km = distanceKm(from, to);
  if (km > 50) return { mode: "far" as const, minutes: null, distance: distanceLabel(km) };
  const walk = Math.max(1, Math.round(km * 1.25 * 60 / 4.5));
  const drive = Math.max(1, Math.round(km * 1.25 * 60 / 25));
  return walk <= 15 ? { mode: "walk" as const, minutes: walk, distance: distanceLabel(km) } : { mode: "drive" as const, minutes: drive, distance: distanceLabel(km) };
}

/* ---------- Avis publics de la base, lisibles sans connexion ---------- */
const tagLabels: Record<string, string> = { a_refaire: "À refaire", ambiance_top: "Ambiance top", cher: "Cher" };
const tagLabel = (tag: string) => tagLabels[tag] ?? (tag.charAt(0).toUpperCase() + tag.slice(1)).replace(/_/g, " ");
const stageLabel = (stage: unknown) => typeof stage === "string" && stage ? stage.charAt(0).toUpperCase() + stage.slice(1) : "Spawter";
const avatars = ["curieux", "ambiance", "recommande", "regale", "vadrouille"];

export function parsePublicReviews(rows: unknown, placeId: string): Review[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row, index) => {
    if (!row || typeof row !== "object") return [];
    const r = row as Record<string, unknown>;
    const text = typeof r.texte_avis === "string" ? r.texte_avis.trim() : "";
    const author = typeof r.display_name === "string" ? r.display_name.trim() : "";
    const score = typeof r.note_globale === "number" && r.note_globale >= 1 && r.note_globale <= 5 ? r.note_globale : null;
    if (r.place_id !== placeId || typeof r.id !== "string" || !text || !author) return [];
    const ratings = ([["Cuisine", r.note_cuisine], ["Cadre", r.note_cadre], ["Service", r.note_service]] as const)
      .flatMap(([label, value]) => typeof value === "number" && value >= 1 && value <= 5 ? [{ label, value }] : []);
    const tags = Array.isArray(r.tags) ? r.tags.filter((t): t is string => typeof t === "string" && !!t).map(tagLabel) : [];
    return [{
      id: r.id, author, stage: stageLabel(r.stade), avatar: author === "Alexandre" ? "salut" : avatars[index % avatars.length],
      score, text, ratings, tags, source: { label: "Avis publié dans SPAWT", kind: "spawt" as const },
    }];
  });
}

async function readPublic(table: string, query: Record<string, string>, signal: AbortSignal) {
  const response = await fetch(`${backend.url}/rest/v1/${table}?${new URLSearchParams(query)}`, {
    signal, credentials: "omit", cache: "no-store", headers: { apikey: backend.anonKey, Authorization: `Bearer ${backend.anonKey}` },
  });
  if (!response.ok) throw new Error("Informations indisponibles");
  return response.json() as Promise<unknown>;
}

export async function loadPublicReviews(placeId: string, signal: AbortSignal) {
  return parsePublicReviews(await readPublic("public_reviews", {
    select: "id,place_id,display_name,stade,note_globale,note_cuisine,note_cadre,note_service,tags,texte_avis,created_at",
    place_id: "eq." + placeId, order: "created_at.desc", limit: "3",
  }, signal), placeId);
}

export async function loadPlaceFacts(placeId: string, signal: AbortSignal) {
  const rows = await readPublic("places", { select: "id,avg_ticket_xof,price_tier,hours", id: "eq." + placeId, is_published: "eq.true", limit: "1" }, signal);
  const row = Array.isArray(rows) ? rows.find(item => item && typeof item === "object" && (item as { id?: unknown }).id === placeId) : null;
  const contact = parsePlaceContact(row);
  return { hours: contact.hours, ticket: contact.ticket, tier: contact.tier };
}

import backend from "./public-backend.json";
import { parsePlaceContact, week } from "./place-details";
import type { CommunityPlace, Review } from "./community-places";

/* Les trouvailles de la Bande : ce que la carte calcule à partir des vrais avis et de la base publique. */

const counted = (review: Review) => review.source.kind === "spawt" || review.source.kind === "testimony";
const round1 = (value: number) => Math.round(value * 10) / 10;

/** La note de la Bande : moyenne des avis SPAWT et témoignages montrés. Ni avis externe ni exemple n’y entre. */
export function bandStats(reviews: Review[]) {
  const own = reviews.filter(counted);
  const scored = own.flatMap(review => review.score === null ? [] : [review.score]);
  const score = scored.length ? round1(scored.reduce((a, b) => a + b, 0) / scored.length) : null;
  const labels = [...new Set(own.flatMap(review => review.ratings.map(rating => rating.label)))];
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

/* ---------- Ouvert ou fermé, d’après les horaires de la base (heure d’Abidjan = UTC, sans heure d’été) ---------- */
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
    if (first) return { open: false, main: "Fermé", sub: "ouvre " + (step === 1 ? "demain" : dayNames[index].toLowerCase()) + " à " + clockLabel(first.open) };
  }
  return { open: false, main: "Fermé", sub: "horaires à venir" };
}

export function hoursSummary(hours: Hours) {
  const days = hours.filter(entry => entry.intervals.length);
  if (!days.length) return null;
  const slots = (entry: Hours[number]) => entry.intervals.map(slot => clockLabel(slot.open) + "–" + clockLabel(slot.close)).join(" et ");
  const same = days.every(entry => slots(entry) === slots(days[0]));
  return (same && days.length === 7 ? "Tous les jours" : same ? days.map(d => d.day.toLowerCase()).join(", ") : "Selon les jours") + ", " + slots(days[0]);
}

export const formatXof = (value: number) => value.toLocaleString("fr-FR").replace(/\s/g, " ");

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
  return { hours: contact.hours, ticket: contact.ticket };
}

/** Les avis à montrer : ceux de la base quand elle en a, sinon la copie du site ; au plus trois, exemples en dernier. */
export function mergeReviews(place: CommunityPlace, live: Review[] | null, examples: Review[] = []) {
  const real = live && live.length ? [...live, ...place.reviews.filter(review => review.source.kind !== "spawt")] : place.reviews;
  const shown = real.slice(0, 3);
  return [...shown, ...examples.slice(0, Math.max(0, 3 - shown.length))];
}

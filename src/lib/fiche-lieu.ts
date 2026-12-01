// Fiche d'un lieu sur le site (route /lieux/<id>).
//
// Un seul gabarit pour tous les lieux publiés : la fiche ne montre que des données
// vraies et sourcées, lues dans la base publique (sans connexion) ou déjà publiées
// sur le site (photos, logos et témoignage des trois trouvailles de la Bande).
// Rien n'est inventé : une donnée absente devient une invitation à spawter, gérée
// par le composant, jamais une valeur de remplacement.

import backend from "./public-backend.json";
import leCha from "./le-cha-review.json";
import { parseMenu, parsePlaceContact, parsePractical, week } from "./place-details";
import { parsePublicPlaces } from "./public-places";

export const fichePath = (id: string) => "/lieux/" + id;
export const isPlaceId = (value: string) => /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(value);

/* ---------- Ce que le site sait déjà des trois trouvailles ---------- */

export type FichePhoto = {
  src: string; alt: string; credit: string; source?: string;
  /** Cadrage forcé dans une cellule de format fixe (object-position). */
  focus?: string;
};
type Logo = { src: string; round: boolean };
type LocalPlace = {
  slug: string; name: string; kind: string; description: string;
  neighborhood: string; address: string | null; logo: Logo;
  photos: FichePhoto[];
  /** Photos de la galerie de la base : crédit commun, puis description et cadrage par fin de nom de fichier. */
  gallery?: { credit: string; known: Record<string, { alt: string; focus?: string }> };
  testimony?: FicheReview;
};

const editorial = "/brand/editorial/";

/** Données déjà publiées sur le site (crédits : public/brand/editorial/CREDITS-*.json|txt). */
const local: Record<string, LocalPlace> = {
  [leCha.placeId]: {
    slug: "le-cha", name: "Le Chā", kind: "Asian coffee house", description: "Café manga, bao burgers et bubble teas.",
    neighborhood: "Marcory", address: null,
    logo: { src: editorial + "le-cha-logo-profil.webp", round: true },
    photos: [
      { src: editorial + "le-cha-devanture.webp", alt: "La devanture de Le Chā, avec l’enseigne « le chā asian coffee house ».", credit: "Devanture fournie à SPAWT", focus: "50% 30%" },
      { src: editorial + "lecha-table-960.webp", alt: leCha.photoAlt.replace("Le Cha", "Le Chā"), credit: "Photo jointe à l’avis d’Alexandre", focus: "50% 62%" },
    ],
    testimony: {
      id: "le-cha-alexandre", author: leCha.author, stage: leCha.stage, avatar: "salut", score: 4,
      text: leCha.quote, ratings: leCha.ratings, tags: ["gout_original", "deco_appreciee"],
      date: null, source: "Témoignage confié à SPAWT",
    },
  },
  "a1000000-0000-4000-8000-000000000001": {
    slug: "kaiten", name: "Kaiten", kind: "Sushi & more", description: "Sushis, carpaccios et menu du midi.",
    neighborhood: "Zone 4", address: "Rue du Docteur Blanchard",
    logo: { src: editorial + "kaiten-enseigne.webp", round: false },
    // Les trois photos de la galerie officielle (base SPAWT), décrites d'après les fichiers (CREDITS-KAITEN-DIPNDIP.json).
    photos: [],
    gallery: { credit: "Kaiten Sushi & More · galerie officielle du catalogue SPAWT", known: {
      "45810a40b937f9fc.jpg": { alt: "La salle du Kaiten : banquettes claires, tables dressées et statuettes de samouraïs sur le mur.", focus: "40% 55%" },
      "8a6f300bdb3a139c.jpg": { alt: "Un nigiri surmonté d’une tranche grillée et entouré d’une bande d’algue, servi sur une assiette blanche.", focus: "45% 55%" },
      "3ac7329d8157bdfd.jpg": { alt: "Quatre nigiris posés sur une feuille de bambou, sur une planche de bois.", focus: "30% 50%" },
    } },
  },
  "85433084-a972-563c-b9d1-6fac34f776d9": {
    slug: "dipndip", name: "DipnDip", kind: "Desserts au chocolat", description: "Crêpes et desserts au chocolat, à Prima Center.",
    neighborhood: "Zone 4", address: "Prima Center, Marcory",
    logo: { src: editorial + "dipndip-enseigne.webp", round: false },
    photos: [
      { src: editorial + "dipndip-prima-center.webp", alt: "L’entrée de la galerie Prima Center à Marcory, où se trouve DipnDip.",
        credit: "Prima Center · Citizen59 · CC BY-SA 2.0", source: "https://www.flickr.com/photos/t_abdelmoumen/29916948540", focus: "50% 45%" },
    ],
  },
};
export const localSlug = (id: string) => local[id]?.slug ?? null;

/* ---------- Libellés ---------- */

const cuisines: Record<string, string> = { europeenne: "Européenne", ivoirienne: "Ivoirienne", italienne: "Italienne",
  francaise: "Française", asiatique: "Asiatique", libanaise: "Libanaise", grillades: "Grillades", burger_pizza: "Burgers et pizzas",
  fusion: "Fusion", ouest_africaine: "Ouest-africaine", cafe: "Café", patisserie: "Pâtisserie", autre: "Autre" };
export const cuisineLabel = (value: string) => cuisines[value] || value.replaceAll("_", " ");

/** Étiquettes d'avis : le sens (point fort, réserve) n'est donné qu'aux étiquettes connues. */
const tagMeaning: Record<string, { label: string; tone: "plus" | "moins" }> = {
  a_refaire: { label: "À refaire", tone: "plus" }, ambiance_top: { label: "Ambiance top", tone: "plus" },
  copieux: { label: "Copieux", tone: "plus" }, rapide: { label: "Rapide", tone: "plus" },
  gout_original: { label: "Goût original", tone: "plus" }, deco_appreciee: { label: "Déco appréciée", tone: "plus" },
  cher: { label: "Cher", tone: "moins" }, lent: { label: "Service lent", tone: "moins" }, bruyant: { label: "Bruyant", tone: "moins" },
};
export function tagLabel(tag: string) {
  const known = tagMeaning[tag];
  if (known) return known;
  const text = tag.replaceAll("_", " ").trim();
  return { label: text.charAt(0).toUpperCase() + text.slice(1), tone: "neutre" as const };
}

export const formatXof = (value: number) => value.toLocaleString("fr-FR").replace(/\s/g, " ");
export const formatScore = (value: number) => value.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
const round1 = (value: number) => Math.round(value * 10) / 10;

/* ---------- Avis publics ---------- */

export type FicheReview = {
  id: string; author: string; stage: string; avatar: string; score: number | null; text: string;
  ratings: { label: string; value: number }[]; tags: string[]; date: string | null; source: string;
};
const avatars = ["curieux", "ambiance", "recommande", "regale", "vadrouille"];
const note = (value: unknown) => typeof value === "number" && value >= 1 && value <= 5 ? value : null;

/** Tous les avis publiés du lieu, avec ou sans texte : la note de la Bande les compte tous. */
export function parseReviews(rows: unknown, placeId: string): FicheReview[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row, index) => {
    if (!row || typeof row !== "object") return [];
    const r = row as Record<string, unknown>;
    const author = typeof r.display_name === "string" ? r.display_name.trim() : "";
    if (r.place_id !== placeId || typeof r.id !== "string" || !author) return [];
    const ratings = ([["Cuisine", r.note_cuisine], ["Cadre", r.note_cadre], ["Service", r.note_service]] as const)
      .flatMap(([label, value]) => note(value) === null ? [] : [{ label, value: note(value)! }]);
    const stage = typeof r.stade === "string" && r.stade.trim() ? r.stade.trim() : "spawter";
    const created = typeof r.created_at === "string" && /^\d{4}-\d{2}-\d{2}/.test(r.created_at) ? r.created_at.slice(0, 10) : null;
    return [{
      id: r.id, author, stage: stage.charAt(0).toUpperCase() + stage.slice(1),
      avatar: author === "Alexandre" ? "salut" : avatars[index % avatars.length],
      score: note(r.note_globale) ?? note(r.note_etoiles), text: typeof r.texte_avis === "string" ? r.texte_avis.trim() : "",
      ratings, tags: Array.isArray(r.tags) ? r.tags.filter((t): t is string => typeof t === "string" && !!t.trim()) : [],
      date: created, source: "Avis publié dans SPAWT",
    }];
  });
}

/** La note de la Bande : moyenne des avis publiés et du témoignage confié à SPAWT. */
export function bandStats(reviews: FicheReview[]) {
  const scored = reviews.flatMap(review => review.score === null ? [] : [review.score]);
  const score = scored.length ? round1(scored.reduce((a, b) => a + b, 0) / scored.length) : null;
  const ratings = ["Cuisine", "Cadre", "Service"].flatMap(label => {
    const values = reviews.flatMap(review => review.ratings.filter(r => r.label === label).map(r => r.value));
    return values.length ? [{ label, value: round1(values.reduce((a, b) => a + b, 0) / values.length) }] : [];
  });
  const counted = new Map<string, number>();
  for (const tag of reviews.flatMap(review => review.tags)) counted.set(tag, (counted.get(tag) ?? 0) + 1);
  // Points forts d'abord, puis le neutre, puis les réserves ; à ton égal, les plus cités d'abord.
  const order = { plus: 0, neutre: 1, moins: 2 };
  const tags = [...counted].map(([tag, count]) => ({ ...tagLabel(tag), count }))
    .sort((a, b) => order[a.tone] - order[b.tone] || b.count - a.count);
  return { count: reviews.length, score, ratings, tags };
}

/** La première phrase d'un avis devient son titre ; le reste suit en texte courant. */
export function splitLead(text: string) {
  const match = /^(.+?[.!?…])\s+(\S[\s\S]*)$/.exec(text.trim());
  return match ? { lead: match[1], rest: match[2] } : { lead: text.trim(), rest: "" };
}

/* ---------- Horaires (heure d'Abidjan = UTC, sans heure d'été) ---------- */

export type Interval = { open: string; close: string };
export type WeekHours = { day: string; intervals: Interval[] | null }[];
const dayNames = Object.values(week);
const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5));
/** Fin d'un créneau en minutes depuis le début de son jour d'ouverture (00:00 = minuit, 02:00 après 18:00 = lendemain). */
const end = (slot: Interval) => minutes(slot.close) <= minutes(slot.open) ? minutes(slot.close) + 24 * 60 : minutes(slot.close);
export function clockLabel(clock: string) {
  if (clock === "00:00") return "minuit";
  const h = Number(clock.slice(0, 2)), m = clock.slice(3, 5);
  return h + " h" + (m === "00" ? "" : " " + m);
}
export const intervalLabel = (slot: Interval) => clockLabel(slot.open) + " – " + clockLabel(slot.close);

/** Les sept jours, lundi d'abord ; `null` = jour non renseigné (différent de « Fermé »). */
export function weekHours(hours: ReturnType<typeof parsePlaceContact>["hours"]): WeekHours | null {
  if (!hours.length) return null;
  const byDay = new Map(hours.map(entry => [entry.day, entry.intervals]));
  return dayNames.map(day => ({ day, intervals: byDay.has(day) ? byDay.get(day)! : null }));
}
export const todayIndex = (now: Date) => (now.getUTCDay() + 6) % 7;

export function openingState(hours: WeekHours, now: Date) {
  const today = todayIndex(now), at = now.getUTCHours() * 60 + now.getUTCMinutes();
  const yesterday = hours[(today + 6) % 7].intervals ?? [];
  const late = yesterday.find(slot => end(slot) > 24 * 60 && at < end(slot) - 24 * 60);
  if (late) return { open: true, main: "Ouvert", sub: "jusqu’à " + clockLabel(late.close) };
  const slots = hours[today].intervals ?? [];
  const current = slots.find(slot => minutes(slot.open) <= at && at < end(slot));
  if (current) return { open: true, main: "Ouvert", sub: "jusqu’à " + clockLabel(current.close) };
  const later = slots.find(slot => minutes(slot.open) > at);
  if (later) return { open: false, main: "Fermé", sub: "ouvre à " + clockLabel(later.open) };
  for (let step = 1; step <= 7; step += 1) {
    const index = (today + step) % 7;
    const first = hours[index].intervals?.[0];
    if (first) return { open: false, main: "Fermé", sub: "ouvre " + (step === 1 ? "demain" : dayNames[index].toLowerCase()) + " à " + clockLabel(first.open) };
  }
  // Tous les jours renseignés sont fermés : on ne promet pas de réouverture.
  return hours.some(entry => entry.intervals) ? { open: false, main: "Fermé", sub: "pour l’instant" } : null;
}

/* ---------- Adresse ---------- */

/** Retire d'une adresse les morceaux vides de sens (« +225 », « Abidjan », « Côte d'Ivoire »). */
export function cleanAddress(value: string) {
  const parts = value.split(",").map(part => part.trim())
    .filter(part => part && !/^\+?225$/.test(part) && !/^abidjan$/i.test(part) && !/^c[ôo]te d[’']ivoire$/i.test(part));
  return parts.join(", ") || null;
}

/* ---------- La fiche complète ---------- */

const placeColumns = "id,name,cuisine,lat,lng,neighborhood,descriptive_address,city,city_code,is_published,"
  + "phone,whatsapp,avg_ticket_xof,price_tier,hours,menu_urls,cover_photo_url,gallery_urls,editorial_profile";

export type FicheSource = { url: string; label: string; date: string | null; fields: string[] };
export type FicheData = NonNullable<ReturnType<typeof buildFiche>>;
type Raw = { place: unknown; practical?: unknown; menu?: unknown; reviews?: unknown; failed?: ("practical" | "menu" | "reviews")[] };

function storagePhoto(value: unknown) {
  try {
    const url = new URL(typeof value === "string" ? value.trim() : "");
    return url.protocol === "https:" && url.href.startsWith(backend.url + "/storage/v1/object/public/place-covers/") ? url.href : null;
  } catch { return null; }
}

/** Assemble la fiche à partir des lignes brutes de la base. `null` : lieu absent ou non publié. */
export function buildFiche(raw: Raw) {
  const [place] = parsePublicPlaces([raw.place].filter(Boolean));
  if (!place) return null;
  const row = raw.place as Record<string, unknown>;
  const contact = parsePlaceContact(row);
  const practical = parsePractical(raw.practical);
  const extra = local[place.id];
  const failed = new Set(raw.failed ?? []);

  const name = extra?.name ?? place.name.trim();
  const neighborhood = place.neighborhood.trim() || extra?.neighborhood || null;
  const city = place.city.trim() || "Abidjan";
  const address = (place.descriptive_address && cleanAddress(place.descriptive_address)) || extra?.address || null;
  const kind = extra?.kind ?? (place.cuisine.length ? place.cuisine.map(cuisineLabel).join(" · ") : null);
  const description = extra?.description ?? contact.editorial?.identity ?? (practical.description || null);
  const hasPosition = place.lat !== null && place.lng !== null;
  const where = [address, neighborhood && !address?.includes(neighborhood) ? neighborhood : null, city].filter(Boolean).join(", ");
  const destination = hasPosition ? `${place.lat},${place.lng}` : (address || neighborhood) ? [name, where].join(", ") : null;

  // Photos : celles du site d'abord (cadrées et créditées), puis la galerie de la base (couverture en tête), sans doublon.
  const photos: FichePhoto[] = [...(extra?.photos ?? [])];
  const stored = [row.cover_photo_url, ...(Array.isArray(row.gallery_urls) ? row.gallery_urls : [])].map(storagePhoto)
    .filter((url, index, all): url is string => !!url && all.indexOf(url) === index);
  stored.forEach((src, index) => {
    const known = Object.entries(extra?.gallery?.known ?? {}).find(([suffix]) => src.endsWith(suffix))?.[1];
    photos.push({
      src, alt: known?.alt ?? `Photo ${index + 1} de ${name} publiée dans le catalogue SPAWT`,
      credit: extra?.gallery?.credit ?? `${name} · catalogue SPAWT`, focus: known?.focus,
    });
  });

  const reviews = [...(extra?.testimony ? [extra.testimony] : []), ...parseReviews(raw.reviews, place.id)];
  const menu = parseMenu(raw.menu, place.id);
  const menuLinks = new Map<string, string>();
  for (const source of practical.sources) if (source.fields.includes("menu_urls")) menuLinks.set(source.url, source.label);
  contact.menus.forEach((url, index) => {
    if (!menuLinks.has(url)) menuLinks.set(url, contact.menus.length === 1 ? "Consulter le menu" : `Consulter le menu ${index + 1}`);
  });
  const hoursSource = practical.sources.find(source => source.fields.includes("hours")) ?? null;
  // La rédaction ne répète ni la description ni deux fois le même passage.
  const same = (value: string) => value.normalize().toLocaleLowerCase("fr").replace(/\s+/g, " ").trim();
  const printed = new Set([same(description ?? "")]);
  const sections = (contact.editorial?.sections ?? []).filter(section => {
    const key = same(section.body);
    if (printed.has(key)) return false;
    printed.add(key);
    return true;
  });

  return {
    id: place.id, slug: extra?.slug ?? null, name, kind, description,
    neighborhood, city, address, lat: place.lat, lng: place.lng, destination,
    logo: extra?.logo ?? null, initial: name.replace(/^(le|la|les|l’|l')\s*/i, "").charAt(0).toUpperCase() || name.charAt(0).toUpperCase(),
    photos,
    ticket: contact.ticket, tier: contact.tier,
    hours: weekHours(contact.hours), hoursSource,
    reviews, band: bandStats(reviews),
    menu, menuLinks: [...menuLinks].map(([url, label]) => ({ url, label })),
    contacts: { phone: contact.phone, whatsapp: contact.whatsapp, website: practical.website, email: practical.email, maps: practical.maps, socials: practical.socials },
    services: practical.services, payments: practical.payments,
    editorial: contact.editorial ? { ...contact.editorial, sections } : null, sources: practical.sources as FicheSource[],
    failed: { practical: failed.has("practical"), menu: failed.has("menu"), reviews: failed.has("reviews") },
  };
}

async function read(table: string, query: Record<string, string>, signal: AbortSignal) {
  const response = await fetch(`${backend.url}/rest/v1/${table}?${new URLSearchParams(query)}`, {
    signal, credentials: "omit", cache: "no-store", headers: { apikey: backend.anonKey, Authorization: `Bearer ${backend.anonKey}` },
  });
  // Une vue publique pas encore déployée répond 404 PGRST205 : la fiche reste lisible sans elle.
  if (response.status === 404 && table === "public_place_practical") {
    const error = await response.json().catch(() => null);
    if (error?.code === "PGRST205") return [];
  }
  if (!response.ok) throw new Error("Informations indisponibles");
  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) throw new Error("Réponse invalide");
  return rows;
}

/** Charge la fiche. Seule la ligne du lieu est indispensable ; le reste peut manquer sans tout bloquer. */
export async function loadFiche(id: string, signal: AbortSignal) {
  if (!isPlaceId(id)) return null;
  const optional = (name: "practical" | "menu" | "reviews", request: Promise<unknown[]>) =>
    request.then(rows => ({ name, rows, failed: false }), error => {
      if (signal.aborted) throw error;
      return { name, rows: [] as unknown[], failed: true };
    });
  const [places, ...rest] = await Promise.all([
    read("places", { select: placeColumns, id: "eq." + id, city_code: "eq.abidjan", is_published: "eq.true", limit: "1" }, signal),
    optional("practical", read("public_place_practical", { select: "place_id,website_url,google_maps_url,contact_email,social_links,services,payment_methods,official_description,sources", place_id: "eq." + id, limit: "1" }, signal)),
    optional("menu", read("public_menu_items", { select: "id,name,place_id,price_xof,source_url,observed_on,is_published", place_id: "eq." + id, is_published: "eq.true", order: "name,id" }, signal)),
    optional("reviews", read("public_reviews", { select: "id,place_id,display_name,stade,note_globale,note_etoiles,note_cuisine,note_cadre,note_service,tags,texte_avis,created_at", place_id: "eq." + id, order: "created_at.desc", limit: "60" }, signal)),
  ]);
  const part = (name: string) => rest.find(item => item.name === name)!;
  return buildFiche({
    place: places.find(row => (row as { id?: unknown })?.id === id),
    practical: part("practical").rows.find(row => (row as { place_id?: unknown })?.place_id === id),
    menu: part("menu").rows, reviews: part("reviews").rows,
    failed: rest.filter(item => item.failed).map(item => item.name),
  });
}

/* ---------- Ouvrir dans l'app ---------- */

/** Android : ouvre le lieu dans l'app SPAWT ; sans l'app, mène au téléchargement de l'accueil (/#telecharger),
 *  la même destination que « Télécharger SPAWT » sur les autres appareils. */
export function appIntent(id: string) {
  const fallback = encodeURIComponent("https://spawt.online/#telecharger");
  return "intent://place/" + id + "#Intent;scheme=spawt;package=com.upgraders.spawt;S.browser_fallback_url=" + fallback + ";end";
}

/** L'adresse complète, sans répéter le quartier quand la rue le contient déjà. */
export function fullAddress(fiche: Pick<FicheData, "address" | "neighborhood" | "city">) {
  return [fiche.address, fiche.neighborhood, fiche.city]
    .filter((part, i, all) => part && all.indexOf(part) === i && !(i > 0 && fiche.address?.includes(part)))
    .join(", ");
}

/** Titre et description de page, tirés des seules données vraies. */
export function ficheMeta(fiche: Pick<FicheData, "id" | "name" | "kind" | "neighborhood" | "city" | "ticket" | "band" | "slug">) {
  const where = [fiche.neighborhood, fiche.city].filter((part, index, all) => part && all.indexOf(part) === index).join(", ");
  const facts = [
    fiche.kind,
    fiche.ticket ? "ticket moyen " + formatXof(fiche.ticket) + " XOF" : null,
    fiche.band.count ? fiche.band.count + " avis de la Bande" : null,
  ].filter(Boolean).join(", ");
  return {
    path: fichePath(fiche.id),
    title: `${fiche.name} à ${where || "Abidjan"} · Adresse, horaires et avis | SPAWT`,
    description: `${fiche.name}, ${where || "Abidjan"}${facts ? " : " + facts : ""}. Adresse, horaires, menu et avis sur la fiche SPAWT.`,
    image: fiche.slug ?? "spawt",
    alt: fiche.slug ? `${fiche.name}, à Abidjan : une trouvaille de la Bande sur SPAWT.` : undefined,
  };
}

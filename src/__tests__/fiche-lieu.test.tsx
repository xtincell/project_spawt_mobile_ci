// Fiche d'un lieu (/lieux/<id>) : un seul gabarit, du lieu le plus riche au lieu presque vide.
// Règles vérifiées ici : rien d'inventé, une donnée absente = UNE invitation à spawter (jamais « à venir »),
// une action = un libellé, Le Chā avec son macron, horaires à l'heure d'Abidjan.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import FichePage from "../pages/FichePage";
import { CarteOuFiche } from "../pages/CarteOuFiche";
import {
  bandStats, buildFiche, cleanAddress, ficheMeta, openingState, parseReviews, weekHours, type WeekHours,
} from "../lib/fiche-lieu";
import { parseMenu, parsePlaceContact, parsePractical } from "../lib/place-details";

const KAITEN = "a1000000-0000-4000-8000-000000000001";
const LE_CHA = "ef8f3289-a9ca-56f0-899c-f95f93ee9c75";
const VIDE = "34656c3b-fa97-57d5-8c98-14ce5c129073";
const storage = "https://api.spawt.online/storage/v1/object/public/place-covers/places/" + KAITEN + "/";
const slots = [{ open: "11:00", close: "15:00" }, { open: "18:30", close: "23:00" }];

const kaitenRow = {
  id: KAITEN, name: "Kaiten", cuisine: ["asiatique"], lat: 5.2962, lng: -3.9948, neighborhood: "Zone 4",
  descriptive_address: "Rue du Docteur Blanchard, Zone 4", city: "Abidjan", city_code: "abidjan", is_published: true,
  phone: "+2252721254461", whatsapp: "+2250708317060", avg_ticket_xof: 16750, price_tier: 3,
  hours: { mon: slots, tue: slots, wed: slots, thu: slots, fri: slots, sat: slots, sun: slots },
  cover_photo_url: storage + "official-20261009-45810a40b937f9fc.jpg",
  gallery_urls: [storage + "official-20261009-45810a40b937f9fc.jpg", storage + "official-20261009-8a6f300bdb3a139c.jpg", storage + "official-20261009-3ac7329d8157bdfd.jpg"],
  menu_urls: [], editorial_profile: null,
};
const review = (id: string, note: number, texte: string | null, tags: string[] = [], extra = {}) => ({
  id, place_id: KAITEN, display_name: "Alexandre", stade: "touriste", note_globale: note, note_etoiles: note,
  texte_avis: texte, tags, created_at: "2026-07-28T16:38:14.504619+00:00", ...extra,
});
const kaitenReviews = [
  review("r1", 5, "Le doyen du japonais à Abidjan, et ça se sent. Sushi et carpaccio au niveau.", ["a_refaire"]),
  review("r2", 5, "Lounge cigares, carte de whiskies japonais et de champagnes. On y vient pour l’occasion.", ["ambiance_top", "cher"]),
  review("r3", 4, "La carte grimpe vite le soir. À midi en revanche, l’entrée-plat est une affaire.", ["cher"]),
];
const emptyRow = { id: VIDE, name: "Boulevard", cuisine: [], lat: null, lng: null, neighborhood: "", descriptive_address: "",
  city: "Abidjan", city_code: "abidjan", is_published: true, hours: {}, menu_urls: [], gallery_urls: [] };

type Tables = Record<string, unknown[] | number>;
function serve(tables: Tables) {
  const calls: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (input: string) => {
    const url = new URL(input), table = url.pathname.split("/").pop()!;
    calls.push(table);
    const rows = tables[table];
    if (typeof rows === "number") return new Response("panne", { status: rows });
    return new Response(JSON.stringify(rows ?? []));
  }));
  return calls;
}
function open(path: string) {
  return render(<MemoryRouter initialEntries={[path]}><Routes>
    <Route path="/lieux/:id" element={<FichePage />} />
    <Route path="/carte" element={<CarteOuFiche />} />
  </Routes></MemoryRouter>);
}
const userAgent = Object.getOwnPropertyDescriptor(window.navigator, "userAgent");

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date("2026-11-30T16:05:00Z")); // un lundi, 16 h 05 à Abidjan
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(window.navigator, "clipboard");
  if (userAgent) Object.defineProperty(window.navigator, "userAgent", userAgent);
  else Reflect.deleteProperty(window.navigator, "userAgent");
});

describe("Lecture des données publiques", () => {
  it("garde contacts, horaires, liens et plats valides, sans déduire de fermeture pour les jours absents", () => {
    expect(parsePlaceContact({phone: "07 01 02 03 04", whatsapp: "+225 01 02 03 04 05", avg_ticket_xof: 0, price_tier: 4,
      menu_urls: ["javascript:alert(1)", "https://example.ci/menu"], cover_photo_url: "https://other.ci/p.png",
      hours: {mon: [], tue: [{open: "10:00", close: "02:00"}], wed: [{open: "24:50", close: "12:00"}]} }))
      .toMatchObject({phone: "+2250701020304", whatsapp: "+2250102030405", ticket: null, tier: null, menus: ["https://example.ci/menu"],
        cover: null, hours: [{day: "Lundi", intervals: []}, {day: "Mardi", intervals: [{open: "10:00", close: "02:00"}]}]});
    expect(parsePractical({website_url: "https://name:pass@site.ci/", contact_email: "test@site.ci?cc=else@site.ci",
      google_maps_url: "https://maps.app.goo.gl.bad.example/test", social_links: [{label: "social", url: "data:x"}]}))
      .toMatchObject({website: null, email: null, maps: null, socials: []});
    expect(parseMenu([{id: "1", name: "Autre", place_id: "elsewhere", is_published: true}, {id: "2", name: "Brouillon", place_id: "p", is_published: false}], "p")).toEqual([]);
    expect(parsePlaceContact({editorial_profile: {identity: "x", verified_on: "2026-02-30", sections: []}}).editorial).toBeNull();
    const week = weekHours(parsePlaceContact({ hours: { mon: [], fri: slots } }).hours)!;
    expect(week.map(entry => entry.intervals)).toEqual([[], null, null, null, slots, null, null]);
  });

  it("dit si le lieu est ouvert, à l'heure d'Abidjan, y compris après minuit", () => {
    const week = (intervals: WeekHours[number]["intervals"]): WeekHours => ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"].map(day => ({ day, intervals }));
    const at = (iso: string) => openingState(week(slots), new Date(iso));
    expect(at("2026-11-30T12:00:00Z")).toEqual({ open: true, main: "Ouvert", sub: "jusqu’à 15 h" });
    expect(at("2026-11-30T16:05:00Z")).toEqual({ open: false, main: "Fermé", sub: "ouvre à 18 h 30" });
    expect(at("2026-11-30T23:30:00Z")).toEqual({ open: false, main: "Fermé", sub: "ouvre demain à 11 h" });
    expect(openingState(week([{ open: "19:00", close: "02:00" }]), new Date("2026-12-01T01:00:00Z"))).toMatchObject({ open: true, sub: "jusqu’à 2 h" });
    expect(openingState(week([{ open: "11:00", close: "00:00" }]), new Date("2026-12-01T22:00:00Z"))).toMatchObject({ open: true, sub: "jusqu’à minuit" });
    const fridayOnly = week(null).map((entry, i) => i === 4 ? { ...entry, intervals: slots } : entry);
    expect(openingState(fridayOnly, new Date("2026-11-30T09:00:00Z"))).toMatchObject({ sub: "ouvre vendredi à 11 h" });
    expect(openingState(week([]), new Date("2026-11-30T09:00:00Z"))).toMatchObject({ main: "Fermé", sub: "pour l’instant" });
  });

  it("calcule la note de la Bande à partir des seuls avis publiés, points forts avant réserves", () => {
    const reviews = parseReviews([...kaitenReviews, review("r4", 3.5, null, [], { note_cuisine: 4, note_service: 3 }), { id: "x", place_id: "ailleurs", display_name: "Y", note_globale: 1 }], KAITEN);
    const stats = bandStats(reviews);
    expect(stats).toMatchObject({ count: 4, score: 4.4, ratings: [{ label: "Cuisine", value: 4 }, { label: "Service", value: 3 }] });
    expect(stats.tags.map(tag => tag.label + ":" + tag.count)).toEqual(["À refaire:1", "Ambiance top:1", "Cher:2"]);
    expect(cleanAddress("+225, Abidjan, Côte d'Ivoire")).toBeNull();
    expect(cleanAddress("Rue du Canal, Marcory, Abidjan")).toBe("Rue du Canal, Marcory");
  });

  it("écarte un lieu non publié et nomme Le Chā avec son macron, son logo et le témoignage confié à SPAWT", () => {
    expect(buildFiche({ place: { ...kaitenRow, is_published: false } })).toBeNull();
    const fiche = buildFiche({ place: { ...emptyRow, id: LE_CHA, name: "Le Cha" } })!;
    expect(fiche).toMatchObject({ name: "Le Chā", kind: "Asian coffee house", neighborhood: "Marcory", destination: "Le Chā, Marcory, Abidjan" });
    expect(fiche.logo?.src).toBe("/brand/editorial/le-cha-logo-profil.webp");
    expect(fiche.reviews[0]).toMatchObject({ author: "Alexandre", source: "Témoignage confié à SPAWT" });
    expect(ficheMeta(fiche)).toMatchObject({ path: "/lieux/" + LE_CHA, title: "Le Chā à Marcory, Abidjan · Adresse, horaires et avis | SPAWT", image: "le-cha" });
  });
});

describe("Fiche d'un lieu riche (Kaiten)", () => {
  it("montre photos, essentiel, avis, horaires et contacts réels, avec une action principale par bloc", async () => {
    serve({ places: [kaitenRow], public_reviews: kaitenReviews, public_place_practical: [], public_menu_items: [] });
    open("/lieux/" + KAITEN);
    expect(await screen.findByRole("heading", { level: 1, name: "Kaiten" })).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe("Kaiten à Zone 4, Abidjan · Adresse, horaires et avis | SPAWT"));
    expect(document.querySelector("link[rel=canonical]")).toHaveAttribute("href", "https://spawt.online/lieux/" + KAITEN);
    // Photos : la galerie de la base, couverture en tête, crédit visible, compteur.
    expect(screen.getByRole("group", { name: "Photos de Kaiten" }).querySelectorAll("img")).toHaveLength(3);
    expect(screen.getAllByText("1 / 3")).toHaveLength(2); // photos, puis paroles de spawters : la même commande
    expect(screen.getAllByText("Kaiten Sushi & More · galerie officielle du catalogue SPAWT").length).toBeGreaterThan(0);
    // L'essentiel.
    const essentiel = screen.getByRole("group", { name: "L’essentiel" });
    expect(essentiel).toHaveTextContent("Ticket moyen");
    expect(essentiel).toHaveTextContent(/16\s750\s*XOF/);
    expect(within(essentiel).getByRole("link", { name: /Fermé, ouvre à 18 h 30/ })).toHaveAttribute("href", "#horaires");
    expect(within(essentiel).getByRole("link", { name: /Itinéraire vers Kaiten/ })).toHaveAttribute("href", "https://www.google.com/maps/dir/?api=1&destination=5.2962%2C-3.9948");
    // Aperçu des avis : le premier vrai avis, et un seul lien vers tous les avis.
    expect(screen.getByRole("link", { name: /Lire les 3 avis/ })).toHaveAttribute("href", "#avis");
    expect(screen.getByText("« Le doyen du japonais à Abidjan, et ça se sent. »")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Ce que la Bande en retient" })).toHaveTextContent("+ À refaire+ Ambiance top− Cher · 2");
    // L'avis de la Bande : note, nombre, paroles de spawters.
    expect(screen.getByText("L’avis de la Bande")).toBeInTheDocument();
    expect(screen.getAllByText("4,7").length).toBeGreaterThan(0);
    expect(screen.getByRole("group", { name: "Paroles de spawters" }).querySelectorAll("article")).toHaveLength(3);
    expect(screen.getByLabelText("Avis 1 sur 3")).toHaveTextContent("1 / 3");
    // Infos pratiques : la semaine, aujourd'hui en évidence.
    const today = screen.getByText("Aujourd’hui").closest("tr")!;
    expect(today).toHaveAttribute("aria-current", "date");
    expect(today).toHaveTextContent("Lundi");
    expect(today).toHaveTextContent("11 h – 15 het 18 h 30 – 23 h");
    expect(screen.getByRole("link", { name: "+225 27 21 25 44 61" })).toHaveAttribute("href", "tel:+2252721254461");
    expect(screen.getByRole("link", { name: "WhatsApp" })).toHaveAttribute("href", "https://wa.me/2250708317060");
    // Une action = un libellé : hors Android, l'action principale mène au téléchargement de l'accueil.
    for (const link of screen.getAllByRole("link", { name: "Télécharger SPAWT" })) expect(link).toHaveAttribute("href", "/#telecharger");
    expect(screen.queryByText(/à venir/i)).toBeNull();
    // Le menu n'est pas publié : une invitation, une seule.
    expect(screen.getAllByText("À toi de dire ce qu’on y mange")).toHaveLength(1);
  });

  it("ouvre le lieu dans l'app sur Android, avec retour au téléchargement si l'app manque", async () => {
    Object.defineProperty(window.navigator, "userAgent", { configurable: true, value: "Mozilla/5.0 (Linux; Android 14; Pixel 8)" });
    serve({ places: [kaitenRow], public_reviews: kaitenReviews });
    open("/lieux/" + KAITEN);
    const actions = await screen.findAllByRole("link", { name: "Ouvrir dans SPAWT" });
    for (const link of actions) expect(link.getAttribute("href")).toBe("intent://place/" + KAITEN
      + "#Intent;scheme=spawt;package=com.upgraders.spawt;S.browser_fallback_url=https%3A%2F%2Fspawt.online%2F%23telecharger;end");
    expect(screen.queryByRole("link", { name: "Télécharger SPAWT" })).toBeNull();
  });

  it("présente un menu relevé, daté et sourcé, et la rédaction sans répéter la description", async () => {
    serve({
      places: [{ ...kaitenRow, id: VIDE, name: "Table du test", editorial_profile: { identity: "Une table à Zone 4.", verified_on: "2026-11-26", sections: [
        { title: "Présentation", body: "Une table à Zone 4." }, { title: "Venir en groupe", body: "Réserver avant de venir." }, { title: "Doublon", body: " réserver  avant de venir. " }] } }],
      public_reviews: [], public_place_practical: [{ place_id: VIDE, services: ["Terrasse"], payment_methods: ["Espèces"],
        sources: [{ url: "https://example.ci/horaires", label: "Page du lieu", checked_on: "2026-11-26", fields: ["hours"] }] }],
      public_menu_items: [{ id: "1", place_id: VIDE, is_published: true, name: "Eggs Benedict", price_xof: 7000, source_url: "https://example.ci/brunch-menu/", observed_on: "2026-10-22" }],
    });
    open("/lieux/" + VIDE);
    expect(await screen.findByText("Carte brunch")).toBeInTheDocument();
    expect(screen.getByText("Eggs Benedict").closest("li")).toHaveTextContent(/7\s000\s*XOF/);
    expect(screen.getByText(/Relevé le 22 octobre 2026/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Menu d’origine" })).toHaveAttribute("href", "https://example.ci/brunch-menu/");
    expect(screen.getAllByText("Une table à Zone 4.")).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "Venir en groupe" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /Doublon|Présentation/ })).toBeNull();
    expect(screen.getByText("Terrasse")).toBeInTheDocument();
    // La source des horaires est citée sous les horaires et dans la liste des sources.
    expect(screen.getAllByRole("link", { name: "Page du lieu" })).toHaveLength(2);
    expect(screen.getByText(/vérifiée le 26 novembre 2026\./)).toBeInTheDocument();
    expect(screen.getByText("Donne le 1er avis")).toBeInTheDocument();
  });
});

describe("Fiche d'un lieu presque vide", () => {
  it("garde le même gabarit et remplace chaque donnée absente par une seule invitation", async () => {
    serve({ places: [emptyRow], public_reviews: [], public_place_practical: [], public_menu_items: [] });
    open("/lieux/" + VIDE);
    expect(await screen.findByRole("heading", { level: 1, name: "Boulevard" })).toBeInTheDocument();
    const essentiel = screen.getByRole("group", { name: "L’essentiel" });
    expect(essentiel).toHaveTextContent("Repère de prixÀ toi de le direSpawte ce lieu pour l’indiquer");
    expect(within(essentiel).queryAllByRole("link")).toHaveLength(0);
    expect(screen.queryByRole("link", { name: /Itinéraire/ })).toBeNull();
    expect(screen.queryByText(/Lire les/)).toBeNull();
    for (const invite of ["Donne le 1er avis", "À toi de dire ce qu’on y mange", "La 1re photo est pour toi", "Adresse : à toi de la dire", "Horaires : à toi de les dire"])
      expect(screen.getAllByText(invite)).toHaveLength(1);
    expect(screen.queryByText(/à venir|aucun avis|pas encore/i)).toBeNull();
    // Les invitations ne répètent pas l'action : elle n'existe qu'une fois par affichage
    // (en-tête sur ordinateur, barre du bas sur téléphone ; la feuille de style montre l'une ou l'autre).
    expect(screen.getAllByRole("link", { name: "Télécharger SPAWT" })).toHaveLength(2);
    // Mêmes rubriques que pour un lieu riche.
    expect(within(screen.getByRole("navigation", { name: /Rubriques/ })).getAllByRole("link").map(link => link.textContent))
      .toEqual(["Aperçu", "Avis", "Menu", "Photos", "Infos pratiques"]);
    // Le même libellé pour la même action, dans l'en-tête (ordinateur) et la barre du bas (téléphone).
    expect(screen.getAllByRole("button", { name: "Partager" })).toHaveLength(2);
  });

  it("dit qu'une partie n'a pas pu être chargée au lieu d'inviter à la remplir", async () => {
    serve({ places: [emptyRow], public_reviews: 503, public_place_practical: [], public_menu_items: [] });
    open("/lieux/" + VIDE);
    expect(await screen.findByText(/Les avis n’ont pas pu être chargés/)).toBeInTheDocument();
    expect(screen.queryByText("Donne le 1er avis")).toBeNull();
  });

  it("annonce un lieu non publié et une panne, avec une seule action pour repartir", async () => {
    serve({ places: [] });
    open("/lieux/" + VIDE);
    expect(await screen.findByRole("heading", { name: "Ce lieu n’est pas sur la carte." })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Explorer la carte" })).toHaveAttribute("href", "/carte");
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow, noarchive");
  });

  it("propose de réessayer quand la base ne répond pas", async () => {
    const calls = serve({ places: 503 });
    open("/lieux/" + VIDE);
    fireEvent.click(await screen.findByRole("button", { name: "Réessayer" }));
    await waitFor(() => expect(calls.filter(table => table === "places")).toHaveLength(2));
  });
});

describe("Partage, onglets et liens de la carte", () => {
  it("copie le lien de la fiche, ou le montre quand la copie est impossible", async () => {
    serve({ places: [emptyRow] });
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("refus"));
    Object.defineProperty(window.navigator, "clipboard", { configurable: true, value: { writeText } });
    open("/lieux/" + VIDE);
    fireEvent.click((await screen.findAllByRole("button", { name: "Partager" }))[0]);
    expect(await screen.findByText("Lien de la fiche copié.")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith("https://spawt.online/lieux/" + VIDE);
    fireEvent.click(screen.getAllByRole("button", { name: "Partager" })[0]);
    expect(await screen.findByRole("textbox", { name: "Lien de la fiche" })).toHaveValue("https://spawt.online/lieux/" + VIDE);
  });

  it("montre une rubrique à la fois dans la forme en onglets", async () => {
    serve({ places: [kaitenRow], public_reviews: kaitenReviews });
    open("/lieux/" + KAITEN + "?forme=onglets");
    const tabs = await screen.findAllByRole("tab");
    expect(tabs.map(tab => tab.textContent)).toEqual(["Aperçu", "Avis", "Menu", "Photos", "Infos pratiques"]);
    expect(screen.getByRole("tabpanel", { name: "Aperçu" })).toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "Avis" }));
    expect(screen.getByRole("tab", { name: "Avis" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Avis" })).toHaveTextContent("Tous les avis");
    expect(screen.queryByRole("tabpanel", { name: "Aperçu" })).toBeNull();
    fireEvent.click(screen.getByRole("link", { name: /Fermé, ouvre à 18 h 30/ }));
    expect(screen.getByRole("tab", { name: "Infos pratiques" })).toHaveAttribute("aria-selected", "true");
  });

  it("mène les liens /carte?lieu=<identifiant> à la fiche du lieu", async () => {
    serve({ places: [kaitenRow] });
    open("/carte?lieu=" + KAITEN.toUpperCase());
    expect(await screen.findByRole("heading", { level: 1, name: "Kaiten" })).toBeInTheDocument();
  });
});

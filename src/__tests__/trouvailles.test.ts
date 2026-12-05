import { describe, expect, it } from "vitest";
import { communityPlaces, type Review } from "../lib/community-places";
import { bandStats, distanceLabel, hoursSummary, openingState, parsePublicReviews, splitLead, trip } from "../lib/trouvailles";
import { parsePlaceContact } from "../lib/place-details";

const hours = parsePlaceContact({ hours: {
  mon: [{ open: "11:00", close: "15:00" }, { open: "18:30", close: "23:00" }],
  tue: [{ open: "11:00", close: "15:00" }],
} }).hours;
const at = (iso: string) => openingState(hours, new Date(iso));
const review = (kind: Review["source"]["kind"], score: number | null, tags: string[] = []): Review => ({
  id: kind + score, author: "A", stage: "Touriste", avatar: "salut", score, text: "Bon.", ratings: [], tags, source: { label: kind, kind },
});
const nb = " ";

describe("trouvailles", () => {
  it("dit si le lieu est ouvert, à l’heure d’Abidjan, en deux lignes au plus", () => {
    expect(at("2026-11-30T12:30:00Z")).toEqual({ open: true, main: "Ouvert", sub: `jusqu’à 15${nb}h` });
    expect(at("2026-11-30T16:00:00Z")).toEqual({ open: false, main: "Fermé", sub: `ouvre à 18${nb}h${nb}30` });
    expect(at("2026-11-30T23:30:00Z")).toEqual({ open: false, main: "Fermé", sub: `demain à 11${nb}h` });
    expect(at("2026-12-01T16:00:00Z")).toEqual({ open: false, main: "Fermé", sub: `lundi à 11${nb}h` });
    expect(openingState([], new Date())).toBeNull();
    expect(hoursSummary(hours)).toBe(`Selon les jours, 11${nb}h–15${nb}h et 18${nb}h${nb}30–23${nb}h`);
  });

  it("calcule la note de la Bande avec les avis de l’équipe, sans les avis externes ni les exemples", () => {
    const stats = bandStats([review("team", 5, ["Cher"]), review("spawt", 4, ["Cher", "À refaire"]), review("external", 1), review("example", 1)]);
    expect(stats).toMatchObject({ count: 2, score: 4.5, tags: [{ label: "Cher", count: 2 }, { label: "À refaire", count: 1 }] });
    expect(bandStats([review("external", 4)]).score).toBeNull();
  });

  it("donne trois avis de l’équipe à chaque lieu, un par regard", () => {
    for (const place of communityPlaces) {
      expect(place.reviews.map(r => [r.author, r.stage, r.source.kind])).toEqual([
        ["Stéphanie", "Côté cuisine", "team"], ["Kidam", "Côté service", "team"], ["Alexandre", "Côté cadre", "team"],
      ]);
    }
    expect(communityPlaces.map(place => bandStats(place.reviews).score)).toEqual([4.3, 4.7, 4.3]);
    // La triple note dans l’ordre de l’app, quel que soit l’ordre des avis.
    expect(communityPlaces.map(place => bandStats(place.reviews).ratings.map(r => r.label)))
      .toEqual(communityPlaces.map(() => ["Cuisine", "Cadre", "Service"]));
  });

  it("estime le trajet comme la fiche de l’app : à pied sous 15 min, sinon en voiture", () => {
    const capSud = { lat: 5.2988917, lng: -3.9867624 };
    const [leCha, kaiten, dipndip] = communityPlaces;
    expect(trip(capSud, dipndip.position)).toEqual({ mode: "walk", minutes: 9, distance: `550${nb}m` });
    expect(trip(capSud, kaiten.position)).toEqual({ mode: "drive", minutes: 3, distance: `950${nb}m` });
    expect(trip(capSud, leCha.position)).toEqual({ mode: "drive", minutes: 4, distance: `1,5${nb}km` });
    expect(trip({ lat: 4.05, lng: 9.7 }, leCha.position)).toMatchObject({ mode: "far", minutes: null });
    expect(distanceLabel(12.4)).toBe(`12${nb}km`);
  });

  it("met en avant la première phrase d’un avis", () => {
    expect(splitLead("Le doyen du japonais. Sushi au niveau.")).toEqual({ lead: "Le doyen du japonais.", rest: "Sushi au niveau." });
    expect(splitLead("Une seule phrase")).toEqual({ lead: "Une seule phrase", rest: "" });
  });

  it("ne garde des avis publics que ceux du lieu, signés et rédigés", () => {
    const parsed = parsePublicReviews([
      { id: "a", place_id: "p", display_name: "Alexandre", stade: "touriste", note_globale: 5, tags: ["a_refaire"], texte_avis: "Super." },
      { id: "b", place_id: "autre", display_name: "X", texte_avis: "Ailleurs." },
      { id: "c", place_id: "p", display_name: "", texte_avis: "Sans nom." },
      { id: "d", place_id: "p", display_name: "Y", texte_avis: "  " },
    ], "p");
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({ author: "Alexandre", stage: "Touriste", score: 5, tags: ["À refaire"], source: { kind: "spawt" } });
  });
});

import { describe, expect, it } from "vitest";
import { communityPlaces, type Review } from "../lib/community-places";
import { bandStats, hoursSummary, mergeReviews, openingState, parsePublicReviews, splitLead } from "../lib/trouvailles";
import { parsePlaceContact } from "../lib/place-details";

const hours = parsePlaceContact({ hours: {
  mon: [{ open: "11:00", close: "15:00" }, { open: "18:30", close: "23:00" }],
  tue: [{ open: "11:00", close: "15:00" }],
} }).hours;
const at = (iso: string) => openingState(hours, new Date(iso));
const review = (kind: Review["source"]["kind"], score: number | null, tags: string[] = []): Review => ({
  id: kind + score, author: "A", stage: "Touriste", avatar: "salut", score, text: "Bon.", ratings: [], tags, source: { label: kind, kind },
});

describe("trouvailles", () => {
  it("dit si le lieu est ouvert, à l’heure d’Abidjan", () => {
    expect(at("2026-11-30T12:30:00Z")).toEqual({ open: true, main: "Ouvert", sub: "jusqu’à 15 h" });
    expect(at("2026-11-30T16:00:00Z")).toEqual({ open: false, main: "Fermé", sub: "ouvre à 18 h 30" });
    expect(at("2026-11-30T23:30:00Z")).toEqual({ open: false, main: "Fermé", sub: "ouvre demain à 11 h" });
    expect(at("2026-12-01T16:00:00Z")).toEqual({ open: false, main: "Fermé", sub: "ouvre lundi à 11 h" });
    expect(openingState([], new Date())).toBeNull();
    expect(hoursSummary(hours)).toBe("Selon les jours, 11 h–15 h et 18 h 30–23 h");
  });

  it("calcule la note de la Bande sans les avis externes ni les exemples", () => {
    const stats = bandStats([review("spawt", 5, ["Cher"]), review("spawt", 4, ["Cher", "À refaire"]), review("external", 1), review("example", 1)]);
    expect(stats).toMatchObject({ count: 2, score: 4.5, tags: [{ label: "Cher", count: 2 }, { label: "À refaire", count: 1 }] });
    expect(bandStats([review("external", 4)]).score).toBeNull();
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

  it("montre au plus trois avis, les vrais d’abord, et garde les avis externes", () => {
    const dipndip = communityPlaces.find(place => place.slug === "dipndip")!;
    const examples = [review("example", 4), review("example", 3), review("example", 2)];
    expect(mergeReviews(dipndip, [], examples).map(r => r.source.kind)).toEqual(["external", "example", "example"]);
    const kaiten = communityPlaces.find(place => place.slug === "kaiten")!;
    expect(mergeReviews(kaiten, null)).toHaveLength(3);
    expect(mergeReviews(kaiten, [review("spawt", 5)], examples).map(r => r.source.kind)).toEqual(["spawt", "example", "example"]);
  });
});

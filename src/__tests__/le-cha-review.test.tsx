import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { LeChaReview } from "../components/LeChaReview";

const kaitenId = "a1000000-0000-4000-8000-000000000001";
const kaitenRows = [
  { id: "r1", place_id: kaitenId, display_name: "Alexandre", stade: "touriste", note_globale: 5, tags: ["a_refaire"], texte_avis: "Le doyen du japonais à Abidjan, et ça se sent. Sushi et carpaccio au niveau." },
  { id: "r2", place_id: kaitenId, display_name: "Alexandre", stade: "touriste", note_globale: 5, tags: ["ambiance_top", "cher"], texte_avis: "Lounge cigares, carte de whiskies japonais et de champagnes." },
  { id: "r3", place_id: kaitenId, display_name: "Alexandre", stade: "touriste", note_globale: 4, tags: ["cher"], texte_avis: "La carte grimpe vite le soir. À midi, l’entrée-plat est une affaire." },
];
const kaitenHours = Object.fromEntries(["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map(day => [day, [{ open: "11:00", close: "15:00" }, { open: "18:30", close: "23:00" }]]));

function base(url: string) {
  const json = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
  if (url.includes("/places?") && url.includes(kaitenId)) return json([{ id: kaitenId, avg_ticket_xof: 16750, price_tier: 3, hours: kaitenHours }]);
  if (url.includes("/public_reviews?") && url.includes(kaitenId)) return json(kaitenRows);
  return json([]);
}

beforeEach(() => { vi.stubGlobal("fetch", vi.fn((url: string) => base(String(url)))); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

const flush = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); });
/** Une trouvaille du carrousel, par sa position et son nom. */
const slide = (position: number, name: string) => screen.getByRole("group", { name: `${position} sur 3 : ${name}` });
const verso = (root: HTMLElement) => root.querySelector(".lecha-verso") as HTMLElement;

describe("Les trouvailles de la Bande", () => {
  it("présente les trois lieux en carrousel, un à la fois, avec les commandes « 1 / 3 ‹ › »", async () => {
    render(<MemoryRouter><LeChaReview /></MemoryRouter>);
    await flush();
    expect(slide(1, "Le Chā")).toBeVisible();
    expect(slide(2, "Kaiten")).toBeVisible();
    expect(slide(3, "DipnDip")).toBeVisible();
    expect(screen.getByRole("button", { name: "Trouvaille précédente" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Trouvaille suivante" })).toBeEnabled();
    expect(screen.getByRole("status")).toHaveTextContent("Le Chā, trouvaille 1 sur 3");
    fireEvent.click(screen.getByRole("button", { name: "Trouvaille suivante" }));
    expect(screen.queryByRole("button", { name: "Le Chā" })).toBeNull();
  });

  it("montre au recto la devanture en polaroïd, sans avis, et l’autocollant d’avis sur la grande photo", async () => {
    render(<MemoryRouter><LeChaReview /></MemoryRouter>);
    await flush();
    const leCha = slide(1, "Le Chā");
    expect(within(leCha).getAllByRole("img", { name: /sandwich grillé/ }).length).toBeGreaterThan(0);
    expect(within(leCha).getByRole("img", { name: /devanture de Le Cha/ })).toBeVisible();
    const [sticker] = within(leCha).getAllByRole("button", { name: /Avis de Alexandre, Touriste, 4 sur 5 : « Je mets 4,5\/5 à la cuisine/ });
    expect(sticker).toHaveTextContent("Avis de spawter");
    const recto = leCha.querySelector(".lecha-recto") as HTMLElement;
    // Sur ordinateur, aucun avis sur le recto ; sur téléphone seulement, l’autocollant vient se poser sur la photo du recto.
    expect(within(recto).getByText(/goût qui sort de l’ordinaire/).closest(".pola-overlay")).not.toBeNull();
    expect(within(recto.querySelector(".pola-head") as HTMLElement).queryByText(/goût qui sort de l’ordinaire/)).toBeNull();
    expect(within(recto).getByText("1 avis")).toBeVisible();
    expect(within(recto).queryByRole("button", { name: /détails/ })).toBeNull();
    expect(verso(leCha)).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByText(/réactions de Moka/i)).toBeNull();
  });

  it("n’a que deux actions sous la carte : lire les avis et voir la fiche", async () => {
    render(<MemoryRouter><LeChaReview /></MemoryRouter>);
    await flush();
    const actions = slide(1, "Le Chā").querySelector(".lecha-actions") as HTMLElement;
    expect(within(actions).getAllByRole("button").concat(within(actions).getAllByRole("link"))).toHaveLength(2);
    expect(within(actions).getByRole("link", { name: "Voir la fiche de Le Chā" })).toHaveAttribute("href", "/carte?lieu=ef8f3289-a9ca-56f0-899c-f95f93ee9c75");
  });

  it("retourne la carte vers « L’avis de la Bande » et revient à la photo par le même bouton", async () => {
    render(<MemoryRouter><LeChaReview /></MemoryRouter>);
    await flush();
    const leCha = slide(1, "Le Chā");
    fireEvent.click(within(leCha).getByRole("button", { name: "Lire les avis sur Le Chā" }));
    expect(within(leCha).getByRole("article", { name: "Carte de Le Chā" })).toHaveAttribute("data-side", "verso");
    expect(verso(leCha)).toHaveAttribute("aria-hidden", "false");
    expect(within(verso(leCha)).getByRole("heading", { name: /L’avis de la Bande/ })).toBeVisible();
    expect(within(verso(leCha)).getAllByText("Cuisine")[0]).toBeVisible();
    expect(within(verso(leCha)).getByText(/peu livrés à nous-mêmes/)).toBeVisible();
    expect(within(verso(leCha)).getByText("Témoignage confié à SPAWT")).toBeVisible();
    expect(within(verso(leCha)).queryByRole("button", { name: /recto/i })).toBeNull();
    fireEvent.click(within(leCha).getByRole("button", { name: "Voir la photo de Le Chā" }));
    expect(within(leCha).getByRole("article", { name: "Carte de Le Chā" })).toHaveAttribute("data-side", "recto");
    fireEvent.click(within(leCha).getAllByRole("button", { name: /Avis de Alexandre/ })[0]);
    expect(within(leCha).getByRole("article", { name: "Carte de Le Chā" })).toHaveAttribute("data-side", "verso");
  });

  it("lit dans la base les avis, les horaires et le prix de Kaiten", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-30T12:30:00Z")); // lundi, 12 h 30 à Abidjan
    render(<MemoryRouter><LeChaReview /></MemoryRouter>);
    await flush();
    const kaiten = slide(2, "Kaiten");
    expect(kaiten.querySelector(".pola-chip")).toHaveTextContent("Ouvert jusqu’à 15 h");
    expect(kaiten.querySelector(".pola-price")).toHaveTextContent("Ticket moyen16 750XOF");
    expect(within(kaiten).getByLabelText("Note de la Bande : 4,7 sur 5, 3 avis")).toBeVisible();
    fireEvent.click(within(kaiten).getByRole("button", { name: "Lire les avis sur Kaiten" }));
    expect(within(verso(kaiten)).getByText("3 avis")).toBeVisible();
    expect(within(verso(kaiten)).getByText("Cher · 2")).toBeVisible();
    expect(within(verso(kaiten)).getAllByRole("article")).toHaveLength(3);
    expect(within(verso(kaiten)).getAllByText("Avis publié dans SPAWT")).toHaveLength(3);
  });

  it("garde les avis du site quand la base ne répond pas, et sépare les sources de DipnDip", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("hors ligne"))));
    vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue("Android");
    render(<MemoryRouter><LeChaReview /></MemoryRouter>);
    await flush();
    const kaiten = slide(2, "Kaiten");
    fireEvent.click(within(kaiten).getByRole("button", { name: "Lire les avis sur Kaiten" }));
    expect(within(verso(kaiten)).getAllByRole("article")).toHaveLength(3);
    expect(within(verso(kaiten)).getByRole("link", { name: /Donne ton avis dans SPAWT/ }).getAttribute("href")).toContain("/reviews#Intent;");
    const dipndip = slide(3, "DipnDip");
    expect(within(dipndip).queryByRole("link", { name: /Pas encore d’avis de spawter/ })).toBeNull();
    expect(within(dipndip).getByText("Donne le 1er avis")).toBeVisible();
    expect(dipndip.querySelector(".pola-price")).toBeNull();
    fireEvent.click(within(dipndip).getByRole("button", { name: "Lire les avis sur DipnDip" }));
    expect(within(verso(dipndip)).getByText("Pas encore d’avis SPAWT")).toBeVisible();
    expect(within(verso(dipndip)).getByRole("heading", { name: "Ce qu’on en dit ailleurs" })).toBeVisible();
    expect(within(verso(dipndip)).getByRole("link", { name: /Résumé d’un avis Google/ })).toBeVisible();
    expect(within(verso(dipndip)).getByRole("link", { name: /Donne ton avis dans SPAWT/ }).getAttribute("href")).toContain("85433084-a972-563c-b9d1-6fac34f776d9#Intent;");
  });

  it("ouvre directement le verso du lien partagé et propose l’app à Android", async () => {
    vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue("Android");
    render(<MemoryRouter><LeChaReview reader /></MemoryRouter>);
    await flush();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("L’avis sur Le Chā");
    const leCha = document.getElementById("le-cha") as HTMLElement;
    expect(within(verso(leCha)).getByText(/peu livrés à nous-mêmes/)).toBeVisible();
    expect(within(verso(leCha)).getByRole("link", { name: /Donne ton avis dans SPAWT/ }).getAttribute("href")).toContain("intent://spawt.online/ouvrir/avis/le-cha-alexandre");
  });
});

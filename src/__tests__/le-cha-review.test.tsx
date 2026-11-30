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
const verso = () => document.querySelector(".lecha-verso") as HTMLElement;

describe("Les trouvailles de la Bande", () => {
  it("montre au recto la devanture en polaroïd, sans avis, et l’autocollant d’avis sur la grande photo", async () => {
    render(<MemoryRouter><LeChaReview /></MemoryRouter>);
    await flush();
    expect(screen.getByRole("img", { name: /sandwich grillé/ })).toBeVisible();
    expect(screen.getByRole("img", { name: /devanture de Le Cha/ })).toBeVisible();
    const sticker = screen.getByRole("button", { name: /Avis de Alexandre, Touriste, 4 sur 5 : « Je mets 4,5\/5 à la cuisine/ });
    expect(sticker).toHaveTextContent("Avis de spawter");
    const recto = document.querySelector(".lecha-recto") as HTMLElement;
    expect(within(recto).queryByText(/goût qui sort de l’ordinaire/)).toBeNull();
    expect(within(recto).getByText("1 avis")).toBeVisible();
    expect(verso()).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByText(/réactions de Moka/i)).toBeNull();
  });

  it("ouvre le tiroir : description, adresse, horaires et prix à venir, lien vers la fiche", async () => {
    render(<MemoryRouter><LeChaReview /></MemoryRouter>);
    await flush();
    const toggle = screen.getByRole("button", { name: "Voir les détails de Le Cha" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Refermer les détails de Le Cha" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Café manga, bao burgers et bubble teas.")).toBeVisible();
    const details = document.getElementById("le-cha-details") as HTMLElement;
    expect(details).toHaveTextContent("Horaires à venir");
    expect(details).toHaveTextContent("Repère de prixÀ venir");
    expect(details).toHaveTextContent("Photo · Devanture fournie à SPAWT");
    expect(screen.getByRole("link", { name: "Voir la fiche" })).toHaveAttribute("href", "/carte?lieu=ef8f3289-a9ca-56f0-899c-f95f93ee9c75");
    fireEvent.keyDown(toggle, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Voir les détails de Le Cha" })).toHaveAttribute("aria-expanded", "false");
  });

  it("retourne la carte vers « L’avis de la Bande » et revient au recto", async () => {
    render(<MemoryRouter><LeChaReview /></MemoryRouter>);
    await flush();
    fireEvent.click(screen.getByRole("button", { name: "Lire les avis sur Le Cha" }));
    expect(screen.getByRole("article", { name: "Carte de Le Cha" })).toHaveAttribute("data-side", "verso");
    expect(verso()).toHaveAttribute("aria-hidden", "false");
    expect(within(verso()).getByRole("heading", { name: /L’avis de la Bande/ })).toBeVisible();
    expect(within(verso()).getAllByText("Cuisine")[0]).toBeVisible();
    expect(within(verso()).getByText(/peu livrés à nous-mêmes/)).toBeVisible();
    expect(within(verso()).getByText("Témoignage confié à SPAWT")).toBeVisible();
    expect(within(verso()).queryByText("Exemple")).toBeNull();
    fireEvent.click(within(verso()).getByRole("button", { name: "Revenir au recto de Le Cha" }));
    expect(screen.getByRole("article", { name: "Carte de Le Cha" })).toHaveAttribute("data-side", "recto");
    fireEvent.click(screen.getByRole("button", { name: /Avis de Alexandre/ }));
    expect(screen.getByRole("article", { name: "Carte de Le Cha" })).toHaveAttribute("data-side", "verso");
  });

  it("lit dans la base les avis, les horaires et le prix de Kaiten", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-30T12:30:00Z")); // lundi, 12 h 30 à Abidjan
    render(<MemoryRouter><LeChaReview /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Kaiten" }));
    await flush();
    expect(document.querySelector(".pola-chip")).toHaveTextContent("Ouvert jusqu’à 15 h");
    expect(document.getElementById("kaiten-details")).toHaveTextContent("Ouvert · Tous les jours, 11 h–15 h et 18 h 30–23 h");
    expect(document.querySelector(".pola-price")).toHaveTextContent("Ticket moyen16 750XOF");
    expect(screen.getByLabelText("Note de la Bande : 4,7 sur 5")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Lire les avis sur Kaiten" }));
    expect(within(verso()).getByText("3 avis")).toBeVisible();
    expect(within(verso()).getByText("Cher · 2")).toBeVisible();
    expect(within(verso()).getAllByRole("article")).toHaveLength(3);
    expect(within(verso()).getAllByText("Avis publié dans SPAWT")).toHaveLength(3);
  });

  it("garde les avis du site quand la base ne répond pas, et sépare les sources de DipnDip", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("hors ligne"))));
    vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue("Android");
    render(<MemoryRouter><LeChaReview /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Kaiten" }));
    await flush();
    fireEvent.click(screen.getByRole("button", { name: "Lire les avis sur Kaiten" }));
    expect(within(verso()).getAllByRole("article")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Voir les avis dans SPAWT" }).getAttribute("href")).toContain("/reviews#Intent;");
    fireEvent.click(screen.getByRole("button", { name: "DipnDip" }));
    await flush();
    expect(screen.getByRole("link", { name: /Pas encore d’avis de spawter/ })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Lire les avis sur DipnDip" }));
    expect(within(verso()).getByText("Pas encore d’avis SPAWT")).toBeVisible();
    expect(within(verso()).getByRole("heading", { name: "Ce qu’on en dit ailleurs" })).toBeVisible();
    expect(within(verso()).getByRole("link", { name: /Résumé d’un avis Google/ })).toBeVisible();
    expect(screen.getByRole("link", { name: "Ouvrir le lieu dans SPAWT" }).getAttribute("href")).toContain("85433084-a972-563c-b9d1-6fac34f776d9#Intent;");
  });

  it("ouvre directement le verso du lien partagé et propose l’app à Android", async () => {
    vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue("Android");
    render(<MemoryRouter><LeChaReview reader /></MemoryRouter>);
    await flush();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("L’avis sur Le Cha");
    expect(within(verso()).getByText(/peu livrés à nous-mêmes/)).toBeVisible();
    expect(screen.getByRole("link", { name: "Ouvrir dans SPAWT" }).getAttribute("href")).toContain("intent://spawt.online/ouvrir/avis/le-cha-alexandre");
  });
});

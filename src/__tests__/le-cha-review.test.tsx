import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { LeChaReview } from "../components/LeChaReview";

const kaitenId = "a1000000-0000-4000-8000-000000000001";
const kaitenHours = Object.fromEntries(["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map(day => [day, [{ open: "11:00", close: "15:00" }, { open: "18:30", close: "23:00" }]]));

function base(url: string) {
  const json = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
  if (url.includes("/places?") && url.includes(kaitenId)) return json([{ id: kaitenId, avg_ticket_xof: 16750, price_tier: 3, hours: kaitenHours }]);
  return json([]);
}

beforeEach(() => { vi.stubGlobal("fetch", vi.fn((url: string) => base(String(url)))); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

const flush = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); });
/** Une trouvaille du carrousel, par sa position et son nom. */
const slide = (position: number, name: string) => screen.getByRole("group", { name: `${position} sur 3 : ${name}` });
const recto = (root: HTMLElement) => root.querySelector(".lecha-recto") as HTMLElement;
const verso = (root: HTMLElement) => root.querySelector(".lecha-verso") as HTMLElement;
const show = (path = "/") => render(<MemoryRouter initialEntries={[path]}><LeChaReview /></MemoryRouter>);

describe("Les trouvailles de la Bande", () => {
  it("présente les trois lieux en carrousel, un à la fois, avec les commandes « 1 / 3 ‹ › »", async () => {
    show();
    await flush();
    expect(slide(1, "Le Chā")).toBeVisible();
    expect(slide(2, "Kaiten")).toBeVisible();
    expect(slide(3, "DipnDip")).toBeVisible();
    expect(screen.getByRole("button", { name: "Trouvaille précédente" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Trouvaille suivante" })).toBeEnabled();
    expect(screen.getByRole("status")).toHaveTextContent("Le Chā, trouvaille 1 sur 3");
  });

  it("donne au recto le nom, le type et l’adresse en entier", async () => {
    show();
    await flush();
    const leCha = recto(slide(1, "Le Chā"));
    expect(within(leCha).getByRole("heading", { name: "Le Chā" })).toBeVisible();
    expect(within(leCha).getByText("Asian coffee house")).toBeVisible();
    expect(within(leCha).getByText("Rue Paul Langevin · Zone 4, Marcory")).toBeVisible();
  });

  it("montre trois avis de l’équipe par lieu, jamais d’avis d’une autre plateforme", async () => {
    show();
    await flush();
    for (const [position, name] of [[1, "Le Chā"], [2, "Kaiten"], [3, "DipnDip"]] as const) {
      const authors = within(verso(slide(position, name))).getAllByRole("article", { hidden: true }).map(card => card.getAttribute("aria-label"));
      expect(authors).toEqual(["Avis de Stéphanie", "Avis de Kidam", "Avis de Alexandre"]);
      expect(within(verso(slide(position, name))).getAllByText("Coup de cœur de l’équipe SPAWT")).toHaveLength(3);
    }
    expect(screen.queryByText(/Google/)).toBeNull();
  });

  it("aligne la note à visages sur le macaron ; la toucher fait monter les avis sur la photo", async () => {
    show();
    await flush();
    const leCha = slide(1, "Le Chā");
    const note = within(leCha).getByRole("button", { name: /^Note de la Bande 4,3 sur 5, 3 avis/ });
    expect(note).toHaveAttribute("aria-expanded", "false");
    expect(note.querySelectorAll(".lecha-avatar")).toHaveLength(3);
    const fil = leCha.querySelector(".pola-fil") as HTMLElement;
    expect(fil).not.toHaveAttribute("data-open");
    fireEvent.click(note);
    expect(note).toHaveAttribute("aria-expanded", "true");
    expect(fil).toHaveAttribute("data-open");
    expect(within(fil).getAllByRole("button")).toHaveLength(3);
  });

  it("retourne la carte sur l’avis touché", async () => {
    show();
    await flush();
    const leCha = slide(1, "Le Chā");
    fireEvent.click(within(leCha).getByRole("button", { name: /^Note de la Bande/ }));
    fireEvent.click(within(leCha).getByRole("button", { name: /^Avis de Kidam, 4 sur 5 : Un café où l’on prend son temps\./ }));
    expect(within(leCha).getByRole("article", { name: "Carte de Le Chā" })).toHaveAttribute("data-side", "verso");
    expect(leCha.querySelector(".pola-fil")).not.toHaveAttribute("data-open");
    expect(within(verso(leCha)).getByText(/il faut parfois appeler pour commander/)).toBeVisible();
  });

  it("garde au verso l’identité du lieu et la photo jointe à l’avis d’Alexandre", async () => {
    show();
    await flush();
    const back = verso(slide(1, "Le Chā"));
    const id = back.querySelector(".bande-id") as HTMLElement;
    expect(id).toHaveTextContent("Le Chā");
    expect(id).toHaveTextContent("Asian coffee house · Zone 4");
    expect(id.querySelector("img")).toHaveAttribute("src", "/brand/editorial/le-cha-logo-profil.webp");
    const alexandre = within(back).getByRole("article", { name: "Avis de Alexandre", hidden: true });
    expect(alexandre.querySelector(".bande-review__photos img")).toHaveAttribute("src", "/brand/editorial/lecha-table-480.webp");
  });

  it("n’a que deux actions sous la carte, un libellé chacune", async () => {
    show();
    await flush();
    const leCha = slide(1, "Le Chā");
    const actions = leCha.querySelector(".lecha-actions") as HTMLElement;
    expect(within(actions).getAllByRole("button").concat(within(actions).getAllByRole("link"))).toHaveLength(2);
    expect(within(actions).getByRole("link", { name: "Voir la fiche de Le Chā" })).toHaveAttribute("href", "/carte?lieu=ef8f3289-a9ca-56f0-899c-f95f93ee9c75");
    fireEvent.click(within(actions).getByRole("button", { name: "Lire tous les avis sur Le Chā" }));
    expect(within(leCha).getByRole("article", { name: "Carte de Le Chā" })).toHaveAttribute("data-side", "verso");
    fireEvent.click(within(actions).getByRole("button", { name: "Voir la photo de Le Chā" }));
    expect(within(leCha).getByRole("article", { name: "Carte de Le Chā" })).toHaveAttribute("data-side", "recto");
  });

  it("met dans le bandeau ouvert ou fermé, le budget en billets et le trajet", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-30T12:30:00Z")); // lundi, 12 h 30 à Abidjan
    show();
    await flush();
    const kaiten = slide(2, "Kaiten").querySelector(".pola-photo > .bandeau") as HTMLElement;
    expect(kaiten).toHaveTextContent("Ouvert");
    expect(kaiten).toHaveTextContent(/jusqu’à 15\sh/);
    expect(within(kaiten).getByLabelText("Gros budget").querySelector("img")).toHaveAttribute("src", "/brand/budget/budget-3.webp");
    expect(kaiten).not.toHaveTextContent("XOF");
    expect(within(kaiten).getByRole("button", { name: "Calculer le trajet jusqu’à Kaiten depuis ma position" })).toBeEnabled();
    // Le Chā : horaires de sa carte (fermé le lundi), budget inconnu.
    const leCha = slide(1, "Le Chā").querySelector(".pola-photo > .bandeau") as HTMLElement;
    expect(leCha).toHaveTextContent("Fermé");
    expect(leCha).toHaveTextContent(/demain à 12\sh/);
    expect(within(leCha).getByLabelText("Budget : à toi de le dire")).toBeVisible();
    // DipnDip : ni horaires ni budget, une seule invitation.
    const dipndip = slide(3, "DipnDip").querySelector(".pola-photo > .bandeau") as HTMLElement;
    expect(within(dipndip).getAllByText("À toi de le dire")).toHaveLength(1);
    expect(dipndip).toHaveTextContent("horaires et budget");
  });

  it("calcule le trajet quand le visiteur donne sa position", async () => {
    const getCurrentPosition = vi.fn((done: PositionCallback) => done({ coords: { latitude: 5.2988917, longitude: -3.9867624 } } as GeolocationPosition));
    vi.stubGlobal("navigator", { ...navigator, geolocation: { getCurrentPosition } });
    show();
    await flush();
    fireEvent.click(within(slide(3, "DipnDip")).getByRole("button", { name: /^Calculer le trajet jusqu’à DipnDip/ }));
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(within(slide(3, "DipnDip")).getByLabelText(/^À 9 min à pied, 550\sm$/)).toBeVisible();
    expect(within(slide(1, "Le Chā")).getByLabelText(/^À 4 min en voiture, 1,5\skm$/)).toBeVisible();
  });

  it("place le bandeau sous l’adresse avec ?bandeau=adresse", async () => {
    show("/?bandeau=adresse");
    await flush();
    const leCha = slide(1, "Le Chā");
    expect(leCha.querySelector(".pola-photo > .bandeau")).toBeNull();
    expect(leCha.querySelector(".pola-head .bandeau")).not.toBeNull();
    expect(document.getElementById("le-cha")).toHaveAttribute("data-bandeau", "adresse");
  });

  it("ouvre directement le verso du lien partagé et propose l’app à Android", async () => {
    vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue("Android");
    render(<MemoryRouter><LeChaReview reader /></MemoryRouter>);
    await flush();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("L’avis sur Le Chā");
    const leCha = document.getElementById("le-cha") as HTMLElement;
    expect(within(verso(leCha)).getByText(/déco manga qui a de la personnalité/)).toBeVisible();
    expect(within(verso(leCha)).getByRole("link", { name: /Donne ton avis dans SPAWT/ }).getAttribute("href")).toContain("intent://spawt.online/ouvrir/avis/le-cha-alexandre");
  });
});

describe("La scène des trouvailles, sur ordinateur", () => {
  const wide = () => vi.stubGlobal("matchMedia", vi.fn((query: string) => ({ matches: query.includes("min-width"), media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
  it("met une trouvaille en vedette et les deux autres en pile « À suivre »", async () => {
    wide();
    show();
    await flush();
    expect(document.getElementById("le-cha")).toHaveClass("lecha--scene");
    expect(screen.getByRole("group", { name: "1 sur 3 : Le Chā" })).toBeVisible();
    const deck = screen.getByRole("list", { name: "Les autres trouvailles" });
    expect(within(deck).getByRole("button", { name: "Voir Kaiten, Sushi & more" })).toBeEnabled();
    expect(within(deck).getByRole("button", { name: "Voir DipnDip, Desserts au chocolat" })).toBeEnabled();
  });

  it("change de lieu depuis la pile ou les flèches", async () => {
    wide();
    vi.stubGlobal("matchMedia", vi.fn((query: string) => ({ matches: true, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
    show();
    await flush();
    fireEvent.click(screen.getByRole("button", { name: "Voir DipnDip, Desserts au chocolat" }));
    expect(screen.getByRole("group", { name: "3 sur 3 : DipnDip" })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("DipnDip, trouvaille 3 sur 3");
    fireEvent.click(screen.getByRole("button", { name: "Trouvaille précédente" }));
    expect(screen.getByRole("group", { name: "2 sur 3 : Kaiten" })).toBeVisible();
  });
});

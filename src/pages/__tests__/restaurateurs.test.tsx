// Page /restaurateurs et groupe « Accès » du pied de page.
//
// Deux familles de vérifications, comme pour la landing :
//  1. le chemin promis existe : un bouton principal vers la connexion SPAWT
//     Pro, un moyen de contact, les trois accès du pied de page ;
//  2. des verrous sur ce que la page ne doit PAS dire : ni tarif, ni chiffre,
//     ni promesse au-delà de ce que SPAWT Pro annonce lui-même. SPAWT Pro se
//     présente comme une démonstration : la page doit continuer à le dire.
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router";
import Restaurateurs from "../Restaurateurs";
import Layout from "../../components/Layout";
import { ADMIN_URL, CONTACT_EMAIL, PRO_URL, RESTAURATEURS_PATH } from "../../lib/config";
import { pageMeta, publicPages } from "../../lib/seo";

function renderPage() {
  return render(<MemoryRouter initialEntries={[RESTAURATEURS_PATH]}><Restaurateurs /></MemoryRouter>);
}

describe("Page restaurateurs — contenu", () => {
  it("reprend la promesse de SPAWT Pro et mène à la connexion par le bouton principal", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: /les bons moments\s*se cultivent/i })).toBeInTheDocument();
    expect(screen.getByText(/fais vivre ton lieu\. écoute ceux qui le vivent/i)).toBeInTheDocument();
    const connexion = screen.getByRole("link", { name: /se connecter à SPAWT Pro/i });
    expect(connexion).toHaveAttribute("href", PRO_URL);
    expect(connexion).toHaveAttribute("rel", "noreferrer");
  });

  it("décrit les cinq usages que SPAWT Pro annonce", () => {
    renderPage();
    const usages = within(screen.getByRole("region", { name: /écouter, puis\s*faire évoluer/i }));
    expect(usages.getAllByRole("listitem")).toHaveLength(5);
    for (const titre of [/ta fiche et ton menu/i, /les retours des spawters/i, /^les palais$/i, /programmes et promos/i, /ton plan d’amélioration/i]) {
      expect(usages.getByRole("heading", { level: 3, name: titre })).toBeInTheDocument();
    }
  });

  it("dit que l’espace est aujourd’hui une démonstration, sans publication dans l’app", () => {
    renderPage();
    expect(screen.getByText(/aujourd’hui, une démonstration/i)).toBeInTheDocument();
    expect(screen.getByText(/un établissement fictif/i)).toBeInTheDocument();
    expect(screen.getByText(/n’apparaît pas dans l’app/i)).toBeInTheDocument();
  });

  it("montre la fiche telle que les spawters la voient et renvoie vers les écrans de l’app", () => {
    renderPage();
    expect(screen.getByRole("img", { name: /fiche d’un spawt/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /voir les écrans de l’app/i })).toHaveAttribute("href", "/#dans-spawt");
  });

  it("propose la connexion et le contact par email dans le bloc d’accès", () => {
    renderPage();
    const acces = within(screen.getByRole("region", { name: /entrer dans\s*SPAWT Pro/i }));
    expect(acces.getByRole("link", { name: /^se connecter$/i })).toHaveAttribute("href", PRO_URL);
    const email = acces.getByRole("link", { name: CONTACT_EMAIL });
    expect(email.getAttribute("href")?.startsWith("mailto:" + CONTACT_EMAIL + "?subject=")).toBe(true);
    expect(screen.getByRole("link", { name: /écrire à l’équipe/i }).getAttribute("href")).toContain("mailto:" + CONTACT_EMAIL);
  });
});

describe("Page restaurateurs — verrous de non-régression", () => {
  it("n’affiche ni tarif, ni pourcentage, ni chiffre", () => {
    const { container } = renderPage();
    const texte = container.textContent ?? "";
    expect(texte).not.toMatch(/FCFA|F CFA|XOF|€|%/);
    expect(texte).not.toMatch(/\d/);
    expect(texte).not.toMatch(/gratuit|offert|abonnement|tarif/i);
  });

  it("ne pointe vers aucune route interne qui n’existe pas", () => {
    const { container } = renderPage();
    const internes = Array.from(container.querySelectorAll("a[href^='/']")).map((a) => a.getAttribute("href"));
    expect(internes).toEqual(["/#dans-spawt"]);
  });
});

describe("Pied de page — accès", () => {
  it("range les trois accès dans un groupe nommé, avec les bonnes adresses", () => {
    render(<MemoryRouter initialEntries={["/legal/cgu"]}><Routes>
      <Route element={<Layout />}><Route path="*" element={<p>contenu</p>} /></Route>
    </Routes></MemoryRouter>);
    const acces = within(screen.getByRole("navigation", { name: "Accès" }));
    expect(acces.getAllByRole("link")).toHaveLength(3);
    expect(acces.getByRole("link", { name: "Espace restaurateurs" })).toHaveAttribute("href", RESTAURATEURS_PATH);
    const pro = acces.getByRole("link", { name: "Connexion SPAWT Pro" });
    expect(pro).toHaveAttribute("href", "https://pro.spawt.online");
    expect(pro).toHaveAttribute("href", PRO_URL);
    const equipe = acces.getByRole("link", { name: "Espace équipe" });
    expect(equipe).toHaveAttribute("href", "https://admin.spawt.online");
    expect(equipe).toHaveAttribute("href", ADMIN_URL);
    // Le panneau de l'équipe est un accès, pas une page à référencer.
    expect(equipe.getAttribute("rel")).toContain("nofollow");
  });

  it("garde le Quiz Palais dans « L’univers SPAWT »", () => {
    render(<MemoryRouter><Routes><Route element={<Layout />}><Route path="*" element={<p>contenu</p>} /></Route></Routes></MemoryRouter>);
    const univers = within(screen.getByRole("navigation", { name: "L’univers SPAWT" }));
    expect(univers.getByRole("link", { name: "Le Quiz Palais" })).toHaveAttribute("href", "https://quiz.spawt.online");
  });
});

describe("Page restaurateurs — navigation", () => {
  afterEach(() => { vi.restoreAllMocks(); });

  // L'accueil et cette page partagent la même mise en page : sans remise en
  // haut, un clic depuis le pied de page de l'accueil arrive en bas de page.
  it("repart du haut quand on y arrive par un lien, pas à l’ouverture directe", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<MemoryRouter initialEntries={["/"]}><Routes>
      <Route path="/" element={<Link to={RESTAURATEURS_PATH}>vers la page</Link>} />
      <Route path={RESTAURATEURS_PATH} element={<Restaurateurs />} />
    </Routes></MemoryRouter>);
    expect(scrollTo).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("link", { name: "vers la page" }));
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("ne déplace rien à l’ouverture directe de l’adresse", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    renderPage();
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe("Page restaurateurs — référencement", () => {
  it("est une page publique indexable, avec son adresse canonique", () => {
    const meta = pageMeta(RESTAURATEURS_PATH);
    expect(meta.path).toBe("/restaurateurs");
    expect(meta.noindex).toBeUndefined();
    expect(meta.title).toMatch(/SPAWT Pro/);
    expect(pageMeta(RESTAURATEURS_PATH + "/")).toBe(meta);
    expect(publicPages.filter((page) => page.path === RESTAURATEURS_PATH)).toHaveLength(1);
  });
});

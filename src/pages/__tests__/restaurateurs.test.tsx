// Page /restaurateurs et groupe « Accès » du pied de page.
//
// Deux familles de vérifications, comme pour la landing :
//  1. le chemin promis existe : un bouton principal vers la connexion de
//     l'espace restaurateur, un moyen de contact, les trois accès du pied de
//     page ;
//  2. des verrous sur ce que la page ne doit PAS dire : ni tarif, ni chiffre,
//     ni description des fonctions de l'espace restaurateur, que personne n'a
//     encore vérifiées. La page reste générale tant que ce n'est pas fait.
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

  it("dit ce que les spawters trouvent d’un lieu, avec les mots de l’accueil", () => {
    renderPage();
    const lieu = within(screen.getByRole("region", { name: /ton lieu,\s*dans SPAWT/i }));
    expect(lieu.getByText(/l’app pour choisir où manger à Abidjan/i)).toBeInTheDocument();
    expect(lieu.getAllByRole("listitem")).toHaveLength(5);
    for (const titre of [/un repère sur la carte/i, /une fiche pour faire connaissance/i, /le menu, plat par plat/i, /des avis vécus à table/i, /une place dans leurs envies/i]) {
      expect(lieu.getByRole("heading", { level: 3, name: titre })).toBeInTheDocument();
    }
  });

  it("invite à revendiquer sa fiche, montre la fiche de l’app et renvoie vers ses écrans", () => {
    renderPage();
    const fiche = within(screen.getByRole("region", { name: /revendique\s*ta fiche/i }));
    expect(fiche.getByText(/peuvent revendiquer la fiche de leur lieu/i)).toBeInTheDocument();
    expect(fiche.getByText(/sans pression sur les spawters/i)).toBeInTheDocument();
    expect(fiche.getByRole("img", { name: /fiche d’un spawt/i })).toBeInTheDocument();
    expect(fiche.getByRole("link", { name: /voir les écrans de l’app/i })).toHaveAttribute("href", "/#dans-spawt");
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

  // L'espace restaurateur n'a pas été vérifié : la page n'en décrit aucune
  // fonction, et ne reprend pas ses contenus de démonstration.
  it("ne décrit aucune fonction de l’espace restaurateur", () => {
    const { container } = renderPage();
    const texte = container.textContent ?? "";
    expect(texte).not.toMatch(/démonstration|fictif|Le Jardin|programme|promo|plan d’amélioration|statistique|tableau de bord/i);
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
    expect(meta.title).toMatch(/restaurateurs/i);
    expect(meta.description).not.toMatch(/SPAWT Pro/);
    expect(pageMeta(RESTAURATEURS_PATH + "/")).toBe(meta);
    expect(publicPages.filter((page) => page.path === RESTAURATEURS_PATH)).toHaveLength(1);
  });
});

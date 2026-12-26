import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { playStoreLink } from "../../lib/store-links";
import { PublicBrandProvider } from "../../lib/public-brand";
import { BrandHero } from "../proposals/BrandHero";
import { ShowcaseHero } from "../proposals/DirectionC";
import App from "../../App";

beforeEach(() => { vi.stubGlobal("fetch", vi.fn(async () => new Response("", {status: 503}))); });
afterEach(() => { vi.unstubAllGlobals(); });

function renderHero(variant: "warm" | "dark") {
  return render(<MemoryRouter><PublicBrandProvider><BrandHero variant={variant} /></PublicBrandProvider></MemoryRouter>);
}

function expectCurrentVisual(carousel: HTMLElement, name: string) {
  for (const label of ["Moka", "À table", "Le Palais"]) {
    expect(within(carousel).getByRole("button", {name: `Afficher : ${label}`}))
      .toHaveAttribute("aria-pressed", String(label === name));
  }
}

function expectDownloadAvailable() {
  const download = screen.getByRole("link", {name: /Google Play/i});
  expect(download).toBeVisible();
  expect(download).toHaveAttribute("href", playStoreLink());
  expect(download).not.toHaveAttribute("download");
}

describe("BrandHero — découverte sans perdre le téléchargement", () => {
  it("relie les trois repères d’accueil aux bonnes fiches et à la même fiche Google Play", async () => {
    window.history.replaceState({}, "", "/");
    render(<App />);
    const hero = within(await screen.findByRole("region", { name: "Les spawts d’Abidjan" }));
    expect(hero.getByRole("heading", { level: 1, name: /ce soir, on mange où/i })).toBeVisible();
    expect(hero.getByRole("button", { name: "Afficher Villa le Prisé", pressed: true })).toBeVisible();
    expect(hero.getByRole("link", { name: "Voir la fiche de Villa le Prisé" })).toHaveAttribute("href", "/lieu/5fc3912f-d79a-5b6c-b263-2bfbaf2d820e");

    function checkDownloads() {
      const downloads = screen.getAllByRole("link", { name: "Voir sur Google Play" });
      expect(downloads).toHaveLength(2);
      expect(hero.getByRole("link", { name: "Voir sur Google Play" })).toBe(downloads[0]);
      for (const download of downloads) {
        expect(download).toBeVisible();
        expect(download).toHaveAttribute("href", playStoreLink());
        expect(download).not.toHaveAttribute("download");
      }
    }
    await waitFor(checkDownloads);
    for (const [name, title, id] of [
      ["Azito Palmeraie", "Une envie de braisé ?", "846cbab9-1ecf-5ba4-9927-99efa5e5c5ba"],
      ["IN’ Concept Store", "Envie d’un brunch ?", "c5acfd12-01dd-5cd3-9beb-0531d89c3e99"]
    ]) {
      fireEvent.click(hero.getByRole("button", {name: "Afficher " + name}));
      expect(hero.getByRole("button", {name: "Afficher " + name, pressed:true})).toBeVisible();
      expect(hero.getByRole("heading", {level: 1, name: title})).toBeVisible();
      expect(hero.getByRole("link", {name: "Voir la fiche de " + name})).toHaveAttribute("href", "/lieu/" + id);
      checkDownloads();
    }

    const legal = within(screen.getByRole("contentinfo"));
    expect(legal.getByRole("link", { name: "Supprimer mon compte" })).toHaveAttribute("href", "/legal/suppression-compte");
    expect(legal.getByRole("link", { name: "Confidentialité" })).toHaveAttribute("href", "/legal/confidentialite");
    // Google Play en seul choix, partout la même fiche ; pas d'App Store tant que l'app n'y est pas.
    const play = screen.getAllByRole("link", { name: /google play/i });
    expect(play.length).toBeGreaterThanOrEqual(3);
    for (const link of play) expect(link.getAttribute("href")).toMatch(/^https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.upgraders\.spawt&referrer=/);
    expect(screen.queryByRole("link", { name: /app store/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /carte des adresses/i })).not.toBeInTheDocument();
  });
  it("ouvre la nouvelle composition sur la photo et garde la fiche Google Play pendant la navigation", async () => {
    render(<MemoryRouter><PublicBrandProvider><ShowcaseHero /></PublicBrandProvider></MemoryRouter>);
    const carousel = screen.getByRole("region", {name: "L’univers SPAWT"});
    await waitFor(expectDownloadAvailable);
    expectCurrentVisual(carousel, "À table");
    fireEvent.click(within(carousel).getByRole("button", {name: "Visuel suivant"}));
    expectCurrentVisual(carousel, "Moka");
    fireEvent.keyDown(carousel, {key: "ArrowRight"});
    expectCurrentVisual(carousel, "Le Palais");
    expectDownloadAvailable();
    fireEvent.click(within(carousel).getByRole("button", {name: "Visuel suivant"}));
    expectCurrentVisual(carousel, "À table");
    expectDownloadAvailable();
  });
  it.each(["warm", "dark"] as const)("garde Google Play accessible pendant toute la navigation dans la variante %s", async variant => {
    renderHero(variant);
    const carousel = screen.getByRole("region", {name: "L’univers SPAWT"});
    expect(carousel).toHaveAttribute("aria-roledescription", "carrousel");
    await waitFor(expectDownloadAvailable);
    expectCurrentVisual(carousel, "Moka");

    fireEvent.click(within(carousel).getByRole("button", {name: "Visuel précédent"}));
    expectCurrentVisual(carousel, "Le Palais");
    expectDownloadAvailable();

    for (const visual of ["Moka", "À table", "Le Palais", "Moka"]) {
      fireEvent.click(within(carousel).getByRole("button", {name: "Visuel suivant"}));
      expectCurrentVisual(carousel, visual);
      expectDownloadAvailable();
    }

    fireEvent.click(within(carousel).getByRole("button", {name: "Afficher : À table"}));
    expectCurrentVisual(carousel, "À table");
    expectDownloadAvailable();
  });

  it("permet de parcourir les trois visuels au clavier et de revenir au dernier", async () => {
    renderHero("warm");
    const carousel = screen.getByRole("region", {name: "L’univers SPAWT"});
    const selector = within(carousel).getByRole("button", {name: "Afficher : Moka"});
    await waitFor(expectDownloadAvailable);
    selector.focus();
    expect(selector).toHaveFocus();

    for (const [key, visual] of [
      ["ArrowRight", "À table"],
      ["ArrowRight", "Le Palais"],
      ["ArrowRight", "Moka"],
      ["ArrowLeft", "Le Palais"],
    ]) {
      fireEvent.keyDown(selector, {key});
      expectCurrentVisual(carousel, visual);
      expectDownloadAvailable();
    }
  });
});

import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { InsideSpawt } from "../components/InsideSpawt";
import { CityStory, PalaisStory } from "../components/AccueilStory";

it("relie chaque geste de l’app à son aperçu et à son explication", () => {
  render(<InsideSpawt />);
  const choices = within(screen.getByRole("group", { name: "Parcourir les écrans de SPAWT" }));
  for (const [action, description] of [
    ["Accueil", /accueil de SPAWT/i], ["Carte", /carte des adresses/i], ["Fiche", /fiche d’un spawt/i],
    ["Avis", /avis d’Alexandre/i], ["Menu", /menu de Le Chā/i],
    ["Sélections", /mode Sélections/i], ["Envies", /mes envies/i],
  ] as const) {
    const button = choices.getByRole("button", { name: action });
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("img", { name: description })).toBeVisible();
    expect(choices.getAllByRole("button", { pressed: true })).toHaveLength(1);
  }
});

it("montre les sept écrans de l’app, les plus récents, à leur taille réelle", () => {
  render(<InsideSpawt />);
  const choices = within(screen.getByRole("group", { name: "Parcourir les écrans de SPAWT" }));
  const fichiers = choices.getAllByRole("button").map((button) => {
    fireEvent.click(button);
    const image = document.querySelector<HTMLImageElement>("#apercu-app .inside-phone img")!;
    expect(image).toHaveAttribute("width", "786");
    expect(image).toHaveAttribute("height", "1747");
    return image.getAttribute("src");
  });
  expect(fichiers).toEqual(["accueil-0712", "carte-59", "fiche-0612", "avis-0612", "menu-0612", "selection-59", "envies-59"].map((nom) => `/brand/accueil/app-${nom}.webp`));
});

// Le 26/11/2026, la section ne menait nulle part. Le 30/11/2026, Alexandre
// demande qu'elle renvoie au Quiz Palais : c'est son seul lien.
it("présente la promesse et les portraits du Palais, avec le Quiz Palais pour seule sortie", () => {
  render(<><CityStory /><PalaisStory /></>);
  expect(screen.getByText(/l’app gratuite pour choisir où manger/i)).toBeVisible();
  const palais = within(screen.getByRole("region", { name: /À chacun son Palais/i }));
  expect(palais.getByText("Pisteur de Rue")).toBeVisible();
  expect(palais.getByText("Gardien du Maquis")).toBeVisible();
  expect(palais.getAllByRole("link").map((lien) => lien.getAttribute("href"))).toEqual(["https://quiz.spawt.online"]);
});

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import pinned from "../../scripts/android-release.json";
import App from "../App";
import { PLAYSTORE_URL, DOWNLOAD_HELP } from "../lib/config";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
  vi.stubGlobal("scrollTo", vi.fn());
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

function expectDirect() {
  const link = screen.getByRole("link", { name: "Télécharger l’APK" });
  expect(link).toBeVisible();
  expect(link).toHaveAttribute("download", pinned.fileName);
  expect(link).toHaveAttribute("href", "/downloads/" + pinned.fileName);
  expect(link.closest("details,dialog,form")).toBeNull();
  expect(document.querySelectorAll("a[download]")).toHaveLength(1);
  expect(document.body).toHaveTextContent(pinned.version + " · build " + pinned.build);
  expect(document.body).toHaveTextContent("Ne désinstalle pas SPAWT");
  expect(document.body).toHaveTextContent("Ne désactive jamais Play Protect");
  expect(document.querySelector("a[href*='github.com']")).toBeNull();
  expect(vi.mocked(fetch).mock.calls.some(([url]) => /downloads|latest.json|pilot-delivery/.test(String(url)))).toBe(false);
}

it.each(["/", "/beta", "/statut", "/restaurateurs", "/legal/cgv", "/ouvrir/avis/le-cha-alexandre", "/reprendre/incomplet"])("limite les liens d’installation à Google Play sur %s", path => {
  window.history.replaceState({}, "", path);
  render(<App />);
  expect(document.querySelector("a[download],a[href*='.apk'],a[href*='github.com']")).toBeNull();
  expect(document.body).not.toHaveTextContent(/\bAPK\b/);
  const play = screen.getAllByRole("link", { name: /Google Play/ });
  for (const link of play) {
    const url = new URL((link as HTMLAnchorElement).href);
    url.searchParams.delete("referrer");
    expect(url.href).toBe("https://play.google.com/store/apps/details?id=com.upgraders.spawt");
  }
  expect(within(screen.getByRole("navigation", { name: "Explorer" })).getByRole("link", {name: "Problème de téléchargement ?"})).toHaveAttribute("href", DOWNLOAD_HELP);
});

it("passe de l’accueil à l’aide puis revient à l’accueil sans lancer de téléchargement", () => {
  window.history.replaceState({}, "", "/");
  render(<App />);
  const hero = within(screen.getByRole("region", { name: "Les spawts d’Abidjan" }));
  fireEvent.click(hero.getByRole("link", { name: "Problème de téléchargement ?" }));
  expect(window.location.pathname).toBe(DOWNLOAD_HELP);
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  expectDirect();
  fireEvent.click(within(screen.getByRole("article")).getByRole("link", { name: /Accueil/ }));
  expect(window.location.pathname).toBe("/");
  expect(document.querySelector("a[download]")).toBeNull();
});

it.each(["Android", "iPhone", "Desktop"])("accès direct sans réponse des services et sans condition sur %s", device => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(device);
  window.history.replaceState({}, "", DOWNLOAD_HELP + "?next=https://example.org");
  render(<App />);
  expect(screen.getByRole("link", {name: "Voir sur Google Play"})).toHaveAttribute("href", PLAYSTORE_URL);
  expectDirect();
});

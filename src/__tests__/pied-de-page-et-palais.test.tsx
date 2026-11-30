import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import Layout from "../components/Layout";
import { PalaisStory } from "../components/AccueilStory";

afterEach(() => { vi.restoreAllMocks(); });

function renderSite(initial: string) {
  return render(<MemoryRouter initialEntries={[initial]}><Routes>
    <Route element={<Layout />}>
      <Route path="/legal/cgu" element={<h1>Conditions</h1>} />
      <Route path="/legal/confidentialite" element={<h1>Confidentialité</h1>} />
    </Route>
  </Routes></MemoryRouter>);
}

describe("Pied de page — navigation", () => {
  // Avant : la page suivante s'ouvrait au même niveau de défilement, on
  // retombait sur un pied de page et le lien semblait ne rien faire.
  it("ouvre la page choisie en haut", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    renderSite("/legal/cgu");
    expect(scrollTo).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("link", { name: "Confidentialité" }));
    expect(screen.getByRole("heading", { level: 1, name: "Confidentialité" })).toBeInTheDocument();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("remonte aussi quand on clique la page déjà ouverte", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    renderSite("/legal/cgu");
    fireEvent.click(screen.getByRole("link", { name: "Conditions d’utilisation" }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });
});

describe("Section Palais", () => {
  it("mène au Quiz Palais", () => {
    render(<PalaisStory />);
    const quiz = screen.getByRole("link", { name: /quiz du Palais/ });
    expect(quiz).toHaveAttribute("href", "https://quiz.spawt.online");
    expect(quiz).toHaveAttribute("target", "_blank");
  });
});

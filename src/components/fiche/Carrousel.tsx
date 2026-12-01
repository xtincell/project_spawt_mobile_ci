import { useEffect, useRef, useState, type ReactNode } from "react";
import { Picto } from "./Picto";

const calm = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Position d'un carrousel à défilement horizontal : élément visible, nombre, flèches. */
export function useCarrousel(count: number) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const update = () => {
      const first = element.children[0] as HTMLElement | undefined;
      if (!first) return;
      const step = first.getBoundingClientRect().width + parseFloat(getComputedStyle(element).columnGap || "0");
      if (!step) return;
      const atEnd = element.scrollLeft + element.clientWidth >= element.scrollWidth - 2;
      setIndex(atEnd ? count - 1 : Math.min(count - 1, Math.max(0, Math.round(element.scrollLeft / step))));
    };
    element.addEventListener("scroll", update, { passive: true });
    return () => element.removeEventListener("scroll", update);
  }, [count]);
  function go(target: number) {
    const element = track.current;
    const slide = element?.children[Math.max(0, Math.min(count - 1, target))] as HTMLElement | undefined;
    if (!element || !slide) return;
    // Le rail est en position relative : offsetLeft se mesure depuis son bord.
    const origin = (element.children[0] as HTMLElement).offsetLeft;
    if (typeof element.scrollTo === "function") element.scrollTo({ left: slide.offsetLeft - origin, behavior: calm() ? "auto" : "smooth" });
    setIndex(Math.max(0, Math.min(count - 1, target)));
  }
  return { track, index, go };
}

/** Commandes communes à tous les carrousels de la fiche : « 1 / 3 ‹ › ». */
export function CarrouselNav({ index, count, go, label, className = "" }: { index: number; count: number; go: (i: number) => void; label: string; className?: string }) {
  if (count < 2) return null;
  return <div className={"fiche-carrousel-nav " + className}>
    <span className="fiche-compteur" aria-live="polite" aria-label={`${label} ${index + 1} sur ${count}`}>{index + 1} / {count}</span>
    <button type="button" className="fiche-fleche" onClick={() => go(index - 1)} disabled={index === 0} aria-label={label + " précédent"}><Picto name="prev" /></button>
    <button type="button" className="fiche-fleche" onClick={() => go(index + 1)} disabled={index === count - 1} aria-label={label + " suivant"}><Picto name="next" /></button>
  </div>;
}

/** Un rail horizontal : la carte suivante dépasse toujours de 24 px pour inviter à glisser. */
export function Rail({ children, label, className = "", trackRef }: { children: ReactNode; label: string; className?: string; trackRef: React.RefObject<HTMLDivElement> }) {
  return <div ref={trackRef} className={"fiche-rail " + className} role="group" aria-roledescription="carrousel" aria-label={label} tabIndex={0}>{children}</div>;
}

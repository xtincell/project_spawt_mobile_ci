import { useEffect, useRef, useState } from "react";

function webgl() {
  try {
    if (typeof WebGL2RenderingContext !== "function") return false;
    const context = document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!context;
  } catch { return false; }
}

/** Plan fixe autour du lieu. Le moteur de carte n'est chargé que lorsque le plan approche de l'écran.
 *  Sans WebGL, aucun cadre vide : le bloc garde seulement l'adresse et l'itinéraire. */
export function MiniCarte({ lat, lng, name }: { lat: number; lng: number; name: string }) {
  const [possible] = useState(webgl);
  const [failed, setFailed] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = frame.current;
    if (!possible || !element) return;
    let cancelled = false;
    let remove = () => {};
    const start = async () => {
      try {
        const engine = await import("../../lib/interactive-map");
        if (cancelled) return;
        const map = new engine.Map({
          container: element, style: "https://tiles.openfreemap.org/styles/positron", center: [lng, lat], zoom: 15,
          interactive: false, attributionControl: false,
        });
        // Le crédit du plan est écrit sous le plan (rien ne recouvre la carte) ; `data-pret` signale le plan dessiné.
        map.once("idle", () => { element.dataset.pret = "oui"; });
        const pin = document.createElement("span");
        pin.className = "fiche-carte-repere";
        new engine.Marker({ element: pin, anchor: "bottom" }).setLngLat([lng, lat]).addTo(map);
        map.on("error", () => { if (!cancelled) setFailed(true); });
        remove = () => map.remove();
      } catch { if (!cancelled) setFailed(true); }
    };
    if (typeof IntersectionObserver !== "function") { void start(); return () => { cancelled = true; remove(); }; }
    const watch = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { watch.disconnect(); void start(); }
    }, { rootMargin: "300px" });
    watch.observe(element);
    return () => { cancelled = true; watch.disconnect(); remove(); };
  }, [possible, lat, lng]);
  if (!possible) return null;
  return <figure className="fiche-carte-cadre">
    <div className={"fiche-carte" + (failed ? " fiche-carte--repli" : "")} role="img" aria-label={`Plan autour de ${name}`}>
      <div ref={frame} className="fiche-carte__fond" />
      {failed && <p className="fiche-carte__repli">Le plan ne s’affiche pas pour l’instant. L’itinéraire reste disponible.</p>}
    </div>
    <figcaption className="fiche-carte__credit">Plan © OpenFreeMap, © OpenMapTiles, données © contributeurs OpenStreetMap</figcaption>
  </figure>;
}

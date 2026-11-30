import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useParams } from "react-router";
import ApkDownload from "./ApkDownload";
import TrouvailleCard, { PhotoCredit, type BandeauPlace, type PlaceFacts, type Side, type Visitor } from "./TrouvailleCard";
import SpawterReviewSticker from "./SpawterReviewSticker";
import { communityPlaces, type CommunityPlace } from "../lib/community-places";
import { loadPlaceFacts, type Point } from "../lib/trouvailles";
import "../styles/le-cha-review.css";

const media = "/brand/editorial/";
const leChaRoute = "/ouvrir/avis/le-cha-alexandre";
/** L’inclinaison de l’autocollant et celle du cadre de la grande photo, différentes d’un lieu à l’autre. */
const tilts: Record<string, number> = { "le-cha": -4, kaiten: 3, dipndip: -2.5 };
const frameTilts: Record<string, number> = { "le-cha": -1.6, kaiten: 1.4, dipndip: -1 };
const isAndroid = () => typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);
const calmMotion = () => !window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function reviewLink(place: CommunityPlace) {
  const localReader = place.slug === "le-cha" ? leChaRoute : "/trouvailles/" + place.slug;
  if (!isAndroid()) return localReader;
  const fallback = encodeURIComponent("https://spawt.online" + localReader + "#installer");
  const intent = place.slug === "le-cha" ? "spawt.online" + leChaRoute + "#Intent;scheme=https" : "place/" + place.id + (place.slug === "dipndip" ? "" : "/reviews") + "#Intent;scheme=spawt";
  return "intent://" + intent + ";package=com.upgraders.spawt;S.browser_fallback_url=" + fallback + ";end";
}

/** Horaires et niveau de prix lus dans la base ; la carte reste complète si la base ne répond pas. */
function usePlaceFacts(placeId: string) {
  const [facts, setFacts] = useState<PlaceFacts | null>(null);
  useEffect(() => {
    const control = new AbortController();
    loadPlaceFacts(placeId, control.signal).then(setFacts, () => undefined);
    return () => control.abort();
  }, [placeId]);
  return facts;
}

/** La position du visiteur, une seule fois pour toute la section. Elle n’est demandée que quand il touche la case
    « Trajet », sauf s’il l’a déjà autorisée sur le site : le trajet s’affiche alors sans rien lui demander. */
function useVisitor(): Visitor {
  const [state, setState] = useState<Visitor["state"]>("idle");
  const [point, setPoint] = useState<Point | null>(null);
  const ask = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) { setState("refused"); return; }
    setState("asking");
    navigator.geolocation.getCurrentPosition(
      position => { setPoint({ lat: position.coords.latitude, lng: position.coords.longitude }); setState("known"); },
      () => setState("refused"), { maximumAge: 600000, timeout: 15000 });
  }, []);
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.permissions?.query) return;
    let alive = true;
    navigator.permissions.query({ name: "geolocation" as PermissionName }).then(status => {
      if (!alive) return;
      if (status.state === "granted") ask();
      else if (status.state === "denied") setState("refused");
    }, () => undefined);
    return () => { alive = false; };
  }, [ask]);
  return { state, point, ask };
}

/** Les deux places du bandeau, à comparer : `?bandeau=adresse` le met sous l’adresse ; sinon il est sur la photo. */
function useBandeau(): BandeauPlace {
  return new URLSearchParams(useLocation().search).get("bandeau") === "adresse" ? "adresse" : "photo";
}

/** Une trouvaille : sur ordinateur, la grande photo dans son cadre (avec l’autocollant d’avis) à côté de la carte ;
    sur téléphone, la carte seule, qui porte elle-même la photo du plat et l’autocollant.
    Le cadre a la même taille pour tous les lieux, quel que soit le format de la photo. */
function PlacePanel({ place, reader, bandeau, visitor }: { place: CommunityPlace; reader: boolean; bandeau: BandeauPlace; visitor: Visitor }) {
  const [side, setSide] = useState<Side>(reader ? "verso" : "recto");
  const facts = usePlaceFacts(place.id);
  const reviews = place.reviews;
  const firstReal = reviews.find(review => review.source.kind !== "external" && review.source.kind !== "example") ?? null;
  const card = useRef<HTMLDivElement>(null);
  const giveHref = isAndroid() ? reviewLink(place) : reader ? "#installer" : "#telecharger";
  const ficheHref = "/carte?lieu=" + place.id;
  function showReviews() {
    setSide("verso");
    const box = card.current?.getBoundingClientRect();
    if (box && (box.top < 0 || box.bottom > window.innerHeight))
      card.current?.scrollIntoView({ behavior: calmMotion() ? "auto" : "smooth", block: "nearest" });
  }
  // Sans vrai avis, pas d’autocollant : la carte dit déjà « Donne le 1er avis » (un seul message par manque).
  const sticker = firstReal ? <SpawterReviewSticker review={firstReal} placeName={place.name} tilt={tilts[place.slug] ?? -3} onOpen={showReviews} inviteHref={giveHref} /> : null;
  return <div className="lecha-layout" data-place={place.slug}>
    <figure className="lecha-experience" style={{ "--cadre-tilt": (frameTilts[place.slug] ?? -1) + "deg" } as CSSProperties}>
      <div className="lecha-photo-frame">
        <div className="lecha-photo-box">
          <img className="lecha-photo" src={media + place.meal.src} width={place.meal.width} height={place.meal.height}
            srcSet={place.slug === "le-cha" ? media + "lecha-table-480.webp 480w, " + media + place.meal.src + " 960w" : undefined}
            sizes="(max-width: 760px) 1px, 480px" loading={reader ? "eager" : "lazy"} decoding="async" alt={place.meal.alt} />
          {sticker}
        </div>
        <span className="lecha-legende" aria-hidden="true">{place.meal.caption ?? ("À table chez " + place.name)}</span>
      </div>
      <figcaption><span>{place.meal.caption ?? ("À table chez " + place.name)}</span> <PhotoCredit photo={place.meal} />
        {place.meal.venueSource && <a className="lecha-local-dessert" href={place.meal.venueSource} target="_blank" rel="noreferrer">Voir les crêpes de DipnDip à Abidjan</a>}
      </figcaption>
    </figure>
    <div className="lecha-card-wrap" ref={card}>
      <TrouvailleCard place={place} reviews={reviews} facts={facts} side={side} onSide={setSide}
        giveHref={giveHref} ficheHref={ficheHref} bandeau={bandeau} visitor={visitor} />
      {reader && <div id="installer" className="lecha-install"><ApkDownload className="accueil-lien" /></div>}
    </div>
  </div>;
}

const chevron = (d: string) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

/** Les trouvailles de l’accueil : un carrousel natif (défilement avec accroche), un lieu à la fois, le bout du suivant
    visible au bord, et les mêmes commandes « 1 / 3 ‹ › » que les carrousels de l’app. On change de lieu au doigt,
    aux flèches ou au clavier ; toucher le bout d’un lieu voisin l’amène au centre. */
function TrouvaillesCarousel() {
  const rail = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const total = communityPlaces.length;
  const bandeau = useBandeau();
  const visitor = useVisitor();
  // Même hauteur de légende sur les trois cartes : la plus longue donne la mesure, la photo garde le même format.
  useEffect(() => {
    const element = rail.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const grids = Array.from(element.querySelectorAll<HTMLElement>(".pola-head-grid"));
    const measure = () => element.style.setProperty("--pola-head-h", Math.max(0, ...grids.map(grid => grid.offsetHeight)) + "px");
    const observer = new ResizeObserver(measure);
    grids.forEach(grid => observer.observe(grid));
    measure();
    return () => observer.disconnect();
  }, [bandeau]);
  useEffect(() => {
    const element = rail.current;
    if (!element) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const start = element.getBoundingClientRect().left + parseFloat(getComputedStyle(element).paddingLeft || "0");
        let best = 0, distance = Infinity;
        Array.from(element.children).forEach((slide, position) => {
          const gap = Math.abs(slide.getBoundingClientRect().left - start);
          if (gap < distance) { distance = gap; best = position; }
        });
        setIndex(best);
      });
    };
    element.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => { cancelAnimationFrame(frame); element.removeEventListener("scroll", measure); window.removeEventListener("resize", measure); };
  }, []);
  useEffect(() => {
    Array.from(rail.current?.children ?? []).forEach((slide, position) => {
      const inner = slide.firstElementChild as HTMLElement | null;
      if (inner) inner.inert = position !== index;
    });
  }, [index]);
  function go(position: number) {
    const slide = rail.current?.children[Math.max(0, Math.min(total - 1, position))] as HTMLElement | undefined;
    slide?.scrollIntoView?.({ behavior: calmMotion() ? "auto" : "smooth", inline: "start", block: "nearest" });
  }
  const current = communityPlaces[index];
  return <section id="le-cha" className="lecha lecha--carrousel" data-cadre="tirage" data-bandeau={bandeau} aria-labelledby="lecha-heading">
    <div className="lecha-section-head">
      <h2 id="lecha-heading">Les trouvailles de la Bande<b>.</b></h2>
      <div className="lecha-nav" role="group" aria-label="Changer de trouvaille">
        <span className="lecha-count" aria-hidden="true"><b>{index + 1}</b> / {total}</span>
        <button type="button" className="lecha-arrow" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Trouvaille précédente">
          {chevron("M14.5 6.5L9 12l5.5 5.5")}
        </button>
        <button type="button" className="lecha-arrow" onClick={() => go(index + 1)} disabled={index === total - 1} aria-label="Trouvaille suivante">
          {chevron("M9.5 6.5L15 12l-5.5 5.5")}
        </button>
      </div>
    </div>
    <p className="lecha-status" role="status">{current.name}, trouvaille {index + 1} sur {total}</p>
    <div className="lecha-rail" ref={rail} aria-roledescription="carrousel" aria-label="Les trouvailles de la Bande">
      {communityPlaces.map((place, position) =>
        <div key={place.id} className="lecha-slide" data-actif={position === index || undefined}
          role="group" aria-roledescription="trouvaille" aria-label={`${position + 1} sur ${total} : ${place.name}`}
          onClick={position === index ? undefined : () => go(position)}>
          <div className="lecha-slide-inner"><PlacePanel place={place} reader={false} bandeau={bandeau} visitor={visitor} /></div>
        </div>)}
    </div>
  </section>;
}

export function LeChaReview({ reader = false }: { reader?: boolean }) {
  const { slug } = useParams();
  const bandeau = useBandeau();
  const visitor = useVisitor();
  if (!reader) return <TrouvaillesCarousel />;
  const recognized = communityPlaces.find(p => p.slug === slug);
  if (slug && !recognized) return <section className="lecha"><h1>Adresse introuvable</h1><Link to="/#le-cha">Retrouver les trouvailles</Link></section>;
  const current = recognized ?? communityPlaces[0];
  return <section id="le-cha" className="lecha lecha--lecteur" data-cadre="tirage" aria-labelledby="lecha-heading">
    <div className="lecha-section-head">
      <h1 id="lecha-heading">L’avis sur {current.name}<b>.</b></h1>
    </div>
    <PlacePanel place={current} reader bandeau={bandeau} visitor={visitor} />
  </section>;
}

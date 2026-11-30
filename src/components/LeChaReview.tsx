import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useParams } from "react-router";
import ApkDownload from "./ApkDownload";
import TrouvailleCard, { PhotoCredit, type PlaceFacts, type Side } from "./TrouvailleCard";
import SpawterReviewSticker from "./SpawterReviewSticker";
import { communityPlaces, type CommunityPlace, type Review } from "../lib/community-places";
import { loadPlaceFacts, loadPublicReviews, mergeReviews } from "../lib/trouvailles";
import "../styles/le-cha-review.css";

const media = "/brand/editorial/";
const icons = "/brand/accueil/";
const leChaRoute = "/ouvrir/avis/le-cha-alexandre";
const tilts: Record<string, number> = { "le-cha": -4, kaiten: 3, dipndip: -2.5 };
const isAndroid = () => typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);

function reviewLink(place: CommunityPlace) {
  const localReader = place.slug === "le-cha" ? leChaRoute : "/trouvailles/" + place.slug;
  if (!isAndroid()) return localReader;
  const fallback = encodeURIComponent("https://spawt.online" + localReader + "#installer");
  const intent = place.slug === "le-cha" ? "spawt.online" + leChaRoute + "#Intent;scheme=https" : "place/" + place.id + (place.slug === "dipndip" ? "" : "/reviews") + "#Intent;scheme=spawt";
  return "intent://" + intent + ";package=com.upgraders.spawt;S.browser_fallback_url=" + fallback + ";end";
}

/** Horaires, prix et avis publics lus dans la base ; la carte reste complète si la base ne répond pas. */
function useLiveData(placeId: string) {
  const [facts, setFacts] = useState<PlaceFacts | null>(null);
  const [live, setLive] = useState<Review[] | null>(null);
  useEffect(() => {
    const control = new AbortController();
    loadPlaceFacts(placeId, control.signal).then(setFacts, () => undefined);
    loadPublicReviews(placeId, control.signal).then(setLive, () => undefined);
    return () => control.abort();
  }, [placeId]);
  return { facts, live };
}

/** Avis d’exemple pour juger la pile pleine : en développement seulement, avec `?exemples` dans l’adresse.
    `import.meta.env.DEV` vaut `false` au build : le module d’exemples n’entre pas dans le site publié. */
function useDevExamples(slug: string) {
  const [examples, setExamples] = useState<Review[]>([]);
  useEffect(() => {
    if (import.meta.env.DEV) {
      if (!new URLSearchParams(window.location.search).has("exemples")) return;
      let alive = true;
      void import("../lib/review-examples").then(module => { if (alive) setExamples(module.reviewExamples[slug] ?? []); });
      return () => { alive = false; };
    }
  }, [slug]);
  return examples;
}

function PlacePanel({ place, reader, entering, leaving, onLeft }: { place: CommunityPlace; reader: boolean; entering: boolean; leaving: boolean; onLeft: () => void }) {
  const [side, setSide] = useState<Side>(reader ? "verso" : "recto");
  const { facts, live } = useLiveData(place.id);
  const examples = useDevExamples(place.slug);
  const reviews = mergeReviews(place, live, examples);
  const firstReal = reviews.find(review => review.source.kind === "spawt" || review.source.kind === "testimony") ?? null;
  const card = useRef<HTMLDivElement>(null);
  const android = isAndroid();
  const giveHref = android ? reviewLink(place) : reader ? "#installer" : "#telecharger";
  const shape = place.meal.height >= place.meal.width ? "portrait" : place.meal.height / place.meal.width < .6 ? "wide" : "landscape";
  function showReviews() {
    setSide("verso");
    const box = card.current?.getBoundingClientRect();
    if (box && (box.top < 0 || box.bottom > window.innerHeight)) {
      const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      card.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "nearest" });
    }
  }
  return <div className="lecha-layout" data-place={place.slug} data-entree={entering || undefined} data-sortie={leaving || undefined}
    onAnimationEnd={event => { if (leaving && event.animationName === "lecha-sortie-carte") onLeft(); }}>
    <figure className="lecha-experience" data-shape={shape}>
      <div className="lecha-photo-frame">
        <img className="lecha-photo" src={media + place.meal.src} width={place.meal.width} height={place.meal.height}
          srcSet={place.slug === "le-cha" ? media + "lecha-table-480.webp 480w, " + media + place.meal.src + " 960w" : undefined}
          sizes="(max-width: 760px) 100vw, (max-width: 1250px) 52vw, 620px"
          loading={reader ? "eager" : "lazy"} decoding="async" alt={place.meal.alt} />
        <SpawterReviewSticker review={firstReal} placeName={place.name} tilt={tilts[place.slug] ?? -3} onOpen={showReviews} inviteHref={giveHref} />
      </div>
      <figcaption><span>{place.meal.caption ?? ("À table chez " + place.name)}</span> <PhotoCredit photo={place.meal} />
        {place.meal.venueSource && <a className="lecha-local-dessert" href={place.meal.venueSource} target="_blank" rel="noreferrer">Voir les crêpes de DipnDip à Abidjan</a>}
      </figcaption>
    </figure>
    <div className="lecha-card-wrap" ref={card}>
      <TrouvailleCard place={place} reviews={reviews} facts={facts} side={side} onSide={setSide} reader={reader}
        appHref={reviewLink(place)} showApp={!reader || android} giveHref={giveHref} />
      {reader && <div id="installer" className="lecha-install"><ApkDownload className="accueil-lien" /></div>}
    </div>
    {reader && <Link className="accueil-lien lecha-map-link" to={"/carte?lieu=" + place.id}>
      Voir la fiche sur la carte <img className="accueil-nav-icon" src={icons + "suivant.png"} alt="" />
    </Link>}
  </div>;
}

export function LeChaReview({ reader = false }: { reader?: boolean }) {
  const { slug } = useParams();
  const [selected, setSelected] = useState(0);
  const [moved, setMoved] = useState<{ sens: 1 | -1 } | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const leaveTimer = useRef<number>();
  useEffect(() => () => window.clearTimeout(leaveTimer.current), []);
  /** Le passage d'un lieu à l'autre se fait en deux temps, comme on change de carte sur une table :
      l'ancien lieu s'efface dans le sens opposé au choix (0,19 s), puis le nouveau entre. Le bouton choisi
      s'allume tout de suite. Mouvement réduit (ou pas de matchMedia, comme dans les tests) : changement immédiat. */
  function choose(index: number) {
    const from = next ?? selected;
    if (index === from) return;
    const sens = index > from ? 1 : -1;
    setMoved({ sens });
    const calm = !window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.clearTimeout(leaveTimer.current);
    if (calm) { setNext(null); setSelected(index); return; }
    setNext(index);
    // La sortie dure 0,21 s ; le minuteur ne sert que si l'animation ne va pas à son terme.
    leaveTimer.current = window.setTimeout(() => arrive(index), 900);
  }
  function arrive(index: number) { window.clearTimeout(leaveTimer.current); setSelected(index); setNext(null); }
  const recognized = communityPlaces.find(p => p.slug === slug);
  const current = reader ? (recognized ?? communityPlaces[0]) : communityPlaces[selected];
  const Heading = reader ? "h1" : "h2";
  if (reader && slug && !recognized) return <section className="lecha"><h1>Adresse introuvable</h1><Link to="/#le-cha">Retrouver les trouvailles</Link></section>;
  return <section id="le-cha" className="lecha" aria-labelledby="lecha-heading" style={{ "--sens": moved?.sens ?? 1 } as CSSProperties}>
    <div className="lecha-section-head">
      <Heading id="lecha-heading">{reader ? "L’avis sur " + current.name : "Les trouvailles de la Bande"}<b>.</b></Heading>
      {!reader && <div className="lecha-choices" role="group" aria-label="Choisir une adresse">
        {communityPlaces.map((place, index) => <button key={place.id} type="button" aria-pressed={index === (next ?? selected)} onClick={() => choose(index)}><img width="36" height="36" src={media + place.front.src} alt="" loading="lazy" /><span>{place.name}</span></button>)}
      </div>}
    </div>
    <PlacePanel key={current.id} place={current} reader={reader} entering={moved !== null} leaving={next !== null}
      onLeft={() => { if (next !== null) arrive(next); }} />
  </section>;
}

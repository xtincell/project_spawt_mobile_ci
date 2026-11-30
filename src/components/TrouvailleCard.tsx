import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import type { CommunityPlace, Review } from "../lib/community-places";
import { bandStats, budgetIcon, budgetLabels, formatScore, openingState, splitLead, trip, type Budget, type loadPlaceFacts, type Point } from "../lib/trouvailles";
import BandeReviews, { Avatar } from "./BandeReviews";

const media = "/brand/editorial/";
export type PlaceFacts = Awaited<ReturnType<typeof loadPlaceFacts>>;
export type Side = "recto" | "verso";
/** Où vit le bandeau pratique : sur la photo, ou sous l’adresse (les deux options à comparer, `?bandeau=adresse`). */
export type BandeauPlace = "photo" | "adresse";
/** La position du visiteur, pour le trajet : demandée seulement quand il touche la case, ou déjà autorisée. */
export type Visitor = { state: "idle" | "asking" | "known" | "refused"; point: Point | null; ask: () => void };

export function PhotoCredit({ photo }: { photo: Pick<CommunityPlace["meal"], "credit" | "source"> }) {
  return photo.source ? <a href={photo.source} target="_blank" rel="noreferrer">{photo.credit}</a> : <span>{photo.credit}</span>;
}

const initial = (name: string) => name.replace(/^(le|la|les|l’)\s+/i, "").charAt(0).toUpperCase();
const icon = (paths: string) => <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: paths }} />;
const icons = {
  walk: '<circle cx="13.5" cy="4.5" r="1.8"/><path d="M10 21l2-6 3 3v3"/><path d="M8.5 12.5l2.5-3.5 3.5 1 2 3"/><path d="M11 9l1 6"/>',
  drive: '<path d="M5 17H3.5v-4.2L5.6 8h12.8l2.1 4.8V17H19"/><path d="M9 17h6"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M4 12.5h16"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  locate: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  up: '<path d="M6.5 14.5L12 9l5.5 5.5"/>',
};

/** La case « trajet » du bandeau. Sans position, elle propose de la calculer (un toucher) ; refusée, elle dit le quartier. */
function RouteCell({ place, visitor }: { place: CommunityPlace; visitor: Visitor }) {
  if (visitor.state === "known" && visitor.point) {
    const route = trip(visitor.point, place.position);
    const how = route.mode === "walk" ? "à pied" : route.mode === "drive" ? "en voiture" : "d’ici";
    return <div className="bandeau-case" aria-label={route.minutes ? `À ${route.minutes} min ${how}, ${route.distance}` : `À ${route.distance} d’ici`}>
      <b>{icon(route.mode === "walk" ? icons.walk : route.mode === "drive" ? icons.drive : icons.pin)}{route.minutes ? route.minutes + " min" : route.distance}</b>
      <small>{route.minutes ? route.distance : "d’ici"}</small>
    </div>;
  }
  if (visitor.state === "refused") return <div className="bandeau-case"><b>{icon(icons.pin)}{place.area}</b><small>quartier</small></div>;
  return <button type="button" className="bandeau-case is-ask" onClick={visitor.ask} disabled={visitor.state === "asking"}
    aria-label={"Calculer le trajet jusqu’à " + place.name + " depuis ma position"}>
    <b>{icon(icons.locate)}Trajet</b><small>{visitor.state === "asking" ? "on te situe…" : "touche ici"}</small>
  </button>;
}

/** Le bandeau pratique : un seul composant, trois cases égales, dans l’ordre « ouvert ? », « budget », « trajet ».
    Une donnée manquante devient une invitation ; horaires et budget inconnus tous les deux : une seule invitation. */
export function Bandeau({ place, facts, visitor }: { place: CommunityPlace; facts: PlaceFacts | null | undefined; visitor: Visitor }) {
  const hours = facts?.hours.length ? facts.hours : place.hours?.week ?? [];
  const state = openingState(hours, new Date());
  const tier = (facts?.tier ?? null) as Budget | null;
  const route = <RouteCell place={place} visitor={visitor} />;
  // Tant que la base n’a pas répondu, une case vide qui attend : jamais « À toi de le dire » pour un lieu qui a ses données.
  if (facts === undefined) return <div className="bandeau" aria-busy="true">
    {state ? <div className="bandeau-case"><b><i className={state.open ? "" : "is-closed"} aria-hidden="true" />{state.main}</b><small>{state.sub}</small></div>
      : <div className="bandeau-case is-wait" aria-hidden="true"><b /><small /></div>}
    <div className="bandeau-case is-wait" aria-hidden="true"><b /><small /></div>{route}
  </div>;
  if (!state && !tier) return <div className="bandeau">
    <div className="bandeau-case is-double is-invite"><b>À toi de le dire</b><small>horaires et budget</small></div>{route}
  </div>;
  return <div className="bandeau">
    {state
      ? <div className="bandeau-case"><b><i className={state.open ? "" : "is-closed"} aria-hidden="true" />{state.main}</b><small>{state.sub}</small></div>
      : <div className="bandeau-case is-invite"><b>À toi de le dire</b><small>horaires</small></div>}
    {tier
      ? <div className="bandeau-case" aria-label={budgetLabels[tier]}><b><img src={budgetIcon(tier)} alt="" /></b><small>{budgetLabels[tier]}</small></div>
      : <div className="bandeau-case is-invite" aria-label="Budget : à toi de le dire"><b><img className="is-ghost" src={budgetIcon(1)} alt="" /></b><small>À toi de le dire</small></div>}
    {route}
  </div>;
}

/** Le recto : un polaroïd. Le macaron et la note à visages sont centrés sur le même axe, le bord bas de la photo.
    Toucher la note fait monter les avis sur la photo, comme des commentaires de story ; toucher un avis retourne la carte dessus.
    Sur ordinateur, la photo est la devanture (le plat est dans la grande photo à côté) ; sur téléphone, le plat. */
function Polaroid({ place, reviews, facts, bandeau, visitor, giveHref, onPick }: {
  place: CommunityPlace; reviews: Review[]; facts: PlaceFacts | null | undefined; bandeau: BandeauPlace; visitor: Visitor; giveHref: string;
  onPick: (index: number) => void;
}) {
  const stats = bandStats(reviews);
  const [open, setOpen] = useState(false);
  const filId = place.slug + "-fil";
  const tilts = [-2, 1.5, -1];
  return <div className="pola">
    <div className={"pola-photo" + (open ? " is-veiled" : "")} data-fit={place.cover.fit}
      onClick={event => { if (open && !(event.target as HTMLElement).closest(".pola-com")) setOpen(false); }}>
      <img className="pola-cover" src={media + place.cover.src} alt={place.cover.alt}
        style={place.cover.focus ? { objectPosition: place.cover.focus } : undefined} loading="lazy" decoding="async" />
      <img className="pola-plat" src={media + place.meal.src} alt={place.meal.alt} loading="lazy" decoding="async" />
      {bandeau === "photo" && <Bandeau place={place} facts={facts} visitor={visitor} />}
      {reviews.length > 0 && <ol className="pola-fil" id={filId} data-open={open || undefined} aria-label={"Les avis sur " + place.name}>
        {reviews.map((review, index) => {
          const { lead } = splitLead(review.text);
          return <li key={review.id}>
            <button type="button" className="pola-com" tabIndex={open ? 0 : -1}
              style={{ "--r": tilts[index % 3] + "deg", "--d": (reviews.length - 1 - index) * 70 + "ms" } as CSSProperties}
              onClick={() => { setOpen(false); onPick(index); }}
              aria-label={`Avis de ${review.author}${review.score === null ? "" : ", " + formatScore(review.score) + " sur 5"} : ${lead} Lire en entier`}>
              <Avatar variant={review.avatar} />
              <span className="pola-com__text" aria-hidden="true">
                <span className="pola-com__who"><b>{review.author}</b><small>{review.stage.replace(/^Côté /, "")}</small>
                  {review.score !== null && <span className="pola-com__score"><span>★</span> {formatScore(review.score)}</span>}</span>
                <span className="pola-com__quote">{lead}</span>
              </span>
            </button>
          </li>;
        })}
      </ol>}
    </div>
    <div className="pola-head"><div className="pola-head-grid">
      <span className="pola-macaron" data-fit={place.logo?.round ? "cover" : "contain"} aria-hidden="true">
        {place.logo ? <img src={media + place.logo.src} alt="" /> : initial(place.name)}
      </span>
      {stats.score !== null
        ? <button type="button" className="pola-pastille" onClick={() => setOpen(value => !value)} aria-expanded={open} aria-controls={filId}
          aria-label={`Note de la Bande ${formatScore(stats.score)} sur 5, ${stats.count} avis : ${open ? "refermer" : "les afficher sur la photo"}`}>
          <span className="pola-visages">{reviews.filter(review => review.source.kind !== "external").slice(0, 3).map(review => <Avatar key={review.id} variant={review.avatar} />)}</span>
          <span className="pola-pastille__note" aria-hidden="true"><b><span>★</span> {formatScore(stats.score)}</b><small>{stats.count} avis</small></span>
          {icon(icons.up)}
        </button>
        : <a className="pola-pastille is-empty" href={giveHref}>Donne le 1er avis</a>}
      <h3>{place.name}</h3>
      <p className="pola-kind">{place.specialty}</p>
      <p className="pola-adresse">{icon(icons.pin)}<span>{place.address}</span></p>
      {bandeau === "adresse" && <Bandeau place={place} facts={facts} visitor={visitor} />}
    </div></div>
  </div>;
}

/** La carte d’une trouvaille : le polaroïd au recto, « L’avis de la Bande » au verso, une vraie rotation 3D,
    et deux actions seulement sous la carte : retourner la carte, ouvrir la fiche du lieu. */
export default function TrouvailleCard({ place, reviews, facts, side, onSide, giveHref, ficheHref, bandeau, visitor }: {
  place: CommunityPlace; reviews: Review[]; facts: PlaceFacts | null | undefined; side: Side; onSide: (side: Side) => void;
  giveHref: string; ficheHref: string; bandeau: BandeauPlace; visitor: Visitor;
}) {
  const back = side === "verso";
  // Le retournement n’est animé qu’après un vrai changement de face : à l’arrivée sur la page, la carte est posée.
  const shownSide = useRef(side);
  const turned = useRef(false);
  if (shownSide.current !== side) { shownSide.current = side; turned.current = true; }
  const front = useRef<HTMLDivElement>(null);
  const reverse = useRef<HTMLDivElement>(null);
  const [focus, setFocus] = useState<{ index: number; key: number } | null>(null);
  useEffect(() => {
    if (front.current) front.current.inert = back;
    if (reverse.current) reverse.current.inert = !back;
  }, [back]);
  const versoId = place.slug + "-avis";
  return <article className="lecha-card" aria-label={"Carte de " + place.name} data-side={side} data-turned={turned.current || undefined}>
    <div className="lecha-flip">
      <div className="lecha-rotor">
        <div className="lecha-plane lecha-recto" ref={front} aria-hidden={back}>
          <Polaroid place={place} reviews={reviews} facts={facts} bandeau={bandeau} visitor={visitor} giveHref={giveHref}
            onPick={index => { setFocus({ index, key: Date.now() }); onSide("verso"); }} />
        </div>
        <section id={versoId} className="lecha-plane lecha-verso" ref={reverse} aria-hidden={!back} aria-labelledby={versoId + "-titre"}>
          <BandeReviews place={place} reviews={reviews} headingId={versoId + "-titre"} giveHref={giveHref} focus={focus}
            credits={<>Photo · <PhotoCredit photo={place.cover} /></>} />
        </section>
      </div>
    </div>
    <div className="lecha-actions">
      <button type="button" className="lecha-turn" onClick={() => onSide(back ? "recto" : "verso")}
        aria-expanded={back} aria-controls={versoId} aria-label={back ? "Voir la photo de " + place.name : "Lire tous les avis sur " + place.name}>
        <span aria-hidden="true">↻</span>{back ? "Voir la photo" : "Tous les avis"}
      </button>
      <Link className="lecha-open" to={ficheHref} aria-label={"Voir la fiche de " + place.name}>
        Voir la fiche <span aria-hidden="true">→</span>
      </Link>
    </div>
  </article>;
}

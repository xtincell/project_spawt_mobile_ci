import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router";
import type { CommunityPlace, Review } from "../lib/community-places";
import { bandStats, formatScore, formatXof, hoursSummary, openingState, type loadPlaceFacts } from "../lib/trouvailles";
import BandeReviews from "./BandeReviews";

const media = "/brand/editorial/";
const icons = "/brand/accueil/";
export type PlaceFacts = Awaited<ReturnType<typeof loadPlaceFacts>>;
export type Side = "recto" | "verso";

export function PhotoCredit({ photo }: { photo: Pick<CommunityPlace["meal"], "credit" | "source"> }) {
  return photo.source ? <a href={photo.source} target="_blank" rel="noreferrer">{photo.credit}</a> : <span>{photo.credit}</span>;
}

const pin = <svg className="pola-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.3-5.9-6.3-11a6.3 6.3 0 0 1 12.6 0c0 5.1-6.3 11-6.3 11z" /><circle cx="12" cy="10" r="2.2" /></svg>;
const clock = <svg className="pola-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.3" /><path d="M12 7.6V12l3 1.9" /></svg>;
const chevron = <svg className="pola-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 14.5L12 9l5.5 5.5" /></svg>;
const initial = (name: string) => name.replace(/^(le|la|les|l’)\s+/i, "").charAt(0).toUpperCase();

/** Le recto : un polaroïd. La photo du lieu, intacte, et dessous la légende ; la légende monte comme un tiroir
    et découvre le reste de la fiche. Aucun avis sur le recto : la photo garde toute la place. */
function Polaroid({ place, reviews, facts }: { place: CommunityPlace; reviews: Review[]; facts: PlaceFacts | null }) {
  const [open, setOpen] = useState(false);
  const rest = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!rest.current) return;
    rest.current.inert = !open;
    if (!open) rest.current.scrollTop = 0;
  }, [open]);
  const stats = bandStats(reviews);
  const state = facts ? openingState(facts.hours, new Date()) : null;
  const summary = facts ? hoursSummary(facts.hours) : null;
  const ticket = facts?.ticket ?? null;
  const restId = place.slug + "-details";
  const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && open) setOpen(false); };
  return <div className="pola" data-open={open || undefined} onKeyDown={onKey}>
    <div className="pola-photo" data-fit={place.cover.fit} onClick={() => setOpen(value => !value)}>
      <img src={media + place.cover.src} alt={place.cover.alt} style={place.cover.focus ? { objectPosition: place.cover.focus } : undefined} loading="lazy" decoding="async" />
      {state && <span className={"pola-chip" + (state.open ? "" : " is-closed")}><i aria-hidden="true" /><b>{state.main}</b> {state.sub}</span>}
      <p className={"pola-price" + (ticket ? "" : " is-soon")}>
        {ticket ? <><small>Ticket moyen</small><b>{formatXof(ticket)}</b><span>XOF</span></> : <><small>Prix</small><b>À venir</b></>}
      </p>
    </div>
    <div className="pola-drawer">
      <div className="pola-head" onClick={() => { if (!open) setOpen(true); }}>
        <span className="pola-grab" aria-hidden="true" />
        <span className="pola-macaron" data-fit={place.logo?.round ? "cover" : "contain"} aria-hidden="true">{place.logo ? <img src={media + place.logo.src} alt="" /> : initial(place.name)}</span>
        <button type="button" className="pola-toggle" aria-expanded={open} aria-controls={restId}
          aria-label={(open ? "Refermer les détails de " : "Voir les détails de ") + place.name}
          onClick={event => { event.stopPropagation(); setOpen(value => !value); }}>{open ? "Refermer" : "Détails"}{chevron}</button>
        <h3>{place.name}</h3>
        {stats.score !== null
          ? <span className="pola-note" aria-label={`Note de la Bande : ${formatScore(stats.score)} sur 5`}><span aria-hidden="true">★</span><b>{formatScore(stats.score)}</b><small>/5</small></span>
          : <span className="pola-note is-empty">À spawter</span>}
        <span className="pola-kind">{place.specialty}</span>
        <span className="pola-count">{stats.count ? stats.count + " avis" : "Donne le 1er avis"}</span>
      </div>
      <div className="pola-rest-wrap">
        <div className="pola-rest" id={restId} ref={rest}>
          <p className="pola-desc">{place.description}</p>
          <ul className="pola-facts">
            <li>{pin}<span>{place.address}</span></li>
            <li>{clock}{summary && state
              ? <span><b className={state.open ? "is-open" : "is-closed"}>{state.main}</b> · {summary}</span>
              : <span className="is-soon"><b>Horaires</b> à venir</span>}</li>
          </ul>
          <p className={"pola-cost" + (ticket ? "" : " is-soon")}>
            {ticket ? <><small>Ticket moyen</small><b>{formatXof(ticket)}</b><span>XOF</span></> : <><small>Repère de prix</small><b>À venir</b></>}
          </p>
          <p className="pola-credit">Photo · <PhotoCredit photo={place.cover} /></p>
          <Link className="pola-cta" to={"/carte?lieu=" + place.id}>Voir la fiche</Link>
        </div>
      </div>
    </div>
  </div>;
}

/** La carte d’une trouvaille : le polaroïd au recto, « L’avis de la Bande » au verso, et une vraie rotation 3D. */
export default function TrouvailleCard({ place, reviews, facts, side, onSide, appHref, showApp, reader, giveHref }: {
  place: CommunityPlace; reviews: Review[]; facts: PlaceFacts | null; side: Side; onSide: (side: Side) => void;
  appHref: string; showApp: boolean; reader: boolean; giveHref: string;
}) {
  const back = side === "verso";
  // Le retournement n'est animé qu'après un vrai changement de face : à l'arrivée sur la page, la carte est posée.
  const shownSide = useRef(side);
  const turned = useRef(false);
  if (shownSide.current !== side) { shownSide.current = side; turned.current = true; }
  const front = useRef<HTMLDivElement>(null);
  const reverse = useRef<HTMLDivElement>(null);
  const turnButton = useRef<HTMLButtonElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (front.current) front.current.inert = back;
    if (reverse.current) reverse.current.inert = !back;
  }, [back]);
  const versoId = place.slug + "-avis";
  return <article className="lecha-card" aria-label={"Carte de " + place.name} data-side={side} data-turned={turned.current || undefined}>
    <div className="lecha-flip"
      onPointerDown={event => { swipe.current = { x: event.clientX, y: event.clientY }; }}
      onPointerCancel={() => { swipe.current = null; }}
      onPointerUp={event => {
        const start = swipe.current; swipe.current = null;
        if (!start || (event.target as HTMLElement).closest("a,button,.bande-pile")) return;
        const dx = Math.abs(event.clientX - start.x);
        if (dx > 65 && dx > 1.5 * Math.abs(event.clientY - start.y)) onSide(back ? "recto" : "verso");
      }}>
      <div className="lecha-rotor">
        <div className="lecha-plane lecha-recto" ref={front} aria-hidden={back}>
          <Polaroid place={place} reviews={reviews} facts={facts} />
        </div>
        <section id={versoId} className="lecha-plane lecha-verso" ref={reverse} aria-hidden={!back} aria-labelledby={versoId + "-titre"}>
          <BandeReviews place={place} reviews={reviews} headingId={versoId + "-titre"} giveHref={giveHref}
            onRecto={() => { onSide("recto"); turnButton.current?.focus({ preventScroll: true }); }}
            credits={<>Photo · <PhotoCredit photo={place.cover} /></>} />
        </section>
      </div>
    </div>
    <div className="lecha-actions">
      <button type="button" ref={turnButton} className="lecha-turn" onClick={() => onSide(back ? "recto" : "verso")}
        aria-expanded={back} aria-controls={versoId} aria-label={back ? "Revoir le lieu " + place.name : "Lire les avis sur " + place.name}>
        <img src={icons + (back ? "retour" : "commenter") + ".png"} alt="" />{back ? "Revoir le lieu" : "Lire les avis"}
      </button>
      {showApp && <a className="lecha-open" href={appHref}>
        {place.slug === "le-cha" ? (reader ? "Ouvrir dans SPAWT" : "Lire l’avis dans SPAWT") : (place.slug === "dipndip" ? "Ouvrir le lieu dans SPAWT" : "Voir les avis dans SPAWT")}
        <img src={icons + "suivant.png"} alt="" width={16} height={16} />
      </a>}
    </div>
  </article>;
}

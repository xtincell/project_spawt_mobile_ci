import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router";
import type { CommunityPlace, Review } from "../lib/community-places";
import { bandStats, formatScore, formatXof, openingState, type loadPlaceFacts } from "../lib/trouvailles";
import BandeReviews from "./BandeReviews";

const media = "/brand/editorial/";
export type PlaceFacts = Awaited<ReturnType<typeof loadPlaceFacts>>;
export type Side = "recto" | "verso";

export function PhotoCredit({ photo }: { photo: Pick<CommunityPlace["meal"], "credit" | "source"> }) {
  return photo.source ? <a href={photo.source} target="_blank" rel="noreferrer">{photo.credit}</a> : <span>{photo.credit}</span>;
}

const initial = (name: string) => name.replace(/^(le|la|les|l’)\s+/i, "").charAt(0).toUpperCase();

/** Le recto : un polaroïd, sans tiroir (le détail du lieu est dans sa fiche).
    Sur ordinateur, la photo est la devanture : le plat est déjà dans la grande photo à côté.
    Sur téléphone, la carte est seule à l’écran : elle prend la photo du plat et l’autocollant d’avis (`overlay`).
    Les deux images sont dans la page ; la feuille de style montre la bonne selon la largeur. */
function Polaroid({ place, reviews, facts, overlay }: { place: CommunityPlace; reviews: Review[]; facts: PlaceFacts | null; overlay: ReactNode }) {
  const stats = bandStats(reviews);
  const state = facts ? openingState(facts.hours, new Date()) : null;
  const ticket = facts?.ticket ?? null;
  return <div className="pola">
    <div className="pola-photo" data-fit={place.cover.fit}>
      <img className="pola-cover" src={media + place.cover.src} alt={place.cover.alt}
        style={place.cover.focus ? { objectPosition: place.cover.focus } : undefined} loading="lazy" decoding="async" />
      <img className="pola-plat" src={media + place.meal.src} alt={place.meal.alt} loading="lazy" decoding="async" />
      {state && <span className={"pola-chip" + (state.open ? "" : " is-closed")}><i aria-hidden="true" /><b>{state.main}</b> <span className="pola-chip-sub">{state.sub}</span></span>}
      {ticket && <p className="pola-price"><small>Ticket moyen</small><b>{formatXof(ticket)}</b><span>XOF</span></p>}
      <div className="pola-overlay">{overlay}</div>
    </div>
    <div className="pola-head">
      <span className="pola-macaron" data-fit={place.logo?.round ? "cover" : "contain"} aria-hidden="true">
        {place.logo ? <img src={media + place.logo.src} alt="" /> : initial(place.name)}
      </span>
      <h3>{place.name}</h3>
      {stats.score !== null
        ? <span className="pola-note" aria-label={`Note de la Bande : ${formatScore(stats.score)} sur 5, ${stats.count} avis`}>
          <span aria-hidden="true">★</span><b>{formatScore(stats.score)}</b><small>/5</small></span>
        : <span className="pola-note is-empty">Donne le 1er avis</span>}
      <span className="pola-kind">{place.specialty}</span>
      {stats.count > 0 && <span className="pola-count" aria-hidden="true">{stats.count} avis</span>}
    </div>
  </div>;
}

/** La carte d’une trouvaille : le polaroïd au recto, « L’avis de la Bande » au verso, une vraie rotation 3D,
    et deux actions seulement sous la carte : retourner la carte, ouvrir la fiche du lieu. */
export default function TrouvailleCard({ place, reviews, facts, side, onSide, giveHref, ficheHref, overlay }: {
  place: CommunityPlace; reviews: Review[]; facts: PlaceFacts | null; side: Side; onSide: (side: Side) => void;
  giveHref: string; ficheHref: string; overlay: ReactNode;
}) {
  const back = side === "verso";
  // Le retournement n’est animé qu’après un vrai changement de face : à l’arrivée sur la page, la carte est posée.
  const shownSide = useRef(side);
  const turned = useRef(false);
  if (shownSide.current !== side) { shownSide.current = side; turned.current = true; }
  const front = useRef<HTMLDivElement>(null);
  const reverse = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (front.current) front.current.inert = back;
    if (reverse.current) reverse.current.inert = !back;
  }, [back]);
  const versoId = place.slug + "-avis";
  return <article className="lecha-card" aria-label={"Carte de " + place.name} data-side={side} data-turned={turned.current || undefined}>
    <div className="lecha-flip">
      <div className="lecha-rotor">
        <div className="lecha-plane lecha-recto" ref={front} aria-hidden={back}>
          <Polaroid place={place} reviews={reviews} facts={facts} overlay={overlay} />
        </div>
        <section id={versoId} className="lecha-plane lecha-verso" ref={reverse} aria-hidden={!back} aria-labelledby={versoId + "-titre"}>
          <BandeReviews place={place} reviews={reviews} headingId={versoId + "-titre"} giveHref={giveHref}
            credits={<>Photo · <PhotoCredit photo={place.cover} /></>} />
        </section>
      </div>
    </div>
    <div className="lecha-actions">
      <button type="button" className="lecha-turn" onClick={() => onSide(back ? "recto" : "verso")}
        aria-expanded={back} aria-controls={versoId} aria-label={back ? "Voir la photo de " + place.name : "Lire les avis sur " + place.name}>
        <span aria-hidden="true">↻</span>{back ? "Voir la photo" : "Lire les avis"}
      </button>
      <Link className="lecha-open" to={ficheHref} aria-label={"Voir la fiche de " + place.name}>
        Voir la fiche <span aria-hidden="true">→</span>
      </Link>
    </div>
  </article>;
}

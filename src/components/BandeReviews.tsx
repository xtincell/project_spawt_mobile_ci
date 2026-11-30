import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import type { CommunityPlace, Review } from "../lib/community-places";
import { bandStats, formatScore, splitLead } from "../lib/trouvailles";

const icons = "/brand/accueil/";
const media = "/brand/editorial/";

export function Avatar({ variant }: { variant: string }) {
  return <span className="lecha-avatar" data-variant={variant}><img src={icons + "avatar-moka-" + variant + ".webp"} alt="" width={40} height={40} loading="lazy" /></span>;
}

export function ScoreChip({ score }: { score: number }) {
  return <span className="bande-chip" aria-label={`Note : ${formatScore(score)} sur 5`}><span aria-hidden="true">★</span>{formatScore(score)}<small>/5</small></span>;
}

function Stars({ value }: { value: number }) {
  const full = Math.round(value);
  return <span className="bande-stars" aria-hidden="true">{"★".repeat(full)}<span>{"★".repeat(5 - full)}</span></span>;
}

/** Une parole de spawter : la carte d’avis de la fiche SPAWT, en petit. */
export function ReviewCard({ review }: { review: Review }) {
  const { lead, rest } = splitLead(review.text);
  const example = review.source.kind === "example";
  return <article className={"bande-review" + (example ? " is-example" : "")} aria-label={(example ? "Exemple d’avis de " : "Avis de ") + review.author}>
    <header className="bande-review__who">
      <Avatar variant={review.avatar} />
      <span className="bande-review__name"><strong>{review.author}</strong><small>{review.stage}</small></span>
      {example && <span className="bande-example">Exemple</span>}
      {review.score !== null && <ScoreChip score={review.score} />}
    </header>
    {/* La photo jointe par l’auteur, juste sous son nom : visible sans faire défiler l’avis. */}
    {review.photos && review.photos.length > 0 && <ul className="bande-review__photos">{review.photos.map(photo =>
      <li key={photo.src}><img src={media + photo.src} alt={photo.alt} loading="lazy" decoding="async" /></li>)}</ul>}
    <p className="bande-review__lead">{lead}</p>
    {rest && <p className="bande-review__rest">{rest}</p>}
    {/* Une seule note détaillée répète la note de l’avis : on ne la montre qu’à partir de deux. */}
    {review.ratings.length > 1 && <dl className="bande-review__ratings">{review.ratings.map(({ label, value }) =>
      <div key={label}><dt>{label}</dt><dd>{formatScore(value)}<span>/5</span></dd></div>)}</dl>}
    {review.tags.length > 0 && <ul className="bande-review__tags">{review.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>}
    <small className="bande-review__source">{review.source.url
      ? <a href={review.source.url} target="_blank" rel="noreferrer">{review.source.label}</a> : review.source.label}</small>
  </article>;
}

/** Le dos de la carte : « L’avis de la Bande » de la fiche, en petit, et les paroles de spawters empilées.
    Chaque parole laisse toujours voir le haut de la suivante : on devine qu’il y en a d’autres.
    Pour revenir à la photo, un seul bouton, sous la carte (pas de second bouton « Recto » ici). */
export default function BandeReviews({ place, reviews, headingId, giveHref, credits, focus = null }: {
  place: CommunityPlace; reviews: Review[]; headingId: string; giveHref: string; credits: ReactNode;
  /** L’avis touché sur le recto : la pile défile jusqu’à lui et le souligne un instant. */
  focus?: { index: number; key: number } | null;
}) {
  const stats = bandStats(reviews);
  // La hauteur visible de la pile, mesurée : chaque parole s’arrête 56 px avant le bas pour laisser voir la suivante.
  const pile = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    const element = pile.current;
    if (!element) return;
    const measure = () => element.style.setProperty("--pile-h", element.clientHeight + "px");
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const item = focus ? pile.current?.children[focus.index] as HTMLElement | undefined : undefined;
    if (!item || !pile.current) return;
    const calm = !window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Le temps que la carte se retourne, puis la pile défile jusqu’à l’avis touché.
    const wait = setTimeout(() => {
      pile.current?.scrollTo?.({ top: item.offsetTop - 3, behavior: calm ? "auto" : "smooth" });
      item.dataset.vise = "";
    }, calm ? 0 : 420);
    const done = setTimeout(() => { delete item.dataset.vise; }, 2200);
    return () => { clearTimeout(wait); clearTimeout(done); };
  }, [focus]);
  const examples = reviews.filter(review => review.source.kind === "example").length;
  const team = reviews.length > 0 && reviews.every(review => review.source.kind === "team");
  const spawters = reviews.some(review => review.source.kind !== "external");
  return <div className="bande">
    {/* En tête : l’identité du lieu, comme au recto, et la note générale en haut à droite. */}
    <div className="bande-id">
      <span className="bande-id__macaron" data-fit={place.logo?.round ? "cover" : "contain"} aria-hidden="true">
        {place.logo ? <img src={media + place.logo.src} alt="" /> : place.name.charAt(0)}
      </span>
      <span className="bande-id__name"><strong>{place.name}</strong><small>{place.specialty} · {place.area}</small></span>
      {stats.score !== null && <p className="bande-id__note" aria-label={`Note de la Bande : ${formatScore(stats.score)} sur 5, ${stats.count} avis`}>
        <b aria-hidden="true">{formatScore(stats.score)}<small>/5</small></b><Stars value={stats.score} /></p>}
    </div>
    <header className="bande-head">
      <h3 id={headingId}>L’avis de la Bande<b>.</b></h3>
      <span className="bande-count">{stats.count ? stats.count + " avis" : "Pas encore d’avis SPAWT"}{team && " · coups de cœur de l’équipe"}
        {examples > 0 && " · " + examples + (examples > 1 ? " exemples" : " exemple")}</span>
    </header>
    {/* La ligne de la note porte la triple note (cuisine, expérience, déco) sur toute la largeur ;
        « Ce qui revient » suit dessous. */}
    {stats.score !== null
      ? <div className="bande-summary">
        {stats.ratings.length > 0 && <dl className="bande-triple">{stats.ratings.map(({ label, value }) =>
          <div key={label}><dt>{label}</dt><dd>{formatScore(value)}<small>/5</small></dd></div>)}</dl>}
        {stats.tags.length > 0 && <div className="bande-trends"><span>Ce qui revient</span>
          <ul>{stats.tags.map(({ label, count }) => <li key={label}>{label}{count > 1 && " · " + count}</li>)}</ul></div>}
      </div>
      : <div className="bande-summary is-empty"><p className="bande-score"><b>À spawter</b></p>
        <p>Personne de la Bande n’a encore donné son avis sur {place.name}.</p></div>}
    <div className="bande-voices">
      <h4>{spawters ? "Paroles de spawters" : "Ce qu’on en dit ailleurs"}</h4>
      <span>{reviews.length}</span>
    </div>
    <ol className="bande-pile" ref={pile} tabIndex={0} aria-label={"Les avis sur " + place.name + ", à faire défiler"}>
      {reviews.map(review => <li key={review.id}><ReviewCard review={review} /></li>)}
    </ol>
    <footer className="bande-foot">
      <small>{credits}</small>
      <a href={giveHref}>Donne ton avis dans SPAWT <span aria-hidden="true">→</span></a>
    </footer>
  </div>;
}

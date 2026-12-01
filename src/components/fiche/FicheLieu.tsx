// La fiche d'un lieu, d'après la maquette validée « Fiche v2 » (Le Chā, 27/11/2026).
// En tête : photos, macaron, nom, type, description, « L'essentiel », aperçu des avis, étiquettes.
// Puis Avis, Menu, Photos et Infos pratiques, à la suite (forme « suite ») ou en onglets (forme « onglets »).
// Une donnée absente donne UNE invitation à spawter, à l'endroit où la donnée serait montrée.

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { installDevice } from "../../lib/install-device";
import {
  appIntent, fichePath, formatScore, formatXof, fullAddress, intervalLabel, openingState, splitLead, tagLabel, todayIndex,
  type FicheData, type FicheReview,
} from "../../lib/fiche-lieu";
import { CarrouselNav, Rail, useCarrousel } from "./Carrousel";
import { MiniCarte } from "./MiniCarte";
import { Picto } from "./Picto";
import "../../styles/fiche-lieu.css";

export type Forme = "suite" | "onglets";
type Onglet = "apercu" | "avis" | "menu" | "photos" | "infos";
type Aller = (ancre: string) => void;

const onglets: { id: Onglet; label: string }[] = [
  { id: "apercu", label: "Aperçu" }, { id: "avis", label: "Avis" }, { id: "menu", label: "Menu" },
  { id: "photos", label: "Photos" }, { id: "infos", label: "Infos pratiques" },
];
/** Dans quel onglet vit chaque ancre de la fiche. */
const ongletDe: Record<string, Onglet> = { apercu: "apercu", avis: "avis", menu: "menu", photos: "photos", infos: "infos", lieu: "infos", horaires: "infos" };
const dateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
const formatDate = (value: string) => dateFormat.format(new Date(value + "T00:00:00Z"));
const tiers = ["Économique", "Intermédiaire", "Premium"];
const calm = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const mapsUrl = (destination: string) => "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(destination);
const avatar = (name: string) => "/brand/accueil/avatar-moka-" + name + ".webp";

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

function External({ href, className, children, label }: { href: string; className?: string; children: ReactNode; label?: string }) {
  return <a className={className} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>{children}</a>;
}

/** L'action principale, la même partout : ouvrir le lieu dans l'app (Android) ou aller télécharger SPAWT. */
export function AppAction({ id, className = "fiche-bouton fiche-bouton--miel" }: { id: string; className?: string }) {
  return installDevice() === "android"
    ? <a className={className} href={appIntent(id)}><Picto name="paw" /><span>Ouvrir dans SPAWT</span></a>
    : <Link className={className} to="/#telecharger"><Picto name="download" /><span>Télécharger SPAWT</span></Link>;
}

/** Une invitation à spawter : un titre, une phrase. Jamais « à venir ».
 *  Pas de bouton dans l'invitation : l'action principale reste toujours à portée, une seule fois à l'écran
 *  (barre du bas sur téléphone ; en-tête, puis barre des rubriques, sur ordinateur). */
function Invitation({ title, text, compact = false }: { title: string; text: string; compact?: boolean }) {
  return <div className={"fiche-invitation" + (compact ? " fiche-invitation--compacte" : "")}>
    <Picto name="paw" className="fiche-invitation__patte" />
    <p className="fiche-invitation__titre">{title}</p>
    <p className="fiche-invitation__texte">{text}</p>
  </div>;
}

function Bandeau({ fiche, id, title, side }: { fiche: FicheData; id: string; title: string; side?: ReactNode }) {
  return <header className="fiche-bandeau">
    <p className="fiche-bandeau__contexte">{[fiche.name, fiche.neighborhood ?? fiche.city].join(" · ")}</p>
    <h2 id={id} tabIndex={-1}>{title}<span aria-hidden="true">.</span></h2>
    {side && <div className="fiche-bandeau__cote">{side}</div>}
  </header>;
}

function Etoiles({ value }: { value: number }) {
  return <span className="fiche-etoiles" aria-hidden="true">
    <span className="fiche-etoiles__fond">{[0, 1, 2, 3, 4].map(i => <Picto key={i} name="star" />)}</span>
    <span className="fiche-etoiles__plein" style={{ width: (value / 5) * 100 + "%" }}>{[0, 1, 2, 3, 4].map(i => <Picto key={i} name="star" />)}</span>
  </span>;
}

/* ---------------- En-tête ---------------- */

function Couverture({ fiche }: { fiche: FicheData }) {
  const count = fiche.photos.length;
  const { track, index, go } = useCarrousel(count);
  // Sans photo : le repère SPAWT sur le vert de la marque, au même format (la photo viendra des spawters).
  if (!count) return <div className="fiche-couverture fiche-couverture--vide" aria-hidden="true"><img src="/brand/pin.webp" alt="" width="100" height="150" /></div>;
  const current = fiche.photos[Math.min(index, count - 1)];
  return <div className={"fiche-couverture" + (count > 1 ? " fiche-couverture--plusieurs" : "")}>
    <Rail trackRef={track} label={"Photos de " + fiche.name} className="fiche-couverture__rail">
      {fiche.photos.map((photo, i) => <figure key={photo.src} className="fiche-couverture__photo" aria-label={`Photo ${i + 1} sur ${count}`}>
        <img src={photo.src} alt={photo.alt} style={{ objectPosition: photo.focus }} loading={i < 2 ? "eager" : "lazy"} decoding="async" />
      </figure>)}
    </Rail>
    <p className="fiche-couverture__credit">{current.credit}</p>
    {/* Les mêmes commandes que les autres carrousels (« ‹ 1 / 3 › »), groupées dans le coin : le sujet de la photo reste libre. */}
    {count > 1 && <div className="fiche-couverture__commandes">
      <button type="button" className="fiche-couverture__fleche" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Photo précédente"><Picto name="prev" /></button>
      <span className="fiche-couverture__compteur" aria-live="polite">{index + 1} / {count}</span>
      <button type="button" className="fiche-couverture__fleche" onClick={() => go(index + 1)} disabled={index === count - 1} aria-label="Photo suivante"><Picto name="next" /></button>
    </div>}
  </div>;
}

function Macaron({ fiche }: { fiche: FicheData }) {
  const kind = fiche.logo ? (fiche.logo.round ? "rond" : "enseigne") : "initiale";
  return <div className={"fiche-macaron fiche-macaron--" + kind} aria-hidden="true">
    {fiche.logo ? <img src={fiche.logo.src} alt="" /> : <span>{fiche.initial}</span>}
  </div>;
}

function Essentiel({ fiche, now, aller }: { fiche: FicheData; now: Date; aller: Aller }) {
  const [copied, setCopied] = useState<"" | "ok" | "non">("");
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(""), 2200);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const state = fiche.hours ? openingState(fiche.hours, now) : null;
  const main = fiche.neighborhood ?? fiche.address;
  const sub = fiche.neighborhood ? fiche.city : null;
  const full = fullAddress(fiche);
  async function copy() {
    try { await navigator.clipboard.writeText(fiche.name + ", " + full); setCopied("ok"); }
    catch { setCopied("non"); }
  }
  const go = (ancre: string) => (event: MouseEvent) => { event.preventDefault(); aller(ancre); };
  return <div className="fiche-essentiel" role="group" aria-label="L’essentiel">
    <div className={"fiche-prix" + (fiche.ticket || fiche.tier ? "" : " fiche-prix--invitation")}>
      {fiche.ticket ? <>
        <span className="fiche-prix__titre">Ticket moyen</span>
        <strong className="fiche-prix__valeur"><span className="fiche-prix__montant">{formatXof(fiche.ticket)}</span><span className="fiche-devise">XOF</span></strong>
        <small>Par personne, à titre indicatif</small>
      </> : fiche.tier ? <>
        <span className="fiche-prix__titre">Gamme de prix</span>
        <strong className="fiche-prix__mot">{tiers[fiche.tier - 1]}</strong>
        <small>Repère indicatif</small>
      </> : <>
        <span className="fiche-prix__titre">Repère de prix</span>
        <strong className="fiche-prix__mot">À toi de le dire</strong>
        <small>Spawte ce lieu pour l’indiquer</small>
      </>}
    </div>
    {(main || state || fiche.destination) && <ul className="fiche-reperes">
      {main && <li><button type="button" className="fiche-repere" onClick={copy} aria-label={`${[main, sub].filter(Boolean).join(", ")}. Copier l’adresse`}>
        <Picto name="pin" /><span className="fiche-repere__texte"><b>{main}</b>{(copied || sub) && <span className={copied === "ok" ? "fiche-repere__fait" : ""}>{copied === "ok" ? "Adresse copiée" : copied === "non" ? "Copie impossible" : sub}</span>}</span><Picto name="copy" className="fiche-repere__signe" />
      </button></li>}
      {state && <li><a className="fiche-repere fiche-repere--horaire" data-ouvert={state.open} href="#horaires" onClick={go("horaires")} aria-label={`${state.main}, ${state.sub}. Voir les horaires`}>
        <Picto name="clock" /><span className="fiche-repere__texte"><b>{state.main}</b><span>{state.sub}</span></span><Picto name="next" className="fiche-repere__signe" />
      </a></li>}
      {fiche.destination && <li><External className="fiche-repere" href={mapsUrl(fiche.destination)} label={`Itinéraire vers ${fiche.name}, dans Google Maps (nouvelle fenêtre)`}>
        <Picto name="route" /><span className="fiche-repere__texte"><b>Itinéraire</b><span>Google Maps</span></span><Picto name="external" className="fiche-repere__signe" />
      </External></li>}
    </ul>}
  </div>;
}

function ApercuAvis({ fiche, aller }: { fiche: FicheData; aller: Aller }) {
  const { band } = fiche;
  const first = fiche.reviews.find(review => review.text);
  if (!band.count || !first) return null;
  const faces = [...new Map(fiche.reviews.map(review => [review.author, review.avatar])).values()].slice(0, 3);
  return <div className="fiche-voix">
    <div className="fiche-voix__ligne">
      {band.score !== null && <span className="fiche-voix__note"><Picto name="star" /><strong>{formatScore(band.score)}</strong><small>/5</small></span>}
      <span className="fiche-voix__gens"><span className="fiche-voix__visages" aria-hidden="true">{faces.map(face => <img key={face} src={avatar(face)} alt="" />)}</span><span>{band.count} avis</span></span>
    </div>
    <div className="fiche-voix__panneau">
      <div className="fiche-voix__qui"><img src={avatar(first.avatar)} alt="" /><b>{first.author}</b><small>{first.stage}</small>
        {first.score !== null && <span className="fiche-pastille-note"><Picto name="star" />{formatScore(first.score)}</span>}</div>
      <div className="fiche-voix__texte">
        <p>« {splitLead(first.text).lead} »</p>
        <a className="fiche-lien" href="#avis" onClick={event => { event.preventDefault(); aller("avis"); }}>{band.count > 1 ? `Lire les ${band.count} avis` : "Lire l’avis"} <span aria-hidden="true">→</span></a>
      </div>
    </div>
  </div>;
}

function Etiquettes({ fiche }: { fiche: FicheData }) {
  const tags = fiche.band.tags.slice(0, 4);
  if (!tags.length) return null;
  return <ul className="fiche-etiquettes" aria-label="Ce que la Bande en retient">
    {tags.map(tag => <li key={tag.label} className={"fiche-etiquette fiche-etiquette--" + tag.tone}>
      {tag.tone === "plus" ? "+ " : tag.tone === "moins" ? "− " : ""}{tag.label}{tag.count > 1 && <span> · {tag.count}</span>}
    </li>)}
  </ul>;
}

function Identite({ fiche, now, aller, onShare, actionsRef }: { fiche: FicheData; now: Date; aller: Aller; onShare: () => void; actionsRef: React.RefObject<HTMLDivElement> }) {
  return <section id="apercu" className="fiche-identite" aria-labelledby="fiche-nom" tabIndex={-1}>
    <Couverture fiche={fiche} />
    <div className="fiche-resume">
      <Macaron fiche={fiche} />
      <h1 id="fiche-nom">{fiche.name}</h1>
      {fiche.kind && <p className="fiche-genre">{fiche.kind}</p>}
      {fiche.description && <p className="fiche-intro">{fiche.description}</p>}
      <Essentiel fiche={fiche} now={now} aller={aller} />
      <ApercuAvis fiche={fiche} aller={aller} />
      <Etiquettes fiche={fiche} />
      <div ref={actionsRef} className="fiche-actions">
        <AppAction id={fiche.id} />
        <button type="button" className="fiche-bouton fiche-bouton--contour" onClick={onShare}><Picto name="share" /><span>Partager</span></button>
      </div>
    </div>
  </section>;
}

/* ---------------- Avis ---------------- */

function CarteAvis({ review }: { review: FicheReview }) {
  const { lead, rest } = splitLead(review.text);
  return <article className="fiche-avis">
    <header className="fiche-avis__qui">
      <img src={avatar(review.avatar)} alt="" width="40" height="40" />
      <span><b>{review.author}</b><small>{review.stage}</small></span>
      {review.score !== null && <span className="fiche-pastille-note" aria-label={`Note ${formatScore(review.score)} sur 5`}><Picto name="star" />{formatScore(review.score)}<small>/5</small></span>}
    </header>
    <p className="fiche-avis__titre">{lead}</p>
    {rest && <p className="fiche-avis__texte">{rest}</p>}
    {review.ratings.length > 0 && <dl className="fiche-avis__criteres">{review.ratings.map(rating => <div key={rating.label}>
      <dt>{rating.label}</dt><dd>{formatScore(rating.value)}<small>/5</small></dd>
    </div>)}</dl>}
    {review.tags.length > 0 && <ul className="fiche-avis__tags">{review.tags.map(tag => { const { label, tone } = tagLabel(tag); return <li key={tag} className={"fiche-etiquette--" + tone}>{label}</li>; })}</ul>}
    <footer className="fiche-avis__source">{review.source}{review.date && " · " + monthFormat.format(new Date(review.date + "T00:00:00Z"))}</footer>
  </article>;
}

function Bande({ fiche, layout, onAll, onRetry }: { fiche: FicheData; layout: "rail" | "liste"; onAll?: () => void; onRetry: () => void }) {
  const { band } = fiche;
  const texts = fiche.reviews.filter(review => review.text);
  const { track, index, go } = useCarrousel(texts.length);
  if (!band.count && fiche.failed.reviews) return <div className="fiche-bande">
    <h3>L’avis de la Bande</h3>
    <p className="fiche-bande__panne">Les avis n’ont pas pu être chargés. <button type="button" onClick={onRetry}>Réessayer</button></p>
  </div>;
  if (!band.count) return <div className="fiche-bande fiche-bande--vide">
    <h3>L’avis de la Bande</h3>
    <Invitation title="Donne le 1er avis" text="Spawte ce lieu dans l’app : ton avis ouvrira la note de la Bande." />
  </div>;
  return <div className="fiche-bande">
    <h3>L’avis de la Bande</h3>
    <div className="fiche-bande__resume">
      <div className="fiche-bande__note">
        {band.score !== null && <><strong>{formatScore(band.score)}<span>/5</span></strong><Etoiles value={band.score} /></>}
        <small>{band.count} avis</small>
      </div>
      {band.ratings.length > 0 && <dl className="fiche-bande__axes" aria-label="Moyennes par critère">{band.ratings.map(rating => <div key={rating.label}>
        <dt>{rating.label}</dt>
        <dd><span className="fiche-jauge"><i style={{ width: (rating.value / 5) * 100 + "%" }} /></span><b>{formatScore(rating.value)}</b></dd>
      </div>)}</dl>}
    </div>
    {texts.length > 0 && <>
      <div className="fiche-bande__tete">
        <h4>Paroles de spawters</h4>
        {layout === "rail" && <CarrouselNav index={index} count={texts.length} go={go} label="Avis" />}
      </div>
      {layout === "rail"
        ? <Rail trackRef={track} label="Paroles de spawters" className={"fiche-rail--avis" + (texts.length > 1 ? " fiche-rail--plusieurs" : "") + (texts.length > 2 ? " fiche-rail--trois" : "")}>{texts.map(review => <CarteAvis key={review.id} review={review} />)}</Rail>
        : <div className="fiche-avis-liste">{texts.map(review => <CarteAvis key={review.id} review={review} />)}</div>}
    </>}
    {band.count > texts.length && <p className="fiche-bande__muets">{band.count - texts.length === 1 ? "Une note sans commentaire compte aussi." : `${band.count - texts.length} notes sans commentaire comptent aussi.`}</p>}
    {onAll && <button type="button" className="fiche-bouton fiche-bouton--clair fiche-bande__tous" onClick={onAll}>Voir tous les avis <span aria-hidden="true">→</span></button>}
  </div>;
}

/* ---------------- Menu ---------------- */

function Menu({ fiche, apercu = false, onAll, onRetry }: { fiche: FicheData; apercu?: boolean; onAll?: () => void; onRetry: () => void }) {
  const items = fiche.menu;
  if (!items.length && !fiche.menuLinks.length) {
    if (fiche.failed.menu || fiche.failed.practical) return <div className="fiche-bloc"><p className="fiche-panne">Le menu n’a pas pu être chargé. <button type="button" onClick={onRetry}>Réessayer</button></p></div>;
    return <div className="fiche-bloc fiche-bloc--menu">
      {apercu && <h3>Au menu</h3>}
      <Invitation title="À toi de dire ce qu’on y mange" text="Spawte ce lieu et note tes plats : ils apparaîtront ici avec leur prix." />
    </div>;
  }
  const groups = new Map<string | null, typeof items>();
  for (const item of items) groups.set(item.source, [...(groups.get(item.source) ?? []), item]);
  const shown = apercu ? 4 : Infinity;
  let left = shown;
  return <div className="fiche-bloc fiche-bloc--menu">
    {apercu && <h3>Au menu</h3>}
    {Array.from(groups, ([source, dishes]) => {
      if (left <= 0) return null;
      const visible = dishes.slice(0, left);
      left -= visible.length;
      const brunch = source && /\/brunch-menu\/?$/i.test(new URL(source).pathname);
      const dates = new Set(dishes.map(dish => dish.date));
      const date = dates.size === 1 ? dishes[0].date : null;
      return <div key={source ?? "sans-source"} className="fiche-carte-plats">
        <h4>{brunch ? "Carte brunch" : "Plats et tarifs"} <small>{dishes.length} plat{dishes.length > 1 && "s"}</small></h4>
        <ul>{visible.map(dish => <li key={dish.id}>
          <span>{dish.name}{!date && dish.date && <small>Relevé le {formatDate(dish.date)}</small>}</span>
          {dish.price !== null && <strong>{formatXof(dish.price)}<span className="fiche-devise">XOF</span></strong>}
        </li>)}</ul>
        {!apercu && (source || date) && <p className="fiche-source">{date && "Relevé le " + formatDate(date)}{source && date && " · "}
          {source && <External className="fiche-lien" href={source}>Menu d’origine</External>}</p>}
      </div>;
    })}
    {apercu && items.length > shown && onAll && <button type="button" className="fiche-bouton fiche-bouton--vert" onClick={onAll}>Voir tout le menu <span aria-hidden="true">→</span></button>}
    {!apercu && fiche.menuLinks.length > 0 && <ul className="fiche-liens">{fiche.menuLinks.map(link => <li key={link.url}>
      <External className="fiche-ligne-lien" href={link.url}><Picto name="fork" /><span>{link.label}</span><Picto name="external" className="fiche-ligne-lien__signe" /></External>
    </li>)}</ul>}
  </div>;
}

/* ---------------- Photos ---------------- */

function Photos({ fiche }: { fiche: FicheData }) {
  if (!fiche.photos.length) return <div className="fiche-bloc">
    <h3>Photos du lieu</h3>
    <Invitation title="La 1re photo est pour toi" text="Spawte ce lieu et partage ta photo de table : elle apparaîtra ici." />
  </div>;
  return <div className="fiche-bloc">
    <h3>Photos du lieu</h3>
    <ul className="fiche-galerie">{fiche.photos.map(photo => <li key={photo.src}>
      <figure>
        <img src={photo.src} alt={photo.alt} style={{ objectPosition: photo.focus }} loading="lazy" decoding="async" />
        <figcaption>{photo.source ? <External className="fiche-credit-lien" href={photo.source} label={photo.credit + " (source de la photo, nouvelle fenêtre)"}>{photo.credit}</External> : photo.credit}</figcaption>
      </figure>
    </li>)}</ul>
  </div>;
}

/* ---------------- Infos pratiques ---------------- */

function Lieu({ fiche, ancre }: { fiche: FicheData; ancre: boolean }) {
  const main = fiche.address ?? fiche.neighborhood;
  const sub = [fiche.address ? fiche.neighborhood : null, fiche.city].filter((part, i, all) => part && all.indexOf(part) === i && !fiche.address?.includes(part!)).join(" · ");
  const hasMap = fiche.lat !== null && fiche.lng !== null;
  return <section className="fiche-bloc fiche-bloc--lieu" aria-labelledby={ancre ? "lieu" : undefined}>
    <h3 id={ancre ? "lieu" : undefined} tabIndex={ancre ? -1 : undefined}>Le lieu</h3>
    {!main && !hasMap ? <Invitation compact title="Adresse : à toi de la dire" text="Tu sais où trouver ce lieu ? Spawte-le pour indiquer son adresse." /> : <>
      {hasMap && <MiniCarte lat={fiche.lat!} lng={fiche.lng!} name={fiche.name} />}
      {main && <p className="fiche-adresse"><Picto name="pin" /><span><b>{main}</b>{sub && <small>{sub}</small>}</span></p>}
      {fiche.destination && <External className="fiche-bouton fiche-bouton--miel fiche-bouton--large" href={mapsUrl(fiche.destination)} label={`Itinéraire vers ${fiche.name}, dans Google Maps (nouvelle fenêtre)`}><Picto name="route" /><span>Itinéraire</span></External>}
    </>}
  </section>;
}

function Horaires({ fiche, now, ancre }: { fiche: FicheData; now: Date; ancre: boolean }) {
  const today = todayIndex(now);
  return <section className="fiche-bloc fiche-bloc--horaires" aria-labelledby={ancre ? "horaires" : undefined}>
    <h3 id={ancre ? "horaires" : undefined} tabIndex={ancre ? -1 : undefined}>Horaires de la semaine</h3>
    {!fiche.hours ? <Invitation compact title="Horaires : à toi de les dire" text="Tu connais ses heures d’ouverture ? Spawte ce lieu pour les indiquer." /> : <>
      <table className="fiche-horaires">
        <tbody>{fiche.hours.map((entry, i) => <tr key={entry.day} aria-current={i === today ? "date" : undefined}>
          <th scope="row">{entry.day}{i === today && <span className="fiche-aujourdhui">Aujourd’hui</span>}</th>
          <td>{entry.intervals === null ? <span aria-label="Non renseigné">—</span> : entry.intervals.length ? entry.intervals.map((slot, n) => <span key={slot.open} className="fiche-creneau">{(n ? "et " : "") + intervalLabel(slot)}</span>) : "Fermé"}</td>
        </tr>)}</tbody>
      </table>
      <p className="fiche-source">Heure d’Abidjan.{fiche.hoursSource && <> Source · <External className="fiche-lien" href={fiche.hoursSource.url}>{fiche.hoursSource.label}</External>{fiche.hoursSource.date && ", vérifiée le " + formatDate(fiche.hoursSource.date)}.</>}</p>
    </>}
  </section>;
}

function Contact({ fiche }: { fiche: FicheData }) {
  const c = fiche.contacts;
  const rows: ReactNode[] = [];
  if (c.phone) rows.push(<a key="tel" className="fiche-ligne-lien" href={"tel:" + c.phone}><Picto name="phone" /><span>{"+225 " + (c.phone.slice(4).match(/.{2}/g) ?? []).join(" ")}</span></a>);
  if (c.whatsapp) rows.push(<External key="wa" className="fiche-ligne-lien" href={"https://wa.me/" + c.whatsapp.slice(1)}><Picto name="chat" /><span>WhatsApp</span><Picto name="external" className="fiche-ligne-lien__signe" /></External>);
  if (c.website) rows.push(<External key="web" className="fiche-ligne-lien" href={c.website}><Picto name="globe" /><span>Site officiel</span><Picto name="external" className="fiche-ligne-lien__signe" /></External>);
  if (c.email) rows.push(<a key="mail" className="fiche-ligne-lien" href={"mailto:" + c.email}><Picto name="mail" /><span>{c.email}</span></a>);
  for (const social of c.socials) rows.push(<External key={social.url} className="fiche-ligne-lien" href={social.url}><Picto name="camera" /><span>{social.label}</span><Picto name="external" className="fiche-ligne-lien__signe" /></External>);
  if (c.maps) rows.push(<External key="maps" className="fiche-ligne-lien" href={c.maps}><Picto name="pin" /><span>Fiche Google Maps</span><Picto name="external" className="fiche-ligne-lien__signe" /></External>);
  if (!rows.length) return null;
  return <section className="fiche-bloc"><h3>Contact</h3><ul className="fiche-liens">{rows.map((row, i) => <li key={i}>{row}</li>)}</ul></section>;
}

function Infos({ fiche, now, onRetry }: { fiche: FicheData; now: Date; onRetry: () => void }) {
  return <div className="fiche-infos">
    <Lieu fiche={fiche} ancre />
    <Horaires fiche={fiche} now={now} ancre />
    <Contact fiche={fiche} />
    {(fiche.services.length > 0 || fiche.payments.length > 0) && <section className="fiche-bloc"><h3>Sur place</h3><dl className="fiche-faits">
      {fiche.services.length > 0 && <div><dt>Services</dt><dd>{fiche.services.join(" · ")}</dd></div>}
      {fiche.payments.length > 0 && <div><dt>Paiements</dt><dd>{fiche.payments.join(" · ")}</dd></div>}
    </dl></section>}
    {fiche.editorial && fiche.editorial.sections.length > 0 && <section className="fiche-bloc"><h3>Le mot de la rédaction</h3>
      {fiche.editorial.sections.map(section => <div key={section.title} className="fiche-redaction"><h4>{section.title}</h4><p>{section.body}</p></div>)}
      <p className="fiche-source">Rédaction SPAWT · vérifié le {formatDate(fiche.editorial.checkedOn)}</p></section>}
    {fiche.sources.length > 0 && <section className="fiche-bloc"><h3>Sources</h3><ul className="fiche-sources">{fiche.sources.map(source => <li key={source.url + source.label}>
      <External className="fiche-lien" href={source.url}>{source.label}</External>{source.date && <small> · vérifiée le {formatDate(source.date)}</small>}
    </li>)}</ul></section>}
    {fiche.failed.practical && <p className="fiche-panne">Certaines informations pratiques n’ont pas pu être chargées. <button type="button" onClick={onRetry}>Réessayer</button></p>}
  </div>;
}

/* ---------------- Barre d'actions (téléphone) et partage ---------------- */

function useShare(fiche: FicheData) {
  const [state, setState] = useState<"pret" | "copie" | "manuel">("pret");
  const url = "https://spawt.online" + fichePath(fiche.id);
  useEffect(() => {
    if (state !== "copie") return;
    const timer = window.setTimeout(() => setState("pret"), 2600);
    return () => window.clearTimeout(timer);
  }, [state]);
  async function share() {
    if (typeof navigator.share === "function") {
      try { await navigator.share({ title: fiche.name + " · SPAWT", url }); return; }
      catch (error) { if (error instanceof Error && error.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); setState("copie"); }
    catch { setState("manuel"); }
  }
  return { share, state, url, close: () => setState("pret") };
}

function Dock({ fiche, onShare }: { fiche: FicheData; onShare: () => void }) {
  return <div className="fiche-dock" role="group" aria-label={"Actions sur " + fiche.name}>
    <AppAction id={fiche.id} className="fiche-dock__principal" />
    {fiche.destination && <External className="fiche-dock__icone" href={mapsUrl(fiche.destination)} label="Itinéraire"><Picto name="route" /></External>}
    <button type="button" className="fiche-dock__icone" onClick={onShare} aria-label="Partager"><Picto name="share" /></button>
  </div>;
}

/* ---------------- Page ---------------- */

export function FicheLieu({ fiche, forme = "suite", onRetry }: { fiche: FicheData; forme?: Forme; onRetry: () => void }) {
  const now = useNow();
  const shared = useShare(fiche);
  const [onglet, setOnglet] = useState<Onglet>("apercu");
  const [vu, setVu] = useState<Onglet>("apercu");
  const [cible, setCible] = useState<string | null>(null);
  // Sur ordinateur, l'action principale passe dans la barre des rubriques quand celle de l'en-tête sort de l'écran.
  const actions = useRef<HTMLDivElement>(null);
  const [enTete, setEnTete] = useState(true);
  useEffect(() => {
    const element = actions.current;
    if (!element || typeof IntersectionObserver !== "function") return;
    const watch = new IntersectionObserver(([entry]) => setEnTete(entry.isIntersecting));
    watch.observe(element);
    return () => watch.disconnect();
  }, []);

  // Forme « suite » : le lien de la rubrique en cours de lecture est mis en évidence
  // (la dernière rubrique dont le haut est passé sous la barre des rubriques).
  useEffect(() => {
    if (forme !== "suite") return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const bar = document.getElementById("fiche-onglets")?.getBoundingClientRect().bottom ?? 0;
      let current: Onglet = "apercu";
      for (const { id } of onglets) {
        const element = id === "apercu" ? null : document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= bar + 8) current = id;
      }
      setVu(current);
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    window.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => { window.removeEventListener("scroll", onScroll); if (frame) window.cancelAnimationFrame(frame); };
  }, [forme]);

  // Forme « onglets » : après un changement d'onglet, on amène la cible à l'écran.
  useEffect(() => {
    if (!cible) return;
    const element = document.getElementById(cible);
    if (element) {
      element.scrollIntoView?.({ block: "start", behavior: calm() ? "auto" : "smooth" });
      element.focus({ preventScroll: true });
    }
    setCible(null);
  }, [cible, onglet]);

  const aller: Aller = ancre => {
    if (forme === "onglets") {
      const tab = ongletDe[ancre] ?? "apercu";
      setOnglet(tab);
      setCible(ancre === tab ? "fiche-onglets" : ancre);
      return;
    }
    setCible(ancre);
    if (typeof history.replaceState === "function") history.replaceState(null, "", "#" + ancre);
  };

  const panel = (id: Onglet, content: ReactNode) => forme === "suite"
    ? <section key={id} id={id} className="fiche-section" aria-labelledby={id + "-titre"} tabIndex={-1}>{content}</section>
    : <div key={id} id={"panneau-" + id} className="fiche-section" role="tabpanel" aria-labelledby={"onglet-" + id} hidden={onglet !== id} tabIndex={-1}>{content}</div>;

  return <article className={"fiche fiche--" + forme} data-forme={forme}>
    <Identite fiche={fiche} now={now} aller={aller} onShare={shared.share} actionsRef={actions} />

    {forme === "suite"
      ? <nav id="fiche-onglets" className="fiche-nav" aria-label={"Rubriques de la fiche de " + fiche.name}>
        {onglets.map(({ id, label }) => <a key={id} href={"#" + id} aria-current={vu === id ? "true" : undefined}
          onClick={event => { event.preventDefault(); aller(id); }}>{label}</a>)}
        {!enTete && <AppAction id={fiche.id} className="fiche-bouton fiche-bouton--miel fiche-nav__action" />}
      </nav>
      : <div id="fiche-onglets" className="fiche-nav" role="tablist" aria-label={"Rubriques de la fiche de " + fiche.name} tabIndex={-1}>
        {onglets.map(({ id, label }, i) => <button key={id} id={"onglet-" + id} type="button" role="tab" aria-selected={onglet === id}
          aria-controls={"panneau-" + id} tabIndex={onglet === id ? 0 : -1}
          onClick={() => { setOnglet(id); setCible("fiche-onglets"); }}
          onKeyDown={event => {
            const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
            if (!step) return;
            const next = onglets[(i + step + onglets.length) % onglets.length].id;
            setOnglet(next);
            document.getElementById("onglet-" + next)?.focus();
          }}>{label}</button>)}
        {!enTete && <AppAction id={fiche.id} className="fiche-bouton fiche-bouton--miel fiche-nav__action" />}
      </div>}

    {forme === "onglets" && panel("apercu", <>
      <Bandeau fiche={fiche} id="apercu-titre" title="L’essentiel" />
      <div className="fiche-apercu">
        <div className="fiche-apercu__principal">
          <Bande fiche={fiche} layout="rail" onAll={fiche.band.count ? () => aller("avis") : undefined} onRetry={onRetry} />
          <Menu fiche={fiche} apercu onAll={() => aller("menu")} onRetry={onRetry} />
        </div>
        <div className="fiche-apercu__cote">
          <Lieu fiche={fiche} ancre={false} />
          <Horaires fiche={fiche} now={now} ancre={false} />
        </div>
      </div>
    </>)}
    {panel("avis", <>
      <Bandeau fiche={fiche} id="avis-titre" title={forme === "suite" ? "Les avis" : "Tous les avis"}
        side={forme === "onglets" && fiche.band.score !== null ? <p className="fiche-bandeau__note"><Picto name="star" /><b>{formatScore(fiche.band.score)}</b><small>/5 · {fiche.band.count} avis</small></p> : undefined} />
      <Bande fiche={fiche} layout={forme === "suite" ? "rail" : "liste"} onRetry={onRetry} />
    </>)}
    {panel("menu", <><Bandeau fiche={fiche} id="menu-titre" title="Au menu" /><Menu fiche={fiche} onRetry={onRetry} /></>)}
    {panel("photos", <><Bandeau fiche={fiche} id="photos-titre" title="Les photos" /><Photos fiche={fiche} /></>)}
    {panel("infos", <><Bandeau fiche={fiche} id="infos-titre" title="Infos pratiques" /><Infos fiche={fiche} now={now} onRetry={onRetry} /></>)}

    <Dock fiche={fiche} onShare={shared.share} />
    {shared.state === "copie" && <p className="fiche-toast" role="status">Lien de la fiche copié.</p>}
    {shared.state === "manuel" && <div className="fiche-toast fiche-toast--manuel" role="status">
      <label>Lien de la fiche<input value={shared.url} readOnly onFocus={event => event.currentTarget.select()} /></label>
      <button type="button" onClick={shared.close} aria-label="Fermer">×</button>
    </div>}
  </article>;
}

/** Cadre de chargement : mêmes dimensions que la fiche, pour que la page ne saute pas. */
export function FicheAttente() {
  return <article className="fiche fiche--attente" aria-busy="true">
    <section className="fiche-identite">
      <div className="fiche-couverture fiche-couverture--vide" />
      <div className="fiche-resume">
        <div className="fiche-macaron fiche-macaron--initiale" />
        <p role="status" className="fiche-attente__texte">Chargement de la fiche…</p>
        <div className="fiche-attente__ligne" /><div className="fiche-attente__ligne fiche-attente__ligne--courte" />
        <div className="fiche-attente__bloc" />
      </div>
    </section>
  </article>;
}

// Pages statiques des fiches de lieux (/lieux/<id>), écrites au build par scripts/prerender.mjs.
//
// Chaque fiche publiée reçoit son fichier HTML avec son titre, sa description, son adresse canonique
// et un contenu lisible sans JavaScript (nom, quartier, adresse, horaires, avis). Les données viennent
// de la base publique au moment du build, avec la même mise en forme que la fiche affichée
// (src/lib/fiche-lieu.ts) : rien d'autre que ce que la base et le site publient déjà.
//
// Une fiche publiée après le build reste servie par nginx (gabarit lieux.html, non indexé) jusqu'au
// build suivant.

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import backend from "../src/lib/public-backend.json";
import { buildFiche, ficheMeta, formatScore, formatXof, fullAddress, intervalLabel, type FicheData } from "../src/lib/fiche-lieu";
import { downloadPath, ficheShellMeta, metaTags, origin, type PageMeta } from "../src/lib/seo";

const placeColumns = "id,name,cuisine,lat,lng,neighborhood,descriptive_address,city,city_code,is_published,"
  + "phone,whatsapp,avg_ticket_xof,price_tier,hours,menu_urls,cover_photo_url,gallery_urls,editorial_profile";
const reviewColumns = "id,place_id,display_name,stade,note_globale,note_etoiles,note_cuisine,note_cadre,note_service,tags,texte_avis,created_at";

async function read(table: string, query: string) {
  let last: unknown;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(`${backend.url}/rest/v1/${table}?${query}`, {
        headers: { apikey: backend.anonKey, Authorization: `Bearer ${backend.anonKey}` }, signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) throw new Error(table + " : HTTP " + response.status);
      const rows: unknown = await response.json();
      if (!Array.isArray(rows)) throw new Error(table + " : réponse invalide");
      return rows as Record<string, unknown>[];
    } catch (error) { last = error; await new Promise(resolve => setTimeout(resolve, 1500 * attempt)); }
  }
  throw last;
}

/** Les fiches publiées, ou une liste vide si la base ne répond pas (le build continue, les fiches restent servies par le gabarit). */
export async function loadFichesForPrerender(): Promise<FicheData[]> {
  try {
    const [places, reviews] = await Promise.all([
      read("places", `select=${placeColumns}&is_published=eq.true&city_code=eq.abidjan&order=name&limit=2000`),
      read("public_reviews", `select=${reviewColumns}&order=created_at.desc&limit=10000`),
    ]);
    return places.flatMap(place => {
      const fiche = buildFiche({ place, reviews: reviews.filter(review => review.place_id === place.id) });
      return fiche ? [fiche] : [];
    });
  } catch (error) {
    console.warn("⚠️  Fiches de lieux non prérendues (base injoignable) :", error instanceof Error ? error.message : error);
    return [];
  }
}

function head(page: PageMeta, jsonLd?: object) {
  const meta = metaTags(page);
  return renderToStaticMarkup(<>
    <title>{page.title}</title>
    {Object.entries(meta.name).map(([name, content]) => <meta data-spawt-seo="" key={name} name={name} content={content} />)}
    {Object.entries(meta.property).map(([name, content]) => <meta data-spawt-seo="" key={name} property={name} content={content} />)}
    {page.path && !page.noindex && <link data-spawt-seo="" rel="canonical" href={origin + page.path} />}
    {jsonLd && <script data-spawt-seo="" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
  </>);
}

const Links = () => <nav aria-label="Explorer SPAWT"><a href="/">Accueil SPAWT</a> · <a href="/carte">Explorer la carte</a> · <a href={downloadPath}>Télécharger l’APK Android</a></nav>;

export function renderFichePage(fiche: FicheData) {
  const page = ficheMeta(fiche);
  const where = fullAddress(fiche);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "FoodEstablishment", name: fiche.name, url: origin + page.path,
    address: { "@type": "PostalAddress", ...(fiche.address ? { streetAddress: fiche.address } : {}), addressLocality: fiche.city, addressCountry: "CI" },
    ...(fiche.lat !== null && fiche.lng !== null ? { geo: { "@type": "GeoCoordinates", latitude: fiche.lat, longitude: fiche.lng } } : {}),
    ...(fiche.contacts.phone ? { telephone: fiche.contacts.phone } : {}),
  };
  const body = renderToStaticMarkup(<main className="section"><div className="container container--narrow">
    <h1>{fiche.name}</h1>
    <p>{[fiche.kind, where].filter(Boolean).join(" · ")}</p>
    {fiche.description && <p>{fiche.description}</p>}
    {fiche.ticket && <p>Ticket moyen indicatif : {formatXof(fiche.ticket)} XOF par personne.</p>}
    {fiche.hours && <><h2>Horaires</h2><ul>{fiche.hours.map(entry => <li key={entry.day}>{entry.day} : {entry.intervals === null ? "non renseigné"
      : entry.intervals.length ? entry.intervals.map(intervalLabel).join(" et ") : "fermé"}</li>)}</ul></>}
    <h2>L’avis de la Bande</h2>
    {fiche.band.count ? <>
      <p>{fiche.band.score !== null && formatScore(fiche.band.score) + "/5 · "}{fiche.band.count} avis</p>
      {fiche.reviews.filter(review => review.text).map(review => <blockquote key={review.id}><p>{review.text}</p><footer>{review.author} · {review.source}</footer></blockquote>)}
    </> : <p>Donne le 1er avis sur {fiche.name} dans l’app SPAWT.</p>}
    <Links />
  </div></main>);
  return { path: page.path, head: head({ ...page }, jsonLd), body };
}

/** Gabarit des fiches publiées après le build : non indexé, la fiche se charge dans la page. */
export function renderFicheShell() {
  const body = renderToStaticMarkup(<main className="section"><div className="container container--narrow">
    <h1>Fiche d’un lieu à Abidjan</h1><p>{ficheShellMeta.description}</p><Links />
  </div></main>);
  return { head: head(ficheShellMeta), body };
}

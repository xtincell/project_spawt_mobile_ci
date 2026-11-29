import { useEffect, useState, type RefObject } from 'react';
import { loadMenuDocuments, loadPlaceContact, loadPlaceMenu, loadPlaceReviews, loadPractical, loadReviewStats } from '../lib/place-details';
import type { PublicPlace } from '../lib/public-places';
import { PlaceMenu, currency } from './PlaceMenu';
import { ReviewMember, ReviewRatings } from './ReviewIdentity';
import { communityPlaces } from '../lib/community-places';
import '../styles/le-cha-review.css';
import '../styles/place-sheet.css';

const cuisines: Record<string, string> = { europeenne: 'Européenne', ivoirienne: 'Ivoirienne', italienne: 'Italienne',
  francaise: 'Française', asiatique: 'Asiatique', libanaise: 'Libanaise', grillades: 'Grillades', burger_pizza: 'Burgers et pizzas',
  fusion: 'Fusion', ouest_africaine: 'Ouest-africaine', cafe: 'Café', patisserie: 'Pâtisserie', autre: 'Autre' };
const label = (value: string) => cuisines[value] || value.replaceAll('_', ' ');
function usePlaceInfo<T>(load: (id: string, signal: AbortSignal) => Promise<T>, id: string, attempt: number, provided?: T, pending = false) {
  const [state, setState] = useState<{ value?: T; failed?: boolean }>({});
  useEffect(() => {
    if (provided !== undefined || pending) return;
    const controller = new AbortController();
    load(id, controller.signal).then(value => { if (!controller.signal.aborted) setState({ value }); })
      .catch(() => { if (!controller.signal.aborted) setState({ failed: true }); });
    return () => controller.abort();
  }, [load, id, attempt, provided, pending]);
  return provided !== undefined ? { value: provided, failed: false } : state;
}

export function PublicPlaceSheet({ place, detailRef, onClose, onLocate, contactInfo, contactPending = false }: {
  place: PublicPlace; detailRef: RefObject<HTMLElement>; onClose: () => void; onLocate: () => void; contactInfo?: Awaited<ReturnType<typeof loadPlaceContact>>; contactPending?: boolean;
}) {
  const [attempt, setAttempt] = useState(0);
  const contact = usePlaceInfo(loadPlaceContact, place.id, attempt, contactInfo, contactPending);
  const practical = usePlaceInfo(loadPractical, place.id, attempt);
  const menu = usePlaceInfo(loadPlaceMenu, place.id, attempt);
  const documents = usePlaceInfo(loadMenuDocuments, place.id, attempt);
  const reviews = usePlaceInfo(loadPlaceReviews, place.id, attempt);
  const stats = usePlaceInfo(loadReviewStats, place.id, attempt);
  const [reviewIndex, setReviewIndex] = useState(0);
  const edited = communityPlaces.find(entry => entry.id === place.id && !entry.sourceUrl && !!entry.ratings);
  const memberReviews = (reviews.value || []).map(row => ({ ...row, title:row.founder ? 'Avis fondateur' : 'Membre de la Bande', credit:'', photo:null as null | { src:string; alt:string } }));
  const allReviews = edited && !memberReviews.some(row => row.comment.trim() === edited.comment.trim()) ? [{
    id:'editorial-' + edited.id, author:edited.reviewer, title:edited.title, credit:edited.sourceLabel, total:edited.score, comment:edited.comment,
    ratings:edited.ratings!, photo:{ src:'/brand/editorial/' + edited.meal.src, alt:edited.meal.alt }, founder:false,
  }, ...memberReviews] : memberReviews;
  const current = allReviews[Math.min(reviewIndex, allReviews.length - 1)];
  const c = contact.value, p = practical.value;
  const locality = place.neighborhood ? [place.neighborhood, place.city].filter(Boolean).join(' · ') : edited?.address || place.city;
  const category = place.cuisine.length ? place.cuisine.map(label).join(' · ') : edited?.specialty;
  const identity = c?.editorial?.identity || p?.description;
  const [imageFailed, setImageFailed] = useState(false);
  const cover = edited ? '/brand/editorial/' + edited.front.src : c?.cover;
  const [shareState, setShareState] = useState<'ready' | 'copied' | 'manual'>('ready');
  const shareLink = new URL('/carte', window.location.origin);
  shareLink.searchParams.set('lieu', place.id);
  async function share() {
    if (typeof navigator.share === 'function') {
      try { await navigator.share({ title: place.name + ' · SPAWT', url: shareLink.href }); return; }
      catch (error) { if (error instanceof Error && error.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(shareLink.href); setShareState('copied'); }
    catch { setShareState('manual'); }
  }
  const hasPosition = place.lat !== null && place.lng !== null;
  return <section ref={detailRef} tabIndex={-1} className="spot-detail place-sheet" aria-label={`Fiche ${place.name}`}>
    <button className="spot-detail__close" onClick={onClose} aria-label="Fermer la fiche">×</button>
    <div className="place-sheet__head"><div><p className="place-sheet__locality">{locality}</p>
      <h2>{place.name}</h2>{category && <p>{category}</p>}</div>
      {cover && !imageFailed && <img src={cover} alt={edited?.front.alt || `Photo de ${place.name} dans le catalogue SPAWT`} width={800} height={430} decoding="async" onError={() => setImageFailed(true)} />}
    </div>
    <div className="place-sheet__body">
      <div className="place-sheet__overview">
        <section className="place-sheet__location" aria-label="Lieu">
          {identity && <p className="place-sheet__intro">{identity}</p>}
          {place.descriptive_address && <address>{place.descriptive_address}</address>}
          {hasPosition && <button className="place-sheet__map-link" onClick={onLocate}><img src="/brand/pin.webp" alt="" width={23} height={28} />Voir sur la carte SPAWT</button>}
          
        </section>
        <section className="place-sheet__reviews" aria-label="Avis des spawters">
          <h3>Avis des spawters</h3>
          {stats.value && stats.value.count > 0 && <p className="place-sheet__note">{stats.value.count} avis de la Bande</p>}
          {current ? <>
            <article key={current.id}>
              <ReviewMember name={current.author} title={current.title} score={current.total} />
              <ReviewRatings ratings={current.ratings} />
              {current.comment && <blockquote>{current.comment}</blockquote>}
              {current.photo && <img className="place-review-photo" src={current.photo.src} alt={current.photo.alt} width={220} height={145} loading="lazy" />}
              {current.credit && <small className="lecha-source">{current.credit}</small>}
            </article>
            {allReviews.length > 1 && <div className="place-sheet__review-nav">
              <button aria-label="Avis précédent" disabled={reviewIndex === 0} onClick={() => setReviewIndex(i => i-1)}>‹</button>
              <span aria-live="polite">Avis {reviewIndex+1} sur {allReviews.length}</span>
              <button aria-label="Avis suivant" disabled={reviewIndex >= allReviews.length-1} onClick={() => setReviewIndex(i => i+1)}>›</button>
            </div>}
          </> : reviews.value ? <p className="place-sheet__note">Aucun avis publié pour ce lieu.</p> : !reviews.failed && <p role="status">Chargement des avis…</p>}
        </section>
      </div>
      {(!!menu.value?.length || !!documents.value?.length || (menu.value && documents.value)) && <PlaceMenu items={menu.value || []} documents={documents.value || []} />}
      {(c?.ticket || c?.tier || !!c?.hours.length || c?.phone || !!p?.services.length || !!p?.payments.length) &&
        <details className="place-sheet__section"><summary>Informations sur le lieu</summary>
          {c?.ticket && <p>Ticket moyen indicatif · <strong>{currency.format(c.ticket)}</strong></p>}
          {c?.tier && <p>Gamme de prix · {['Économique', 'Intermédiaire', 'Premium'][c.tier-1]}</p>}
          {!!c?.hours.length && <><h4>Horaires</h4><dl className="place-sheet__hours">{c.hours.map(({day,intervals}) => <div key={day}><dt>{day}</dt><dd>
            {intervals.length ? intervals.map(({open,close}) => open + ' – ' + close + (close < open ? ' (lendemain)' : '')).join(' / ') : 'Fermé'}</dd></div>)}</dl></>}
          {c?.phone && <p>Téléphone · +225 {c.phone.slice(4).match(/.{2}/g)?.join(' ')}</p>}
          {!!p?.services.length && <p>Services · {p.services.join(' · ')}</p>}
          {!!p?.payments.length && <p>Paiements · {p.payments.join(' · ')}</p>}
        </details>}
      <div className="place-sheet__share"><button onClick={share}>Partager la fiche</button></div>
      {shareState === 'copied' && <p role="status" className="place-sheet__note">Lien de la fiche copié.</p>}
      {shareState === 'manual' && <label className="place-sheet__shared">Lien de la fiche<input value={shareLink.href} readOnly onFocus={event => event.currentTarget.select()} /></label>}
      {[contact,practical,menu,documents,reviews,stats].some(info => info.failed) &&
        <p className="place-sheet__note">Certaines informations sont indisponibles. <button onClick={() => setAttempt(n => n+1)}>Réessayer</button></p>}
    </div>
  </section>;
}

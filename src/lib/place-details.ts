import backend from './public-backend.json';
import { parsePublicPlaces } from './public-places';

const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const list = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const strings = (value: unknown) => [...new Set(list(value).map(text).filter(Boolean))];

function webUrl(value: unknown) {
  try {
    const url = new URL(text(value));
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

function phone(value: unknown) {
  const normalized = text(value).replace(/[\s().-]/g, '');
  if (/^\+225\d{10}$/.test(normalized)) return normalized;
  return /^0\d{9}$/.test(normalized) ? '+225' + normalized : null;
}

export const week = { mon: 'Lundi', tue: 'Mardi', wed: 'Mercredi', thu: 'Jeudi', fri: 'Vendredi', sat: 'Samedi', sun: 'Dimanche' };
const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function openingHours(input: unknown) {
  const result: { day: string; intervals: { open: string; close: string }[] }[] = [];
  const raw = record(input);
  for (const [key, day] of Object.entries(week)) {
    if (!Array.isArray(raw[key])) continue;
    const slots = list(raw[key]);
    const intervals = slots.flatMap(value => {
      const { open, close } = record(value);
      return typeof open === 'string' && clock.test(open) && typeof close === 'string' && clock.test(close) ? [{ open, close }] : [];
    });
    if (intervals.length || !slots.length) result.push({ day, intervals });
  }
  return result;
}

function money(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function parsePlaceContact(input: unknown) {
  const r = record(input);
  const cover = webUrl(r.cover_photo_url);
  const tier = r.price_tier;
  return {
    phone: phone(r.phone), whatsapp: phone(r.whatsapp),
    ticket: money(r.avg_ticket_xof), tier: tier === 1 || tier === 2 || tier === 3 ? tier : null,
    hours: openingHours(r.hours), menus: [...new Set(list(r.menu_urls).map(webUrl).filter((s): s is string => !!s))],
    cover: cover?.startsWith(backend.url + '/storage/v1/object/public/place-covers/') ? cover : null,
    editorial: parseEditorial(r.editorial_profile),
  };
}

function dated(value: unknown) {
  const date = text(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(date + 'T00:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(date) ? date : null;
}

function parseEditorial(input: unknown) {
  const doc = record(input), identity = text(doc.identity), checkedOn = dated(doc.verified_on);
  if (!identity || !checkedOn) return null;
  const sections = list(doc.sections).flatMap(item => {
    const section = record(item), title = text(section.title), body = text(section.body);
    return title && body ? [{ title, body }] : [];
  });
  return { identity, checkedOn, sections };
}

export function parsePractical(input: unknown) {
  const r = record(input);
  return { description: text(r.official_description), services: strings(r.services), payments: strings(r.payment_methods) };
}

export function parseReviewStats(input: unknown) {
  const row = record(input), count = row.review_count;
  if (typeof count !== 'number' || !Number.isSafeInteger(count) || count < 1) return null;
  const ratings = Object.entries({ Cuisine: row.cuisine_avg, Cadre: row.cadre_avg, Service: row.service_avg })
    .flatMap(([name, value]) => typeof value === 'number' && value >= 1 && value <= 5 ? [{ name, value }] : []);
  const bins = list(row.histogram);
  const histogram = bins.length === 5 && bins.every((v): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0)
    && bins.reduce((a, b) => a + b, 0) === count ? bins : null;
  return { count, ratings, histogram };
}

export function parseMenu(input: unknown, place: string) {
  return list(input).flatMap(item => {
    const row = record(item), name = text(row.name);
    if (row.place_id !== place || row.is_published !== true || !name || !text(row.id)) return [];
    const options = list(row.price_options).flatMap(raw => {
      const option = record(raw), label = text(option.label), price = money(option.price_xof);
      return label && price !== null ? [{ label, price }] : [];
    });
    const legacyBrunch = webUrl(row.source_url)?.endsWith('/brunch-menu/');
    return [{ id: text(row.id), name, description: text(row.description), accompaniments: strings(row.accompaniments),
      price: money(row.price_xof), options, menu: text(row.menu_label) || (legacyBrunch ? 'Brunch' : 'À la carte'),
      section: text(row.menu_section), position: typeof row.menu_position === 'number' ? row.menu_position : Infinity,
      sourceLabel: text(row.source_label), date: dated(row.observed_on) }];
  });
}

export function parsePlaceReviews(input: unknown, place: string) {
  const score = (value: unknown) => typeof value === 'number' && value >= 1 && value <= 5 ? value : null;
  return list(input).flatMap(item => {
    const r = record(item);
    if (r.place_id !== place || !text(r.id) || typeof r.is_seed !== 'boolean') return [];
    return [{ id: text(r.id), author: text(r.display_name) || (r.is_seed ? 'Fondateur' : 'Membre de la Bande'), founder: r.is_seed,
      comment: text(r.texte_avis), total: score(r.note_globale) ?? score(r.note_etoiles),
      ratings: [{label:'Cuisine',value:score(r.note_cuisine)}, {label:'Cadre',value:score(r.note_cadre)}, {label:'Service',value:score(r.note_service)}] }];
  });
}

async function read(table: string, query: Record<string, string>, signal: AbortSignal) {
  const res = await fetch(`${backend.url}/rest/v1/${table}?${new URLSearchParams(query)}`, {
    signal, credentials: 'omit', cache: 'no-store', headers: { apikey: backend.anonKey, Authorization: `Bearer ${backend.anonKey}` },
  });
  if (!res.ok) {
    const error = await res.json().catch(() => null);
    if (res.status === 404 && error?.code === 'PGRST205' && ['public_place_practical','public_place_review_stats','public_place_menu_documents'].includes(table)) return [];
    throw Object.assign(new Error('Informations indisponibles'), { code: error?.code });
  }
  const rows: unknown = await res.json();
  if (!Array.isArray(rows)) throw new Error('Réponse invalide');
  return rows;
}

export async function loadPlaceContact(id: string, signal: AbortSignal) {
  const rows = await read('places', { select: 'id,' + contactColumns,
    id: 'eq.' + id, city_code: 'eq.abidjan', is_published: 'eq.true', limit: '1' }, signal);
  return parsePlaceContact(rows.find(row => row?.id === id));
}

const contactColumns = 'phone,whatsapp,avg_ticket_xof,price_tier,hours,menu_urls,cover_photo_url,editorial_profile';

export async function loadLinkedPlace(id: string, signal: AbortSignal) {
  const rows = await read('places', { select: 'id,name,cuisine,lat,lng,neighborhood,descriptive_address,city,city_code,is_published,' + contactColumns,
    id: 'eq.' + id, city_code: 'eq.abidjan', is_published: 'eq.true', limit: '1' }, signal);
  const row = rows.find(item => item?.id === id);
  const [place] = parsePublicPlaces([row]);
  return place ? { place, contact: parsePlaceContact(row) } : null;
}

export async function loadPractical(id: string, signal: AbortSignal) {
  const rows = await read('public_place_practical', { select: 'place_id,services,payment_methods,official_description',
    place_id: 'eq.' + id, limit: '1' }, signal);
  return parsePractical(rows.find(row => row?.place_id === id));
}

export async function loadReviewStats(id: string, signal: AbortSignal) {
  const rows = await read('public_place_review_stats', { select: 'place_id,review_count,cuisine_avg,cadre_avg,service_avg,histogram',
    place_id: 'eq.' + id, limit: '1' }, signal);
  return parseReviewStats(rows.find(row => row?.place_id === id));
}

export async function loadPlaceMenu(id: string, signal: AbortSignal) {
  const columns = 'id,name,place_id,description,accompaniments,price_xof,observed_on,is_published';
  const query = { place_id: 'eq.' + id, is_published: 'eq.true', order: 'name,id' };
  try {
    return parseMenu(await read('public_menu_items', { ...query, select: columns + ',menu_label,menu_section,menu_position,price_options,source_label' }, signal), id);
  } catch (error) {
    if (!['42703', 'PGRST204'].includes((error as {code?:string}).code || '')) throw error;
    return parseMenu(await read('public_menu_items', { ...query, select: columns + ',source_url' }, signal), id);
  }
}

export async function loadPlaceReviews(id: string, signal: AbortSignal) {
  return parsePlaceReviews(await read('public_reviews', { select:'id,place_id,display_name,is_seed,texte_avis,note_etoiles,note_globale,note_cuisine,note_cadre,note_service',
    place_id: 'eq.' + id, order: 'is_seed.asc,created_at.desc,id.asc', limit: '1000' }, signal), id);
}

export function parseMenuDocuments(input: unknown, place: string) {
  return list(input).flatMap(item => {
    const row = record(item), id = text(row.id);
    if (row.place_id !== place || !/^[a-f\d-]+$/i.test(id) || (row.kind !== 'image' && row.kind !== 'pdf')) return [];
    const prefix = backend.url + '/storage/v1/object/public/menu-pages/' + place + '/' + id + '/';
    const pages = list(row.pages).flatMap(raw => {
      const page = record(raw), url = webUrl(page.image_url);
      return url?.startsWith(prefix) && /\.(?:jpe?g|png|webp)$/i.test(new URL(url).pathname) ? [{url,label:text(page.label)}] : [];
    });
    return pages.length ? [{ id, title:text(row.title) || 'Menu', pages, date:dated(row.observed_on), sourceLabel:text(row.source_label) }] : [];
  });
}

export async function loadMenuDocuments(id: string, signal: AbortSignal) {
  return parseMenuDocuments(await read('public_place_menu_documents', { select:'id,place_id,title,kind,pages,observed_on,source_label',
    place_id:'eq.' + id, order:'title,id' }, signal), id);
}

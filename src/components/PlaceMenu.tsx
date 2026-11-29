import type { loadMenuDocuments, loadPlaceMenu } from '../lib/place-details';

type Items = Awaited<ReturnType<typeof loadPlaceMenu>>;
type Documents = Awaited<ReturnType<typeof loadMenuDocuments>>;
export const currency = new Intl.NumberFormat('fr-FR', { style:'currency', currency:'XOF', maximumFractionDigits:0 });
const date = new Intl.DateTimeFormat('fr-FR', { day:'numeric', month:'long', year:'numeric', timeZone:'UTC' });

function groups<T>(items: T[], key: (item:T) => string) {
  const result = new Map<string,T[]>();
  for (const item of items) {
    const title = key(item);
    if (!result.has(title)) result.set(title, []);
    result.get(title)!.push(item);
  }
  return result;
}

export function PlaceMenu({ items, documents }: { items: Items; documents: Documents }) {
  const entries = groups(items, item => item.menu);
  const dates = groups([...items.map(i => ({ menu:i.menu, date:i.date })), ...documents.map(d => ({ menu:d.title, date:d.date }))], item => item.date || '');
  dates.delete('');
  const credits = [...new Set([...items, ...documents].map(i => i.sourceLabel).filter(s => s && !/https?:\/\//i.test(s)))];
  return <section className="place-sheet__section place-sheet__menus" aria-label="Menu SPAWT">
    <header><h3>Menu</h3>{(dates.size > 0 || credits.length > 0) && <details className="place-menu-info">
      <summary aria-label="Informations sur le relevé du menu"><span aria-hidden="true">i</span></summary>
      <div>{Array.from(dates, ([value, rows]) => <p key={value}>{[...new Set(rows.map(item => item.menu))].join(' · ')} — relevé le {date.format(new Date(value + 'T00:00:00Z'))}</p>)}
        {credits.length > 0 && <p>{credits.join(' · ')}</p>}</div>
    </details>}</header>
    {!entries.size && !documents.length && <p className="place-sheet__note">Menu non renseigné.</p>}
    {Array.from(entries, ([title, dishes]) => <details className="place-sheet__menu" key={title}>
      <summary>{title} <span>{dishes.length} article{dishes.length > 1 && 's'}</span></summary>
      {Array.from(groups([...dishes].sort((a,b) => a.position - b.position || a.name.localeCompare(b.name,'fr')), item => item.section), ([section, rows]) => <div key={section}>
        {section && <h4>{section}</h4>}
        <ul className="place-sheet__menu-list">{rows.map(dish => <li key={dish.id}>
          <div><b>{dish.name}</b>{dish.description && <p>{dish.description}</p>}
            {dish.accompaniments.length > 0 && <small>{dish.accompaniments.join(' · ')}</small>}
            {dish.options.length > 0 && <dl className="place-menu-options">{dish.options.map(option =>
              <div key={option.label}><dt>{option.label}</dt><dd>{currency.format(option.price)}</dd></div>)}</dl>}
          </div>{dish.price !== null && <strong>{currency.format(dish.price)}</strong>}</li>)}</ul>
      </div>)}
    </details>)}
    {documents.map(doc => <details className="place-sheet__menu" key={doc.id}><summary>{doc.title} <span>{doc.pages.length} page{doc.pages.length > 1 && 's'}</span></summary>
      {doc.pages.map((page,index) => <figure key={page.url}><img loading="lazy" src={page.url} alt={page.label || doc.title + ', page ' + (index+1)} /></figure>)}
    </details>)}
  </section>;
}

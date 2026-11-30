// Pictos de la fiche : une seule grille de 24, un seul trait (repris de la maquette « Fiche v2 »).
const paths = {
  pin: <><path d="M12 21s-6.3-5.9-6.3-11a6.3 6.3 0 0 1 12.6 0c0 5.1-6.3 11-6.3 11z" /><circle cx="12" cy="10" r="2.2" /></>,
  clock: <><circle cx="12" cy="12" r="8.3" /><path d="M12 7.6V12l3 1.9" /></>,
  route: <path className="plein" d="M20.2 3.8L3.8 10.6l7.1 2.5 2.5 7.1z" />,
  next: <path d="M9.5 6.5l5.5 5.5-5.5 5.5" />,
  prev: <path d="M14.5 6.5L9 12l5.5 5.5" />,
  copy: <><rect x="8.5" y="8.5" width="11" height="11" rx="2" /><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" /></>,
  share: <><circle cx="6" cy="12" r="2.4" /><circle cx="17.5" cy="6" r="2.4" /><circle cx="17.5" cy="18" r="2.4" /><path d="M8.2 10.9l7.1-3.7M8.2 13.1l7.1 3.7" /></>,
  star: <path className="plein" d="M12 3.4l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 16.8l-5.3 2.9 1.1-5.9-4.4-4.1 6-.8z" />,
  paw: <g className="plein"><circle cx="6.2" cy="10.4" r="1.9" /><circle cx="9.6" cy="6.5" r="2.1" /><circle cx="14.4" cy="6.5" r="2.1" /><circle cx="17.8" cy="10.4" r="1.9" /><path d="M12 11.3c3 0 5.6 2.7 5.6 5.3 0 2.2-1.9 3.4-5.6 3.4s-5.6-1.2-5.6-3.4c0-2.6 2.6-5.3 5.6-5.3z" /></g>,
  download: <><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5" /><path d="M5 19.5h14" /></>,
  phone: <path d="M7.2 3.8h2.6l1.4 4-2 1.4a10.5 10.5 0 0 0 5.6 5.6l1.4-2 4 1.4v2.6a1.6 1.6 0 0 1-1.7 1.6A15.6 15.6 0 0 1 5.6 5.5a1.6 1.6 0 0 1 1.6-1.7z" />,
  chat: <path d="M5 18.5l1-3.4A7.4 7.4 0 1 1 9 18z" />,
  globe: <><circle cx="12" cy="12" r="8.3" /><path d="M3.7 12h16.6M12 3.7c2.3 2.4 3.4 5.2 3.4 8.3s-1.1 5.9-3.4 8.3c-2.3-2.4-3.4-5.2-3.4-8.3s1.1-5.9 3.4-8.3z" /></>,
  mail: <><rect x="3.8" y="5.8" width="16.4" height="12.4" rx="2" /><path d="M4.5 7l7.5 6 7.5-6" /></>,
  camera: <><path d="M4 8.5a2 2 0 0 1 2-2h2l1.5-2h5l1.5 2h2a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /><circle cx="12" cy="12.5" r="3.3" /></>,
  fork: <path d="M7 3.5v6a2 2 0 0 0 4 0v-6M9 3.5v17M16.5 20.5v-17c-2 1.4-3 3.9-3 6.8 0 1.9.9 3 3 3" />,
  external: <><path d="M13.5 5H19v5.5M19 5l-8 8" /><path d="M17 14v4a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 5 18V9a1.5 1.5 0 0 1 1.5-1.5h4" /></>,
} as const;

export type PictoName = keyof typeof paths;

export function Picto({ name, className = "" }: { name: PictoName; className?: string }) {
  return <svg className={"fiche-picto " + className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">{paths[name]}</svg>;
}

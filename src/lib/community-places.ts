import leCha from "./le-cha-review.json";

export type Photo = { src: string; alt: string; credit: string; source?: string; caption?: string; venueSource?: string };

/** D’où vient un avis. Seuls les avis « spawt », « testimony » et « team » comptent dans la note de la Bande. */
export type ReviewSource = {
  label: string; url?: string;
  kind: "spawt" | "testimony" | "team" | "external" | "example";
};

/** Un avis montré sur le site. `stage` est la ligne sous le nom (stade, ou ce que regarde l’auteur). */
export type Review = {
  id: string; author: string; stage: string; avatar: string;
  score: number | null; text: string;
  ratings: { label: string; value: number }[]; tags: string[];
  source: ReviewSource;
  /** Les photos jointes par l’auteur, comme dans l’app. */
  photos?: Photo[];
};

/** Les horaires au format de la base (`parsePlaceContact`), lundi en premier. */
export type Hours = { day: string; intervals: { open: string; close: string }[] }[];

export type CommunityPlace = {
  slug: string; id: string; name: string; address: string; specialty: string;
  /** Le quartier, dit quand le trajet ne peut pas être calculé. */
  area: string;
  /** Une phrase sur le lieu. */
  description: string;
  /** Position du lieu, pour le trajet depuis le visiteur. */
  position: { lat: number; lng: number; source: string };
  /** Horaires connus hors de la base, avec leur source ; la base reste prioritaire quand elle en a. */
  hours?: { week: Hours; source: string };
  /** La grande photo à gauche de la carte. */
  meal: Photo & { width: number; height: number };
  /** La photo du polaroïd : la devanture ou, à défaut, l’enseigne. Jamais la même image que `meal`. */
  cover: Photo & { fit: "cover" | "logo"; focus?: string };
  /** Le macaron de la légende (logo sourcé). Sans logo, la légende montre l’initiale du lieu.
      `round` : un logo déjà rond (photo de profil) remplit le macaron ; sinon il y tient entier. */
  logo?: Photo & { round?: boolean };
  /** La vignette des boutons de choix. */
  front: Photo; setting?: Photo;
  /** Les trois avis de l’équipe, un par membre : la cuisine, le cadre, le service. */
  reviews: Review[];
};

/* Les avis de l’équipe. Chacun note son regard : ensemble, ils donnent la triple note cuisine, cadre, service,
   les mots de l’app et de la base (décision d’Alexandre du 03/12/2026, qui remplace « expérience » et « déco »).
   Les trois lieux sont des coups de cœur de l’équipe SPAWT ; chacun regarde une chose :
   Stéphanie la cuisine, Alexandre le cadre, Kidam le service. Stéphanie et Kidam ont confié la formulation
   de leurs avis à Alexandre (30/11/2026) ; ils les relisent, notes comprises, avant toute mise en ligne.
   Aucun avis d’une autre plateforme. */
const team = { label: "Coup de cœur de l’équipe SPAWT", kind: "team" as const };
const stephanie = (id: string, score: number, text: string, tags: string[]): Review =>
  ({ id, author: "Stéphanie", stage: "Côté cuisine", avatar: "regale", score, text, ratings: [{ label: "Cuisine", value: score }], tags, source: team });
const kidam = (id: string, score: number, text: string, tags: string[]): Review =>
  ({ id, author: "Kidam", stage: "Côté service", avatar: "ambiance", score, text, ratings: [{ label: "Service", value: score }], tags, source: team });
const alexandre = (id: string, score: number, text: string, tags: string[], photos?: Photo[]): Review =>
  ({ id, author: "Alexandre", stage: "Côté cadre", avatar: "salut", score, text, ratings: [{ label: "Cadre", value: score }], tags, source: team, ...(photos ? { photos } : {}) });

const days = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

export const communityPlaces: CommunityPlace[] = [
  {
    slug: "le-cha", id: leCha.placeId, name: "Le Chā", address: "Rue Paul Langevin · Zone 4, Marcory", area: "Zone 4", specialty: "Asian coffee house",
    description: "Café manga, bao burgers et bubble teas.",
    position: { lat: 5.2875504, lng: -3.9800921, source: "OpenStreetMap, nœud 12633533771" },
    hours: {
      source: "Carte de Le Chā, relevée le 26 novembre 2026",
      week: days.map((day, index) => ({ day, intervals: index === 0 ? [] : [{ open: "12:00", close: index === 4 || index === 5 ? "23:00" : "22:00" }] })),
    },
    meal: { src: "lecha-table-960.webp", width: 960, height: 1280, alt: leCha.photoAlt, credit: "Photo de la visite" },
    cover: { src: "le-cha-devanture.webp", alt: leCha.frontAlt, credit: "Devanture fournie à SPAWT", fit: "cover", focus: "50% 30%" },
    logo: { src: "le-cha-logo-profil.webp", alt: "", credit: "Le Chā · logo repris de l’app SPAWT", round: true },
    front: { src: "le-cha-devanture.webp", alt: leCha.frontAlt, credit: "Devanture fournie à SPAWT" },
    reviews: [
      stephanie("le-cha-stephanie", 5, "Des bao burgers au goût qui sort de l’ordinaire. Ça change de ce qu’on mange d’habitude à Abidjan. Et il y a assez de bubble teas pour revenir les goûter tous.", ["Goût original"]),
      kidam("le-cha-kidam", 4, "Un café où l’on prend son temps. Ambiance calme, parfaite pour un après-midi entre amis. Le service est discret : il faut parfois appeler pour commander.", ["Ambiance calme"]),
      alexandre("le-cha-alexandre", 4, "Une déco manga qui a de la personnalité. Chaque coin a son univers, on a envie de tout prendre en photo.", ["Déco appréciée"],
        [{ src: "lecha-table-480.webp", alt: leCha.photoAlt, credit: "Photo d’Alexandre, prise sur place" }]),
    ],
  },
  {
    slug: "kaiten", id: "a1000000-0000-4000-8000-000000000001", name: "Kaiten",
    address: "Rue du Docteur Blanchard · Zone 4, Marcory", area: "Zone 4", specialty: "Sushi & more",
    description: "Sushis, carpaccios et menu du midi.",
    position: { lat: 5.2962, lng: -3.9948, source: "Base SPAWT" },
    meal: { src: "kaiten-nigiri.webp", width: 1080, height: 547, alt: "Gros plan sur un nigiri servi chez Kaiten.", credit: "Kaiten · galerie SPAWT", source: "https://api.spawt.online/storage/v1/object/public/place-covers/places/a1000000-0000-4000-8000-000000000001/official-20261009-8a6f300bdb3a139c.jpg" },
    cover: { src: "kaiten-enseigne.webp", alt: "L’enseigne du Kaiten.", credit: "Kaiten", source: "https://www.kaiten.ci/fr/menu", fit: "logo" },
    logo: { src: "kaiten-enseigne.webp", alt: "", credit: "Kaiten", source: "https://www.kaiten.ci/fr/menu" },
    front: { src: "kaiten-enseigne.webp", alt: "L’enseigne du Kaiten.", credit: "Kaiten", source: "https://www.kaiten.ci/fr/menu" },
    reviews: [
      stephanie("kaiten-stephanie", 5, "Sushi et carpaccio au niveau. À midi, le menu entrée-plat est le meilleur rapport qualité-prix de la ville.", ["À refaire"]),
      kidam("kaiten-kidam", 5, "Le doyen du japonais à Abidjan, et ça se sent. On y va pour une occasion : whiskies japonais, champagnes. Le soir, l’addition grimpe vite.", ["Ambiance top", "Cher le soir"]),
      alexandre("kaiten-alexandre", 4, "Le lounge cigares a un vrai cachet. Un cadre feutré, où l’on s’installe pour la soirée.", ["Cadre feutré"]),
    ],
  },
  {
    slug: "dipndip", id: "85433084-a972-563c-b9d1-6fac34f776d9", name: "DipnDip",
    address: "Prima Center · Zone 4, Marcory", area: "Prima Center", specialty: "Desserts au chocolat",
    description: "Crêpes et desserts au chocolat, à Prima Center.",
    position: { lat: 5.2952646, lng: -3.983417, source: "OpenStreetMap, centre commercial Prima Center" },
    meal: { src: "dipndip-crepe-illustration.webp", width: 1100, height: 825, alt: "Crêpe nappée de chocolat et garnie de fraises, photographiée à Londres.", caption: "Crêpe chocolat-fraises · illustration, Londres", credit: "Amanda Slater · CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:La_Petite_Bretagne.jpg", venueSource: "https://www.instagram.com/p/DgABPJIg3hl/" },
    cover: { src: "dipndip-prima-center.webp", alt: "L’entrée de la galerie Prima Center à Marcory, où se trouve DipnDip.", credit: "Prima Center · Citizen59 · CC BY-SA 2.0", source: "https://www.flickr.com/photos/t_abdelmoumen/29916948540", fit: "cover", focus: "50% 45%" },
    logo: { src: "dipndip-enseigne.webp", alt: "", credit: "dipndip · Wikimedia Commons", source: "https://commons.wikimedia.org/wiki/File:Dipndip_logo.png" },
    front: { src: "dipndip-enseigne.webp", alt: "Le logo dipndip, lettres brunes et rouges.", credit: "dipndip · Wikimedia Commons", source: "https://commons.wikimedia.org/wiki/File:Dipndip_logo.png" },
    setting: { src: "dipndip-prima-center.webp", alt: "L’entrée de la galerie Prima Center à Marcory.", credit: "Prima Center · Citizen59 · CC BY-SA 2.0", source: "https://www.flickr.com/photos/t_abdelmoumen/29916948540" },
    reviews: [
      stephanie("dipndip-stephanie", 5, "Du chocolat généreux, sans être écœurant. La crêpe fraises-chocolat est mon dessert préféré du moment.", ["Chocolat généreux"]),
      kidam("dipndip-kidam", 4, "La pause sucrée idéale après Prima Center. On commande, on s’installe, et on repart avec le sourire.", ["Pause sucrée"]),
      alexandre("dipndip-alexandre", 4, "Tout est pensé autour du chocolat, jusqu’à la déco. Les couleurs donnent faim avant même de commander.", ["Déco gourmande"]),
    ],
  },
];

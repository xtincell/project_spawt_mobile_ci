import leCha from "./le-cha-review.json";

export type Photo = { src: string; alt: string; credit: string; source?: string; caption?: string; venueSource?: string };

/** D’où vient un avis. Seuls les avis « spawt » et « testimony » comptent dans la note de la Bande. */
export type ReviewSource = {
  label: string; url?: string;
  kind: "spawt" | "testimony" | "external" | "example";
};

/** Un avis montré sur le site. Toujours un avis réel, sauf `kind: "example"` (aperçu local seulement). */
export type Review = {
  id: string; author: string; stage: string; avatar: string;
  score: number | null; text: string;
  ratings: { label: string; value: number }[]; tags: string[];
  source: ReviewSource;
};

export type CommunityPlace = {
  slug: string; id: string; name: string; address: string; specialty: string;
  /** Une phrase sur le lieu, au début du tiroir de la carte. */
  description: string;
  /** La grande photo à gauche de la carte. */
  meal: Photo & { width: number; height: number };
  /** La photo du polaroïd : la devanture ou, à défaut, l’enseigne. Jamais la même image que `meal`. */
  cover: Photo & { fit: "cover" | "logo"; focus?: string };
  /** Le macaron de la légende (logo sourcé). Sans logo, la légende montre l’initiale du lieu.
      `round` : un logo déjà rond (photo de profil) remplit le macaron ; sinon il y tient entier. */
  logo?: Photo & { round?: boolean };
  /** La vignette des boutons de choix. */
  front: Photo; setting?: Photo;
  /** Les avis réels connus du site, du plus récent au plus ancien. */
  reviews: Review[];
};

const kaitenReview = (id: string, score: number, text: string, tags: string[]): Review => ({
  id, author: "Alexandre", stage: "Touriste", avatar: "salut", score, text, ratings: [], tags,
  source: { label: "Avis publié dans SPAWT", kind: "spawt" },
});

export const communityPlaces: CommunityPlace[] = [
  {
    slug: "le-cha", id: leCha.placeId, name: leCha.name, address: "Marcory · Abidjan", specialty: "Asian coffee house",
    description: "Café manga, bao burgers et bubble teas.",
    meal: { src: "lecha-table-960.webp", width: 960, height: 1280, alt: leCha.photoAlt, credit: "Photo de la visite" },
    cover: { src: "le-cha-devanture.webp", alt: leCha.frontAlt, credit: "Devanture fournie à SPAWT", fit: "cover", focus: "50% 30%" },
    logo: { src: "le-cha-logo-profil.webp", alt: "", credit: "Le Chā · logo repris de l’app SPAWT", round: true },
    front: { src: "le-cha-devanture.webp", alt: leCha.frontAlt, credit: "Devanture fournie à SPAWT" },
    reviews: [{
      id: "le-cha-alexandre", author: leCha.author, stage: leCha.stage, avatar: "salut", score: 4,
      text: leCha.quote, ratings: leCha.ratings, tags: ["Goût original", "Déco appréciée"],
      source: { label: "Témoignage confié à SPAWT", kind: "testimony" },
    }],
  },
  {
    slug: "kaiten", id: "a1000000-0000-4000-8000-000000000001", name: "Kaiten",
    address: "Rue du Docteur Blanchard · Zone 4, Marcory", specialty: "Sushi & more",
    description: "Sushis, carpaccios et menu du midi.",
    meal: { src: "kaiten-nigiri.webp", width: 1080, height: 547, alt: "Gros plan sur un nigiri servi chez Kaiten.", credit: "Kaiten · galerie SPAWT", source: "https://api.spawt.online/storage/v1/object/public/place-covers/places/a1000000-0000-4000-8000-000000000001/official-20261009-8a6f300bdb3a139c.jpg" },
    cover: { src: "kaiten-enseigne.webp", alt: "L’enseigne du Kaiten.", credit: "Kaiten", source: "https://www.kaiten.ci/fr/menu", fit: "logo" },
    logo: { src: "kaiten-enseigne.webp", alt: "", credit: "Kaiten", source: "https://www.kaiten.ci/fr/menu" },
    front: { src: "kaiten-enseigne.webp", alt: "L’enseigne du Kaiten.", credit: "Kaiten", source: "https://www.kaiten.ci/fr/menu" },
    // Copie des avis publics de la base (table public_reviews, lus le 30/11/2026) : le site les relit en direct
    // et ne garde cette copie que si la base ne répond pas.
    reviews: [
      kaitenReview("33843a76-8e86-42d7-b25a-0cc21ced2638", 5, "Le doyen du japonais à Abidjan, et ça se sent. Sushi et carpaccio au niveau. Le menu lunch du midi est le meilleur rapport de la ville.", ["À refaire"]),
      kaitenReview("8d44c7c0-a0fb-4c0c-ac37-a8ea15d5d404", 5, "Lounge cigares, carte de whiskies japonais et de champagnes. On y vient pour l’occasion, pas pour dépanner.", ["Ambiance top", "Cher"]),
      kaitenReview("kaiten-carte-du-soir", 4, "La carte grimpe vite le soir. À midi en revanche, l’entrée-plat à 18 000 est une affaire.", ["Cher"]),
    ],
  },
  {
    slug: "dipndip", id: "85433084-a972-563c-b9d1-6fac34f776d9", name: "DipnDip",
    address: "Prima Center · Zone 4, Marcory", specialty: "Desserts au chocolat",
    description: "Crêpes et desserts au chocolat, à Prima Center.",
    meal: { src: "dipndip-crepe-illustration.webp", width: 1100, height: 825, alt: "Crêpe nappée de chocolat et garnie de fraises, photographiée à Londres.", caption: "Crêpe chocolat-fraises · illustration, Londres", credit: "Amanda Slater · CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:La_Petite_Bretagne.jpg", venueSource: "https://www.instagram.com/p/DgABPJIg3hl/" },
    cover: { src: "dipndip-prima-center.webp", alt: "L’entrée de la galerie Prima Center à Marcory, où se trouve DipnDip.", credit: "Prima Center · Citizen59 · CC BY-SA 2.0", source: "https://www.flickr.com/photos/t_abdelmoumen/29916948540", fit: "cover", focus: "50% 45%" },
    logo: { src: "dipndip-enseigne.webp", alt: "", credit: "dipndip · Wikimedia Commons", source: "https://commons.wikimedia.org/wiki/File:Dipndip_logo.png" },
    front: { src: "dipndip-enseigne.webp", alt: "Le logo dipndip, lettres brunes et rouges.", credit: "dipndip · Wikimedia Commons", source: "https://commons.wikimedia.org/wiki/File:Dipndip_logo.png" },
    setting: { src: "dipndip-prima-center.webp", alt: "L’entrée de la galerie Prima Center à Marcory.", credit: "Prima Center · Citizen59 · CC BY-SA 2.0", source: "https://www.flickr.com/photos/t_abdelmoumen/29916948540" },
    reviews: [{
      id: "dipndip-google-2023", author: "Une personne en visite", stage: "Avis Google", avatar: "curieux", score: 4,
      text: "Le chocolat et le service rapide, avec le sourire, ont plu. La salle était un peu bruyante.",
      ratings: [], tags: ["Chocolat apprécié", "Service rapide"],
      source: { label: "Résumé d’un avis Google du 18 mai 2023", url: "https://wanderlog.com/place/details/3601892/dipndip-prima-center", kind: "external" },
    }],
  },
];

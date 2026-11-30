import type { Review } from "./community-places";

/* AVIS D’EXEMPLE — APERÇU LOCAL SEULEMENT.
   Ce module n’est chargé qu’en développement (`npm run dev`) et avec `?exemples` dans l’adresse :
   LeChaReview l’importe derrière `import.meta.env.DEV`, que le build remplace par `false`, si bien qu’il
   n’existe pas dans le site publié. Ces avis ne sont pas réels : chaque carte porte « Exemple » à l’écran.
   Ils servent à juger la pile pleine (trois avis par lieu), en attendant de vrais avis de Stéphanie et Kidam. */

const example = (id: string, author: string, stage: string, avatar: string, score: number, text: string,
  ratings: Review["ratings"], tags: string[]): Review => ({
  id, author, stage, avatar, score, text, ratings, tags,
  source: { label: "Exemple pour l’aperçu, pas un vrai avis", kind: "example" },
});

export const reviewExamples: Record<string, Review[]> = {
  "le-cha": [
    example("exemple-le-cha-stephanie", "Stéphanie", "Explorateur", "ambiance", 4,
      "La déco manga m’a tout de suite plu, on a envie de rester. Dans l’assiette, c’est bon sans être renversant. Le service était un peu lent ce soir-là.",
      [{ label: "Cuisine", value: 4 }, { label: "Cadre", value: 5 }, { label: "Service", value: 3 }], ["Déco appréciée", "Goût original"]),
    example("exemple-le-cha-kidam", "Kidam", "Djidji", "recommande", 3.5,
      "Accueil souriant, mais une longue attente pour commander. Les bouchées à partager valent quand même le détour. J’y retournerai un soir plus calme.",
      [{ label: "Cuisine", value: 4 }, { label: "Cadre", value: 4 }, { label: "Service", value: 2.5 }], ["Service lent", "À partager"]),
  ],
  kaiten: [],
  dipndip: [
    example("exemple-dipndip-stephanie", "Stéphanie", "Explorateur", "ambiance", 4,
      "Un coin dessert lumineux dans la galerie. La crêpe au chocolat est généreuse. Pour la déco, rien de marquant.",
      [], ["Chocolat apprécié"]),
    example("exemple-dipndip-kidam", "Kidam", "Djidji", "recommande", 4,
      "Commande servie en quelques minutes, avec le sourire. Le service rattrape une salle un peu bruyante.",
      [], ["Service rapide"]),
  ],
};

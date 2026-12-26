// Configuration de la vitrine — lecture centralisée des variables d'env Vite.
// Décision : aucun accès direct à import.meta.env ailleurs dans src/ (testable,
// et un seul endroit à auditer quand une variable change de nom).
//
// Seule l'édition publique de marque est lue à distance, sans secret ni cookie.
// Les autres contrats (quiz, stores, légal) restent propres à leur surface.

const env = import.meta.env;

/** Lien App Store — undefined → badge « Bientôt sur » non cliquable. */
export const APPSTORE_URL = env.VITE_APPSTORE_URL || undefined;
/** Lien canonique, indépendant des variables de déploiement. */
export const DOWNLOAD_HELP = "/aide/telechargement";
export const PLAYSTORE_URL = "https://play.google.com/store/apps/details?id=com.upgraders.spawt";

/** Quiz du Palais (site sœur, déjà en ligne). */
export const QUIZ_URL = env.VITE_QUIZ_URL || "https://quiz.spawt.online";

/** Espace des établissements (site sœur) : sa page d'entrée est la connexion. */
export const PRO_URL = "https://pro.spawt.online";

/** Page de la vitrine qui présente SPAWT Pro aux gérants de lieux. */
export const RESTAURATEURS_PATH = "/restaurateurs";

/** Panneau d'administration de l'équipe SPAWT (accès réservé). */
export const ADMIN_URL = "https://admin.spawt.online";

/** Compte Instagram de la marque. */
export const INSTAGRAM_URL = "https://instagram.com/spawt.ci";

/** Contact éditeur (légal, support). */
export const CONTACT_EMAIL = "spawt.ci@gmail.com";

/** Public brand edition only; never the private strategy export. */
export const PUBLIC_BRAND_URL = "https://powerupgraders.com/api/export/LFA-spawt?format=public-brand-v2";

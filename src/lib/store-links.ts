// Liens de sortie vers l'app : la page publique d'un lieu et la fiche Google Play.
import { PLAYSTORE_URL } from "./config";
import type { Entry } from "./pilot-entry";

/** Page publique d'un lieu, à la même adresse que les liens partagés depuis l'app :
 *  un téléphone où SPAWT est installé l'ouvre dans l'app, les autres lisent la page du site. */
export const placeSharePath = (id: string) => "/lieu/" + encodeURIComponent(id);

/** Fiche Google Play de SPAWT. L'origine de la visite suit dans `referrer`, que les rapports
 *  d'acquisition de la Play Console lisent ; aucune donnée personnelle n'y figure. */
export function playStoreLink(entry?: Entry) {
  const url = new URL(PLAYSTORE_URL);
  const origin = new URLSearchParams({
    utm_source: entry && entry.source !== "unknown" ? entry.source : "spawt.online",
    utm_medium: entry?.medium || "site",
  });
  if (entry?.campaign) origin.set("utm_campaign", entry.campaign);
  if (entry?.creative) origin.set("utm_content", entry.creative);
  url.searchParams.set("referrer", origin.toString());
  return url.href;
}

// La carte web est retirée depuis le 06/12/2026 : l'app est sur Google Play.
// En production, nginx redirige déjà /carte ; ce composant couvre une navigation
// faite dans la page (ancien onglet, serveur de développement).
import { useEffect } from "react";
import { Navigate, useSearchParams } from "react-router";
import { placeSharePath } from "../lib/store-links";

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export default function CarteRetiree() {
  const lieu = useSearchParams()[0].get("lieu")?.trim() ?? "";
  const linked = uuid.test(lieu);
  // La page publique d'un lieu est servie par le serveur, hors de l'application React.
  useEffect(() => { if (linked) window.location.replace(placeSharePath(lieu.toLowerCase())); }, [linked, lieu]);
  return linked ? <p role="status">Ouverture de la fiche…</p> : <Navigate to="/" replace />;
}

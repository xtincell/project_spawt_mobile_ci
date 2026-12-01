import { lazy, Suspense } from "react";
import { Navigate, useSearchParams } from "react-router";
import { fichePath, isPlaceId } from "../lib/fiche-lieu";

const MapPage = lazy(() => import("./MapPage"));

/** /carte?lieu=<identifiant> : les liens « Voir la fiche » du site (et les anciens partages) mènent
 *  désormais à la fiche du lieu (/lieux/<identifiant>). Sans identifiant de lieu, la carte s'ouvre comme avant. */
export function CarteOuFiche() {
  const [params] = useSearchParams();
  const lieu = params.get("lieu")?.trim() ?? "";
  if (isPlaceId(lieu)) return <Navigate to={fichePath(lieu.toLowerCase())} replace />;
  return <Suspense fallback={<p>Chargement de la carte…</p>}><MapPage /></Suspense>;
}

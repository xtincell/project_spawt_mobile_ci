import type { RefObject } from "react";
import { Link } from "react-router";
import { cleanAddress, cuisineLabel, fichePath } from "../lib/fiche-lieu";
import type { PublicPlace } from "../lib/public-places";
import "../styles/place-sheet.css";

/** Sur la carte, le lieu choisi tient en un encadré court ; tout le reste est sur sa fiche (/lieux/<id>). */
export function MapPlaceCard({ place, detailRef, onClose }: { place: PublicPlace; detailRef: RefObject<HTMLElement>; onClose: () => void }) {
  const address = place.descriptive_address ? cleanAddress(place.descriptive_address) : null;
  const where = [place.neighborhood, place.city].filter((part, i, all) => part && all.indexOf(part) === i).join(" · ");
  const destination = place.lat !== null && place.lng !== null ? `${place.lat},${place.lng}`
    : address ? [place.name, address, place.city].filter(Boolean).join(", ") : null;
  return <section ref={detailRef} tabIndex={-1} className="spot-detail map-place" aria-label={`Aperçu de ${place.name}`}>
    <button className="spot-detail__close" onClick={onClose} aria-label="Fermer l’aperçu">×</button>
    {where && <p className="map-place__lieu">{where}</p>}
    <h2>{place.name}</h2>
    {place.cuisine.length > 0 && <p className="map-place__genre">{place.cuisine.map(cuisineLabel).join(" · ")}</p>}
    {address && <address>{address}</address>}
    <div className="map-place__actions">
      <Link className="map-place__principal" to={fichePath(place.id)}>Voir la fiche</Link>
      {destination && <a href={"https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(destination)} target="_blank" rel="noopener noreferrer">Itinéraire</a>}
    </div>
  </section>;
}

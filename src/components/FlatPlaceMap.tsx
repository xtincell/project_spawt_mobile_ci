import type { PublicPlace } from '../lib/public-places';

// Web Mercator extent of the locally rendered OpenFreeMap city map, north-up.
const bounds = { west:-4.165, east:-3.76, north:5.53, south:5.20 };
const mercator = (latitude: number) => Math.asinh(Math.tan(latitude * Math.PI / 180));
export function FlatPlaceMap({ place, onOpen }: { place?:PublicPlace; onOpen: () => void }) {
  const x = place?.lng != null ? (place.lng-bounds.west)/(bounds.east-bounds.west) : -1;
  const y = place?.lat != null ? (mercator(bounds.north)-mercator(place.lat))/(mercator(bounds.north)-mercator(bounds.south)) : -1;
  const inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
  const zoom = inside ? 2.8 : 1;
  const offset = (v:number) => Math.max(1-zoom,Math.min(0,.5-v*zoom));
  const left = offset(x), top = offset(y);
  return <div className="flat-place-map">
    <div className="flat-place-map__surface" aria-label="Carte de localisation d’Abidjan">
      <img src="/brand/accueil/carte-abidjan-spawt.webp" alt="" width={1280} height={1048}
        style={{left:left*100+'%',top:top*100+'%',width:zoom*100+'%',height:zoom*100+'%'}} />
      {inside && place && <button data-map-place={place.id} aria-pressed="true" className="flat-place-map__pin" onClick={onOpen}
        aria-label={'Ouvrir la fiche de ' + place.name} style={{left:(x*zoom+left)*100+'%',top:(y*zoom+top)*100+'%'}}>
        <img src="/brand/pin.webp" alt="" width={38} height={48}/><strong>{place.name}</strong></button>}
    </div>
    {place && !inside && <p>{place.name} · {place.descriptive_address || place.city}{place.lat != null && place.lng != null && ` · ${place.lat}, ${place.lng}`}</p>}
    <small>OpenFreeMap · © OpenMapTiles · © les contributeurs d’OpenStreetMap (ODbL)</small>
  </div>;
}

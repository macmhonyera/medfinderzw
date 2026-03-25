/**
 * Distance utilities for MedFinderZW.
 * All calculations assume the WGS-84 ellipsoid (standard GPS).
 */

// ─── Haversine ────────────────────────────────────────────────────────────────

/**
 * Returns the great-circle distance in kilometres between two coordinates.
 * Accurate to ~0.5 % over the distances we care about (< 50 km).
 */
export function haversineKm(
  lat1: number, lon1: number,
  lat2: number, lon2: number,
): number {
  const R    = 6371; // Earth radius, km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

// ─── Formatting ───────────────────────────────────────────────────────────────

/**
 * Human-readable distance:  "350 m"  |  "1.2 km"  |  "12 km"
 */
export function formatDistance(km: number | string | undefined | null): string {
  const n = Number(km);
  if (km == null || isNaN(n)) return '— km';
  if (n < 0.1)  return `${Math.round(n * 1000)} m`;
  if (n < 1.0)  return `${Math.round(n * 1000)} m`;
  if (n < 10.0) return `${n.toFixed(1)} km`;
  return `${Math.round(n)} km`;
}

/**
 * Short label used inside compact UI elements:  "350m"  |  "1.2km"
 */
export function formatDistanceShort(km: number | string | undefined | null): string {
  const n = Number(km);
  if (km == null || isNaN(n)) return '—';
  if (n < 1.0) return `${Math.round(n * 1000)}m`;
  if (n < 10)  return `${n.toFixed(1)}km`;
  return `${Math.round(n)}km`;
}

// ─── Region helpers ───────────────────────────────────────────────────────────

export interface MapRegion {
  latitude:       number;
  longitude:      number;
  latitudeDelta:  number;
  longitudeDelta: number;
}

/**
 * Compute the MapView `region` that fits all `coords` with optional padding.
 * Falls back to a small region centred on `centerLat/Lng` when empty.
 */
export function fitRegion(
  coords:       Array<{ lat: number; lng: number }>,
  centerLat:    number,
  centerLng:    number,
  paddingFactor = 1.4,
): MapRegion {
  if (coords.length === 0) {
    return {
      latitude:       centerLat,
      longitude:      centerLng,
      latitudeDelta:  0.04,
      longitudeDelta: 0.04,
    };
  }

  const lats = coords.map((c) => c.lat);
  const lngs = coords.map((c) => c.lng);

  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const midLat = (minLat + maxLat) / 2;
  const midLng = (minLng + maxLng) / 2;

  const latDelta = Math.max((maxLat - minLat) * paddingFactor, 0.01);
  const lngDelta = Math.max((maxLng - minLng) * paddingFactor, 0.01);

  return {
    latitude:       midLat,
    longitude:      midLng,
    latitudeDelta:  latDelta,
    longitudeDelta: lngDelta,
  };
}

/**
 * Axis-aligned bounding box for a given centre + radius.
 * Used for quick pre-filtering before exact Haversine checks.
 */
export function boundingBox(lat: number, lng: number, radiusKm: number) {
  const latDelta = radiusKm / 111.32;
  const lngDelta = radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180));
  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLng: lng - lngDelta,
    maxLng: lng + lngDelta,
  };
}

// ─── Known Zimbabwean cities (fallback when GPS is denied) ────────────────────

export interface CityCoords {
  name: string;
  lat:  number;
  lng:  number;
}

export const ZW_CITIES: CityCoords[] = [
  { name: 'Harare',       lat: -17.8292, lng: 31.0522 },
  { name: 'Bulawayo',     lat: -20.1503, lng: 28.5853 },
  { name: 'Mutare',       lat: -18.9707, lng: 32.6709 },
  { name: 'Gweru',        lat: -19.4536, lng: 29.8149 },
  { name: 'Kwekwe',       lat: -18.9284, lng: 29.8192 },
  { name: 'Masvingo',     lat: -20.0619, lng: 30.8277 },
  { name: 'Chinhoyi',     lat: -17.3595, lng: 30.2002 },
  { name: 'Bindura',      lat: -17.3032, lng: 31.3289 },
  { name: 'Marondera',    lat: -18.1857, lng: 31.5520 },
  { name: 'Chegutu',      lat: -18.1413, lng: 30.1462 },
];

/** Default when everything fails. */
export const HARARE_CBD: CityCoords = ZW_CITIES[0];

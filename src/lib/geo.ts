/*
 * Țările, orașele și rutele vin din baza de date (vezi lib/ref.ts și lib/places.ts).
 * Aici rămâne doar calculul distanței.
 */

/** Cât e mai lung drumul pe șosea decât linia dreaptă, în medie, în Europa. */
export const ROAD = 1.3;

/** Distanța în linie dreaptă (km). */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

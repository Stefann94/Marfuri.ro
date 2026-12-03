import { sql, type SQLWrapper } from "drizzle-orm";

/** cât de departe de oraș mai e „pe ruta ta” (km în linie dreaptă) */
export const NEAR_KM = 60;

/** Distanța în linie dreaptă, în SQL. */
export const distSql = (lat: SQLWrapper, lng: SQLWrapper, p: { lat: number; lng: number }) =>
  sql<number>`(12742 * asin(least(1, sqrt(power(sin(radians(${lat} - ${p.lat}::float8) / 2), 2) + cos(radians(${p.lat}::float8)) * cos(radians(${lat})) * power(sin(radians(${lng} - ${p.lng}::float8) / 2), 2)))))`;

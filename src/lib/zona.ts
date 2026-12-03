import { cache } from "react";
import { cookies } from "next/headers";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { userRoutes, userZones } from "@/db/schema";
import { findCityByName } from "./places";

/* Zona omului: orașul lui, cât de departe caută și rutele pe care le face des.
   Cu cont stă în baza de date; fără cont, doar orașul, într-un cookie. */

export const CITY_COOKIE = "mf_oras";
export const RADII = [50, 100, 200] as const;
export const DEFAULT_RADIUS = 100;
export const MAX_ROUTES = 10;

export type Want = "marfa" | "camioane" | "ambele";
export type Zone = { country: string; city: string; lat: number; lng: number; radiusKm: number | null; want: Want };
/** Un capăt de rută; fără oraș = toată țara. */
export type End = { country: string; city: string | null; lat: number | null; lng: number | null };
export type UserRoute = { id: number; from: End; to: End };

export const getZone = cache(async (userId: number): Promise<Zone | null> => {
  const [z] = await db.select().from(userZones).where(eq(userZones.userId, userId)).limit(1);
  return z ? { country: z.country, city: z.city, lat: z.lat, lng: z.lng, radiusKm: z.radiusKm, want: z.want as Want } : null;
});

export const getRoutes = cache(async (userId: number): Promise<UserRoute[]> => {
  const rows = await db.select().from(userRoutes).where(eq(userRoutes.userId, userId)).orderBy(asc(userRoutes.id)).limit(MAX_ROUTES);
  return rows.map((r) => ({
    id: r.id,
    from: { country: r.fromCountry, city: r.fromCity, lat: r.fromLat, lng: r.fromLng },
    to: { country: r.toCountry, city: r.toCity, lat: r.toLat, lng: r.toLng },
  }));
});

/** Orașul ales de un vizitator fără cont. */
export async function visitorZone(): Promise<Zone | null> {
  const [country, city] = ((await cookies()).get(CITY_COOKIE)?.value ?? "").split("|");
  if (!/^[A-Z]{2}$/.test(country ?? "") || !city) return null;
  const c = await findCityByName(country, city);
  return c ? { country, city: c.name, lat: c.lat, lng: c.lng, radiusKm: DEFAULT_RADIUS, want: "ambele" } : null;
}

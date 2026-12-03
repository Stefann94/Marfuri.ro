"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { userRoutes, userZones } from "@/db/schema";
import { getCurrentUser } from "./auth";
import { findCityByName } from "./places";
import { getRef } from "./ref";
import { CITY_COOKIE, DEFAULT_RADIUS, MAX_ROUTES, RADII, type End } from "./zona";

export type ZoneState = { error?: string; ok?: boolean };

const str = (fd: FormData, k: string, max = 120) => String(fd.get(k) ?? "").trim().slice(0, max);

async function end(fd: FormData, cityKey: string, countryKey: string): Promise<End | null> {
  const country = (await getRef()).countryByCode(str(fd, countryKey, 2))?.code;
  if (!country) return null;
  const name = str(fd, cityKey);
  if (!name) return { country, city: null, lat: null, lng: null };
  const c = await findCityByName(country, name);
  return c ? { country, city: c.name, lat: c.lat, lng: c.lng } : null;
}

async function myId() {
  const user = await getCurrentUser();
  if (!user) redirect("/cont/autentificare?next=/cont/zona");
  return user.id;
}

const refresh = () => {
  revalidatePath("/");
  revalidatePath("/cont/zona");
};

/** Orașul ales direct pe prima pagină: cu cont se salvează în cont, fără cont într-un cookie. */
export async function setCity(_: ZoneState, fd: FormData): Promise<ZoneState> {
  const e = await end(fd, "oras", "tara");
  if (!e?.city || e.lat == null || e.lng == null) return { error: "Alege orașul din listă." };
  const user = await getCurrentUser();
  if (user) {
    const at = { country: e.country, city: e.city, lat: e.lat, lng: e.lng, updatedAt: new Date() };
    await db.insert(userZones).values({ userId: user.id, radiusKm: DEFAULT_RADIUS, want: "ambele", ...at }).onConflictDoUpdate({ target: userZones.userId, set: at });
  } else {
    (await cookies()).set(CITY_COOKIE, `${e.country}|${e.city}`, { path: "/", sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production", maxAge: 180 * 86_400 });
  }
  refresh();
  return { ok: true };
}

export async function saveZone(_: ZoneState, fd: FormData): Promise<ZoneState> {
  const userId = await myId();
  const e = await end(fd, "oras", "tara");
  if (!e?.city || e.lat == null || e.lng == null) return { error: "Alege orașul în care ești." };
  const km = Number(str(fd, "km", 5));
  const radiusKm = (RADII as readonly number[]).includes(km) ? km : null;
  const w = str(fd, "vreau", 10);
  const want = w === "camioane" || w === "ambele" ? w : "marfa";
  const values = { country: e.country, city: e.city, lat: e.lat, lng: e.lng, radiusKm, want, updatedAt: new Date() };
  await db.insert(userZones).values({ userId, ...values }).onConflictDoUpdate({ target: userZones.userId, set: values });
  refresh();
  return { ok: true };
}

export async function addRoute(_: ZoneState, fd: FormData): Promise<ZoneState> {
  const userId = await myId();
  const [a, b] = await Promise.all([end(fd, "din_oras", "din_tara"), end(fd, "spre_oras", "spre_tara")]);
  if (!a) return { error: "Alege de unde pleci." };
  if (!b) return { error: "Alege unde ajungi." };
  if (a.country === b.country && a.city === b.city) return { error: "Alege două locuri diferite." };
  const mine = await db.select().from(userRoutes).where(eq(userRoutes.userId, userId));
  if (mine.length >= MAX_ROUTES) return { error: `Poți avea cel mult ${MAX_ROUTES} rute. Șterge una ca să adaugi alta.` };
  const key = (x: { country: string; city: string | null }) => `${x.country}|${x.city ?? ""}`;
  const same = [key(a), key(b)].sort().join();
  if (mine.some((r) => [key({ country: r.fromCountry, city: r.fromCity }), key({ country: r.toCountry, city: r.toCity })].sort().join() === same)) {
    return { error: "Ruta asta e deja în listă, dus-întors." };
  }
  await db.insert(userRoutes).values({
    userId,
    fromCountry: a.country,
    fromCity: a.city,
    fromLat: a.lat,
    fromLng: a.lng,
    toCountry: b.country,
    toCity: b.city,
    toLat: b.lat,
    toLng: b.lng,
  });
  refresh();
  return { ok: true };
}

export async function deleteRoute(id: number) {
  const userId = await myId();
  await db.delete(userRoutes).where(and(eq(userRoutes.id, id), eq(userRoutes.userId, userId)));
  refresh();
}

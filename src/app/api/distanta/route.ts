import { haversineKm } from "@/lib/geo";
import { findCityByName } from "@/lib/places";

export const dynamic = "force-dynamic";

/** Cât e mai lung drumul pe șosea decât linia dreaptă, în medie, în Europa. */
const ROAD = 1.3;

/** Distanța aproximativă pe șosea dintre două orașe: ?din=RO&oras_din=Cluj-Napoca&spre=DE&oras_spre=München */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const get = (k: string) => (p.get(k) ?? "").trim().slice(0, 120);
  const cc = (k: string) => get(k).toUpperCase().slice(0, 2);
  try {
    const [a, b] = await Promise.all([findCityByName(cc("din"), get("oras_din")), findCityByName(cc("spre"), get("oras_spre"))]);
    if (!a || !b) return Response.json({ ok: false, motiv: "Nu am găsit unul dintre orașe." }, { status: 404 });
    const km = haversineKm(a.lat, a.lng, b.lat, b.lng) * ROAD;
    return Response.json({ ok: true, km: km < 100 ? Math.round(km) : Math.round(km / 10) * 10 }, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
  } catch (e) {
    console.error("distanta", e);
    return Response.json({ ok: false, motiv: "Nu am putut calcula acum. Mai încearcă o dată." }, { status: 500 });
  }
}

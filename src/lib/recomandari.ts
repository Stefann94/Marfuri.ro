import { and, count, eq, gte, ne, sql, type SQL, type SQLWrapper } from "drizzle-orm";
import { db } from "@/db";
import { companies, loads, trucks } from "@/db/schema";
import { openLoad, openTruck } from "./cereri";
import { ROAD, haversineKm } from "./geo";
import { NEAR_KM, distSql } from "./geo-sql";
import { slugify } from "./text";
import type { End, UserRoute, Zone } from "./zona";

/* Ofertele de pe prima pagină, mereu din cele deschise din baza de date, cel mult 12:
   - întâi cele de pe rutele omului (dus-întors);
   - cu oraș: cele de pe raza aleasă, cele mai apropiate primele; dacă sunt mai puțin de 12, rândul se completează
     cu următoarele ca distanță, ca să nu fie niciodată gol;
   - fără oraș: cele publicate în ultimele 3 zile, amestecate (altele la fiecare vizită), apoi cele mai noi. */

/** Câte zile are o ofertă „nouă” pentru amestecul de pe prima pagină. */
const FRESH_DAYS = 3;

export const SHOWN = 12;

const nearEnd = (country: SQLWrapper, lat: SQLWrapper, lng: SQLWrapper, e: End): SQL =>
  e.lat != null && e.lng != null ? sql`coalesce(${distSql(lat, lng, { lat: e.lat, lng: e.lng })} <= ${NEAR_KM}, false)` : sql`${country} = ${e.country}`;

export const directions = (routes: UserRoute[]) => routes.flatMap((r) => [{ from: r.from, to: r.to }, { from: r.to, to: r.from }]);

/** Marfa de pe o direcție. */
export const loadOn = (d: { from: End; to: End }): SQL =>
  sql`(${nearEnd(loads.fromCountry, loads.fromLat, loads.fromLng, d.from)} and ${nearEnd(loads.toCountry, loads.toLat, loads.toLng, d.to)})`;

/** Camionul de pe o direcție (destinația lui n-are coordonate: o comparăm după țară și oraș). */
const truckOn = (d: { from: End; to: End }): SQL =>
  sql`(${nearEnd(trucks.fromCountry, trucks.fromLat, trucks.fromLng, d.from)} and (${trucks.toCountry} is null or (${trucks.toCountry} = ${d.to.country}${d.to.city ? sql` and (${trucks.toCitySlug} is null or ${trucks.toCitySlug} = ${slugify(d.to.city)})` : sql``})))`;

const anyOf = (list: SQL[]): SQL => (list.length ? sql`(${sql.join(list, sql` or `)})` : sql`false`);

/** Câți km are drumul, aproximativ; null dacă nu știm coordonatele. */
export const roadKm = (a: { lat: number | null; lng: number | null }, b: { lat: number | null; lng: number | null }) =>
  a.lat == null || a.lng == null || b.lat == null || b.lng == null ? null : haversineKm(a.lat, a.lng, b.lat, b.lng) * ROAD;

export type Offer = {
  id: number;
  kind: "marfa" | "camion";
  fromCity: string;
  fromCountry: string;
  toCity: string | null;
  toCountry: string | null;
  date: string;
  dateTo: string | null;
  vehicle: string;
  tons: number | null;
  price: number | null;
  currency: string;
  /** km de la orașul omului până la încărcare (pe șosea) */
  away: number | null;
  /** în zona aleasă (false = adăugată ca să se umple rândul) */
  inZone: boolean;
  /** lungimea drumului (doar la marfă) */
  km: number | null;
  onRoute: boolean;
  /** firma care a publicat oferta */
  firm: string;
  verified: boolean;
  created: Date;
};

const inZone = (country: SQLWrapper, dist: SQL<number> | null, zone: Zone | null): SQL | undefined =>
  !zone || !dist ? undefined : zone.radiusKm == null ? sql`${country} = ${zone.country}` : sql`coalesce(${dist} * ${ROAD}::float8 <= ${zone.radiusKm}, false)`;

/** Ordinea: pe rută, apoi în zonă și cele mai apropiate; fără oraș, cele noi amestecate. */
function order(on: SQL, routes: UserRoute[], zoneHit: SQL | undefined, dist: SQL<number> | null, created: SQLWrapper, id: SQLWrapper): SQL[] {
  const fresh = sql`${created} >= now() - make_interval(days => ${FRESH_DAYS})`;
  return [
    ...(routes.length ? [sql`${on} desc`] : []),
    ...(zoneHit ? [sql`${zoneHit} desc`] : []),
    ...(dist ? [sql`${dist} asc nulls last`] : [sql`${fresh} desc`, sql`case when ${fresh} then random() end`]),
    sql`${created} desc`,
    sql`${id} desc`,
  ];
}

export async function recommendLoads(zone: Zone | null, routes: UserRoute[], companyId?: number): Promise<Offer[]> {
  const dist = zone ? distSql(loads.fromLat, loads.fromLng, zone) : null;
  const on = anyOf(directions(routes).map(loadOn));
  const hit = inZone(loads.fromCountry, dist, zone);
  const where = and(openLoad(), companyId ? ne(loads.companyId, companyId) : undefined);
  const rows = await db
    .select({
      id: loads.id,
      fromCity: loads.fromCity,
      fromCountry: loads.fromCountry,
      fromLat: loads.fromLat,
      fromLng: loads.fromLng,
      toCity: loads.toCity,
      toCountry: loads.toCountry,
      toLat: loads.toLat,
      toLng: loads.toLng,
      date: loads.loadDate,
      vehicle: loads.vehicle,
      tons: loads.weightT,
      price: loads.price,
      currency: loads.currency,
      onRoute: sql<boolean>`${on}`,
      inZone: hit ? sql<boolean>`${hit}` : sql<boolean>`true`,
      firm: companies.name,
      verified: sql<boolean>`${companies.verifiedAt} is not null`,
      created: loads.createdAt,
    })
    .from(loads)
    .innerJoin(companies, eq(companies.id, loads.companyId))
    .where(where)
    .orderBy(...order(on, routes, hit, dist, loads.createdAt, loads.id))
    .limit(SHOWN);
  return rows.map((r) => ({
    ...r,
    kind: "marfa",
    dateTo: null,
    away: zone ? roadKm(zone, { lat: r.fromLat, lng: r.fromLng }) : null,
    km: roadKm({ lat: r.fromLat, lng: r.fromLng }, { lat: r.toLat, lng: r.toLng }),
  }));
}

export async function recommendTrucks(zone: Zone | null, routes: UserRoute[], companyId?: number): Promise<Offer[]> {
  const dist = zone ? distSql(trucks.fromLat, trucks.fromLng, zone) : null;
  const on = anyOf(directions(routes).map(truckOn));
  const hit = inZone(trucks.fromCountry, dist, zone);
  const where = and(openTruck(), companyId ? ne(trucks.companyId, companyId) : undefined);
  const rows = await db
    .select({
      id: trucks.id,
      fromCity: trucks.fromCity,
      fromCountry: trucks.fromCountry,
      fromLat: trucks.fromLat,
      fromLng: trucks.fromLng,
      toCity: trucks.toCity,
      toCountry: trucks.toCountry,
      date: trucks.availableFrom,
      dateTo: trucks.availableTo,
      vehicle: trucks.vehicle,
      tons: trucks.capacityT,
      onRoute: sql<boolean>`${on}`,
      inZone: hit ? sql<boolean>`${hit}` : sql<boolean>`true`,
      firm: companies.name,
      verified: sql<boolean>`${companies.verifiedAt} is not null`,
      created: trucks.createdAt,
    })
    .from(trucks)
    .innerJoin(companies, eq(companies.id, trucks.companyId))
    .where(where)
    .orderBy(...order(on, routes, hit, dist, trucks.createdAt, trucks.id))
    .limit(SHOWN);
  return rows.map((r) => ({ ...r, kind: "camion", price: null, currency: "EUR", away: zone ? roadKm(zone, { lat: r.fromLat, lng: r.fromLng }) : null, km: null }));
}

/** Câte oferte sunt în zonă și pe fiecare rută (pentru pagina din cont). */
export async function zoneCounts(zone: Zone | null, routes: UserRoute[], companyId: number) {
  const n = async (w: SQL | undefined) => (await db.select({ n: count() }).from(loads).where(and(openLoad(), w)))[0].n;
  const [nearLoads, nearTrucks, ...perRoute] = await Promise.all([
    zone ? n(and(ne(loads.companyId, companyId), inZone(loads.fromCountry, distSql(loads.fromLat, loads.fromLng, zone), zone))) : 0,
    zone
      ? db
          .select({ n: count() })
          .from(trucks)
          .where(and(openTruck(), ne(trucks.companyId, companyId), inZone(trucks.fromCountry, distSql(trucks.fromLat, trucks.fromLng, zone), zone)))
          .then((r) => r[0].n)
      : 0,
    ...routes.map((r) => n(anyOf(directions([r]).map(loadOn)))),
  ]);
  return { near: { loads: nearLoads, trucks: nearTrucks }, perRoute };
}

/** Piața pe o direcție: câte mărfuri sunt acum și prețul obișnuit din ultimele 60 de zile. */
export async function routeMarket(d: { from: End; to: End }) {
  const [row] = await db
    .select({
      open: sql<number>`count(*) filter (where ${openLoad()})::int`,
      price: sql<number | null>`percentile_cont(0.5) within group (order by ${loads.price}) filter (where ${loads.price} is not null and ${loads.currency} = 'EUR')`,
    })
    .from(loads)
    .where(and(loadOn(d), gte(loads.createdAt, sql`now() - interval '60 days'`)));
  return { open: row.open, price: row.price == null ? null : Math.round(row.price / 10) * 10 };
}

/** Câte mărfuri noi au apărut azi pe rutele omului. */
export async function newOnRoutes(routes: UserRoute[], companyId: number) {
  if (!routes.length) return 0;
  const [row] = await db
    .select({ n: count() })
    .from(loads)
    .where(and(openLoad(), ne(loads.companyId, companyId), gte(loads.createdAt, sql`(date_trunc('day', now() at time zone 'Europe/Bucharest') at time zone 'Europe/Bucharest')`), anyOf(directions(routes).map(loadOn))));
  return row.n;
}

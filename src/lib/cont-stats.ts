import { alias } from "drizzle-orm/pg-core";
import { and, asc, count, eq, gte, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { companies, loads, trucks, users } from "@/db/schema";
import { memo } from "./memo";
import { ROAD } from "./geo";
import { addDaysISO, todayISO } from "./format";
import { newOnRoutes, roadKm } from "./recomandari";
import type { UserRoute } from "./zona";

/* Cifrele contului de pe prima pagină: cursa următoare, ce e de făcut, ultimele 30 de zile. */

const ownCo = alias(companies, "own_co");
const accCo = alias(companies, "acc_co");
const accUser = alias(users, "acc_user");

export type NextTrip = {
  date: string;
  fromCity: string;
  fromCountry: string;
  toCity: string | null;
  toCountry: string | null;
  vehicle: string;
  tons: number | null;
  price: number | null;
  company: string;
  phone: string | null;
};

/** Cea mai apropiată cursă acceptată: cu cine e și la ce număr răspunde celălalt. */
export async function nextTrip(companyId: number): Promise<NextTrip | null> {
  const today = todayISO();
  const contact = (t: typeof loads | typeof trucks) => ({
    company: sql<string>`case when ${t.companyId} = ${companyId} then coalesce(${accCo.name}, '') else ${ownCo.name} end`,
    phone: sql<string | null>`case when ${t.companyId} = ${companyId} then coalesce(${accUser.phone}, ${accCo.phone}) else coalesce(${t.contactPhone}, ${ownCo.phone}) end`,
  });
  const [[l], [t]] = await Promise.all([
    db
      .select({ date: loads.loadDate, fromCity: loads.fromCity, fromCountry: loads.fromCountry, toCity: loads.toCity, toCountry: loads.toCountry, vehicle: loads.vehicle, tons: loads.weightT, price: sql<number | null>`coalesce(${loads.price}, ${loads.acceptPrice})`, ...contact(loads) })
      .from(loads)
      .innerJoin(ownCo, eq(ownCo.id, loads.companyId))
      .leftJoin(accCo, eq(accCo.id, loads.acceptedByCompanyId))
      .leftJoin(accUser, eq(accUser.id, loads.acceptedByUserId))
      .where(and(eq(loads.status, "accepted"), or(eq(loads.companyId, companyId), eq(loads.acceptedByCompanyId, companyId)), gte(loads.loadDate, today)))
      .orderBy(asc(loads.loadDate), asc(loads.id))
      .limit(1),
    db
      .select({ date: trucks.availableFrom, fromCity: trucks.fromCity, fromCountry: trucks.fromCountry, toCity: trucks.toCity, toCountry: trucks.toCountry, vehicle: trucks.vehicle, tons: trucks.capacityT, price: trucks.acceptPrice, ...contact(trucks) })
      .from(trucks)
      .innerJoin(ownCo, eq(ownCo.id, trucks.companyId))
      .leftJoin(accCo, eq(accCo.id, trucks.acceptedByCompanyId))
      .leftJoin(accUser, eq(accUser.id, trucks.acceptedByUserId))
      .where(and(eq(trucks.status, "accepted"), or(eq(trucks.companyId, companyId), eq(trucks.acceptedByCompanyId, companyId)), gte(trucks.availableFrom, today)))
      .orderBy(asc(trucks.availableFrom), asc(trucks.id))
      .limit(1),
  ]);
  return l && t ? (t.date < l.date ? t : l) : (l ?? t ?? null);
}

export type Todo = { kind: "accepted" | "expiring" | "new"; n: number; city?: string; what?: "marfa" | "camion"; tomorrow?: boolean };

/** Ce are de făcut: cine i-a acceptat ofertele, ce anunț dispare, ce e nou pe rutele lui. */
export async function todos(companyId: number, routes: UserRoute[]): Promise<Todo[]> {
  const today = todayISO();
  const week = sql`now() - interval '7 days'`;
  const acc = (t: typeof loads | typeof trucks) =>
    db.select({ n: count() }).from(t).where(and(eq(t.companyId, companyId), eq(t.status, "accepted"), gte(t.acceptedAt, week)));
  // o ofertă rămâne în liste până a doua zi după dată; camionul, până la capătul perioadei lui
  const last = sql<string>`to_char(greatest(${trucks.availableFrom} + 1, coalesce(${trucks.availableTo}, ${trucks.availableFrom})), 'YYYY-MM-DD')`;
  const [[al], [at], ls, ts, fresh] = await Promise.all([
    acc(loads),
    acc(trucks),
    db.select({ city: loads.fromCity, last: sql<string>`to_char(${loads.loadDate} + 1, 'YYYY-MM-DD')` }).from(loads).where(and(eq(loads.companyId, companyId), eq(loads.status, "active"))),
    db.select({ city: trucks.fromCity, last }).from(trucks).where(and(eq(trucks.companyId, companyId), eq(trucks.status, "active"))),
    newOnRoutes(routes, companyId),
  ]);
  const out: Todo[] = [];
  if (al.n + at.n) out.push({ kind: "accepted", n: al.n + at.n });
  const soon = [...ls.map((x) => ({ ...x, what: "marfa" as const })), ...ts.map((x) => ({ ...x, what: "camion" as const }))]
    .filter((x) => x.last >= today && x.last <= addDaysISO(today, 1))
    .sort((a, b) => a.last.localeCompare(b.last));
  if (soon.length) out.push({ kind: "expiring", n: soon.length, city: soon[0].city, what: soon[0].what, tomorrow: soon[0].last === today });
  if (fresh) out.push({ kind: "new", n: fresh });
  return out;
}

export type Month = { shipper: boolean; trips: number; money: number; km: number; perKm: number | null; site: number | null };

/** Media site-ului, în €/km, din ofertele cu preț din ultimele 30 de zile. */
const siteAverage = () =>
  memo("medie-km", 600_000, async () => {
    const rows = await db
      .select({ price: loads.price, fromLat: loads.fromLat, fromLng: loads.fromLng, toLat: loads.toLat, toLng: loads.toLng })
      .from(loads)
      .where(and(gte(loads.createdAt, sql`now() - interval '30 days'`), sql`${loads.price} is not null`, eq(loads.currency, "EUR"), inArray(loads.status, ["active", "accepted"])))
      .limit(5000);
    let money = 0;
    let km = 0;
    for (const r of rows) {
      const d = roadKm({ lat: r.fromLat, lng: r.fromLng }, { lat: r.toLat, lng: r.toLng });
      if (!d || d < 30 * ROAD) continue;
      money += r.price ?? 0;
      km += d;
    }
    return km > 0 ? money / km : null;
  });

/** Ultimele 30 de zile: curse, bani, km și media pe km. Pentru cine a făcut curse (sau a trimis marfă). */
export async function lastMonth(companyId: number): Promise<Month> {
  const month = sql`now() - interval '30 days'`;
  const [ls, ts, site] = await Promise.all([
    db
      .select({ mine: sql<boolean>`${loads.companyId} = ${companyId}`, price: sql<number | null>`coalesce(${loads.price}, ${loads.acceptPrice})`, fromLat: loads.fromLat, fromLng: loads.fromLng, toLat: loads.toLat, toLng: loads.toLng })
      .from(loads)
      .where(and(eq(loads.status, "accepted"), gte(loads.acceptedAt, month), or(eq(loads.companyId, companyId), eq(loads.acceptedByCompanyId, companyId)))),
    db
      .select({ mine: sql<boolean>`${trucks.companyId} = ${companyId}`, price: trucks.acceptPrice })
      .from(trucks)
      .where(and(eq(trucks.status, "accepted"), gte(trucks.acceptedAt, month), or(eq(trucks.companyId, companyId), eq(trucks.acceptedByCompanyId, companyId)))),
    siteAverage(),
  ]);
  // marfa mea = plătesc eu; camionul meu = încasez eu
  const trips = [
    ...ls.map((r) => ({ pays: r.mine, price: r.price, km: roadKm({ lat: r.fromLat, lng: r.fromLng }, { lat: r.toLat, lng: r.toLng }) })),
    ...ts.map((r) => ({ pays: !r.mine, price: r.price, km: null as number | null })),
  ];
  const paid = trips.filter((t) => t.pays);
  const earned = trips.filter((t) => !t.pays);
  const shipper = paid.length > earned.length;
  const use = shipper ? paid : earned;
  const priced = use.filter((t) => t.price && t.km && t.km > 20);
  const pricedKm = priced.reduce((s, t) => s + (t.km ?? 0), 0);
  return {
    shipper,
    trips: use.length,
    money: use.reduce((s, t) => s + (t.price ?? 0), 0),
    km: Math.round(use.reduce((s, t) => s + (t.km ?? 0), 0)),
    perKm: pricedKm > 0 ? priced.reduce((s, t) => s + (t.price ?? 0), 0) / pricedKm : null,
    site,
  };
}

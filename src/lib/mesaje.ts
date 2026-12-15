import { and, asc, count, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { companies, conversations, loads, messages, trucks } from "@/db/schema";
import { notify } from "./inbox";

/**
 * Mesajele dintre firme. Fiecare conversație e despre un anunț (o marfă sau un camion)
 * și are două firme: cea care a publicat anunțul și cea care i-a scris.
 */

export type Ad = {
  kind: "marfa" | "camion";
  id: number;
  href: string;
  from: string;
  fromCc: string;
  to: string | null;
  toCc: string | null;
  date: string;
  price: number | null;
  currency: string;
  meta: string;
  status: string;
  vehicle: string;
  photoIds: string[];
};

type AdRow = {
  id: number;
  fromCity: string;
  fromCountry: string;
  toCity: string | null;
  toCountry: string | null;
  status: string;
  vehicle: string;
  photoIds: string[];
};

const adFromLoad = (l: AdRow & { loadDate: string; price: number | null; currency: string; weightT: number | null; goods: string | null }): Ad => ({
  kind: "marfa",
  id: l.id,
  href: `/marfuri/${l.id}`,
  from: l.fromCity,
  fromCc: l.fromCountry,
  to: l.toCity,
  toCc: l.toCountry,
  date: l.loadDate,
  price: l.price,
  currency: l.currency,
  meta: [l.weightT != null ? `${String(l.weightT).replace(".", ",")} t` : null, l.goods].filter(Boolean).join(" · "),
  status: l.status,
  vehicle: l.vehicle,
  photoIds: l.photoIds,
});

const adFromTruck = (t: AdRow & { availableFrom: string; capacityT: number | null }): Ad => ({
  kind: "camion",
  id: t.id,
  href: `/camioane/${t.id}`,
  from: t.fromCity,
  fromCc: t.fromCountry,
  to: t.toCity,
  toCc: t.toCountry,
  date: t.availableFrom,
  price: null,
  currency: "EUR",
  meta: t.capacityT != null ? `${String(t.capacityT).replace(".", ",")} t` : "",
  status: t.status,
  vehicle: t.vehicle,
  photoIds: t.photoIds,
});

const loadCols = {
  id: loads.id,
  fromCity: loads.fromCity,
  fromCountry: loads.fromCountry,
  toCity: loads.toCity,
  toCountry: loads.toCountry,
  status: loads.status,
  vehicle: loads.vehicle,
  photoIds: loads.photoIds,
  loadDate: loads.loadDate,
  price: loads.price,
  currency: loads.currency,
  weightT: loads.weightT,
  goods: loads.goods,
};
const truckCols = {
  id: trucks.id,
  fromCity: trucks.fromCity,
  fromCountry: trucks.fromCountry,
  toCity: trucks.toCity,
  toCountry: trucks.toCountry,
  status: trucks.status,
  vehicle: trucks.vehicle,
  photoIds: trucks.photoIds,
  availableFrom: trucks.availableFrom,
  capacityT: trucks.capacityT,
};

export type ConvItem = {
  id: number;
  mine: boolean; // anunțul e al meu
  ad: Ad | null;
  other: { id: number; name: string; verified: boolean };
  last: { body: string; kind: string; amount: number | null; currency: string | null; fromMe: boolean; at: Date } | null;
  unread: number;
  lastAt: Date;
};

/** Conversațiile firmei, cele mai noi primele. */
export async function listConversations(companyId: number, filter: "toate" | "necitite" | "marfa" | "camion" = "toate"): Promise<ConvItem[]> {
  const convs = await db
    .select()
    .from(conversations)
    .where(or(eq(conversations.ownerCompanyId, companyId), eq(conversations.otherCompanyId, companyId)))
    .orderBy(desc(conversations.lastAt))
    .limit(200);
  if (!convs.length) return [];
  const ids = convs.map((c) => c.id);
  const otherIds = [...new Set(convs.map((c) => (c.ownerCompanyId === companyId ? c.otherCompanyId : c.ownerCompanyId)))];
  const loadIds = convs.flatMap((c) => (c.loadId ? [c.loadId] : []));
  const truckIds = convs.flatMap((c) => (c.truckId ? [c.truckId] : []));

  const [cos, ls, ts, lasts, unread] = await Promise.all([
    db.select({ id: companies.id, name: companies.name, verifiedAt: companies.verifiedAt }).from(companies).where(inArray(companies.id, otherIds)),
    loadIds.length ? db.select(loadCols).from(loads).where(inArray(loads.id, loadIds)) : [],
    truckIds.length ? db.select(truckCols).from(trucks).where(inArray(trucks.id, truckIds)) : [],
    db.execute<{ conversation_id: number; body: string; kind: string; amount: number | null; currency: string | null; from_company_id: number; created_at: string }>(
      sql`select distinct on (conversation_id) conversation_id, body, kind, amount, currency, from_company_id, created_at
          from messages where conversation_id in ${sql.raw(`(${ids.join(",")})`)}
          order by conversation_id, created_at desc, id desc`,
    ),
    db
      .select({ id: messages.conversationId, n: count() })
      .from(messages)
      .where(and(inArray(messages.conversationId, ids), eq(messages.toCompanyId, companyId), isNull(messages.readAt)))
      .groupBy(messages.conversationId),
  ]);
  const coById = new Map(cos.map((c) => [c.id, c]));
  const lById = new Map(ls.map((l) => [l.id, adFromLoad(l)]));
  const tById = new Map(ts.map((t) => [t.id, adFromTruck(t)]));
  const lastById = new Map(lasts.rows.map((m) => [Number(m.conversation_id), m]));
  const unreadById = new Map(unread.map((u) => [u.id, u.n]));

  const items = convs.map((c): ConvItem => {
    const otherId = c.ownerCompanyId === companyId ? c.otherCompanyId : c.ownerCompanyId;
    const co = coById.get(otherId);
    const m = lastById.get(c.id);
    return {
      id: c.id,
      mine: c.ownerCompanyId === companyId,
      ad: (c.loadId && lById.get(c.loadId)) || (c.truckId && tById.get(c.truckId)) || null,
      other: { id: otherId, name: co?.name ?? "Firmă ștearsă", verified: co?.verifiedAt != null },
      last: m ? { body: m.body, kind: m.kind, amount: m.amount, currency: m.currency, fromMe: Number(m.from_company_id) === companyId, at: new Date(m.created_at) } : null,
      unread: unreadById.get(c.id) ?? 0,
      lastAt: c.lastAt,
    };
  });
  // o conversație deschisă cu „Scrie firmei”, dar fără niciun mesaj, o vede doar cine a deschis-o
  const visible = items.filter((i) => i.last || !i.mine);
  if (filter === "necitite") return visible.filter((i) => i.unread > 0);
  if (filter === "marfa" || filter === "camion") return visible.filter((i) => i.ad?.kind === filter);
  return visible;
}

export type Msg = {
  id: number;
  kind: "text" | "offer" | "system";
  body: string;
  amount: number | null;
  currency: string | null;
  offerStatus: string | null;
  fromMe: boolean;
  at: Date;
  readAt: Date | null;
};

export type Firm = {
  id: number;
  name: string;
  slug: string;
  verified: boolean;
  vatCode: string | null;
  kind: string;
  city: string;
  country: string;
  phone: string | null;
  since: number;
  fleet: number | null;
  ads: number;
  together: number;
};

export type Thread = { id: number; mine: boolean; ad: Ad | null; other: Firm; messages: Msg[] };

/** O conversație cu mesajele ei, dacă firma face parte din ea. */
export async function getThread(id: number, companyId: number): Promise<Thread | null> {
  const [c] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, id), or(eq(conversations.ownerCompanyId, companyId), eq(conversations.otherCompanyId, companyId))));
  if (!c) return null;
  const otherId = c.ownerCompanyId === companyId ? c.otherCompanyId : c.ownerCompanyId;
  const pair = (col: typeof loads.companyId | typeof trucks.companyId, acc: typeof loads.acceptedByCompanyId | typeof trucks.acceptedByCompanyId) =>
    or(and(eq(col, companyId), eq(acc, otherId)), and(eq(col, otherId), eq(acc, companyId)));

  const [rows, [co], [l], [t], [{ n: adsL }], [{ n: adsT }], [{ n: togL }], [{ n: togT }]] = await Promise.all([
    db.select().from(messages).where(eq(messages.conversationId, id)).orderBy(asc(messages.createdAt), asc(messages.id)),
    db.select().from(companies).where(eq(companies.id, otherId)),
    c.loadId ? db.select(loadCols).from(loads).where(eq(loads.id, c.loadId)) : [undefined],
    c.truckId ? db.select(truckCols).from(trucks).where(eq(trucks.id, c.truckId)) : [undefined],
    db.select({ n: count() }).from(loads).where(and(eq(loads.companyId, otherId), eq(loads.status, "active"))),
    db.select({ n: count() }).from(trucks).where(and(eq(trucks.companyId, otherId), eq(trucks.status, "active"))),
    db.select({ n: count() }).from(loads).where(pair(loads.companyId, loads.acceptedByCompanyId)),
    db.select({ n: count() }).from(trucks).where(pair(trucks.companyId, trucks.acceptedByCompanyId)),
  ]);
  if (!co) return null;
  return {
    id: c.id,
    mine: c.ownerCompanyId === companyId,
    ad: l ? adFromLoad(l) : t ? adFromTruck(t) : null,
    other: {
      id: co.id,
      name: co.name,
      slug: co.slug,
      verified: co.verifiedAt != null,
      vatCode: co.vatCode,
      kind: co.kind,
      city: co.city,
      country: co.country,
      phone: co.phone,
      since: co.createdAt.getFullYear(),
      fleet: co.fleetSize,
      ads: adsL + adsT,
      together: togL + togT,
    },
    messages: rows.map((m) => ({
      id: m.id,
      kind: (["text", "offer", "system"].includes(m.kind) ? m.kind : "text") as Msg["kind"],
      body: m.body,
      amount: m.amount,
      currency: m.currency,
      offerStatus: m.offerStatus,
      fromMe: m.fromCompanyId === companyId,
      at: m.createdAt,
      readAt: m.readAt,
    })),
  };
}

/** Marchează ca citite mesajele primite într-o conversație. */
export async function markThreadRead(id: number, companyId: number) {
  await db
    .update(messages)
    .set({ readAt: new Date() })
    .where(and(eq(messages.conversationId, id), eq(messages.toCompanyId, companyId), isNull(messages.readAt)));
}

/** Găsește sau deschide conversația despre un anunț, între firma anunțului și cealaltă firmă. */
export async function openConversation(ad: { kind: "marfa" | "camion"; id: number; ownerId: number }, otherId: number) {
  const where =
    ad.kind === "marfa"
      ? and(eq(conversations.loadId, ad.id), eq(conversations.otherCompanyId, otherId))
      : and(eq(conversations.truckId, ad.id), eq(conversations.otherCompanyId, otherId));
  const [found] = await db.select({ id: conversations.id }).from(conversations).where(where);
  if (found) return found.id;
  const [made] = await db
    .insert(conversations)
    .values({ loadId: ad.kind === "marfa" ? ad.id : null, truckId: ad.kind === "camion" ? ad.id : null, ownerCompanyId: ad.ownerId, otherCompanyId: otherId })
    .onConflictDoNothing()
    .returning({ id: conversations.id });
  if (made) return made.id;
  const [again] = await db.select({ id: conversations.id }).from(conversations).where(where);
  return again.id;
}

/** Scrie un mesaj în conversație și o mută sus în listă. */
export async function postMessage(
  conv: { id: number; ownerCompanyId: number; otherCompanyId: number },
  fromId: number,
  m: { kind: "text" | "offer" | "system"; body: string; amount?: number | null; currency?: string | null },
) {
  const toId = fromId === conv.ownerCompanyId ? conv.otherCompanyId : conv.ownerCompanyId;
  const [row] = await db
    .insert(messages)
    .values({
      conversationId: conv.id,
      fromCompanyId: fromId,
      toCompanyId: toId,
      kind: m.kind,
      body: m.body,
      amount: m.amount ?? null,
      currency: m.currency ?? null,
      offerStatus: m.kind === "offer" ? "pending" : null,
    })
    .returning({ id: messages.id });
  await db.update(conversations).set({ lastAt: new Date() }).where(eq(conversations.id, conv.id));
  return { id: row.id, toId };
}

export async function getConversationRow(id: number, companyId: number) {
  const [c] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, id), or(eq(conversations.ownerCompanyId, companyId), eq(conversations.otherCompanyId, companyId))));
  return c ?? null;
}

/** Traseul anunțului din conversație, pentru notificări („Cluj-Napoca → Stuttgart”). */
export const routeOf = async (c: { loadId: number | null; truckId: number | null }) => {
  if (c.loadId) {
    const [l] = await db.select({ from: loads.fromCity, to: loads.toCity }).from(loads).where(eq(loads.id, c.loadId));
    return l ? `${l.from} → ${l.to}` : "";
  }
  if (c.truckId) {
    const [t] = await db.select({ from: trucks.fromCity, to: trucks.toCity }).from(trucks).where(eq(trucks.id, c.truckId));
    return t ? `${t.from} → ${t.to ?? "oriunde"}` : "";
  }
  return "";
};

/**
 * După „Acceptă cursa” / „Acceptă camionul” de pe anunț: conversația se deschide singură,
 * cu un mesaj de la site, iar firma care a publicat primește o notificare.
 */
export async function afterAccept(kind: "marfa" | "camion", adId: number, ownerId: number, by: { companyId: number; companyName: string }, detail: string) {
  const convId = await openConversation({ kind, id: adId, ownerId }, by.companyId);
  const conv = { id: convId, ownerCompanyId: ownerId, otherCompanyId: by.companyId };
  await postMessage(conv, by.companyId, { kind: "system", body: `${by.companyName} a acceptat ${kind === "marfa" ? "cursa" : "camionul"}. ${detail}`.trim() });
  const route = await routeOf({ loadId: kind === "marfa" ? adId : null, truckId: kind === "camion" ? adId : null });
  const [co] = await db.select({ phone: companies.phone }).from(companies).where(eq(companies.id, by.companyId));
  await notify(ownerId, {
    kind: "offer",
    title: `${by.companyName} a acceptat ${kind === "marfa" ? "cursa ta" : "camionul tău"}`,
    body: [route, detail, co?.phone ? `Telefon: ${co.phone}` : null].filter(Boolean).join(" · "),
    href: `/cont/mesaje/${convId}`,
    action: "Deschide conversația",
  });
}

import { and, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { messages, notifications } from "@/db/schema";

const KINDS = ["load", "offer", "doc", "rating"] as const;
type Kind = (typeof KINDS)[number];

/** Pentru bara de sus: ultimele notificări ale firmei și câte mesaje necitite are. */
export async function navInbox(companyId: number) {
  const [rows, [{ unread }]] = await Promise.all([
    db
      .select({
        id: notifications.id,
        kind: notifications.kind,
        title: notifications.title,
        body: notifications.body,
        href: notifications.href,
        createdAt: notifications.createdAt,
        readAt: notifications.readAt,
      })
      .from(notifications)
      .where(eq(notifications.companyId, companyId))
      .orderBy(desc(notifications.createdAt))
      .limit(6),
    db
      .select({ unread: count() })
      .from(messages)
      .where(and(eq(messages.toCompanyId, companyId), isNull(messages.readAt))),
  ]);
  return {
    unreadMessages: unread,
    notifications: rows.map((n) => ({
      id: String(n.id),
      kind: (KINDS.includes(n.kind as Kind) ? n.kind : "doc") as Kind,
      title: n.title,
      text: n.body,
      href: `/cont/notificari/${n.id}`,
      createdAt: n.createdAt,
      unread: !n.readAt,
    })),
  };
}

/** Marchează ca citite toate notificările firmei. */
export async function markNotificationsRead(companyId: number) {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.companyId, companyId), isNull(notifications.readAt)));
}

/* ------------------------------------------------------------ pagina de notificări */

/**
 * Tipurile de notificări, pe două grupuri: „Curse” (ce se întâmplă cu anunțurile) și „Mărfuri.ro” (platforma).
 * `kind` din baza de date → categoria din stânga paginii.
 */
export const CATEGORIES = [
  { key: "rute", group: "Curse", label: "Pe rutele mele", kinds: ["load"] },
  { key: "oferte", group: "Curse", label: "Oferte și acceptări", kinds: ["offer"] },
  { key: "anunturi", group: "Curse", label: "Anunțurile mele", kinds: ["ad"] },
  { key: "evaluari", group: "Curse", label: "Evaluări", kinds: ["rating"] },
  { key: "abonament", group: "Mărfuri.ro", label: "Abonament și plăți", kinds: ["plan", "pay"] },
  { key: "siguranta", group: "Mărfuri.ro", label: "Cont și siguranță", kinds: ["security"] },
  { key: "verificare", group: "Mărfuri.ro", label: "Verificarea firmei", kinds: ["verify", "doc"] },
  { key: "noutati", group: "Mărfuri.ro", label: "Noutăți", kinds: ["news", "works"] },
] as const;
export type CategoryKey = (typeof CATEGORIES)[number]["key"];

/** Eticheta mică de deasupra titlului: de unde vine notificarea. */
export const SOURCE: Record<string, string> = {
  load: "Pe rutele mele",
  offer: "Oferte",
  ad: "Anunțurile mele",
  rating: "Evaluări",
  plan: "Mărfuri.ro · Abonament",
  pay: "Mărfuri.ro · Plăți",
  security: "Mărfuri.ro · Siguranță",
  verify: "Mărfuri.ro · Verificare",
  doc: "Mărfuri.ro · Documente",
  news: "Mărfuri.ro · Noutăți",
  works: "Mărfuri.ro · Lucrări",
};
export const isPlatform = (kind: string) => SOURCE[kind]?.startsWith("Mărfuri.ro") ?? false;

const cols = {
  id: notifications.id,
  kind: notifications.kind,
  title: notifications.title,
  body: notifications.body,
  href: notifications.href,
  action: notifications.action,
  href2: notifications.href2,
  action2: notifications.action2,
  urgent: notifications.urgent,
  createdAt: notifications.createdAt,
  readAt: notifications.readAt,
};
export type Notification = {
  id: number;
  kind: string;
  title: string;
  body: string;
  href: string | null;
  action: string | null;
  href2: string | null;
  action2: string | null;
  urgent: boolean;
  createdAt: Date;
  readAt: Date | null;
};

/** Lista paginii (cel mult 200), filtrată pe categorie sau doar necitite, plus câte necitite are fiecare categorie. */
export async function listNotifications(companyId: number, filter: CategoryKey | "toate" | "necitite") {
  const cat = CATEGORIES.find((c) => c.key === filter);
  const where = and(
    eq(notifications.companyId, companyId),
    cat ? inArray(notifications.kind, [...cat.kinds]) : undefined,
    filter === "necitite" ? isNull(notifications.readAt) : undefined,
  );
  const [items, unread, all] = await Promise.all([
    db.select(cols).from(notifications).where(where).orderBy(desc(notifications.createdAt), desc(notifications.id)).limit(200),
    db
      .select({ kind: notifications.kind, n: count() })
      .from(notifications)
      .where(and(eq(notifications.companyId, companyId), isNull(notifications.readAt)))
      .groupBy(notifications.kind),
    db.select({ kind: notifications.kind, n: count() }).from(notifications).where(eq(notifications.companyId, companyId)).groupBy(notifications.kind),
  ]);
  const byKind = (rows: { kind: string; n: number }[]) => new Map(rows.map((r) => [r.kind, r.n]));
  const u = byKind(unread);
  const a = byKind(all);
  const sum = (m: Map<string, number>, kinds: readonly string[]) => kinds.reduce((s, k) => s + (m.get(k) ?? 0), 0);
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c.key, { unread: sum(u, c.kinds), all: sum(a, c.kinds) }])) as Record<CategoryKey, { unread: number; all: number }>;
  const totalUnread = [...u.values()].reduce((s, n) => s + n, 0);
  const totalAll = [...a.values()].reduce((s, n) => s + n, 0);
  // banda roșie: urgențele necitite, oricare ar fi filtrul
  const urgent = await db
    .select(cols)
    .from(notifications)
    .where(and(eq(notifications.companyId, companyId), eq(notifications.urgent, true), isNull(notifications.readAt)))
    .orderBy(desc(notifications.createdAt))
    .limit(1);
  return { items: items as Notification[], counts, totalUnread, totalAll, urgent: (urgent[0] as Notification | undefined) ?? null };
}

/** O notificare a firmei; o marchează citită. */
export async function openNotification(id: number, companyId: number) {
  const [n] = await db.select(cols).from(notifications).where(and(eq(notifications.id, id), eq(notifications.companyId, companyId)));
  if (!n) return null;
  if (!n.readAt) await db.update(notifications).set({ readAt: new Date() }).where(eq(notifications.id, id));
  return n as Notification;
}

/** Trimite o notificare unei firme. */
export async function notify(
  companyId: number,
  n: { kind: string; title: string; body?: string; href?: string; action?: string; href2?: string; action2?: string; urgent?: boolean },
) {
  await db.insert(notifications).values({
    companyId,
    kind: n.kind,
    title: n.title.slice(0, 160),
    body: n.body ?? "",
    href: n.href ?? null,
    action: n.action ?? null,
    href2: n.href2 ?? null,
    action2: n.action2 ?? null,
    urgent: n.urgent ?? false,
  });
}

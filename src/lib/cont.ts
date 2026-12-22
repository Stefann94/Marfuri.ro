import { cache } from "react";
import { and, count, eq, gt, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { companies, conversations, loads, messages, notifications, sessions, trucks } from "@/db/schema";

/** Datele firmei și cifrele din coloana contului (o singură dată pe cerere). */
export const contInfo = cache(async (companyId: number, userId: number) => {
  const [[firm], [msg], [notif], [l], [t], [la], [ta], [conv], [ses]] = await Promise.all([
    db
      .select({
        kind: companies.kind,
        country: companies.country,
        city: companies.city,
        address: companies.address,
        phone: companies.phone,
        email: companies.email,
        website: companies.website,
        description: companies.description,
        fleetSize: companies.fleetSize,
        regNumber: companies.regNumber,
        createdAt: companies.createdAt,
      })
      .from(companies)
      .where(eq(companies.id, companyId))
      .limit(1),
    db.select({ n: count() }).from(messages).where(and(eq(messages.toCompanyId, companyId), isNull(messages.readAt))),
    db.select({ n: count() }).from(notifications).where(and(eq(notifications.companyId, companyId), isNull(notifications.readAt))),
    db.select({ n: count() }).from(loads).where(and(eq(loads.companyId, companyId), eq(loads.status, "active"))),
    db.select({ n: count() }).from(trucks).where(and(eq(trucks.companyId, companyId), eq(trucks.status, "active"))),
    db.select({ n: count() }).from(loads).where(eq(loads.acceptedByCompanyId, companyId)),
    db.select({ n: count() }).from(trucks).where(eq(trucks.acceptedByCompanyId, companyId)),
    db.select({ n: count() }).from(conversations).where(or(eq(conversations.ownerCompanyId, companyId), eq(conversations.otherCompanyId, companyId))),
    db.select({ n: count() }).from(sessions).where(and(eq(sessions.userId, userId), gt(sessions.expiresAt, new Date()))),
  ]);
  return {
    firm,
    unreadMessages: msg.n,
    unreadNotifications: notif.n,
    activeAds: l.n + t.n,
    accepted: la.n + ta.n,
    conversations: conv.n,
    sessions: ses.n,
  };
});

export type ContInfo = Awaited<ReturnType<typeof contInfo>>;

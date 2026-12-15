"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { conversations, loads, messages, trucks } from "@/db/schema";
import { getCurrentUser } from "./auth";
import { fmtPrice } from "./format";
import { notify } from "./inbox";
import { getConversationRow, openConversation, postMessage, routeOf } from "./mesaje";

export type SendState = { error?: string; sent?: number };

const clean = (v: FormDataEntryValue | null, max: number) =>
  String(v ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);

async function me() {
  const user = await getCurrentUser();
  if (!user) redirect("/cont/autentificare?next=/cont/mesaje");
  return user;
}


/** „Scrie firmei” de pe pagina unui anunț: deschide (sau găsește) conversația și te duce în ea. */
export async function startConversation(kind: "marfa" | "camion", adId: number) {
  const user = await getCurrentUser();
  const back = kind === "marfa" ? `/marfuri/${adId}` : `/camioane/${adId}`;
  if (!user) redirect(`/cont/autentificare?next=${encodeURIComponent(back)}`);
  const [ad] =
    kind === "marfa"
      ? await db.select({ ownerId: loads.companyId }).from(loads).where(eq(loads.id, adId))
      : await db.select({ ownerId: trucks.companyId }).from(trucks).where(eq(trucks.id, adId));
  if (!ad) redirect(back);
  if (ad.ownerId === user.company.id) redirect("/cont/mesaje");
  const id = await openConversation({ kind, id: adId, ownerId: ad.ownerId }, user.company.id);
  redirect(`/cont/mesaje/${id}`);
}

/** Un mesaj obișnuit. */
export async function sendMessage(convId: number, _: SendState, fd: FormData): Promise<SendState> {
  const user = await me();
  const conv = await getConversationRow(convId, user.company.id);
  if (!conv) return { error: "Conversația nu mai există." };
  const body = clean(fd.get("text"), 2000);
  if (!body) return { error: "Scrie un mesaj." };
  const { id } = await postMessage(conv, user.company.id, { kind: "text", body });
  revalidatePath("/cont/mesaje", "layout");
  return { sent: id };
}

/** O ofertă de preț (sau o contraofertă): înlocuiește ofertele încă deschise din conversație. */
export async function sendOffer(convId: number, _: SendState, fd: FormData): Promise<SendState> {
  const user = await me();
  const conv = await getConversationRow(convId, user.company.id);
  if (!conv) return { error: "Conversația nu mai există." };
  const amount = Math.round(Number(String(fd.get("suma") ?? "").replace(/[.\s]/g, "").replace(",", ".")));
  if (!Number.isFinite(amount) || amount < 1 || amount > 1_000_000) return { error: "Scrie prețul, în euro." };
  const note = clean(fd.get("nota"), 500);

  await db
    .update(messages)
    .set({ offerStatus: "replaced" })
    .where(and(eq(messages.conversationId, conv.id), eq(messages.kind, "offer"), eq(messages.offerStatus, "pending")));
  const { id, toId } = await postMessage(conv, user.company.id, { kind: "offer", body: note, amount, currency: "EUR" });
  const route = await routeOf(conv);
  await notify(toId, {
    kind: "offer",
    title: `Ofertă nouă: ${fmtPrice(amount, "EUR")} de la ${user.company.name}`,
    body: route ? `Pentru ${route}.${note ? ` „${note.slice(0, 120)}”` : ""}` : note,
    href: `/cont/mesaje/${conv.id}`,
    action: "Răspunde la ofertă",
  });
  revalidatePath("/cont/mesaje", "layout");
  return { sent: id };
}

/**
 * „Acceptă” / „Refuză” pe o ofertă primită. Acceptarea închide anunțul (dacă mai e activ):
 * cursa trece la firma care nu l-a publicat, cu prețul din ofertă.
 */
export async function answerOffer(msgId: number, accept: boolean) {
  const user = await me();
  const [m] = await db
    .select({ id: messages.id, conversationId: messages.conversationId, fromCompanyId: messages.fromCompanyId, amount: messages.amount, currency: messages.currency })
    .from(messages)
    .where(and(eq(messages.id, msgId), eq(messages.toCompanyId, user.company.id), eq(messages.kind, "offer"), eq(messages.offerStatus, "pending")));
  if (!m?.conversationId) return;
  const conv = await getConversationRow(m.conversationId, user.company.id);
  if (!conv) return;

  const done = await db
    .update(messages)
    .set({ offerStatus: accept ? "accepted" : "declined" })
    .where(and(eq(messages.id, m.id), eq(messages.offerStatus, "pending")))
    .returning({ id: messages.id });
  if (!done.length) return;

  const price = fmtPrice(m.amount, m.currency ?? "EUR") ?? "";
  const route = await routeOf(conv);
  let closed = false;
  if (accept) {
    const values = {
      status: "accepted",
      acceptedByCompanyId: conv.otherCompanyId,
      acceptedAt: new Date(),
      acceptPrice: m.amount,
      acceptNote: "Preț stabilit în mesaje",
      updatedAt: new Date(),
    };
    if (conv.loadId) closed = (await db.update(loads).set(values).where(and(eq(loads.id, conv.loadId), eq(loads.status, "active"))).returning({ id: loads.id })).length > 0;
    if (conv.truckId) closed = (await db.update(trucks).set(values).where(and(eq(trucks.id, conv.truckId), eq(trucks.status, "active"))).returning({ id: trucks.id })).length > 0;
  }
  await postMessage(conv, user.company.id, {
    kind: "system",
    body: accept
      ? `${user.company.name} a acceptat oferta de ${price}.${closed ? " Anunțul s-a închis: cursa e a voastră." : ""}`
      : `${user.company.name} a refuzat oferta de ${price}.`,
  });
  await notify(m.fromCompanyId, {
    kind: "offer",
    title: accept ? `${user.company.name} a acceptat prețul tău` : `${user.company.name} a refuzat oferta ta`,
    body: [route, price].filter(Boolean).join(" · "),
    href: `/cont/mesaje/${conv.id}`,
    action: "Deschide conversația",
  });
  if (closed) await tellOthers(conv, route);
  revalidatePath("/cont/mesaje", "layout");
}

/** Celelalte firme care au scris pe același anunț află că s-a dat altcuiva. */
async function tellOthers(conv: { id: number; loadId: number | null; truckId: number | null; ownerCompanyId: number }, route: string) {
  const others = await db
    .select({ id: conversations.id, ownerCompanyId: conversations.ownerCompanyId, otherCompanyId: conversations.otherCompanyId })
    .from(conversations)
    .where(conv.loadId ? eq(conversations.loadId, conv.loadId) : eq(conversations.truckId, conv.truckId!));
  for (const o of others.filter((o) => o.id !== conv.id)) {
    await postMessage(o, o.ownerCompanyId, { kind: "system", body: "Anunțul s-a dat altei firme. Mulțumim pentru ofertă!" });
    await db
      .update(messages)
      .set({ offerStatus: "replaced" })
      .where(and(eq(messages.conversationId, o.id), eq(messages.kind, "offer"), inArray(messages.offerStatus, ["pending"])));
    await notify(o.otherCompanyId, { kind: "offer", title: `${route || "Anunțul"} s-a dat altei firme`, body: "Firma a ales altă ofertă.", href: `/cont/mesaje/${o.id}`, action: "Vezi conversația" });
  }
}

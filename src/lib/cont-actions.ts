"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { companies, sessions, users } from "@/db/schema";
import { currentSessionId, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { getRef } from "@/lib/ref";

export type ContState = { ok?: string; error?: string; at?: number };

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);
const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const phoneOk = (p: string) => p.replace(/\D/g, "").length >= 9;
/* în descriere nu punem telefoane sau linkuri: contactul stă în caseta lui */
const areContact = (t: string) => /(\d[\s.-]?){9,}/.test(t) || /(https?:\/\/|www\.)/i.test(t);

function refresh(slug: string) {
  revalidatePath("/cont", "layout");
  revalidatePath(`/firme/${slug}`);
}

/** Firma mea: tipul, sediul, flota și descrierea. Numele, CUI-ul și Nr. Reg. Com. vin de la ANAF și nu se schimbă aici. */
export async function saveFirma(_: ContState, fd: FormData): Promise<ContState> {
  const user = await requireUser("/cont/firma");
  const kind = str(fd, "kind", 20);
  const city = str(fd, "city", 80);
  const address = str(fd, "address", 200);
  const description = str(fd, "description", 600);
  const fleetRaw = str(fd, "fleetSize", 6);
  const fleet = fleetRaw === "" ? null : Number(fleetRaw);
  const { kinds } = await getRef();
  if (kind && !kinds.some((k) => k.code === kind)) return { error: "Alege tipul firmei." };
  if (!city) return { error: "Scrie orașul în care e sediul." };
  if (fleet != null && (!Number.isInteger(fleet) || fleet < 0 || fleet > 5000)) return { error: "Numărul de camioane nu pare corect." };
  if (areContact(description)) return { error: "Fără telefoane sau linkuri în descriere; pune-le la „Contact”." };
  await db
    .update(companies)
    .set({ ...(kind ? { kind } : {}), city, address: address || null, description: description || null, fleetSize: fleet })
    .where(eq(companies.id, user.company.id));
  refresh(user.company.slug);
  return { ok: "Am salvat datele firmei.", at: Date.now() };
}

/** Firma mea: telefonul, e-mailul și site-ul firmei. */
export async function saveContact(_: ContState, fd: FormData): Promise<ContState> {
  const user = await requireUser("/cont/firma");
  const phone = str(fd, "phone", 40);
  const email = str(fd, "email", 160).toLowerCase();
  let website = str(fd, "website", 200);
  if (phone && !phoneOk(phone)) return { error: "Telefonul pare prea scurt." };
  if (email && !emailOk(email)) return { error: "Adresa de e-mail nu pare corectă." };
  if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`;
  if (website && !/^https?:\/\/[^\s/]+\.[^\s]{2,}/i.test(website)) return { error: "Adresa site-ului nu pare corectă." };
  await db
    .update(companies)
    .set({ phone: phone || null, email: email || null, website: website || null })
    .where(eq(companies.id, user.company.id));
  refresh(user.company.slug);
  return { ok: "Am salvat contactul.", at: Date.now() };
}

/** Setări: numele, telefonul și e-mailul cu care intri în cont. */
export async function saveEu(_: ContState, fd: FormData): Promise<ContState> {
  const user = await requireUser("/cont/setari");
  const name = str(fd, "name", 120);
  const phone = str(fd, "phone", 40);
  const email = str(fd, "email", 160).toLowerCase();
  if (name.length < 2) return { error: "Scrie-ți numele." };
  if (!phoneOk(phone)) return { error: "Telefonul pare prea scurt." };
  if (!emailOk(email)) return { error: "Adresa de e-mail nu pare corectă." };
  if (email !== user.email) {
    const [taken] = await db.select({ id: users.id }).from(users).where(and(eq(users.email, email), ne(users.id, user.id))).limit(1);
    if (taken) return { error: "Există deja un cont cu acest e-mail." };
  }
  await db.update(users).set({ name, phone, email }).where(eq(users.id, user.id));
  revalidatePath("/", "layout");
  return { ok: "Am salvat datele tale.", at: Date.now() };
}

/** Setări: parola nouă (cu parola de acum). */
export async function schimbaParola(_: ContState, fd: FormData): Promise<ContState> {
  const user = await requireUser("/cont/setari");
  const now = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  const again = String(fd.get("again") ?? "");
  const [row] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, user.id)).limit(1);
  if (!row || !(await verifyPassword(now, row.hash))) return { error: "Parola de acum nu e corectă." };
  if (next.length < 8) return { error: "Parola nouă trebuie să aibă cel puțin 8 caractere." };
  if (next !== again) return { error: "Cele două parole noi nu sunt la fel." };
  await db.update(users).set({ passwordHash: await hashPassword(next) }).where(eq(users.id, user.id));
  return { ok: "Am schimbat parola.", at: Date.now() };
}

/** Setări: ieși din cont de pe toate celelalte dispozitive (rămâi intrat doar aici). */
export async function iesiCelelalte(): Promise<void> {
  const user = await requireUser("/cont/setari");
  const sid = await currentSessionId();
  if (!sid) return;
  await db.delete(sessions).where(and(eq(sessions.userId, user.id), ne(sessions.id, sid)));
  revalidatePath("/cont/setari");
}

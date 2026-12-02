import { createHash } from "node:crypto";
import { and, count, desc, eq, gt, lt, lte } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { loginFails } from "@/db/schema";

/* Blocarea după parole greșite: 5 greșeli de pe aceeași adresă IP, în 24 de ore, opresc intrarea 24 de ore. */

export const MAX_FAILS = 5;
const DAY = 24 * 60 * 60 * 1000;

const keyOf = (email: string) => createHash("sha256").update(email).digest("hex");

/** Adresa celui care cere pagina. La IPv6 ținem doar rețeaua (primele 4 grupuri), ca să nu se ocolească blocarea. */
export function ipKey(raw: string) {
  const ip = raw.trim().toLowerCase().replace(/^::ffff:(?=\d+\.)/, "");
  if (!ip.includes(":")) return ip.slice(0, 64) || "necunoscut";
  const [a, b = ""] = ip.split("%")[0].split("::");
  const left = a ? a.split(":") : [];
  const right = b ? b.split(":") : [];
  const all = ip.includes("::") ? [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right] : left;
  return `${all.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

export async function clientIp() {
  const h = await headers();
  // x-real-ip îl pune găzduirea (Vercel); la x-forwarded-for ultima adresă e cea văzută de serverul nostru
  return ipKey(h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",").pop() ?? "");
}

/** Până când e blocată adresa, sau null. */
export async function bannedUntil(ip: string, beforeId?: number): Promise<Date | null> {
  const rows = await db
    .select({ at: loginFails.createdAt })
    .from(loginFails)
    .where(beforeId ? and(eq(loginFails.ip, ip), lt(loginFails.id, beforeId)) : eq(loginFails.ip, ip))
    .orderBy(desc(loginFails.id))
    .limit(MAX_FAILS);
  if (rows.length < MAX_FAILS) return null;
  const newest = rows[0].at.getTime();
  const oldest = rows[MAX_FAILS - 1].at.getTime();
  const until = newest + DAY;
  return newest - oldest <= DAY && until > Date.now() ? new Date(until) : null;
}

/**
 * Notează încercarea ÎNAINTE de verificarea parolei, ca nici cererile trimise deodată să nu treacă de limită.
 * `banned` înseamnă că alte 5 greșeli au fost deja notate între timp: parola nu se mai verifică.
 */
export async function beginAttempt(ip: string, email: string) {
  await db.delete(loginFails).where(lt(loginFails.createdAt, new Date(Date.now() - 2 * DAY)));
  const [row] = await db.insert(loginFails).values({ ip, emailHash: keyOf(email) }).returning({ id: loginFails.id });
  const banned = await bannedUntil(ip, row.id);
  if (banned) await db.delete(loginFails).where(eq(loginFails.id, row.id));
  return { id: row.id, banned };
}

/** Parola a fost bună: încercările greșite pentru același cont nu se mai pun la socoteală. */
export async function attemptOk(ip: string, email: string) {
  await db.delete(loginFails).where(and(eq(loginFails.ip, ip), eq(loginFails.emailHash, keyOf(email))));
}

/** Câte încercări mai are adresa, după o parolă greșită. */
export async function triesLeft(ip: string, id: number) {
  const [{ n }] = await db
    .select({ n: count() })
    .from(loginFails)
    .where(and(eq(loginFails.ip, ip), lte(loginFails.id, id), gt(loginFails.createdAt, new Date(Date.now() - DAY))));
  return Math.max(0, MAX_FAILS - n);
}

const fmt = new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" });
export const banMessage = (until: Date) => `Parola a fost greșită de ${MAX_FAILS} ori. Poți încerca din nou pe ${fmt.format(until)}.`;

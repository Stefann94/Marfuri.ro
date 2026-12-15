import { eq } from "drizzle-orm";
import { db } from "@/db";
import { notificationPrefs } from "@/db/schema";

/** Citirea și salvarea setărilor (trimiterea pe e-mail și pe telefon se leagă mai târziu). */
import { PRESETS, SET_CATS, lockedEmail, type CatKey, type CatPref, type Prefs } from "./setari-date";
export * from "./setari-date";

/** Setările utilizatorului (sau „Doar important”, dacă nu a ales încă nimic). */
export async function getPrefs(userId: number): Promise<Prefs> {
  const [row] = await db.select().from(notificationPrefs).where(eq(notificationPrefs.userId, userId));
  const level = (row?.level ?? "important") as Prefs["level"];
  const base = PRESETS[level === "custom" ? "important" : level];
  const cats = Object.fromEntries(
    SET_CATS.map((c) => {
      const p = { ...base[c.key], ...(row?.prefs?.[c.key] ?? {}) };
      if (lockedEmail(c.key)) p.email = true;
      return [c.key, p];
    }),
  ) as Record<CatKey, CatPref>;
  return {
    level,
    cats,
    quiet: row?.quiet ?? true,
    quietFrom: row?.quietFrom ?? "22:00",
    quietTo: row?.quietTo ?? "06:00",
    digest: row?.digest ?? true,
    digestAt: row?.digestAt ?? "07:00",
  };
}

/** Salvează (creează rândul dacă lipsește). */
export async function putPrefs(userId: number, p: Prefs) {
  const values = {
    level: p.level,
    prefs: p.cats,
    quiet: p.quiet,
    quietFrom: p.quietFrom,
    quietTo: p.quietTo,
    digest: p.digest,
    digestAt: p.digestAt,
    updatedAt: new Date(),
  };
  await db
    .insert(notificationPrefs)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: notificationPrefs.userId, set: values });
}


"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "./auth";
import { HOURS, PRESETS, SET_CATS, getPrefs, lockedEmail, putPrefs, type CatPref, type Level, type Prefs } from "./setari-notificari";

const LEVELS: Prefs["level"][] = ["tot", "important", "minim", "custom"];

/** Salvează „Ce primesc și unde”. Ce vine din browser se verifică tot: chei, valori, ore, e-mailurile care nu se pot opri. */
export async function savePrefs(input: Prefs): Promise<Prefs> {
  const user = await getCurrentUser();
  if (!user) redirect("/cont/autentificare?next=/cont/notificari/setari");
  const cur = await getPrefs(user.id);
  const level = LEVELS.includes(input?.level) ? input.level : cur.level;
  const cats = { ...cur.cats };
  for (const c of SET_CATS) {
    const raw = level === "custom" ? input?.cats?.[c.key] : PRESETS[level as Level][c.key];
    if (!raw) continue;
    const p: CatPref = { email: lockedEmail(c.key) ? true : raw.email === true, push: raw.push === true };
    if ("freq" in c) p.freq = raw.freq === "imediat" ? "imediat" : "zilnic";
    cats[c.key] = p;
  }
  const hour = (v: unknown, fallback: string) => (typeof v === "string" && HOURS.includes(v) ? v : fallback);
  const next: Prefs = {
    level,
    cats,
    quiet: typeof input?.quiet === "boolean" ? input.quiet : cur.quiet,
    quietFrom: hour(input?.quietFrom, cur.quietFrom),
    quietTo: hour(input?.quietTo, cur.quietTo),
    digest: typeof input?.digest === "boolean" ? input.digest : cur.digest,
    digestAt: hour(input?.digestAt, cur.digestAt),
  };
  await putPrefs(user.id, next);
  return next;
}

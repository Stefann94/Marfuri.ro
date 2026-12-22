/**
 * Formatoarele de date și numere se fac abia la prima folosire: pe un telefon, fiecare costă ~20 ms,
 * iar făcute la încărcarea fișierului întârziau orice pagină, folosite sau nu.
 */
export function laNevoie<T>(make: () => T): () => T {
  let v: T | undefined;
  return () => (v ??= make());
}

const dShort = laNevoie(() => new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "short", timeZone: "UTC" }));
const dLong = laNevoie(() => new Intl.DateTimeFormat("ro-RO", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }));
const dDay = laNevoie(() => new Intl.DateTimeFormat("ro-RO", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }));
const dWeekday = laNevoie(() => new Intl.DateTimeFormat("ro-RO", { weekday: "long", timeZone: "UTC" }));
const dMonthYear = laNevoie(() => new Intl.DateTimeFormat("ro-RO", { month: "long", year: "numeric", timeZone: "Europe/Bucharest" }));
const num = laNevoie(() => new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 1 }));
const int = laNevoie(() => new Intl.NumberFormat("ro-RO"));

const asDate = (iso: string) => new Date(`${iso}T00:00:00Z`);

export const fmtDate = (iso: string) => dShort().format(asDate(iso));
export const fmtDateLong = (iso: string) => dLong().format(asDate(iso));
/** „vineri, 18 decembrie” */
export const fmtDay = (iso: string) => dDay().format(asDate(iso));
/** „marți” pentru „2026-12-08” */
export const fmtWeekday = (iso: string) => dWeekday().format(asDate(iso));
export const fmtMonthYear = (d: Date) => dMonthYear().format(d);
export const fmtNum = (n: number) => num().format(n);
export const fmtInt = (n: number) => int().format(n);

export function fmtPrice(price: number | null | undefined, currency = "EUR") {
  if (price == null) return null;
  return `${int().format(price)} ${currency === "EUR" ? "€" : currency}`;
}

/** Data de azi (fus orar România) ca YYYY-MM-DD. */
export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest" }).format(new Date());
}

export function addDaysISO(iso: string, days: number) {
  const d = asDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

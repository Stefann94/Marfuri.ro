import { SITE } from "@/lib/site";
import { fmtDate, fmtInt, fmtNum } from "@/lib/format";

/**
 * Mesajul pentru WhatsApp al unei cereri (formatul ales: cu iconițe, câte o informație pe rând).
 * Ultimul rând e linkul cererii: cine lipește mesajul la „Lipește din WhatsApp” primește formularul completat din el.
 */

type Ref = { vehicleShort: (slug: string) => string; countryName: (code: string | null | undefined) => string };

export type MarfaWa = {
  id: number;
  fromCity: string;
  fromCountry: string;
  toCity: string;
  toCountry: string;
  loadDate: string;
  vehicle: string;
  weightT?: number | null;
  ldm?: number | null;
  goods?: string | null;
  price?: number | null;
  currency?: string | null;
};

export type CamionWa = {
  id: number;
  fromCity: string;
  fromCountry: string;
  toCity: string | null;
  toCountry: string | null;
  availableFrom: string;
  availableTo?: string | null;
  vehicle: string;
  capacityT?: number | null;
  ldm?: number | null;
};

const link = (cale: string) => `${SITE.url}${cale}`;
const loc = (oras: string, tara: string) => `${oras} (${tara})`;

export function mesajMarfa(m: MarfaWa, ref: Ref) {
  const marime = [m.weightT != null ? `${fmtNum(m.weightT)} t` : "", m.ldm != null ? `${fmtNum(m.ldm)} m` : ""].filter(Boolean).join(" · ");
  const pret = m.price ? `${fmtInt(m.price)} ${!m.currency || m.currency === "EUR" ? "€" : m.currency === "RON" ? "lei" : m.currency}` : "";
  const ce = [m.goods, marime].filter(Boolean).join(" · ");
  // null = rând care lipsește; "" = rândul gol dinaintea linkului
  return [
    `📦 *MARFĂ DE TRANSPORTAT* · ${SITE.name}`,
    `📍 ${loc(m.fromCity, m.fromCountry)} → ${loc(m.toCity, m.toCountry)}`,
    `📅 Încărcare ${fmtDate(m.loadDate)}`,
    ce ? `📦 ${ce}` : null,
    `🚛 ${ref.vehicleShort(m.vehicle)}`,
    pret ? `💶 ${pret}` : null,
    "",
    `👉 ${link(`/marfuri/${m.id}`)}`,
  ]
    .filter((x) => x !== null)
    .join("\n");
}

export function mesajCamion(c: CamionWa, ref: Ref) {
  const spre = c.toCity ? loc(c.toCity, c.toCountry ?? "") : c.toCountry ? ref.countryName(c.toCountry) : "Orice destinație";
  const cand = c.availableTo && c.availableTo !== c.availableFrom ? `${fmtDate(c.availableFrom)} – ${fmtDate(c.availableTo)}` : fmtDate(c.availableFrom);
  const camion = [ref.vehicleShort(c.vehicle), c.capacityT != null ? `${fmtNum(c.capacityT)} t` : "", c.ldm != null ? `${fmtNum(c.ldm)} m` : ""].filter(Boolean).join(" · ");
  return [`🚚 *CAMION LIBER* · ${SITE.name}`, `📍 ${loc(c.fromCity, c.fromCountry)} → ${spre}`, `📅 Liber ${cand}`, `🚛 ${camion}`, "", `👉 ${link(`/camioane/${c.id}`)}`].join("\n");
}

/** Linkul unei cereri de pe site, dintr-un mesaj lipit (oricare dintre adresele site-ului). */
export function cerereDinText(text: string): { tip: "marfa" | "camion"; id: number } | null {
  const m = /(?:cargobursa\.com|marfuri\.ro|localhost:\d+)\/(marfuri|camioane)\/(\d{1,9})\b/i.exec(text);
  if (!m) return null;
  return { tip: m[1].toLowerCase() === "marfuri" ? "marfa" : "camion", id: Number(m[2]) };
}

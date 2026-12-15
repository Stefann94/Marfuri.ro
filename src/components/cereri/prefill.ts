import { parseFilters } from "@/lib/queries";
import { getRef } from "@/lib/ref";
import { fmtNum } from "@/lib/format";
import { findCityByName } from "@/lib/places";
import type { Place } from "@/components/home/PlacePicker";
import type { FormPrefill } from "./PublishForms";

export type SP = Record<string, string | string[] | undefined>;

/**
 * Datele venite din căutarea fără rezultate de pe /camioane sau /marfuri (aceiași parametri ca filtrele).
 * `toWhole`: destinația poate fi și doar țara (la camion, „Merge spre”).
 */
export async function prefillFrom(sp: SP, toWhole = false): Promise<FormPrefill | undefined> {
  const ref = await getRef();
  const f = parseFilters(sp, ref);
  // orașul cu coordonatele lui (pentru „≈ km” dintre câmpuri), ca atunci când e ales din listă
  const place = async (city?: string, country?: string): Promise<Place | undefined> => {
    if (!city) return undefined;
    const c = country ? await findCityByName(country, city) : undefined;
    return c ? { text: c.name, country, lat: c.lat, lng: c.lng } : { text: city, country };
  };
  const [from, toCity] = await Promise.all([place(f.fromCity, f.from), place(f.toCity, f.to)]);
  const to = toCity ?? (toWhole && f.to ? { text: ref.countryName(f.to), country: f.to, whole: true } : undefined);
  const p: FormPrefill = {
    from,
    to,
    date: f.date,
    tons: f.weight ? fmtNum(f.weight) : undefined,
    vehicle: f.vehicle,
    // de la calculatorul LDM: metrii de podea, câți paleți, dacă se pot stivui
    ...ldmPrefill(sp),
  };
  return Object.values(p).some(Boolean) ? p : undefined;
}

function ldmPrefill(sp: SP) {
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const ldm = Number.parseFloat(one("lungime").replace(",", "."));
  const pallets = Number.parseInt(one("paleti"), 10);
  return {
    ldm: ldm > 0 && ldm <= 40 ? fmtNum(Math.round(ldm * 10) / 10) : undefined,
    pallets: pallets > 0 && pallets <= 200 ? String(pallets) : undefined,
    stack: one("stivuibil") === "1" || undefined,
  };
}

/** Aceiași parametri, pentru „next” de la „Intră în cont”. */
export const queryOf = (sp: SP) => new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : []))).toString();

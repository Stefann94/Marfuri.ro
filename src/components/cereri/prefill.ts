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
    // de la completarea cu vocea (și de la asistent): marfa, prețul, plata, alte detalii, ADR, temperatură
    ...restPrefill(sp),
    // la camionul liber: până când e liber, raza, „oriunde”, volumul, numărul, dotările, prețurile
    ...(toWhole ? camionPrefill(sp) : {}),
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

const PLATI = ["La descărcare", "15 zile", "30 de zile", "45 de zile", "60 de zile"];
function restPrefill(sp: SP) {
  const one = (k: string, max: number) => (typeof sp[k] === "string" ? (sp[k] as string).replace(/\s+/g, " ").trim().slice(0, max) : "");
  const pret = Number.parseInt(one("pret", 12).replace(/\D/g, ""), 10);
  const plata = one("plata", 20);
  return {
    goods: one("marfa", 160) || undefined,
    price: pret > 0 && pret < 1_000_000 ? fmtNum(pret) : undefined,
    payment: PLATI.includes(plata) ? plata : undefined,
    notes: typeof sp.detalii === "string" ? (sp.detalii as string).trim().slice(0, 1000) || undefined : undefined,
    adr: one("adr", 2) === "1" || undefined,
    temp: one("temp", 2) === "1" || undefined,
  };
}

const DOTARI = ["lift / oblon", "ADR", "prelată culisantă", "șofer cu experiență internațională"];
function camionPrefill(sp: SP) {
  const one = (k: string, max: number) => (typeof sp[k] === "string" ? (sp[k] as string).replace(/\s+/g, " ").trim().slice(0, max) : "");
  const nr = (k: string) => Number.parseFloat(one(k, 12).replace(",", "."));
  const pana = one("liber_pana", 10);
  const raza = Math.round(nr("distanta"));
  const volum = Math.round(nr("volum"));
  const km = nr("pret_km");
  const cursa = Number.parseInt(one("pret_cursa", 12).replace(/\D/g, ""), 10);
  const dotari = one("echipament", 200).split("|").filter((x) => DOTARI.includes(x));
  return {
    until: /^\d{4}-\d{2}-\d{2}$/.test(pana) ? pana : undefined,
    radius: raza > 0 && raza <= 2000 ? String(raza) : undefined,
    anywhere: one("oriunde", 2) === "1" || undefined,
    volume: volum > 0 && volum <= 200 ? String(volum) : undefined,
    plate: one("nr", 15).toUpperCase() || undefined,
    equipment: dotari.length ? dotari : undefined,
    priceKm: km > 0 && km < 20 ? String(Math.round(km * 100) / 100).replace(".", ",") : undefined,
    priceTrip: cursa > 0 && cursa < 1_000_000 ? fmtNum(cursa) : undefined,
  };
}

/** Aceiași parametri, pentru „next” de la „Intră în cont”. */
export const queryOf = (sp: SP) => new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : []))).toString();

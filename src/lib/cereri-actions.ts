"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { companies, loads, savedTrucks, trucks } from "@/db/schema";
import { getCurrentUser } from "./auth";
import { claimPhotos } from "./poze";
import { getRef } from "./ref";
import { findCityByName } from "./places";
import { slugify } from "./text";
import { afterAccept } from "./mesaje";
import { fmtPrice } from "./format";

export type PublishState = { error?: string };
export type AcceptState = { ok?: boolean; error?: string; login?: boolean; contact?: { company: string; name: string | null; phone: string | null; verified: boolean } };

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);
const num = (fd: FormData, k: string) => {
  const n = Number.parseFloat(str(fd, k, 20).replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
};
const isoDate = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const PHOTOS_GONE = "O poză nu mai e disponibilă. Scoate pozele și adaugă-le din nou.";
const todayISO = () => new Date().toISOString().slice(0, 10);

/** Orașul din formular → nume, slug și coordonate (dacă e în nomenclatorul din baza de date). */
async function place(fd: FormData, cityKey: string, countryKey: string) {
  const name = str(fd, cityKey, 80);
  const country = (await getRef()).countryByCode(str(fd, countryKey, 2))?.code;
  if (!name || !country) return null;
  const known = await findCityByName(country, name);
  return { country, city: known?.name ?? name, slug: known?.slug ?? slugify(name), lat: known?.lat ?? null, lng: known?.lng ?? null };
}

/* ------------------------------------------------------------ Caută camion (marfă nouă) */

export async function publishLoad(_: PublishState, fd: FormData): Promise<PublishState> {
  const user = await getCurrentUser();
  if (!user) redirect("/cont/autentificare?next=/publica/marfa");

  const from = await place(fd, "din_oras", "din_tara");
  const to = await place(fd, "spre_oras", "spre_tara");
  if (!from) return { error: "Scrie orașul de unde se încarcă marfa." };
  if (!to) return { error: "Scrie orașul unde trebuie să ajungă marfa." };
  const loadDate = isoDate(str(fd, "data", 10));
  if (!loadDate) return { error: "Alege data încărcării." };
  if (loadDate < todayISO()) return { error: "Data încărcării nu poate fi în trecut." };
  const unloadDate = isoDate(str(fd, "descarcare", 10));
  const goods = str(fd, "marfa", 160);
  if (!goods) return { error: "Scrie pe scurt ce marfă transporți." };
  const weightT = num(fd, "tone");
  if (!weightT || weightT > 40) return { error: "Scrie greutatea mărfii, în tone (cel mult 40)." };
  const ref = await getRef();
  const vehicles = fd.getAll("vehicul").map(String).filter((v) => ref.vehicleBySlug(v));
  const vehicle = vehicles[0] ?? "prelata";
  const askOffers = str(fd, "pret_mod", 10) === "oferte";
  const price = askOffers ? null : num(fd, "pret");
  if (!askOffers && !price) return { error: "Scrie prețul oferit sau alege „Aștept oferte”." };
  const contactName = str(fd, "contact_nume", 120) || user.name;
  const contactPhone = str(fd, "contact_tel", 40) || user.phone;

  const extra = [
    str(fd, "adresa_inc", 160) && `Încărcare: ${str(fd, "adresa_inc", 160)}`,
    str(fd, "adresa_desc", 160) && `Descărcare: ${str(fd, "adresa_desc", 160)}`,
    str(fd, "ora", 40) && `Interval orar: ${str(fd, "ora", 40)}`,
    fd.get("flexibil") && "Data e flexibilă (± 1 zi)",
    vehicles.length > 1 && `Accept și: ${vehicles.slice(1).map(ref.vehicleShort).join(", ")}`,
    fd.getAll("incarcare").length > 0 && `Încărcare: ${fd.getAll("incarcare").map(String).join(", ")}`,
    num(fd, "paleti") && `${num(fd, "paleti")} paleți`,
    num(fd, "volum") && `${num(fd, "volum")} m³`,
    fd.get("stivuibil") && "Marfa se poate stivui",
    fd.get("adr") && "Marfă periculoasă (ADR)",
    fd.get("temp") && "Temperatură controlată",
    !askOffers && str(fd, "plata", 40) && `Plata: ${str(fd, "plata", 40)}`,
    !askOffers && str(fd, "factura", 40) && `Factură: ${str(fd, "factura", 40)}`,
    str(fd, "detalii", 1000),
  ].filter(Boolean);

  const photoIds = await claimPhotos(fd, user.company.id);
  if (!photoIds) return { error: PHOTOS_GONE };

  const [row] = await db
    .insert(loads)
    .values({
      companyId: user.company.id,
      createdBy: user.id,
      fromCountry: from.country,
      fromCity: from.city,
      fromCitySlug: from.slug,
      fromLat: from.lat,
      fromLng: from.lng,
      toCountry: to.country,
      toCity: to.city,
      toCitySlug: to.slug,
      toLat: to.lat,
      toLng: to.lng,
      loadDate,
      unloadDate: unloadDate && unloadDate >= loadDate ? unloadDate : null,
      vehicle,
      weightT,
      ldm: num(fd, "lungime"),
      goods,
      price: price ? Math.round(price) : null,
      notes: extra.join("\n") || null,
      photoIds,
      contactName,
      contactPhone,
    })
    .returning({ id: loads.id });
  revalidatePath("/marfuri");
  revalidatePath("/cont");
  if (fd.get("telefon")) redirect(`/publicat?tip=marfa&id=${row.id}`);
  redirect(`/marfuri?nou=${row.id}`);
}

/* ------------------------------------------------------------ Caută marfă (camion liber) */

export async function publishTruck(_: PublishState, fd: FormData): Promise<PublishState> {
  const user = await getCurrentUser();
  if (!user) redirect("/cont/autentificare?next=/publica/camion");

  const from = await place(fd, "din_oras", "din_tara");
  if (!from) return { error: "Scrie orașul în care e camionul." };
  const anywhere = str(fd, "dest_mod", 10) === "oriunde";
  const ref = await getRef();
  const toCountry = anywhere ? null : ref.countryByCode(str(fd, "spre_tara", 2))?.code ?? null;
  const toCityName = anywhere ? "" : str(fd, "spre_oras", 80);
  const toKnown = toCountry && toCityName ? await findCityByName(toCountry, toCityName) : undefined;
  const availableFrom = isoDate(str(fd, "liber_de", 10));
  if (!availableFrom) return { error: "Alege data de la care e liber camionul." };
  if (availableFrom < todayISO()) return { error: "Data nu poate fi în trecut." };
  const availableTo = isoDate(str(fd, "liber_pana", 10));
  const vehicle = ref.vehicleBySlug(str(fd, "vehicul", 30))?.slug;
  if (!vehicle) return { error: "Alege tipul camionului." };
  const capacityT = num(fd, "capacitate");
  if (!capacityT || capacityT > 40) return { error: "Scrie capacitatea camionului, în tone (cel mult 40)." };

  const extra = [
    num(fd, "distanta") && `Merge până la ${num(fd, "distanta")} km pentru încărcare`,
    num(fd, "volum") && `Volum: ${num(fd, "volum")} m³`,
    str(fd, "nr", 20) && `Nr. înmatriculare: ${str(fd, "nr", 20)}`,
    fd.getAll("echipament").length > 0 && `Echipamente: ${fd.getAll("echipament").map(String).join(", ")}`,
    num(fd, "pret_km") && `Preț dorit: ${str(fd, "pret_km", 10)} €/km`,
    num(fd, "pret_cursa") && `Preț dorit pe cursă: ${str(fd, "pret_cursa", 10)} €`,
    str(fd, "detalii", 1000),
  ].filter(Boolean);

  const photoIds = await claimPhotos(fd, user.company.id);
  if (!photoIds) return { error: PHOTOS_GONE };

  const [row] = await db
    .insert(trucks)
    .values({
      companyId: user.company.id,
      createdBy: user.id,
      fromCountry: from.country,
      fromCity: from.city,
      fromCitySlug: from.slug,
      fromLat: from.lat,
      fromLng: from.lng,
      toCountry,
      toCity: toCountry ? (toKnown?.name ?? (toCityName || null)) : null,
      toCitySlug: toCountry ? (toKnown?.slug ?? (toCityName ? slugify(toCityName) : null)) : null,
      availableFrom,
      availableTo: availableTo && availableTo >= availableFrom ? availableTo : null,
      vehicle,
      capacityT,
      ldm: num(fd, "lungime"),
      notes: extra.join("\n") || null,
      photoIds,
      contactName: str(fd, "contact_nume", 120) || user.name,
      contactPhone: str(fd, "contact_tel", 40) || user.phone,
    })
    .returning({ id: trucks.id });

  // „Păstrează camionul în cont”: același nume îl actualizează pe cel salvat
  if (fd.get("salveaza")) {
    const plate = str(fd, "nr", 20) || null;
    const name =
      str(fd, "nume_camion", 60) || `${ref.vehicleShort(vehicle)} ${plate ?? `${String(capacityT).replace(".", ",")} t`}`.slice(0, 60);
    const spec = {
      vehicle,
      capacityT,
      ldm: num(fd, "lungime"),
      volumeM3: num(fd, "volum"),
      plate,
      photoIds,
      equipment: fd.getAll("echipament").map(String).join("|").slice(0, 500) || null,
      updatedAt: new Date(),
    };
    await db
      .insert(savedTrucks)
      .values({ companyId: user.company.id, name, ...spec })
      .onConflictDoUpdate({ target: [savedTrucks.companyId, savedTrucks.name], set: spec });
  }

  revalidatePath("/camioane");
  revalidatePath("/cont");
  revalidatePath("/publica/camion");
  if (fd.get("telefon")) redirect(`/publicat?tip=camion&id=${row.id}`);
  redirect(`/camioane?nou=${row.id}`);
}

/* ------------------------------------------------------------ acceptare */

export async function acceptLoad(id: number, _: AcceptState, fd: FormData): Promise<AcceptState> {
  const user = await getCurrentUser();
  if (!user) return { login: true };
  const truck = str(fd, "camion", 160);
  if (!truck) return { error: "Scrie cu ce camion faci cursa." };
  if (!fd.get("disponibil")) return { error: "Confirmă că ai camionul disponibil la data încărcării." };
  const price = num(fd, "pret");

  const [row] = await db
    .update(loads)
    .set({
      status: "accepted",
      acceptedByCompanyId: user.company.id,
      acceptedByUserId: user.id,
      acceptedAt: new Date(),
      acceptNote: truck,
      acceptPrice: price ? Math.round(price) : null,
      updatedAt: new Date(),
    })
    .where(and(eq(loads.id, id), eq(loads.status, "active"), ne(loads.companyId, user.company.id)))
    .returning({ companyId: loads.companyId, contactName: loads.contactName, contactPhone: loads.contactPhone });
  if (!row) return { error: "Cererea nu mai e disponibilă: a acceptat-o deja altcineva sau e chiar cererea ta." };
  await afterAccept("marfa", id, row.companyId, { companyId: user.company.id, companyName: user.company.name }, [
    `Camion: ${truck}.`,
    price ? `Preț propus: ${fmtPrice(Math.round(price), "EUR")}.` : "",
  ].join(" ")).catch(() => {});
  const [co] = await db.select({ name: companies.name, phone: companies.phone, verifiedAt: companies.verifiedAt }).from(companies).where(eq(companies.id, row.companyId));
  // fără revalidatePath: lista s-ar reîncărca și ar scoate cardul (cu fereastra) înainte să vezi telefonul
  return { ok: true, contact: { company: co?.name ?? "", name: row.contactName, phone: row.contactPhone ?? co?.phone ?? null, verified: co?.verifiedAt != null } };
}

export async function acceptTruck(id: number, _: AcceptState, fd: FormData): Promise<AcceptState> {
  const user = await getCurrentUser();
  if (!user) return { login: true };
  const choice = str(fd, "marfa_id", 20);
  let note = str(fd, "marfa", 300);
  if (choice && choice !== "nou") {
    const [l] = await db
      .select({ fromCity: loads.fromCity, toCity: loads.toCity, loadDate: loads.loadDate, weightT: loads.weightT, goods: loads.goods })
      .from(loads)
      .where(and(eq(loads.id, Number(choice)), eq(loads.companyId, user.company.id)));
    if (l) note = `${l.fromCity} → ${l.toCity}, ${l.loadDate}${l.weightT ? `, ${l.weightT} t` : ""}${l.goods ? `, ${l.goods}` : ""}${note ? `. ${note}` : ""}`;
  }
  if (!note) return { error: "Descrie pe scurt marfa pe care i-o trimiți (rută, dată, greutate)." };
  const price = num(fd, "pret");

  const [row] = await db
    .update(trucks)
    .set({
      status: "accepted",
      acceptedByCompanyId: user.company.id,
      acceptedByUserId: user.id,
      acceptedAt: new Date(),
      acceptNote: note,
      acceptPrice: price ? Math.round(price) : null,
      updatedAt: new Date(),
    })
    .where(and(eq(trucks.id, id), eq(trucks.status, "active"), ne(trucks.companyId, user.company.id)))
    .returning({ companyId: trucks.companyId, contactName: trucks.contactName, contactPhone: trucks.contactPhone });
  if (!row) return { error: "Camionul nu mai e disponibil: l-a acceptat deja altcineva sau e chiar camionul tău." };
  await afterAccept("camion", id, row.companyId, { companyId: user.company.id, companyName: user.company.name }, [
    `Marfă: ${note}.`,
    price ? `Preț propus: ${fmtPrice(Math.round(price), "EUR")}.` : "",
  ].join(" ")).catch(() => {});
  const [co] = await db.select({ name: companies.name, phone: companies.phone, verifiedAt: companies.verifiedAt }).from(companies).where(eq(companies.id, row.companyId));
  // fără revalidatePath: lista s-ar reîncărca și ar scoate cardul (cu fereastra) înainte să vezi telefonul
  return { ok: true, contact: { company: co?.name ?? "", name: row.contactName, phone: row.contactPhone ?? co?.phone ?? null, verified: co?.verifiedAt != null } };
}

/** Închide o cerere proprie (nu mai apare în liste). */
export async function closeOwn(kind: "load" | "truck", id: number) {
  const user = await getCurrentUser();
  if (!user) redirect("/cont/autentificare?next=/cont");
  const t = kind === "load" ? loads : trucks;
  await db.update(t).set({ status: "closed", updatedAt: new Date() }).where(and(eq(t.id, id), eq(t.companyId, user.company.id), eq(t.status, "active")));
  revalidatePath("/cont");
  revalidatePath(kind === "load" ? "/marfuri" : "/camioane");
}


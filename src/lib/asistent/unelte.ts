import type Anthropic from "@anthropic-ai/sdk";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { companies } from "@/db/schema";
import { cleanCui, lookupAnaf, validCui } from "@/lib/anaf";
import { listOpenLoads, listOpenTrucks } from "@/lib/cereri";
import { fmtDate, fmtNum } from "@/lib/format";
import { getRef, type Ref } from "@/lib/ref";

/**
 * Uneltele asistentului: doar citesc din site (caută, verifică) sau construiesc linkuri.
 * Nu publică, nu acceptă și nu scriu nimic în cont: pentru asta omul apasă singur butonul din pagină.
 */

/** Un rezultat arătat și ca o fișă cu link sub răspunsul asistentului. */
export type Fisa = { titlu: string; detalii: string; href: string; eticheta?: string };
export type Link = { text: string; href: string };
export type RezultatUnealta = { pentruModel: string; fise?: Fisa[]; link?: Link; linkuri?: Link[] };

const TARA = "Țara: codul ISO din 2 litere (RO, DE, IT…) sau numele în română (România, Germania).";
const filtre = {
  de_la_tara: { type: "string", description: `De unde pleacă. ${TARA}` },
  de_la_oras: { type: "string", description: "Orașul de plecare, dacă omul l-a spus (ex. Cluj-Napoca)." },
  pana_la_tara: { type: "string", description: `Unde ajunge. ${TARA}` },
  pana_la_oras: { type: "string", description: "Orașul de destinație, dacă omul l-a spus." },
  data: { type: "string", description: "Data de încărcare de la care caută, AAAA-LL-ZZ (calculată din „azi”, „mâine”, „luni”…)." },
  tone: { type: "number", description: "Greutatea mărfii, în tone." },
  tip_camion: { type: "string", description: "Tipul de camion: unul dintre slug-urile din lista de mai jos." },
} as const;

export function unelte(ref: Ref): Anthropic.Beta.Messages.BetaTool[] {
  const tipuri = ref.vehicles.map((v) => `${v.slug} (${v.short})`).join(", ");
  const props = { ...filtre, tip_camion: { ...filtre.tip_camion, description: `${filtre.tip_camion.description} Valori: ${tipuri}.` } };
  return [
    {
      name: "cauta_marfuri",
      description:
        "Caută mărfurile active de pe site (firme care au marfă și caută camion). Folosește-o când omul are camion și caută marfă, sau întreabă ce mărfuri sunt. Toate filtrele sunt opționale.",
      input_schema: { type: "object", properties: props, additionalProperties: false },
      eager_input_streaming: true,
    },
    {
      name: "cauta_camioane",
      description:
        "Caută camioanele libere de pe site (transportatori care au anunțat un camion liber). Folosește-o când omul are marfă și caută camion. Toate filtrele sunt opționale.",
      input_schema: { type: "object", properties: props, additionalProperties: false },
      eager_input_streaming: true,
    },
    {
      name: "verifica_firma",
      description:
        "Verifică o firmă la ANAF după CUI (codul fiscal): numele, adresa, dacă e activă și plătitoare de TVA, și dacă are cont pe site.",
      input_schema: {
        type: "object",
        properties: { cui: { type: "string", description: "CUI-ul firmei, cu sau fără RO în față." } },
        required: ["cui"],
        additionalProperties: false,
      },
      eager_input_streaming: true,
    },
    {
      name: "link_publicare",
      description:
        "Face linkul spre formularul de publicare, completat cu ce a spus omul. Omul verifică formularul și apasă singur „Publică”. Folosește „marfa” pentru cine are marfă de transportat și „camion” pentru cine anunță un camion liber.",
      input_schema: {
        type: "object",
        properties: { tip: { type: "string", enum: ["marfa", "camion"], description: "Ce publică." }, ...props },
        required: ["tip"],
        additionalProperties: false,
      },
      eager_input_streaming: true,
    },
  ];
}

/* ------------------------------------------------------------------ citirea datelor de la model */

const fara = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const text = (v: unknown, max = 60) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

function tara(ref: Ref, v: unknown) {
  const s = text(v, 40);
  if (!s) return undefined;
  const dupaCod = ref.countryByCode(s);
  if (dupaCod) return dupaCod.code;
  const n = fara(s);
  return ref.countries.find((c) => fara(c.name) === n || c.slug === n.replace(/\s+/g, "-"))?.code;
}

/** Filtrele în parametrii de URL ai site-ului (aceiași ca la /marfuri, /camioane și /publica). */
export function parametri(ref: Ref, i: Record<string, unknown>) {
  const q = new URLSearchParams();
  const din = tara(ref, i.de_la_tara);
  const spre = tara(ref, i.pana_la_tara);
  if (din) q.set("din", din);
  if (spre) q.set("spre", spre);
  const od = text(i.de_la_oras);
  const os = text(i.pana_la_oras);
  if (od) q.set("oras_din", od);
  if (os) q.set("oras_spre", os);
  const data = text(i.data, 10);
  if (data && /^\d{4}-\d{2}-\d{2}$/.test(data)) q.set("data", data);
  if (typeof i.tone === "number" && i.tone > 0 && i.tone <= 40) q.set("tone", String(Math.round(i.tone * 10) / 10));
  const tip = ref.vehicleBySlug(text(i.tip_camion, 30))?.slug;
  if (tip) q.set("vehicul", tip);
  return q;
}

const cu = (path: string, q: URLSearchParams) => (q.size ? `${path}?${q}` : path);
const loc = (ref: Ref, city: string | null, country: string | null) => [city, country ? ref.countryName(country) : null].filter(Boolean).join(", ") || "oriunde";
const pret = (p: number | null | undefined, cur: string | null | undefined) => (p ? `${fmtNum(p)} ${cur === "RON" ? "lei" : "€"}` : "preț la cerere");

/* ------------------------------------------------------------------ rularea uneltelor */

export async function ruleaza(nume: string, input: unknown): Promise<RezultatUnealta> {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { pentruModel: "Date de intrare greșite." };
  const i = input as Record<string, unknown>;
  const ref = await getRef();

  if (nume === "cauta_marfuri" || nume === "cauta_camioane") {
    const q = parametri(ref, i);
    const f = {
      from: q.get("din") ?? undefined,
      to: q.get("spre") ?? undefined,
      fromCity: q.get("oras_din") ?? undefined,
      toCity: q.get("oras_spre") ?? undefined,
      date: q.get("data") ?? undefined,
      vehicle: q.get("vehicul") ?? undefined,
      weight: q.has("tone") ? Number(q.get("tone")) : undefined,
      page: 1,
    };
    // nimic pe ruta asta: butoane spre site, ca omul să aibă un pas următor
    const cuNimic = async (marfa: boolean) => {
      const linkuri: Link[] = [];
      const pub = cu(marfa ? "/publica/camion" : "/publica/marfa", q);
      linkuri.push({ text: marfa ? "Anunță camion liber pe ruta asta" : "Publică marfa pe ruta asta", href: pub });
      // ruta mai largă: doar țările (fără oraș, dată, tone, tip de camion), dacă acolo există ceva
      const larg = new URLSearchParams();
      if (q.get("din")) larg.set("din", q.get("din")!);
      if (q.get("spre")) larg.set("spre", q.get("spre")!);
      if (larg.size && larg.toString() !== q.toString()) {
        const fl = { from: larg.get("din") ?? undefined, to: larg.get("spre") ?? undefined, page: 1 };
        const n = (marfa ? await listOpenLoads(fl) : await listOpenTrucks(fl)).total;
        const ruta = [larg.get("din") ? ref.countryName(larg.get("din")) : "oriunde", larg.get("spre") ? ref.countryName(larg.get("spre")) : "oriunde"].join(" → ");
        if (n > 0) linkuri.push({ text: marfa ? `Vezi ${n === 1 ? "marfa" : `cele ${n} mărfuri`} ${ruta}` : `Vezi ${n === 1 ? "camionul liber" : `cele ${n} camioane libere`} ${ruta}`, href: cu(marfa ? "/marfuri" : "/camioane", larg) });
      }
      return linkuri;
    };
    if (nume === "cauta_marfuri") {
      const { items, total } = await listOpenLoads(f);
      const fise = items.slice(0, 5).map((m) => ({
        titlu: `${loc(ref, m.fromCity, m.fromCountry)} → ${loc(ref, m.toCity, m.toCountry)}`,
        detalii: [`încărcare ${fmtDate(m.loadDate)}`, m.weightT ? `${fmtNum(m.weightT)} t` : null, ref.vehicleShort(m.vehicle), pret(m.price, m.currency)].filter(Boolean).join(" · "),
        href: `/marfuri/${m.id}`,
        eticheta: m.verified ? "Verificată ANAF" : undefined,
      }));
      const href = cu("/marfuri", q);
      const linkuri = total ? undefined : await cuNimic(true);
      return {
        pentruModel: JSON.stringify({ total, primele: fise.map((x, k) => ({ ...x, marfa: items[k].goods, firma: items[k].companyName })), lista_completa: href, butoane_sub_raspuns: linkuri?.map((l) => l.text) }),
        fise,
        link: total ? { text: total === 1 ? "Vezi marfa în listă" : `Vezi toate cele ${total}`, href } : undefined,
        linkuri,
      };
    }
    const { items, total } = await listOpenTrucks(f);
    const fise = items.slice(0, 5).map((c) => ({
      titlu: `${loc(ref, c.fromCity, c.fromCountry)} → ${c.toCountry || c.toCity ? loc(ref, c.toCity, c.toCountry) : "oriunde"}`,
      detalii: [`liber ${fmtDate(c.availableFrom)}${c.availableTo && c.availableTo !== c.availableFrom ? ` – ${fmtDate(c.availableTo)}` : ""}`, ref.vehicleShort(c.vehicle), c.capacityT ? `${fmtNum(c.capacityT)} t` : null]
        .filter(Boolean)
        .join(" · "),
      href: `/camioane/${c.id}`,
      eticheta: c.verified ? "Verificată ANAF" : undefined,
    }));
    const href = cu("/camioane", q);
    const linkuri = total ? undefined : await cuNimic(false);
    return {
      pentruModel: JSON.stringify({ total, primele: fise.map((x, k) => ({ ...x, firma: items[k].companyName })), lista_completa: href, butoane_sub_raspuns: linkuri?.map((l) => l.text) }),
      fise,
      link: total ? { text: total === 1 ? "Vezi camionul în listă" : `Vezi toate cele ${total}`, href } : undefined,
      linkuri,
    };
  }

  if (nume === "verifica_firma") {
    const cui = cleanCui(text(i.cui, 20) ?? "");
    if (!validCui(cui)) return { pentruModel: "CUI-ul nu e valid (cifra de control nu se potrivește). Roagă omul să verifice cifrele." };
    const firma = await lookupAnaf(cui).catch(() => undefined);
    if (firma === undefined) return { pentruModel: "ANAF nu răspunde acum. Spune-i omului să încerce în câteva minute, sau pe pagina /firme." };
    if (!firma) return { pentruModel: "Nu există acest CUI la ANAF." };
    const [cont] = await db.select({ slug: companies.slug }).from(companies).where(inArray(companies.vatCode, [cui, `RO${cui}`])).limit(1).catch(() => []);
    return {
      pentruModel: JSON.stringify({ ...firma, are_cont_pe_site: !!cont, pagina_pe_site: cont ? `/firme/${cont.slug}` : null }),
      fise: [
        {
          titlu: firma.name,
          detalii: [`CUI ${firma.cui}`, firma.city, firma.active ? "activă la ANAF" : "INACTIVĂ la ANAF", firma.vatPayer ? "plătitoare de TVA" : "neplătitoare de TVA"].filter(Boolean).join(" · "),
          href: cont ? `/firme/${cont.slug}` : `/firme?q=${cui}`,
          eticheta: firma.active ? "Activă" : "Inactivă",
        },
      ],
    };
  }

  if (nume === "link_publicare") {
    const tip = i.tip === "camion" ? "camion" : "marfa";
    const href = cu(`/publica/${tip}`, parametri(ref, i));
    return {
      pentruModel: JSON.stringify({ link: href, nota: "Linkul apare ca buton sub răspuns. Omul verifică formularul și apasă singur Publică." }),
      link: { text: tip === "camion" ? "Deschide formularul pentru camion, completat" : "Deschide formularul pentru marfă, completat", href },
    };
  }

  return { pentruModel: `Unealtă necunoscută: ${nume}` };
}

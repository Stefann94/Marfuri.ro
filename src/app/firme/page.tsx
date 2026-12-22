import { AuthLink } from "@/components/nav/AuthLink";
import { Band } from "@/components/Band";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { COMPANIES_PAGE, companyStats, searchCompanies } from "@/lib/queries";
import { listCountries, type CountryItem } from "@/lib/places";
import { getRef, type Ref } from "@/lib/ref";
import { fmtInt } from "@/lib/format";
import { startPlace } from "@/lib/start-place";
import { firmCover, firmPhoto } from "@/lib/pozeFirme";
import { CereriShell } from "@/components/cereri/pages";
import { FirmsPhone } from "@/components/phone/pages";
import { PlaceField } from "@/components/cereri/PlaceField";
import { CC, Check, Skew, Tail, btnCls, inputBox, inputCls } from "@/components/cereri/ui";
import { Pagination } from "@/components/ui";
import { DoarPC } from "@/components/DoarPC";

export const metadata: Metadata = {
  title: "Firme verificate de transport și expediții",
  description: "Catalogul firmelor de transport, expeditorilor și caselor de expediții de pe Mărfuri.ro, cu verificare ANAF.",
  alternates: { canonical: "/firme" },
};

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<SP> }) {
  await connection();
  const sp = await searchParams;
  const ref = await getRef();
  const tip = one(sp.tip);
  const f = {
    q: one(sp.q)?.slice(0, 80),
    kind: ref.kinds.some((k) => k.code === tip) ? tip : undefined,
    country: ref.countryByCode(one(sp.tara))?.code,
    city: one(sp.oras)?.slice(0, 80),
    minFleet: Math.max(0, Number.parseInt(one(sp.flota) ?? "", 10) || 0) || undefined,
    verified: one(sp.verificat) === "1",
    page: Math.min(200, Math.max(1, Number.parseInt(one(sp.pagina) ?? "1", 10) || 1)),
  };
  const [{ items, total }, countries, stats] = await Promise.all([searchCompanies(f), listCountries(), companyStats()]);
  const pages = Math.max(1, Math.ceil(total / COMPANIES_PAGE));
  const qs = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v && k !== "pagina") q.set(k, v);
    if (p > 1) q.set("pagina", String(p));
    const s = q.toString();
    return `/firme${s ? `?${s}` : ""}`;
  };

  const stat = (n: number, label: string) => (
    <span className="flex flex-col">
      <b className="font-logo text-[28px] leading-none font-normal">{fmtInt(n)}</b>
      <span className="mt-1 text-[13.5px] text-[#C9CDD2]">{label}</span>
    </span>
  );

  return (
    <>
    <FirmsPhone q={f.q} items={items} total={total} page={f.page} pages={pages} href={qs} />
    <DoarPC>
    <div className="t-pc">
    <CereriShell
      band={
        <Band img="firma" crumbs={<>Acasă / Firme verificate</>} title="Firme verificate" sub="Transportatori, expeditori și case de expediții. Vezi flota, de când sunt pe site și dacă au codul fiscal validat la ANAF.">
          <span className="mt-1 flex gap-7">
            {stat(stats.total, stats.total === 1 ? "firmă" : "de firme")}
            {stat(stats.verified, "verificate la ANAF")}
            {stats.fleet > 0 && stat(stats.fleet, "de camioane în flote")}
          </span>
        </Band>
      }
    >
      <div className="pt-6 pb-[70px]">
        <FilterBar f={f} countries={countries} kinds={ref.kinds} />
        <div className="mt-[22px] mb-3.5 flex flex-wrap items-center justify-between gap-3">
          <b className="text-[15.5px] font-bold">
            <span className="font-logo text-lg font-normal">{fmtInt(total)}</span> {total === 1 ? "firmă" : total % 100 >= 20 || total === 0 ? "de firme" : "firme"}
          </b>
          <AuthLink to="inregistrare" className={`${btnCls("sm", "light")} has-tail`}>
            <Skew tone="light" />
            Înscrie-ți firma
            <Tail light />
          </AuthLink>
        </div>
        {items.length === 0 ? (
          <div className={`${SOFT} px-6 py-10 text-center text-[15px] text-[#4A4F57]`}>
            Nicio firmă nu se potrivește filtrelor.{" "}
            <Link href="/firme" className="font-bold text-brand-600 underline underline-offset-[3px]">
              Arată toate firmele
            </Link>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-[18px] lg:grid-cols-3 xl:grid-cols-4">
            {items.map((c) => (
              <li key={c.slug} className="flex">
                <CompanyCard c={c} kindLabel={ref.kindLabel} />
              </li>
            ))}
          </ul>
        )}
        <Pagination page={f.page} totalPages={pages} href={qs} />
      </div>
    </CereriShell>
    </div>
    </DoarPC>
    </>
  );
}

/** Cardurile „moi”, ca ofertele de pe prima pagină: fără contur, ușor ridicate de pe fundal. */
const SOFT = "rounded-[6px] bg-white shadow-[0_1px_2px_rgb(16_18_22/0.06),0_6px_16px_-8px_rgb(16_18_22/0.14)]";

type Company = Awaited<ReturnType<typeof searchCompanies>>["items"][number];

/* Cardul firmei: coperta sus (de probă până își pun firmele pozele lor), poza rotundă peste ea,
   numele, tipul și orașul, verificarea, apoi flota, cererile active și anul de când e pe site. */
function CompanyCard({ c, kindLabel }: { c: Company; kindLabel: Ref["kindLabel"] }) {
  const nums: [string, string][] = [
    [c.fleetSize ? fmtInt(c.fleetSize) : "–", "camioane"],
    [fmtInt(c.active), "cereri active"],
    [String(c.since), "pe site din"],
  ];
  return (
    <Link
      href={`/firme/${c.slug}`}
      className={`${SOFT} flex w-full flex-col overflow-hidden transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_2px_4px_rgb(16_18_22/0.06),0_14px_28px_-12px_rgb(16_18_22/0.22)] motion-reduce:hover:translate-y-0`}
    >
      <span className="relative block aspect-[16/7] bg-[#434A54]">
        <Image src={firmCover(c.name)} alt="" fill sizes="(max-width: 1023px) 50vw, (max-width: 1279px) 33vw, min(25vw, 370px)" className="object-cover" />
        <span className="absolute -bottom-6 left-3.5 size-14 overflow-hidden rounded-full border-[3px] border-white bg-[#DDD] shadow-[0_2px_6px_rgb(0_0_0/0.15)]">
          <Image src={firmPhoto(c.name)} alt="" width={56} height={56} className="size-full object-cover" />
        </span>
      </span>
      <span className="flex flex-1 flex-col px-3.5 pt-8 pb-3.5">
        <h2 className="truncate font-sans text-[16.5px] leading-[1.35] font-bold tracking-normal text-ink">{c.name}</h2>
        <span className="mt-0.5 text-[14px] text-[#5E636B]">
          {kindLabel(c.kind)} · {c.city} <CC code={c.country} />
        </span>
        <span className="mt-1.5">
          {c.verified ? (
            <span className="inline-flex items-center gap-1 text-[13px] font-bold text-[#157F3B]">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
              Verificată ANAF
            </span>
          ) : (
            <span className="text-[13px] font-semibold text-[#5E636B]">Neverificată încă</span>
          )}
        </span>
        {/* linia dintre firmă și cifre, la mijlocul spațiului liber */}
        <span aria-hidden className="flex min-h-[22px] flex-1 items-center before:h-px before:flex-1 before:bg-[#ECECEE]" />
        <span className="flex justify-between gap-2">
          {nums.map(([n, label]) => (
            <span key={label} className="flex flex-col text-[12.5px] text-[#5E636B]">
              <b className="font-logo text-[18px] leading-tight font-normal text-ink">{n}</b>
              {label}
            </span>
          ))}
        </span>
      </span>
    </Link>
  );
}

/** Filtrele, pe o bară deasupra firmelor: nume sau CUI, tipul, sediul, flota, doar verificate. */
function FilterBar({ f, countries, kinds }: { f: { q?: string; kind?: string; country?: string; city?: string; minFleet?: number; verified: boolean }; countries: CountryItem[]; kinds: Ref["kinds"] }) {
  const n = [f.q, f.kind, f.country || f.city, f.minFleet, f.verified].filter(Boolean).length;
  const chip = (value: string, label: string) => (
    <label key={value || "toate"} className="cursor-pointer">
      <input type="radio" name="tip" value={value} defaultChecked={(f.kind ?? "") === value} className="peer sr-only" />
      <span className="inline-flex h-11 items-center rounded-[4px] px-3 text-[14.5px] font-semibold whitespace-nowrap shadow-[inset_0_0_0_1.5px_#D4D4D8] peer-checked:bg-graphite peer-checked:text-white peer-checked:shadow-none peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500">
        {label}
      </span>
    </label>
  );
  return (
    <form action="/firme" className={`${SOFT} flex flex-wrap items-center gap-2.5 p-3`}>
      <label htmlFor="fir-q" className="sr-only">
        Nume sau CUI
      </label>
      <div className={`${inputBox} h-11 min-w-[220px] flex-1 rounded-[4px]`}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden className="shrink-0 text-[#6B717A]">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input id="fir-q" name="q" defaultValue={f.q ?? ""} placeholder="Caută după nume sau CUI" className={inputCls} />
      </div>
      <fieldset className="flex flex-wrap gap-1.5">
        <legend className="sr-only">Tipul firmei</legend>
        {chip("", "Toate")}
        {kinds.map((k) => chip(k.code, k.label))}
      </fieldset>
      <div className="w-[210px]">
        <PlaceField label="Sediul" bare compact cityName="oras" countryName="tara" countries={countries} defaultPlace={startPlace(f.country, f.city, countries)} placeholder="Sediul: oriunde" />
      </div>
      <label htmlFor="fir-flota" className="sr-only">
        Flota de cel puțin
      </label>
      <div className={`${inputBox} h-11 w-[150px] rounded-[4px]`}>
        <input id="fir-flota" name="flota" inputMode="numeric" defaultValue={f.minFleet ?? ""} placeholder="Flotă min." className={inputCls} />
        <span className="text-sm font-bold text-[#6B717A]">cam.</span>
      </div>
      <span className="px-1">
        <Check name="verificat" label="Doar verificate" defaultChecked={f.verified} />
      </span>
      <button type="submit" className={`${btnCls("md", "dark")} h-11`}>
        <Skew tone="dark" />
        Caută
      </button>
      {n > 0 && (
        <Link href="/firme" className="px-1 text-sm font-bold text-brand-600 underline underline-offset-[3px]">
          Șterge filtrele
        </Link>
      )}
    </form>
  );
}

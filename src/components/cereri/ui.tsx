import type { ReactNode } from "react";
import { fmtInt, laNevoie } from "@/lib/format";
import { PhotoCount } from "./Poze";
import { VehicleIcon } from "@/components/VehicleIcon";

/* Componentele paginilor de cereri (Caută camion / Caută marfă / Am camion liber / Am marfă),
   în stilul machetelor alese: alb + grafit + roșu, Russo One la titluri, butoane înclinate. */

export const inputBox =
  "flex h-[50px] items-center gap-2.5 border-[1.5px] border-[#D4D4D8] bg-white px-3.5 focus-within:border-graphite focus-within:shadow-[0_0_0_3px_rgb(42_46_53/0.1)] has-[input:user-invalid]:border-brand-600 has-[input:user-invalid]:bg-[#FFF7F6]";
export const inputCls = "min-w-0 flex-1 bg-transparent text-[15.5px] text-ink outline-none placeholder:text-[#8A9099]";

/** Fundalul butoanelor: roșu (principal), grafit, alb cu contur. Drepte, colțuri de 4 px. */
export function Skew({ tone = "red", className = "" }: { tone?: "red" | "dark" | "light"; className?: string }) {
  const bg =
    tone === "red"
      ? "bg-brand-600 group-hover:bg-[#A8180F]"
      : tone === "dark"
        ? "bg-graphite group-hover:bg-[#121418]"
        : "bg-white shadow-[inset_0_0_0_1.5px_#D4D4D8] group-hover:shadow-[inset_0_0_0_1.5px_#2A2E35]";
  return <span aria-hidden className={`btn-bg absolute inset-0 -z-10 rounded-[4px] transition ${bg} ${className}`} />;
}

/** Blocul cu săgeată din dreapta, pentru butoanele care duc pe altă pagină (butonul primește și „has-tail”). */
export function Tail({ light = false }: { light?: boolean }) {
  return (
    <i aria-hidden className={`btn-tail not-italic ${light ? "light" : ""}`}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </i>
  );
}

export const btnCls = (size: "sm" | "md" | "lg" = "md", tone: "red" | "dark" | "light" = "red") =>
  `group relative isolate inline-flex cursor-pointer items-center justify-center gap-2.5 font-extrabold whitespace-nowrap disabled:cursor-wait disabled:opacity-70 ${
    tone === "light" ? "text-ink" : "text-white"
  } ${size === "sm" ? "h-[38px] px-4 text-sm" : size === "lg" ? "h-[54px] px-7 text-[16.5px]" : "h-[46px] px-[22px] text-[15px]"}`;

export function Field({ label, optional, children, className = "", htmlFor }: { label: string; optional?: boolean; children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={htmlFor} className="text-[11.5px] font-extrabold tracking-[0.06em] text-[#4A4F57] uppercase">
        {label}
        {optional && <em className="font-semibold tracking-normal text-[#6B717A] normal-case not-italic"> (opțional)</em>}
      </label>
      {children}
    </div>
  );
}

/** Opțiune „chip”: checkbox sau radio nativ, stilizat (fără JavaScript). */
export function Chip({
  name,
  value,
  label,
  type = "checkbox",
  defaultChecked,
  checked,
  onChange,
}: {
  name: string;
  value: string;
  label: string;
  type?: "checkbox" | "radio";
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (on: boolean) => void;
}) {
  return (
    <label className="cursor-pointer select-none">
      <input
        type={type}
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        checked={checked}
        onChange={onChange && ((e) => onChange(e.target.checked))}
        className="peer sr-only"
      />
      <span className="inline-flex h-[38px] items-center border-[1.5px] border-[#D4D4D8] bg-white px-3.5 text-sm font-bold text-ink transition-colors peer-checked:border-graphite peer-checked:bg-graphite peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500 hover:border-graphite">
        {label}
      </span>
    </label>
  );
}

/** Bifă pătrată roșie, ca în machetă. */
export function Check({ name, label, defaultChecked, value = "1" }: { name: string; label: string; defaultChecked?: boolean; value?: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-[9px] text-[14.5px] font-semibold text-ink select-none">
      <input type="checkbox" name={name} value={value} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="flex size-5 items-center justify-center border-[1.5px] border-[#B4B4BB] bg-white text-transparent peer-checked:border-brand-600 peer-checked:bg-brand-600 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      </span>
      {label}
    </label>
  );
}

export function VerifiedPill({ ok }: { ok: boolean }) {
  return ok ? (
    <span className="inline-flex h-[22px] items-center gap-1 bg-[#E6F4EA] px-2 text-xs font-bold whitespace-nowrap text-[#157F3B]">
      <Shield />
      Verificată ANAF
    </span>
  ) : (
    <span className="inline-flex h-[22px] items-center bg-[#F4F4F5] px-2 text-xs font-bold whitespace-nowrap text-[#6B717A]">Neverificată încă</span>
  );
}

export const Shield = ({ size = 12 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
    <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z" />
    <path d="m8.5 12 2.5 2.5 4.5-5" />
  </svg>
);

export const Ico = ({ d, size = 15, className = "" }: { d: string; size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 ${className}`}>
    <path d={d} />
  </svg>
);

export const ICONS = {
  cal: "M3.5 5h17v15h-17zM3.5 10h17M8 3v4M16 3v4",
  box: "M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5 12 12l9-4.5M12 12v9",
  truck: "M2 6h11v10H2zM13 9h4.5l3.5 3.5V16h-8zM6 17.5a1.8 1.8 0 1 0 .01 0M17 17.5a1.8 1.8 0 1 0 .01 0",
  weight: "M6.5 8h11l2.5 12H4zM12 3a2.5 2.5 0 1 0 .01 0",
  right: "M5 12h14M13 6l6 6-6 6",
  clock: "M12 3.5a8.5 8.5 0 1 0 .01 0M12 7v5l3.5 2",
  card: "M3 5h18v14H3zM3 10h18M7 15h4",
  doc: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6",
  user: "M12 4a4 4 0 1 0 .01 0M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7",
  euro: "M18 6.5a7 7 0 1 0 0 11M4 10.5h9M4 13.5h9",
  pin: "M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 .01 0",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
};

export const CC = ({ code }: { code: string | null }) =>
  code ? <span className=" bg-[#EEEEF0] px-1.5 py-0.5 text-[11px] font-extrabold tracking-[0.04em] text-graphite">{code}</span> : null;

/** Cardul unei cereri, în listă și în panoul contului. */
export function ReqCard({
  route,
  meta,
  company,
  verified,
  when,
  right,
  mine,
  highlight,
  id,
  compact,
}: {
  route: ReactNode;
  meta: ReactNode;
  company: string;
  verified: boolean;
  when: string;
  right: ReactNode;
  mine?: boolean;
  highlight?: boolean;
  id?: string;
  /** previzualizare îngustă: totul pe o coloană */
  compact?: boolean;
}) {
  return (
    <article
      id={id}
      className={`grid scroll-mt-24 xl:scroll-mt-[142px]grid-cols-1 items-center gap-3 border bg-white p-4 transition hover:border-[#B4B4BB] hover:shadow-[0_12px_28px_-20px_rgb(20_22_26/0.45)] ${compact ? "" : "md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_210px] md:gap-5 md:px-5 md:py-[18px]"} ${
        highlight || mine ? "border-graphite shadow-[0_0_0_3px_rgb(42_46_53/0.08)]" : "border-[#E4E4E7]"
      }`}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-[7px] text-[17px] font-extrabold text-ink">{route}</div>
        <div className="mt-2 flex flex-wrap gap-x-3.5 gap-y-1.5 text-[13.5px] font-semibold text-[#3A404A]">{meta}</div>
      </div>
      <div className="min-w-0">
        <b className="block text-[14.5px] font-bold text-ink">{company}</b>
        <VerifiedPill ok={verified} />
        <div className="mt-1 text-[12.5px] font-medium text-[#6B717A]">{when}</div>
      </div>
      <div className={`flex flex-row items-center justify-between gap-2.5 ${compact ? "" : "md:flex-col md:items-end"}`}>{right}</div>
    </article>
  );
}

/** Cardul unei mărfi din listă (varianta C1): traseul pe orizontală cu km pe o linie subțire,
    etichetele mărfii, prețul cu €/km și butonul; jos, o bandă cu firma și de când e publicată. */
export function TripCard({
  id,
  from,
  fromCountry,
  to,
  toCountry,
  km,
  when,
  tags,
  isNew,
  price,
  action,
  logo,
  company,
  verified,
  posted,
  mine,
  highlight,
  share,
}: {
  id?: string;
  from: string;
  fromCountry: string;
  to: string;
  toCountry: string;
  km: number | null;
  /** „încărcare marți, 8 dec.” */
  when: string;
  tags: string[];
  isNew?: boolean;
  price: ReactNode;
  action: ReactNode;
  logo: ReactNode;
  company: string;
  verified: boolean;
  posted: string;
  mine?: boolean;
  highlight?: boolean;
  /** „Trimite pe WhatsApp”, jos lângă data publicării */
  share?: ReactNode;
}) {
  return (
    <article
      id={id}
      className={`scroll-mt-24 xl:scroll-mt-[142px]overflow-hidden border bg-white transition-[border-color,box-shadow] duration-200 hover:border-[#C8C8CD] hover:shadow-[0_12px_26px_-18px_rgb(16_18_22/0.4)] ${
        highlight || mine ? "border-graphite shadow-[0_0_0_3px_rgb(42_46_53/0.08)]" : "border-[#E4E4E7]"
      }`}
    >
      <div className="grid gap-4 px-4 pt-4 pb-3.5 sm:px-[22px] sm:pt-[18px] md:grid-cols-[minmax(0,1fr)_190px] md:items-center md:gap-6">
        <div className="min-w-0">
          <div className="grid grid-cols-[minmax(0,auto)_minmax(48px,1fr)_minmax(0,auto)] items-center gap-3 sm:gap-4">
            <div className="min-w-0">
              <b className="block text-[17px] leading-tight font-extrabold text-ink sm:text-[18.5px]">{from}</b>
              <small className="mt-0.5 block text-[13.5px] font-semibold text-[#6B717A]">
                {fromCountry} · {when}
              </small>
            </div>
            <div className="relative h-[1.5px] bg-[#D4D4D8]" aria-hidden={km == null}>
              <span className="absolute -top-[3px] left-0 size-[7px] rounded-full bg-[#A1A1AA]" />
              <span className="absolute -top-[3px] right-0 size-[7px] rounded-full bg-brand-600" />
              {km != null && <span className="absolute bottom-[7px] left-1/2 -translate-x-1/2 text-[13px] font-bold whitespace-nowrap text-[#6B717A]">{fmtKm(km)}</span>}
            </div>
            <div className="min-w-0 text-right">
              <b className="block text-[17px] leading-tight font-extrabold text-ink sm:text-[18.5px]">{to}</b>
              <small className="mt-0.5 block text-[13.5px] font-semibold text-[#6B717A]">{toCountry}</small>
            </div>
          </div>
          <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
            {tags.map((t) => (
              <span key={t} className=" bg-[#F1F1F3] px-[9px] py-1 text-[13px] font-bold text-[#3A404A]">
                {t}
              </span>
            ))}
            {isNew && <span className=" bg-[#FDECEA] px-[7px] py-0.5 text-[11.5px] font-extrabold tracking-[0.03em] text-brand-700 uppercase">Nou</span>}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 md:flex-col md:items-end md:text-right">
          {price}
          {action}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-[#E4E4E7] bg-[#FAFAFA] px-4 py-2.5 sm:px-[22px]">
        {logo}
        <b className="text-[14.5px] font-bold text-ink">{company}</b>
        {verified ? (
          <span className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[#157F3B]">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
            Verificată ANAF
          </span>
        ) : (
          <span className="text-[12.5px] font-semibold text-[#6B717A]">Neverificată încă</span>
        )}
        <span className="ml-auto text-[13px] text-[#6B717A]">publicată {posted}</span>
        {share}
      </div>
    </article>
  );
}

/**
 * Cardul unui camion liber („Caută camion”), pe coloane aliniate de la un card la altul:
 * traseul și când e liber · tipul de camion desenat · firma · butonul.
 */
export function TruckCard({
  id,
  from,
  fromCc,
  to,
  toCc,
  when,
  whenSub,
  vehicle,
  vehicleName,
  size,
  logo,
  company,
  verified,
  posted,
  action,
  mine,
  highlight,
  photos = 0,
  share,
}: {
  id?: string;
  from: string;
  fromCc: string;
  /** null = orice destinație */
  to: string | null;
  toCc: string | null;
  /** „Liber 9–11 dec.” */
  when: string;
  /** „miercuri – vineri” */
  whenSub: string;
  vehicle: string;
  vehicleName: string;
  size: string;
  logo: ReactNode;
  company: string;
  verified: boolean;
  posted: string;
  action: ReactNode;
  mine?: boolean;
  highlight?: boolean;
  /** câte poze are camionul (0 = nu arată nimic) */
  photos?: number;
  /** „Trimite pe WhatsApp”, sub buton */
  share?: ReactNode;
}) {
  return (
    <article
      id={id}
      className={`grid scroll-mt-24 xl:scroll-mt-[142px]grid-cols-1 items-center gap-4 border bg-white px-4 py-4 transition-[border-color,box-shadow] duration-200 hover:border-[#C8C8CD] hover:shadow-[0_12px_26px_-18px_rgb(16_18_22/0.4)] md:grid-cols-[minmax(0,1.5fr)_200px_minmax(0,1fr)_194px] md:gap-6 md:px-[22px] md:py-[18px] ${
        highlight || mine ? "border-graphite shadow-[0_0_0_3px_rgb(42_46_53/0.08)]" : "border-[#E4E4E7]"
      }`}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-[7px] gap-y-1 text-[17.5px] leading-tight font-extrabold text-ink">
          {from}
          <CC code={fromCc} />
          <Ico d={ICONS.right} size={17} className="mx-0.5 text-brand-600" />
          {to ? (
            <>
              {to}
              <CC code={toCc} />
            </>
          ) : (
            <span className="font-bold text-[#6B717A]">Orice destinație</span>
          )}
        </div>
        <div className="mt-[7px] flex flex-wrap items-center gap-x-1.5 text-[14px] font-bold text-[#3A404A]">
          <Ico d={ICONS.cal} className="text-[#6B717A]" />
          {when}
          <span className="font-semibold text-[#6B717A]">· {whenSub}</span>
        </div>
      </div>
      <div className="flex min-w-0 items-center gap-[11px]">
        <span className="grid h-[34px] w-[46px] shrink-0 place-items-center bg-[#F4F4F5] text-graphite">
          <VehicleIcon slug={vehicle} width={36} height={23} />
        </span>
        <div className="min-w-0">
          <b className="block text-[14.5px] font-extrabold text-ink">{vehicleName}</b>
          {size && <small className="block text-[13px] font-semibold text-[#6B717A]">{size}</small>}
          <PhotoCount n={photos} />
        </div>
      </div>
      <div className="flex min-w-0 items-center gap-2.5">
        {logo}
        <div className="min-w-0">
          <b className="block truncate text-[14px] font-bold text-ink">{company}</b>
          {verified ? (
            <span className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[#157F3B]">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
              Verificată ANAF
            </span>
          ) : (
            <span className="text-[12.5px] font-semibold text-[#6B717A]">Neverificată încă</span>
          )}
          <span className="block text-[12.5px] text-[#6B717A]">publicat {posted}</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-end">
        {action}
        {share}
      </div>
    </article>
  );
}

const fmtKm = (km: number) => `${fmtInt(km)} km`;

export function MetaItem({ icon, children }: { icon: keyof typeof ICONS; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Ico d={ICONS[icon]} className="text-[#6B717A]" />
      {children}
    </span>
  );
}

/** Ruta unei cereri. `toName` (numele țării) se afișează când lipsește orașul de destinație. */
export function RouteLine({ from, fromCc, to, toCc, toName, anyDest, isNew }: { from: string; fromCc: string; to?: string | null; toCc?: string | null; toName?: string; anyDest?: boolean; isNew?: boolean }) {
  return (
    <>
      {from}
      <CC code={fromCc} />
      <Ico d={ICONS.right} size={17} className="text-brand-600" />
      {anyDest ? (
        <span className="font-bold text-[#6B717A]">Orice destinație</span>
      ) : (
        <>
          {to || toName || toCc}
          <CC code={toCc ?? null} />
        </>
      )}
      {isNew && <span className="inline-flex h-5 items-center bg-brand-600 px-[7px] text-[10.5px] font-extrabold tracking-[0.06em] text-white">NOU</span>}
    </>
  );
}

const rtf = laNevoie(() => new Intl.RelativeTimeFormat("ro", { numeric: "auto" }));
const dShort = laNevoie(() => new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "short", timeZone: "Europe/Bucharest" }));

/** „acum 12 minute”, „acum 3 ore”, „ieri”, „26 nov.” */
export function ago(d: Date) {
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return "chiar acum";
  if (s < 3600) return rtf().format(-Math.round(s / 60), "minute");
  if (s < 86_400) return rtf().format(-Math.round(s / 3600), "hour");
  if (s < 2 * 86_400) return "ieri";
  return dShort().format(d);
}

export const isFresh = (d: Date) => Date.now() - d.getTime() < 3600_000;

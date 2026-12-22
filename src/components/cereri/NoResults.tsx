import Link from "next/link";
import type { ReactNode } from "react";
import type { Filters } from "@/lib/queries";
import { fmtDate, fmtNum } from "@/lib/format";
import { Tail } from "./ui";

const chip = "inline-flex h-9 items-center gap-[7px] bg-[#D9E3EF] px-3 text-sm font-semibold text-ink";
const chipIco = (d: string, extra?: ReactNode) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="text-[#6B717A]">
    {extra}
    <path d={d} />
  </svg>
);

/** Semnul exclamării din mesajele fără rezultate: apare o singură dată, lin, apoi stă pe loc. */
export function Exclam({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className="mx-auto block animate-[exclam_.45s_cubic-bezier(.22,1,.36,1)] motion-reduce:animate-none">
      <circle cx="24" cy="24" r="24" fill="#C8201A" />
      <path d="M24 12v15" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" />
      <circle cx="24" cy="35.5" r="3.2" fill="#fff" />
    </svg>
  );
}

/** Parametrii din filtre care trec în formularul de publicare (aceleași nume ca filtrele). */
function prefillQuery(f: Filters) {
  const q = new URLSearchParams();
  if (f.fromCity) q.set("oras_din", f.fromCity);
  if (f.from) q.set("din", f.from);
  if (f.toCity) q.set("oras_spre", f.toCity);
  if (f.to) q.set("spre", f.to);
  if (f.date) q.set("data", f.date);
  if (f.weight) q.set("tone", String(f.weight));
  if (f.vehicle) q.set("vehicul", f.vehicle);
  return q;
}

/**
 * Căutarea fără rezultate: butonul duce la formularul de publicare, cu datele din filtre deja completate
 * (varianta B din machete/camioane-gol, varianta A din machete/marfuri-gol).
 * `toWhole`: destinația poate fi doar țara (formularul camionului o acceptă), altfel trec doar orașele.
 */
export function NoResults({
  f,
  href,
  vehicleShort,
  what,
  sub,
  button,
  datePrefix = "",
  toWhole,
}: {
  f: Filters;
  href: string;
  vehicleShort: (slug: string) => string;
  what: string;
  sub: string;
  button: string;
  datePrefix?: string;
  toWhole?: (code: string) => string;
}) {
  const q = prefillQuery(f);
  const link = `${href}${q.size ? `?${q}` : ""}`;
  const place = (city?: string, country?: string) =>
    city ? (
      <>
        <b className="font-extrabold">{city}</b>
        {country && <i className="text-[11px] font-extrabold tracking-[0.04em] text-[#6B717A] not-italic">{country}</i>}
      </>
    ) : null;
  const from = place(f.fromCity, f.from);
  const to = place(f.toCity, f.to) ?? (toWhole && f.to ? <b className="font-extrabold">{toWhole(f.to)}</b> : null);
  const chips: ReactNode[] = [];
  if (from || to)
    chips.push(
      <span key="r" className={chip}>
        {from ?? <span className="text-[#6B717A]">oriunde</span>}
        <em className="font-extrabold text-brand-600 not-italic">→</em>
        {to ?? <span className="text-[#6B717A]">oriunde</span>}
      </span>,
    );
  if (f.date)
    chips.push(
      <span key="d" className={chip}>
        {chipIco("M4 6h16v14H4zM4 10h16M8 3v4M16 3v4")}
        {datePrefix}
        {fmtDate(f.date)}
      </span>,
    );
  if (f.weight)
    chips.push(
      <span key="w" className={chip}>
        {chipIco("M6 20 8 9h8l2 11zM9 9a3 3 0 0 1 6 0")}
        {fmtNum(f.weight)} t
      </span>,
    );
  if (f.vehicle)
    chips.push(
      <span key="v" className={chip}>
        {chipIco("M3 6h11v10H3zM14 9h4l3 3.5V16h-7", <><circle cx="7" cy="17.5" r="1.8" /><circle cx="17.5" cy="17.5" r="1.8" /></>)}
        {vehicleShort(f.vehicle)}
      </span>,
    );
  return (
    <div className="flex flex-col items-center border border-[#BFCDDD] bg-white px-8 pt-[38px] pb-[34px] text-center">
      <Exclam size={52} />
      <h3 className="mt-4 font-[family-name:var(--font-titlu)] text-[26px] leading-[1.2] font-bold text-ink">
        {what} {from || to ? "pe ruta asta, acum" : "pentru căutarea ta, acum"}
      </h3>
      <p className="mt-1.5 text-[16px] leading-[1.45] text-[#16202B]">{sub}</p>
      <Link href={link} className="group has-tail relative mt-5 inline-flex shrink-0 items-center px-[26px] py-3.5 text-base font-extrabold whitespace-nowrap text-white">
        <span aria-hidden className="btn-bg absolute inset-0 rounded-[4px] bg-brand-600 transition-colors group-hover:bg-[#A8180F]" />
        <span className="relative flex items-center gap-[9px]">
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden>
            <path d="M12 5v14M5 12h14" />
          </svg>
          {button}
        </span>
        <Tail />
      </Link>
      {chips.length > 0 && (
        <>
          <p className="mt-[22px] text-[14px] text-[#43505E]">Formularul vine deja completat cu:</p>
          <div className="mt-2.5 flex flex-wrap justify-center gap-2">{chips}</div>
        </>
      )}
    </div>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";
import { fmtInt, laNevoie } from "@/lib/format";

/* Piesele versiunii de telefon (stilurile sunt în app/telefon.css). Fără hooks: merg pe server și în client. */

const PATHS = {
  home: <path d="m4 11 8-7 8 7v9h-5v-6H9v6H4z" />,
  box: <path d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9zM3.5 7.5 12 12l8.5-4.5M12 12v9" />,
  truck: (
    <>
      <path d="M2.5 6h11v10.5h-11zM13.5 9.5h4.2l3.8 4v3h-8z" />
      <circle cx="7" cy="17.5" r="2" />
      <circle cx="17.5" cy="17.5" r="2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  back: <path d="M19 12H5m6-6-6 6 6 6" />,
  next: <path d="M5 12h14m-6-6 6 6-6 6" />,
  chev: <path d="m9 5 7 7-7 7" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  x: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  shield: (
    <>
      <path d="M12 3 4.5 6v6c0 4.5 3.2 8 7.5 9 4.3-1 7.5-4.5 7.5-9V6z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  calc: <path d="M5 3h14v18H5zM8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01" />,
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .8-1 1.7M12 17h.01" />
    </>
  ),
  bell: <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0" />,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  pin: (
    <>
      <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  out: <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
  down: <path d="m6 9 6 6 6-6" />,
  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>
  ),
  building: <path d="M4 21V5l8-2v18M12 8h8v13M4 21h16M8 8h.01M8 12h.01M8 16h.01M16 12h.01M16 16h.01" />,
  star: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.2 2.3 3.6 5" />
    </>
  ),
  card: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18M7 15h4" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" />
    </>
  ),
  book: <path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v14H7.5A2.5 2.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19v-4M9 7.5h6M9 11h4" />,
  tag: <path d="M3 12V4h8l10 10-8 8zM7.5 7.5h.01" />,
};
export type TIcon = keyof typeof PATHS;

export function TIc({ n, size = 20, w = 2.1 }: { n: TIcon; size?: number; w?: number }) {
  return (
    <svg className="t-ic" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[n]}
    </svg>
  );
}

/** De unde → până unde, pe două rânduri, cu numele întregi. */
export function TRoute({ from, fromCountry, to, toCountry, big }: { from: string; fromCountry: string; to: string; toCountry?: string; big?: boolean }) {
  return (
    <span className={`t-rt block ${big ? "t-rt-big" : ""}`}>
      <span>
        {from} <small>{fromCountry}</small>
      </span>
      <span>
        {to} {toCountry && <small>{toCountry}</small>}
      </span>
    </span>
  );
}

export function TOk({ children = "Verificată" }: { children?: ReactNode }) {
  return (
    <span className="t-ok">
      <TIc n="shield" size={18} />
      {children}
    </span>
  );
}

/** Rând mare, de apăsat: iconiță, titlu, o explicație scurtă. */
export function TOption({ href, icon, title, text, dark, end, onClick }: { href: string; icon: TIcon; title: string; text?: string; dark?: boolean; end?: ReactNode; onClick?: () => void }) {
  return (
    <Link href={href} className="t-opt" onClick={onClick}>
      <i className={dark ? "t-k" : undefined}>
        <TIc n={icon} size={22} />
      </i>
      <span>
        <b>{title}</b>
        {text && <small>{text}</small>}
      </span>
      <span className="t-end">{end ?? <TIc n="chev" size={18} />}</span>
    </Link>
  );
}

/** „577 de mărfuri”, „1 marfă”, „19 camioane”. */
export const countOf = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${fmtInt(n)} ${n !== 0 && n % 100 > 0 && n % 100 < 20 ? "" : "de "}${many}`);
export const loadsOf = (n: number) => countOf(n, "marfă", "mărfuri");
export const trucksOf = (n: number) => countOf(n, "camion", "camioane");

export const initialsOf = (name: string) =>
  name
    .replace(/\b(S\.?R\.?L\.?|S\.?A\.?|SRL-D|PFA|II|IF)\b/gi, "")
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase() || "?";

export const tonsOf = (n: number) => `${new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 1 }).format(n)} ${n === 1 ? "tonă" : n % 1 === 0 && n >= 20 ? "de tone" : "tone"}`;

const dDay = laNevoie(() => new Intl.DateTimeFormat("ro-RO", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }));
/** „vineri, 4 decembrie” */
export const dayOf = (iso: string) => dDay().format(new Date(`${iso}T00:00:00Z`));
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ——— carduri de ofertă ——— */

export type PhoneLoad = { id: number; fromCity: string; fromCountry: string; toCity: string; toCountry: string; loadDate: string; vehicle: string; weightT: number | null; price: number | null; companyId?: number };
export type PhoneTruck = { id: number; fromCity: string; fromCountry: string; toCity: string | null; toCountry: string | null; availableFrom: string; availableTo: string | null; vehicle: string; capacityT: number | null; companyId?: number };
type Names = { countryName: (c: string | null) => string; vehicleShort: (s: string) => string };

export function truckDest(t: { toCity: string | null; toCountry: string | null }, countryName: Names["countryName"]) {
  if (!t.toCountry) return { to: "Oriunde", toCountry: undefined };
  return t.toCity ? { to: t.toCity, toCountry: countryName(t.toCountry) } : { to: countryName(t.toCountry), toCountry: undefined };
}

export const truckWhen = (t: { availableFrom: string; availableTo: string | null }) =>
  t.availableTo && t.availableTo !== t.availableFrom ? `liber până ${dayOf(t.availableTo)}` : `liber ${dayOf(t.availableFrom)}`;

function CardFoot({ left, mine }: { left: ReactNode; mine?: string }) {
  return (
    <span className="t-of-f">
      <span>{left}</span>
      {mine ? <span className="t-mine">{mine}</span> : <span className="t-see">Vezi</span>}
    </span>
  );
}

export function TLoadCard({ l, n, mine, fresh }: { l: PhoneLoad; n: Names; mine?: boolean; fresh?: boolean }) {
  return (
    <Link href={`/marfuri/${l.id}`} prefetch={false} id={fresh ? `t${l.id}` : undefined} className={`t-of ${fresh ? "t-of-new" : ""}`}>
      <TRoute from={l.fromCity} fromCountry={n.countryName(l.fromCountry)} to={l.toCity} toCountry={n.countryName(l.toCountry)} />
      <span className="t-of-m">
        <b>{cap(dayOf(l.loadDate))}</b>
        {n.vehicleShort(l.vehicle)}
        {l.weightT != null && ` · ${tonsOf(l.weightT)}`}
      </span>
      <CardFoot
        mine={mine ? "Cererea ta" : undefined}
        left={
          l.price != null ? (
            <span className="t-pr block">
              {fmtInt(l.price)} €<small>preț oferit</small>
            </span>
          ) : (
            <b>Așteaptă oferte</b>
          )
        }
      />
    </Link>
  );
}

export function TTruckCard({ t, n, verified, mine, fresh }: { t: PhoneTruck; n: Names; verified?: boolean; mine?: boolean; fresh?: boolean }) {
  const d = truckDest(t, n.countryName);
  return (
    <Link href={`/camioane/${t.id}`} prefetch={false} id={fresh ? `t${t.id}` : undefined} className={`t-of ${fresh ? "t-of-new" : ""}`}>
      <TRoute from={t.fromCity} fromCountry={n.countryName(t.fromCountry)} to={d.to} toCountry={d.toCountry} />
      <span className="t-of-m">
        <b>{cap(truckWhen(t))}</b>
        {n.vehicleShort(t.vehicle)}
        {t.capacityT != null && ` · ${tonsOf(t.capacityT)}`}
      </span>
      <CardFoot mine={mine ? "Camionul tău" : undefined} left={verified ? <TOk /> : <span>Caută marfă</span>} />
    </Link>
  );
}

/** Înapoi / Mai multe, sub liste. */
export function TPages({ page, total, href }: { page: number; total: number; href: (p: number) => string }) {
  if (total <= 1) return null;
  return (
    <nav aria-label="Pagini">
      {page < total && (
        <Link href={href(page + 1)} rel="next" className="t-more">
          Arată mai multe
          <TIc n="chev" size={18} />
        </Link>
      )}
      {page > 1 && (
        <Link href={href(page - 1)} rel="prev" className="t-more">
          <TIc n="back" size={18} />
          Pagina dinainte
        </Link>
      )}
      <p className="mt-3 text-center">
        Pagina {page} din {total}
      </p>
    </nav>
  );
}

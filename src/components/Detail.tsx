import Link from "next/link";
import type { ReactNode } from "react";
import { getRef } from "@/lib/ref";
import type { LoadListItem, TruckListItem } from "@/lib/queries";
import { fmtDate, fmtInt, fmtMonthYear, fmtNum, fmtPrice } from "@/lib/format";
import { ROAD, haversineKm } from "@/lib/geo";
import { PhotoGallery } from "@/components/cereri/Poze";
import { Skew, ago, btnCls } from "@/components/cereri/ui";
import { logoProba } from "@/components/home/LogouriProba";
import { initialsOf } from "@/components/phone/ui";
import { Phone } from "./icons";
import s from "./Anunt.module.css";

/* Pagina unui anunț, pe PC: aceleași bucăți pentru marfă și pentru camion. */

export function OfferPage({ crumbs, sheet, side, children }: { crumbs: ReactNode; sheet: ReactNode; side: ReactNode; children: ReactNode }) {
  return (
    <div className={`t-pc ${s.page}`}>
      <div className={s.crumbs}>{crumbs}</div>
      <div className={s.two}>
        {sheet}
        <div className={s.side}>{side}</div>
      </div>
      {children}
    </div>
  );
}

type Stop = { city: string; country?: string; when?: string };
type Coords = { fromLat: number | null; fromLng: number | null; toLat: number | null; toLng: number | null };

/** Rândurile „Nume: valoare” scrise de formular în observații devin rânduri în foaie; restul rămâne la „Detalii”. */
function noteRows(notes: string | null): [string, string][] {
  const rows: [string, string][] = [];
  const free: string[] = [];
  for (const line of (notes ?? "").split("\n")) {
    const m = line.match(/^(\p{Lu}[^:]{1,27}): (.+)$/u);
    if (m) rows.push([m[1], m[2]]);
    else if (line.trim()) free.push(line);
  }
  return free.length ? [...rows, ["Detalii", free.join("\n")]] : rows;
}

/** Foaia: traseul, datele pe rânduri și pozele. */
export function OfferSheet({
  title,
  label,
  createdAt,
  from,
  to,
  coords: c,
  rows,
  notes,
  photos,
  photosTitle,
}: {
  title: string;
  label: string;
  createdAt: Date;
  from: Stop;
  to: Stop;
  coords: Coords;
  rows: [string, string | null | undefined][];
  notes: string | null;
  photos: string[];
  photosTitle: string;
}) {
  const km = c.fromLat == null || c.fromLng == null || c.toLat == null || c.toLng == null ? null : Math.round((haversineKm(c.fromLat, c.fromLng, c.toLat, c.toLng) * ROAD) / 10) * 10;
  return (
    <article className={s.sheet}>
      <div className={s.head}>
        <h1 className="sr-only">{title}</h1>
        <p className={s.meta}>
          <b>{label}</b>
          <span>publicat {ago(createdAt)}</span>
        </p>
        <div className={s.route}>
          <span className={s.city}>{from.city}</span>
          <span className={s.line}>{km ? <span>≈ {fmtInt(km)} km</span> : null}</span>
          <span className={`${s.city} ${s.end}`}>{to.city}</span>
        </div>
        <div className={s.when}>
          {[from, to].map((x, i) => (
            <div key={i} className={i ? s.end : undefined}>
              <span className={s.mut}>{x.country}</span>
              {x.when && <b>{x.when}</b>}
            </div>
          ))}
        </div>
      </div>
      <dl>
        {[...rows, ...noteRows(notes)]
          .filter(([, v]) => v)
          .map(([k, v], i) => (
            <div key={i} className={s.row}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
      </dl>
      {photos.length > 0 && (
        <div className={s.photos}>
          <p>{photosTitle}</p>
          <PhotoGallery photos={photos} label={title} />
        </div>
      )}
    </article>
  );
}

export async function FirmBox({ c }: { c: { name: string; slug: string; city: string; country: string; kind: string; verifiedAt: Date | null; createdAt: Date; fleetSize?: number | null } }) {
  const { countryName, kindLabel } = await getRef();
  const rows: [string, string | null][] = [
    ["Tip", kindLabel(c.kind)],
    ["Sediu", `${c.city}, ${countryName(c.country)}`],
    ["Flotă", c.fleetSize ? (c.fleetSize === 1 ? "1 vehicul" : `${c.fleetSize} ${c.fleetSize % 100 > 0 && c.fleetSize % 100 < 20 ? "" : "de "}vehicule`) : null],
    ["Pe site din", fmtMonthYear(c.createdAt)],
  ];
  return (
    <aside className={s.sheet}>
      <div className={s.firm}>
        <span className={s.logo} aria-hidden>
          {logoProba(c.name) ?? initialsOf(c.name)}
        </span>
        <div>
          <b>{c.name}</b>
          {c.verifiedAt ? <span className={s.ok}>✓ Verificată ANAF</span> : <span className={s.no}>Neverificată încă</span>}
        </div>
      </div>
      <dl className={s.kv}>
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
      </dl>
      <Link href={`/firme/${c.slug}`} className={`${s.link} text-sm`}>
        Vezi firma și ofertele ei
      </Link>
    </aside>
  );
}

/** Caseta cu ce poate face omul pe pagina unui anunț: fără cont, cu cont, anunțul lui, deja acceptat de el sau indisponibil. */
export function OfferAction({
  kind,
  path,
  loggedIn,
  mine,
  isActive,
  accepted,
  price,
  say,
  contact,
  children,
}: {
  kind: "marfa" | "camion";
  path: string;
  loggedIn: boolean;
  mine: boolean;
  isActive: boolean;
  /** firma mea a acceptat anunțul: vede telefonul */
  accepted: boolean;
  price: string;
  /** rândul de sub preț */
  say: string;
  contact: { name: string | null; phone: string | null };
  /** butonul de acceptare, cu fereastra lui */
  children: ReactNode;
}) {
  const load = kind === "marfa";
  const box = (title: string, text: string, rest: ReactNode) => (
    <section className={`${s.sheet} ${s.act}`}>
      <p className={s.price}>{title}</p>
      <p className={s.say}>{text}</p>
      {rest}
    </section>
  );
  if (accepted)
    return box(
      load ? "Ai acceptat cursa" : "Ai cerut camionul",
      load ? "Sună și stabiliți detaliile." : "E rezervat după ce confirmă transportatorul.",
      <>
        {contact.name && <p className="mb-3 font-bold">{contact.name}</p>}
        {contact.phone && (
          <Wide href={`tel:${contact.phone.replace(/\s/g, "")}`}>
            <Phone width={20} height={20} /> {contact.phone}
          </Wide>
        )}
      </>,
    );
  if (mine)
    return box(
      load ? "Asta e cererea ta" : "Ăsta e camionul tău",
      isActive ? "Te anunțăm în cont când o firmă acceptă." : "Nu mai apare în listă.",
      <Wide href="/cont" light>
        Vezi în contul tău
      </Wide>,
    );
  if (!isActive)
    return box(
      load ? "Cursa nu mai e disponibilă" : "Camionul nu mai e disponibil",
      "Vezi mai jos altele asemănătoare.",
      <Wide href={load ? "/marfuri" : "/camioane"} light>
        {load ? "Toate mărfurile" : "Toate camioanele"}
      </Wide>,
    );
  if (loggedIn)
    return box(
      price,
      say,
      <>
        {children}
        <p className={s.small}>După ce accepți, vezi telefonul firmei.</p>
      </>,
    );
  const next = `?next=${encodeURIComponent(path)}`;
  return box(
    price,
    `Intră în cont ca să accepți ${load ? "cursa" : "camionul"} și să vezi telefonul firmei.`,
    <div className="grid gap-3">
      <Wide href={`/cont/inregistrare${next}`}>Creează cont</Wide>
      <Wide href={`/cont/autentificare${next}`} light>
        Am cont
      </Wide>
    </div>,
  );
}

function Wide({ href, light, children }: { href: string; light?: boolean; children: ReactNode }) {
  const cls = `${btnCls("lg", light ? "light" : "red")} w-full`;
  const inner = (
    <>
      <Skew tone={light ? "light" : "red"} className="mx-1.5 -skew-x-6!" />
      {children}
    </>
  );
  return href.startsWith("tel:") ? (
    <a href={href} className={cls}>
      {inner}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  );
}

/** Alte anunțuri, sub foaie; fără niciunul, secțiunea nu apare. */
export async function MoreOffers({ title, href, ...p }: { title: string; href: string } & ({ kind: "marfa"; items: LoadListItem[] } | { kind: "camion"; items: TruckListItem[] })) {
  const { vehicleShort, countryName } = await getRef();
  if (!p.items.length) return null;
  const place = (city: string | null, country: string | null) =>
    city ? (
      <>
        {city}
        <small>{country}</small>
      </>
    ) : country ? (
      countryName(country)
    ) : (
      "Oriunde"
    );
  return (
    <section className={s.more}>
      <header>
        <h2>{title}</h2>
        <Link href={href} className={s.link}>
          Vezi toate
        </Link>
      </header>
      <div className={s.sheet}>
        {p.kind === "marfa"
          ? p.items.map((l) => (
              <Link key={l.id} href={`/marfuri/${l.id}`} prefetch={false} className={s.item}>
                <span>{fmtDate(l.loadDate)}</span>
                <b>
                  {place(l.fromCity, l.fromCountry)}
                  <i>→</i>
                  {place(l.toCity, l.toCountry)}
                </b>
                <span>{vehicleShort(l.vehicle)}</span>
                <span className={s.mut}>{[l.weightT != null && `${fmtNum(l.weightT)} t`, l.ldm != null && `${fmtNum(l.ldm)} m`].filter(Boolean).join(" · ")}</span>
                {l.price != null ? <span className={s.sum}>{fmtPrice(l.price, l.currency)}</span> : <span className={s.ask}>de stabilit</span>}
                <span className={s.mut} aria-hidden>
                  ›
                </span>
              </Link>
            ))
          : p.items.map((t) => (
              <Link key={t.id} href={`/camioane/${t.id}`} prefetch={false} className={s.item}>
                <span>
                  {fmtDate(t.availableFrom)}
                  {t.availableTo && t.availableTo !== t.availableFrom && ` – ${fmtDate(t.availableTo)}`}
                </span>
                <b>
                  {place(t.fromCity, t.fromCountry)}
                  <i>→</i>
                  {place(t.toCity, t.toCountry)}
                </b>
                <span>{vehicleShort(t.vehicle)}</span>
                <span className={s.mut}>{t.ldm != null && `${fmtNum(t.ldm)} m`}</span>
                <span className={s.sum}>{t.capacityT != null && `${fmtNum(t.capacityT)} t`}</span>
                <span className={s.mut} aria-hidden>
                  ›
                </span>
              </Link>
            ))}
      </div>
    </section>
  );
}

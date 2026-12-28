import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { getRef } from "@/lib/ref";
import type { LoadListItem, TruckListItem } from "@/lib/queries";
import { fmtDate, fmtInt, fmtMonthYear, fmtNum, fmtPrice } from "@/lib/format";
import { ROAD, haversineKm } from "@/lib/geo";
import { PhotoGallery } from "@/components/cereri/Poze";
import { Skew, Tail, ago, btnCls } from "@/components/cereri/ui";
import { logoProba } from "@/components/home/LogouriProba";
import { initialsOf } from "@/components/phone/ui";
import { PHOTO } from "@/lib/pozeExemplu";
import { ScrieFirmei } from "@/components/mesaje/ScrieFirmei";
import { DoarPC } from "./DoarPC";
import { Phone } from "./icons";
import { VehicleIcon } from "./VehicleIcon";
import s from "./Anunt.module.css";

/* Pagina unui anunț, pe PC: aceleași bucăți pentru marfă și pentru camion. */

/** Un singur card: poza, cursa, prețul cu firma; dedesubt, alte anunțuri. */
export function OfferPage({ crumbs, photo, sheet, side, children }: { crumbs: ReactNode; photo: ReactNode; sheet: ReactNode; side: ReactNode; children: ReactNode }) {
  return (
    <DoarPC>
    <div className={`t-pc ${s.page}`}>
      <div className={s.crumbs}>{crumbs}</div>
      <div className={`${s.sheet} ${s.card}`}>
        {photo}
        {sheet}
        <div className={s.side}>{side}</div>
      </div>
      {children}
    </div>
    </DoarPC>
  );
}

/** Pozele firmei; fără ele, o poză exemplu cu tipul de camion (spunem că e exemplu) sau desenul lui. */
export function OfferPhoto({ photos, label, vehicle }: { photos: string[]; label: string; vehicle: string }) {
  if (photos.length)
    return (
      <div className={s.photo}>
        <PhotoGallery photos={photos} label={label} />
      </div>
    );
  const example = PHOTO[vehicle];
  return (
    <div className={s.photo}>
      {example ? <Image src={example} alt="" fill sizes="(max-width: 1099px) 40vw, 400px" placeholder="blur" className="object-cover" /> : <VehicleIcon slug={vehicle} width={150} height={94} strokeWidth={0.9} />}
      <span className={s.tag}>Fără poze de la firmă{example && " · poză exemplu"}</span>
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

/** Mijlocul cardului: traseul și datele. */
export function OfferSheet({
  title,
  label,
  createdAt,
  from,
  to,
  coords: c,
  rows,
  notes,
}: {
  title: string;
  label: string;
  createdAt: Date;
  from: Stop;
  to: Stop;
  coords: Coords;
  rows: [string, string | null | undefined][];
  notes: string | null;
}) {
  const km = c.fromLat == null || c.fromLng == null || c.toLat == null || c.toLng == null ? null : Math.round((haversineKm(c.fromLat, c.fromLng, c.toLat, c.toLng) * ROAD) / 10) * 10;
  const all = [...rows, ...noteRows(notes)].filter((r): r is [string, string] => !!r[1]);
  // textele lungi stau pe tot rândul; ultima dată dinaintea lor (sau a sfârșitului) umple rândul
  const long = all.map(([, v]) => v.length > 34 || v.includes("\n"));
  let col = 0;
  const spans = all.map((_, i) => {
    if (long[i]) return 3;
    const span = i + 1 === all.length || long[i + 1] ? 3 - col : 1;
    col = (col + span) % 3;
    return span;
  });
  return (
    <article className={s.mid}>
      <h1 className="sr-only">{title}</h1>
      <p className={s.meta}>
        <b>{label}</b>
        <span>publicat {ago(createdAt)}</span>
      </p>
      <div className={s.trip}>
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
      {/* câte trei pe rând */}
      <dl className={s.specs}>
        {all.map(([k, v], i) => (
          <div key={i} style={{ gridColumn: `span ${spans[i]}` }}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

export async function FirmBox({ c }: { c: { name: string; slug: string; city: string; country: string; kind: string; verifiedAt: Date | null; createdAt: Date; fleetSize?: number | null } }) {
  const { countryName, kindLabel } = await getRef();
  const n = c.fleetSize;
  const fleet = n ? (n === 1 ? "1 vehicul" : `${n} ${n % 100 > 0 && n % 100 < 20 ? "" : "de "}vehicule`) : null;
  return (
    <aside className={s.firmBox}>
      <div className={s.firm}>
        <span className={s.logo} aria-hidden>
          {logoProba(c.name) ?? initialsOf(c.name)}
        </span>
        <div>
          <b>{c.name}</b>
          {c.verifiedAt ? <span className={s.ok}>✓ Verificată ANAF</span> : <span className={s.no}>Neverificată încă</span>}
        </div>
      </div>
      <p>
        {kindLabel(c.kind)}, {c.city}
        {c.country !== "RO" && ` (${countryName(c.country)})`}
        <br />
        {[fleet, `pe site din ${fmtMonthYear(c.createdAt)}`].filter(Boolean).join(" · ")}
      </p>
      <Link href={`/firme/${c.slug}`} className={s.link}>
        Vezi firma și ofertele ei
      </Link>
    </aside>
  );
}

/** Caseta cu ce poate face omul pe pagina unui anunț: fără cont, cu cont, anunțul lui, deja acceptat de el sau indisponibil. */
export function OfferAction({
  kind,
  id,
  path,
  loggedIn,
  mine,
  isActive,
  accepted,
  price,
  say,
  contact,
  children,
  share,
}: {
  kind: "marfa" | "camion";
  /** numărul anunțului, pentru „Scrie firmei” */
  id: number;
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
  /** „Trimite pe WhatsApp” (doar cât timp cererea e activă) */
  share?: ReactNode;
}) {
  const load = kind === "marfa";
  const box = (title: string, text: string, rest: ReactNode) => (
    <section className={s.act}>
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
        <div className="mt-2.5">
          <ScrieFirmei kind={kind} id={id} />
        </div>
      </>,
    );
  if (mine)
    return box(
      load ? "Asta e cererea ta" : "Ăsta e camionul tău",
      isActive ? "Te anunțăm în cont când o firmă acceptă." : "Nu mai apare în listă.",
      // în fereastra deschisă din cont nu-l arătăm: ar deschide contul în el însuși
      <div data-fara-in-fereastra>
        <Wide href="/cont" light>
          Vezi în contul tău
        </Wide>
        {isActive && share}
      </div>,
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
        <div className="mt-2.5">
          <ScrieFirmei kind={kind} id={id} />
        </div>
        {share}
        <p className={s.small}>După ce accepți, vezi telefonul firmei. Ai o întrebare înainte? Scrie-i firmei.</p>
      </>,
    );
  const next = `?next=${encodeURIComponent(path)}`;
  return box(
    price,
    `Intră în cont ca să accepți ${load ? "cursa" : "camionul"} și să vezi telefonul firmei.`,
    <div className="grid gap-2.5">
      <Wide href={`/cont/inregistrare${next}`}>Creează cont</Wide>
      <Wide href={`/cont/autentificare${next}`} light>
        Am cont
      </Wide>
      {share}
    </div>,
  );
}

function Wide({ href, light, children }: { href: string; light?: boolean; children: ReactNode }) {
  const tel = href.startsWith("tel:");
  const cls = `${btnCls("lg", light ? "light" : "red")} w-full ${tel ? "" : "has-tail"}`;
  const inner = (
    <>
      <Skew tone={light ? "light" : "red"} />
      {children}
      {!tel && <Tail light={light} />}
    </>
  );
  return tel ? (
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

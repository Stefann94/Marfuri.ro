import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { FirmAvatar } from "@/components/FirmAvatar";
import { firmCover } from "@/lib/pozeFirme";
import { photoUrl } from "@/lib/poze";
import { PHOTO } from "@/lib/pozeExemplu";
import { fmtDate, fmtMonthYear, fmtNum, fmtWeekday } from "@/lib/format";
import type { getCompany } from "@/lib/queries";
import { Distribuie, ScrieButon, Tabs, type AdPick } from "./FirmaClient";
import s from "./Firma.module.css";

type Data = NonNullable<Awaited<ReturnType<typeof getCompany>>>;
type Ref = { kindLabel: (k: string) => string; countryName: (c: string) => string; vehicleShort: (v: string) => string };

const Ic = ({ d, size = 18 }: { d: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);
const P = {
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
  truck: "M3 6h11v10H3zM14 9h4l3 3v4h-7M7 17.5a1.8 1.8 0 1 0 .01 0M17 17.5a1.8 1.8 0 1 0 .01 0",
  pin: "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5",
  cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM9 12l2 2 4-4",
};

const Check = () => (
  <span className={s.ok} aria-label="Verificată">
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  </span>
);

const thumb = (photoIds: string[], vehicle: string) => (photoIds[0] ? photoUrl(photoIds[0]) : (PHOTO[vehicle] ?? PHOTO.prelata));

function Card({ href, img, from, to, when, what }: { href: string; img: ReturnType<typeof thumb>; from: ReactNode; to: ReactNode; when: string; what: string }) {
  return (
    <Link href={href} className={s.card}>
      <span className={s.ph}>
        <Image src={img} alt="" fill sizes="(max-width: 767px) 84px, 120px" className="object-cover" />
      </span>
      <span className={s.ci}>
        <span className={s.rt}>
          {from}
          <i>→</i>
          {to}
        </span>
        <span className={s.when}>{when}</span>
        <span className={s.what}>{what}</span>
      </span>
      <span className={s.go}>Vezi</span>
    </Link>
  );
}

const Place = ({ city, cc }: { city: string; cc: string }) => (
  <span className={s.pl}>
    <b>{city}</b>
    <small>{cc}</small>
  </span>
);

/** Pagina unei firme: coperta și poza rotundă, butoanele, anunțurile pe file; în dreapta datele, verificarea și contactul. */
export function Firma({ data, nom, mine }: { data: Data; nom: Ref; mine: boolean }) {
  const { company: c, loads, trucks, trips } = data;
  const day = (iso: string) => `${fmtWeekday(iso)}, ${fmtDate(iso)}`;

  const truckCards = trucks.map((t) => (
    <Card
      key={t.id}
      href={`/camioane/${t.id}`}
      img={thumb(t.photoIds, t.vehicle)}
      from={<Place city={t.fromCity} cc={t.fromCountry} />}
      to={t.toCity && t.toCountry ? <Place city={t.toCity} cc={t.toCountry} /> : <span className={s.any}>oriunde</span>}
      when={`Liber ${t.availableTo && t.availableTo !== t.availableFrom ? `${fmtDate(t.availableFrom)} – ${fmtDate(t.availableTo)}` : day(t.availableFrom)}`}
      what={[nom.vehicleShort(t.vehicle), t.capacityT != null && `${fmtNum(t.capacityT)} t`].filter(Boolean).join(" · ")}
    />
  ));
  const loadCards = loads.map((l) => (
    <Card
      key={l.id}
      href={`/marfuri/${l.id}`}
      img={thumb(l.photoIds, l.vehicle)}
      from={<Place city={l.fromCity} cc={l.fromCountry} />}
      to={<Place city={l.toCity} cc={l.toCountry} />}
      when={`Încărcare ${day(l.loadDate)}`}
      what={[nom.vehicleShort(l.vehicle), l.weightT != null && `${fmtNum(l.weightT)} t`, l.goods].filter(Boolean).join(" · ")}
    />
  ));
  const empty = (what: string) => <p className={s.empty}>{what}</p>;

  const ads: AdPick[] = [
    ...trucks.map((t) => ({ kind: "camion" as const, id: t.id, label: `Camion ${t.fromCity} → ${t.toCity ?? "oriunde"}`, when: `liber ${day(t.availableFrom)}` })),
    ...loads.map((l) => ({ kind: "marfa" as const, id: l.id, label: `Marfă ${l.fromCity} → ${l.toCity}`, when: `încărcare ${day(l.loadDate)}` })),
  ];
  const tel = c.phone?.replace(/[^\d+]/g, "");

  const facts: [string, ReactNode][] = [
    ["CUI", c.vatCode],
    ["Nr. Reg. Com.", c.regNumber],
    ["Flotă", c.fleetSize ? `${c.fleetSize} ${c.fleetSize === 1 ? "camion" : c.fleetSize < 20 ? "camioane" : "de camioane"}` : null],
    ["Pe Mărfuri.ro din", fmtMonthYear(c.createdAt)],
    ["Sediu", `${c.city}, ${nom.countryName(c.country)}`],
    ["Curse prin site", String(trips)],
  ];
  const verified = c.verifiedAt ? (
    <div className={s.ver}>
      <h3>
        <Ic d={P.shield} /> Verificată
      </h3>
      <p>✓ Firmă activă la ANAF, după CUI</p>
      <small>Verificat pe {c.verifiedAt.toLocaleDateString("ro-RO", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Bucharest" })}</small>
    </div>
  ) : (
    <div className={`${s.ver} ${s.no}`}>
      <h3>
        <Ic d={P.shield} /> Neverificată încă
      </h3>
      <p>Nu am verificat încă firma la ANAF.</p>
    </div>
  );

  return (
    <div data-fundal-cald className={s.page}>
      <div className={s.cover}>
        <Image src={firmCover(c.name)} alt="" fill priority sizes="(max-width: 767px) 100vw, 1480px" quality={85} className="object-cover" />
      </div>

      <div className={s.id}>
        <FirmAvatar name={c.name} size={128} ring="soft" className={s.av} />
        <div className={s.nm}>
          <h1>
            {c.name}
            {c.verifiedAt && <Check />}
          </h1>
          <p>
            <span>
              <Ic d={P.truck} size={16} /> {nom.kindLabel(c.kind)}
            </span>
            <span>
              <Ic d={P.pin} size={16} /> {c.city}, {nom.countryName(c.country)}
            </span>
            <span>
              <Ic d={P.cal} size={16} /> pe site din {fmtMonthYear(c.createdAt)}
            </span>
          </p>
        </div>
        <div className={s.acts}>
          {!mine && tel && (
            <a href={`tel:${tel}`} className={`${s.btn} ${s.red}`}>
              <Ic d={P.phone} /> Sună
            </a>
          )}
          {!mine && <ScrieButon ads={ads} />}
          {mine && (
            <Link href="/cont" className={s.btn}>
              Firma ta · Contul meu
            </Link>
          )}
          <Distribuie name={c.name} />
        </div>
      </div>

      {/* pe telefon: cifrele și verificarea sus, înainte de anunțuri */}
      <div className={s.nums}>
        <div>
          <b>{c.fleetSize ?? "–"}</b>
          <span>în flotă</span>
        </div>
        <div>
          <b>{trucks.length + loads.length}</b>
          <span>anunțuri</span>
        </div>
        <div>
          <b>{trips}</b>
          <span>curse</span>
        </div>
      </div>
      <div className={`${s.verTel} ${c.verifiedAt ? "" : s.no}`}>
        <Ic d={P.shield} /> <b>{c.verifiedAt ? "Verificată la ANAF" : "Neverificată încă"}</b>
      </div>

      <div className={s.cols}>
        <main className={s.main}>
          <Tabs
            first={trucks.length >= loads.length ? "camioane" : "marfuri"}
            tabs={[
              { key: "camioane", label: "Camioane libere", n: trucks.length, body: truckCards.length ? <div className={s.list}>{truckCards}</div> : empty("Firma nu are camioane libere acum.") },
              { key: "marfuri", label: "Mărfuri", n: loads.length, body: loadCards.length ? <div className={s.list}>{loadCards}</div> : empty("Firma nu are mărfuri publicate acum.") },
            ]}
          />
        </main>
        <aside className={s.side}>
          <section className={s.box}>
            <h2>Despre firmă</h2>
            {c.description && <p>{c.description}</p>}
            <dl className={`${s.facts} ${c.description ? "" : s.flat}`}>
              {facts
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
          </section>
          <section className={`${s.box} ${s.verBox}`}>{verified}</section>
          {(c.phone || c.email || c.website) && (
            <section className={s.box}>
              <h2>Contact</h2>
              {c.phone && <p className={s.big}>{c.phone}</p>}
              {c.email && <p className={s.line}>{c.email}</p>}
              {c.website && (
                <a href={c.website} rel="nofollow noopener" target="_blank" className={s.web}>
                  {c.website.replace(/^https?:\/\//, "")}
                </a>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

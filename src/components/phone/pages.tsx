import { PhotoGallery } from "@/components/cereri/Poze";
import Link from "next/link";
import type { ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth";
import { myOpenLoads } from "@/lib/cereri";
import { fmtDate, fmtNum, fmtPrice } from "@/lib/format";
import { featuredCities, listCountries } from "@/lib/places";
import type { Filters } from "@/lib/queries";
import { getRef } from "@/lib/ref";
import { formData } from "@/components/cereri/pages";
import { AccountButtons } from "./AccountButtons";
import { AcceptPhone } from "./AcceptPhone";
import { ScrieFirmei } from "@/components/mesaje/ScrieFirmei";
import { FilterPhone } from "./FilterPhone";
import { Wizard } from "./Wizard";
import { Exclam } from "@/components/cereri/NoResults";
import { TIc, TLoadCard, TOk, TPages, TRoute, TTruckCard, dayOf, initialsOf, loadsOf, tonsOf, truckDest, trucksOf, type PhoneLoad, type PhoneTruck } from "./ui";

/* Paginile versiunii de telefon (componente de server). */

/** Lista de mărfuri sau de camioane: un filtru, carduri mari, „Arată mai multe”. */
export async function ListPhone(
  props: { action: string; f: Filters; total: number; pages: number; href: (p: number) => string; myCompany?: number; newId?: number } & ({ kind: "marfa"; items: PhoneLoad[] } | { kind: "camion"; items: (PhoneTruck & { verified: boolean })[] }),
) {
  const [ref, countries] = await Promise.all([getRef(), listCountries()]);
  const { f, kind } = props;
  const place = (city?: string, country?: string) => city ?? (country ? ref.countryName(country) : undefined);
  const a = place(f.fromCity, f.from);
  const b = place(f.toCity, f.to);
  const summary = a || b ? `${a ?? "Oriunde"} → ${b ?? "Oriunde"}` : undefined;
  const total = kind === "marfa" ? loadsOf(props.total) : trucksOf(props.total);
  return (
    <div className="t-pg t-tel">
      <h1 className="t-h1">{kind === "marfa" ? "Marfă care caută camion" : "Camioane libere"}</h1>
      <FilterPhone
        key={summary ?? ""}
        action={props.action}
        summary={summary}
        total={total}
        countries={countries}
        from={f.fromCity && f.from ? { name: f.fromCity, country: f.from } : undefined}
        to={f.toCity && f.to ? { name: f.toCity, country: f.to } : undefined}
        submit={kind === "marfa" ? "Arată marfa" : "Arată camioanele"}
      />
      {props.items.length === 0 ? (
        <div className="t-box t-gol">
          <Exclam size={44} />
          <h2 className="t-h2">{kind === "marfa" ? "Nicio marfă" : "Niciun camion"} pe ruta asta, acum</h2>
          <p>{kind === "marfa" ? "Anunță camionul liber și te găsesc clienții." : "Publică cererea și te găsesc ei."}</p>
          <Link href={kind === "marfa" ? "/publica/camion" : "/publica/marfa"} className="t-b">
            {kind === "marfa" ? "Anunță camionul liber" : "Publică cererea"}
          </Link>
        </div>
      ) : props.kind === "marfa" ? (
        props.items.map((l) => <TLoadCard key={l.id} l={l} n={ref} mine={props.myCompany != null && l.companyId === props.myCompany} fresh={l.id === props.newId} />)
      ) : (
        props.items.map((t) => <TTruckCard key={t.id} t={t} n={ref} verified={t.verified} mine={props.myCompany != null && t.companyId === props.myCompany} fresh={t.id === props.newId} />)
      )}
      <TPages page={f.page} total={props.pages} href={props.href} />
    </div>
  );
}

type Firm = { name: string; slug: string; verifiedAt: Date | null };

function OfferShell({ title, route, photos, rows, notes, firm, note, bar, write }: { write?: ReactNode; photos: string[]; route: ReactNode; rows: [string, string | null | undefined][]; notes?: string | null; firm: Firm; note?: string; bar: ReactNode; title: string }) {
  return (
    <div className="t-pg t-tel" data-bara-jos={bar ? "" : undefined}>
      <h1 className="sr-only">{title}</h1>
      {note && <p className="t-err !mt-0 mb-3.5">{note}</p>}
      <div className="t-box !mt-0">{route}</div>
      <PhotoGallery phone photos={photos} label={title} />
      <div className="t-box">
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="t-row">
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
      </div>
      {notes && (
        <div className="t-box">
          <b>Detalii</b>
          <p className="mt-1 whitespace-pre-line">{notes}</p>
        </div>
      )}
      <Link href={`/firme/${firm.slug}`} className="t-box t-firm">
        <i aria-hidden>{initialsOf(firm.name)}</i>
        <span>
          <b>{firm.name}</b>
          {firm.verifiedAt ? <TOk>Verificată la ANAF</TOk> : <small>Neverificată încă</small>}
        </span>
      </Link>
      {write}
      {bar}
    </div>
  );
}

type LoadRow = { id: number; companyId: number; fromCity: string; fromCountry: string; toCity: string; toCountry: string; loadDate: string; unloadDate: string | null; vehicle: string; weightT: number | null; ldm: number | null; goods: string | null; price: number | null; currency: string; notes: string | null };

export async function LoadPhone({ l, company, isActive, photos }: { photos: string[]; l: LoadRow; company: Firm; isActive: boolean }) {
  const [ref, user] = await Promise.all([getRef(), getCurrentUser()]);
  const mine = user?.company.id === l.companyId;
  return (
    <OfferShell
      photos={photos}
      title={`Marfă ${l.fromCity} → ${l.toCity}`}
      route={<TRoute big from={l.fromCity} fromCountry={ref.countryName(l.fromCountry)} to={l.toCity} toCountry={ref.countryName(l.toCountry)} />}
      rows={[
        ["Când", dayOf(l.loadDate)],
        ["Descărcare", l.unloadDate ? dayOf(l.unloadDate) : null],
        ["Camion cerut", ref.vehicleShort(l.vehicle)],
        ["Greutate", l.weightT != null ? tonsOf(l.weightT) : null],
        ["Lungime", l.ldm != null ? `${fmtNum(l.ldm)} m` : null],
        ["Marfă", l.goods],
        ["Preț", l.price == null ? "Așteaptă oferte" : !isActive || mine ? fmtPrice(l.price, l.currency) : null],
      ]}
      notes={l.notes}
      firm={company}
      note={mine ? "Asta e cererea ta." : isActive ? undefined : "Cursa asta nu mai e disponibilă."}
      write={mine ? null : <ScrieFirmei kind="marfa" id={l.id} phone />}
      bar={
        !isActive || mine ? null : <AcceptPhone kind="marfa" id={l.id} price={fmtPrice(l.price, l.currency)} guest={!user} />
      }
    />
  );
}

type TruckRow = { id: number; companyId: number; fromCity: string; fromCountry: string; toCity: string | null; toCountry: string | null; availableFrom: string; availableTo: string | null; vehicle: string; capacityT: number | null; ldm: number | null; notes: string | null };

export async function TruckPhone({ t, company, isActive, photos }: { photos: string[]; t: TruckRow; company: Firm; isActive: boolean }) {
  const [ref, user] = await Promise.all([getRef(), getCurrentUser()]);
  const mine = user?.company.id === t.companyId;
  const myLoads = user && isActive && !mine ? await myOpenLoads(user.company.id) : [];
  const d = truckDest(t, ref.countryName);
  return (
    <OfferShell
      photos={photos}
      title={`Camion liber ${t.fromCity} → ${d.to}`}
      route={<TRoute big from={t.fromCity} fromCountry={ref.countryName(t.fromCountry)} to={d.to} toCountry={d.toCountry} />}
      rows={[
        ["Liber", t.availableTo && t.availableTo !== t.availableFrom ? `${fmtDate(t.availableFrom)} – ${fmtDate(t.availableTo)}` : dayOf(t.availableFrom)],
        ["Camion", ref.vehicleShort(t.vehicle)],
        ["Duce până la", t.capacityT != null ? tonsOf(t.capacityT) : null],
        ["Lungime", t.ldm != null ? `${fmtNum(t.ldm)} m` : null],
      ]}
      notes={t.notes}
      firm={company}
      note={mine ? "Ăsta e camionul tău." : isActive ? undefined : "Camionul ăsta nu mai e disponibil."}
      write={mine ? null : <ScrieFirmei kind="camion" id={t.id} phone />}
      bar={
        !isActive || mine ? null : (
          <AcceptPhone kind="camion" id={t.id} guest={!user} myLoads={myLoads.map((l) => ({ id: l.id, label: `${l.fromCity} → ${l.toCity}, ${fmtDate(l.loadDate)}` }))} />
        )
      }
    />
  );
}

/** Pe telefon, cine nu are cont vede doar cele două butoane. */
function NeedAccountPhone({ next, title }: { next: string; title: string }) {
  return (
    <div className="t-tel" data-fara-subsol>
      <div className="t-sub">
        <Link href="/">
          <TIc n="back" size={20} w={2.5} />
          Înapoi
        </Link>
        <span>Cont</span>
      </div>
      <div className="t-pg">
        <h1 className="t-h1">{title}</h1>
        <p className="t-lead">Ai nevoie de un cont de firmă. Îl faci într-un minut.</p>
        <div className="t-box">
          <AccountButtons next={next} />
        </div>
      </div>
    </div>
  );
}

/** Țările propuse la „Unde vrei să mergi?”: primele șase după exporturile României (INS, ian.–iul. 2026), apoi Austria și Olanda. */
const DESTINATIONS = ["DE", "IT", "FR", "HU", "BG", "PL", "AT", "NL"];

/** Formularul de publicare, pas cu pas (doar cu cont). */
export async function PublishPhone({ kind }: { kind: "camion" | "marfa" }) {
  const user = await getCurrentUser();
  if (!user) return <NeedAccountPhone next={kind === "camion" ? "/publica/camion" : "/publica/marfa"} title={kind === "camion" ? "Ca să anunți camionul" : "Ca să publici marfa"} />;
  const [ref, data, cities] = await Promise.all([getRef(), formData(), featuredCities()]);
  return (
    <Wizard
      kind={kind}
      today={data.today}
      vehicles={ref.vehicles.map((v) => ({ slug: v.slug, short: v.short, common: v.common }))}
      countries={data.countries}
      quick={cities.filter((c) => c.country === "RO").slice(0, 6).map((c) => ({ name: c.name, country: c.country }))}
      popular={DESTINATIONS}
      who={{ name: user.name, phone: user.phone }}
    />
  );
}

type FirmItem = { slug: string; name: string; kind: string; city: string; verified: boolean };

export async function FirmsPhone({ q, items, total, page, pages, href }: { q?: string; items: FirmItem[]; total: number; page: number; pages: number; href: (p: number) => string }) {
  const ref = await getRef();
  return (
    <div className="t-pg t-tel">
      <h1 className="t-h1">Firme verificate</h1>
      <form action="/firme" className="mt-4">
        <label htmlFor="t-firma" className="sr-only">Numele sau CUI-ul firmei</label>
        <input key={q ?? ""} id="t-firma" name="q" defaultValue={q ?? ""} className="t-in !mt-0" placeholder="Numele sau CUI-ul firmei" autoComplete="off" enterKeyHint="search" />
        <button type="submit" className="t-b mt-3">
          <TIc n="search" size={20} w={2.4} />
          Caută firma
        </button>
      </form>
      {q && (
        <Link href="/firme" className="t-more">
          <TIc n="x" size={18} w={2.6} />
          Arată toate firmele
        </Link>
      )}
      {items.length === 0 && <p className="t-box">Nu am găsit nicio firmă. Verifică numele sau CUI-ul.</p>}
      {items.map((c) => (
        <div key={c.slug} className="t-box">
          <div className="t-firm">
            <i aria-hidden>{initialsOf(c.name)}</i>
            <span>
              <b>{c.name}</b>
              <small>
                {ref.kindLabel(c.kind)} · {c.city}
              </small>
            </span>
          </div>
          <p className="mt-3">{c.verified ? <TOk>Verificată la ANAF</TOk> : "Neverificată încă"}</p>
          <Link href={`/firme/${c.slug}`} className="t-b mt-3.5" aria-label={`Vezi firma ${c.name}`}>
            Vezi firma
          </Link>
        </div>
      ))}
      {total > 0 && <TPages page={page} total={pages} href={href} />}
    </div>
  );
}

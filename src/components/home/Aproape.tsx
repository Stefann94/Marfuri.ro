import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { fmtDate, fmtNum, fmtPrice } from "@/lib/format";
import { listCountries } from "@/lib/places";
import { getRef, type Ref } from "@/lib/ref";
import { recommendLoads, recommendTrucks, type Offer } from "@/lib/recomandari";
import { getRoutes, getZone, visitorZone, type Zone } from "@/lib/zona";
import { PHOTO } from "@/lib/pozeExemplu";
import { firmPhoto } from "@/lib/pozeFirme";
import { CampOras, SchimbaOras } from "./CampOras";
import { peTelefon } from "@/lib/telefon";
import { Carusel, type Fila } from "./Carusel";
import { logoProba } from "./LogouriProba";
import { Ruta } from "./Ruta";
import s from "./Aproape.module.css";
import paletiImg from "../../../public/brand/banner-paleti.webp";
import prelataImg from "../../../public/brand/oferta-prelata.webp";
import contImg from "../../../public/brand/intra-in-cont.webp";
import autostradaImg from "../../../public/brand/tel-autostrada.webp";
import camioaneImg from "../../../public/brand/banner-camioane-1.webp";
import firmaImg from "../../../public/brand/acasa-incredere.webp";

/** „3 – 5 dec.” */
function days(o: Offer) {
  if (!o.dateTo || o.dateTo === o.date) return fmtDate(o.date);
  return `${o.dateTo.slice(0, 7) === o.date.slice(0, 7) ? Number(o.date.slice(8)) : fmtDate(o.date)} – ${fmtDate(o.dateTo)}`;
}

/** „acum 25 min”, „acum 3 ore”, „ieri”, „acum 4 zile”, apoi data. */
function ago(d: Date) {
  const min = Math.floor((Date.now() - d.getTime()) / 60_000);
  if (min < 1) return "chiar acum";
  if (min < 60) return `acum ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return h === 1 ? "acum o oră" : `acum ${h} ore`;
  const days = Math.floor(h / 24);
  if (days < 2) return "ieri";
  return days < 7 ? `acum ${days} zile` : fmtDate(d.toISOString().slice(0, 10));
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[\p{L}\d]/u.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

/* Cardul: poza firmei sus, cu prețul și vechimea pe ea; fără poză, o bandă grafit cu un camion.
   Jos: firma și dacă e verificată la ANAF. */
function Card({ o, zone, mine, nom }: { o: Offer; zone: Zone | null; mine: boolean; nom: Ref }) {
  const load = o.kind === "marfa";
  const near = !zone || o.away == null ? null : o.away < 8 ? (mine ? "În orașul tău" : `În ${zone.city}`) : `La ${Math.round(o.away)} km de ${mine ? "tine" : zone.city}`;
  const perKm = o.price && o.currency === "EUR" && o.km && o.km > 30 ? (o.price / o.km).toFixed(2).replace(".", ",") : null;
  const tons = o.tons != null ? `${fmtNum(o.tons)} t` : null;
  // poze de probă până când firmele își pun pozele lor
  const photo = PHOTO[o.vehicle];
  const logo = logoProba(o.firm);
  return (
    <Link href={`/${load ? "marfuri" : "camioane"}/${o.id}`} className={s.card}>
      <span className={`${s.photo} ${photo ? "" : s.noPhoto}`}>
        {photo ? (
          <Image src={photo} alt="" fill sizes="(max-width: 767px) 100vw, (max-width: 1219px) 50vw, (max-width: 1339px) 25vw, min(20vw, 290px)" placeholder="blur" />
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M2 6h11v9H2zM13 9h4l3 3v3h-7z" />
            <circle cx="6" cy="17" r="2" />
            <circle cx="17" cy="17" r="2" />
          </svg>
        )}
        {o.onRoute && <span className={s.tag}>Pe ruta ta</span>}
        <span className={s.over}>
          <span className={s.price}>
            {load ? (
              o.price ? (
                <>
                  <b>{fmtPrice(o.price, o.currency)}</b>
                  {perKm && <span>{perKm} €/km</span>}
                </>
              ) : (
                <span className={s.talk}>Preț de stabilit</span>
              )
            ) : (
              <>
                {tons && <b>{tons}</b>}
                <span>loc liber</span>
              </>
            )}
          </span>
          <span className={s.ago}>{ago(o.created)}</span>
        </span>
      </span>
      <span className={s.body}>
        <Ruta from={o.fromCity} fromCountry={o.fromCountry} to={o.toCity || (o.toCountry ? nom.countryName(o.toCountry) : "Oriunde")} toCountry={o.toCity ? o.toCountry : null} />
        <span className={s.meta}>
          {near && (
            <>
              <span className={s.near}>{near}</span>
              <br />
            </>
          )}
          {days(o)} · {nom.vehicleShort(o.vehicle)}
          {load && tons && `, ${tons}`}
        </span>
        {/* PC: linia dintre text și firmă, la mijlocul spațiului dintre ele */}
        <span className={s.sep} aria-hidden />
        <span className={s.firm}>
          <span className={s.pic} aria-hidden>
            <Image src={firmPhoto(o.firm)} alt="" width={30} height={30} />
          </span>
          {logo ? (
            <span className={s.logo} aria-hidden>
              {logo}
            </span>
          ) : (
            <span className={s.av} aria-hidden>
              {initials(o.firm)}
            </span>
          )}
          <span className={s.fn}>
            <b>{o.firm}</b>
            {o.verified ? (
              <span className={s.ver}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
                Verificată ANAF
              </span>
            ) : (
              <span className={s.nover}>Neverificată încă</span>
            )}
          </span>
        </span>
      </span>
    </Link>
  );
}

type Pas = { title: string; text: string; act: string; href: string; img: StaticImageData; tag?: string };

/* Cardurile de început (PC), când fila nu are nicio ofertă: poza în stânga, textul în dreapta.
   Promit doar ce face site-ul deja: notificări pentru marfa de pe rute; zona se poate mări. */
function Start({ load, zone, user, routes }: { load: boolean; zone: Zone | null; user: boolean; routes: number }) {
  const city = zone?.city;
  const pasi: Pas[] = [
    load
      ? { title: city ? `Ai marfă din ${city}?` : "Ai marfă de transportat?", text: "Public-o în 2 minute. O văd transportatorii care trec prin zonă.", act: "Publică marfa", href: "/publica/marfa", img: paletiImg, tag: "Gratuit" }
      : { title: city ? `Ai un camion liber în ${city}?` : "Ai un camion liber?", text: "Anunță-l în 2 minute. Îl văd firmele care au marfă în zonă.", act: "Anunță camionul liber", href: "/publica/camion", img: prelataImg, tag: "Gratuit" },
    !user
      ? { title: "Ține minte orașul și rutele", text: "Cu cont, ținem minte orașul și rutele tale, iar marfa nouă de pe rute îți vine ca notificare.", act: "Fă-ți cont", href: "/cont/inregistrare", img: contImg }
      : load && !routes
        ? { title: "Marfa de pe rutele tale", text: "Adaugă rutele pe care le faci des: când apare marfă pe ele, primești notificare.", act: "Adaugă rutele", href: "/cont/zona#rute", img: autostradaImg }
        : { title: "Caută mai departe", text: zone?.radiusKm != null ? `Acum cauți la ${zone.radiusKm} km. Mărește zona la 200 km sau la toată țara.` : "Mărește zona de căutare sau alege alt oraș.", act: "Schimbă zona", href: "/cont/zona", img: camioaneImg },
    { title: "Verifică o firmă", text: "Scrii CUI-ul și vezi pe loc dacă e activă la ANAF. Fără cont.", act: "Verifică firma", href: "/firme", img: firmaImg },
  ];
  return (
    <div className={s.start}>
      {pasi.map((p) => (
        <Link key={p.href} href={p.href} className={s.pas}>
          <span className={s.pasFoto}>
            <Image src={p.img} alt="" fill sizes="(max-width: 767px) 40vw, 200px" placeholder="blur" />
            {p.tag && <span className={s.pasTag}>{p.tag}</span>}
          </span>
          <span className={s.pasText}>
            <b>{p.title}</b>
            <span>{p.text}</span>
            <span className={s.pasAct}>{p.act} →</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

/** Sub hero: ofertele din apropierea omului și de pe rutele lui, pe un rând care se derulează. */
export async function Aproape() {
  const [user, countries, nom] = await Promise.all([getCurrentUser(), listCountries(), getRef()]);
  const saved = user ? await getZone(user.id) : null;
  const routes = user ? await getRoutes(user.id) : [];
  // orașul se cere o singură dată: din cont sau, fără cont, cel ales înainte pe site
  const zone = saved ?? (await visitorZone());
  const want = saved?.want ?? "ambele";
  const co = user?.company.id;
  const [loads, trucks] = await Promise.all([
    recommendLoads(zone, routes, co),
    recommendTrucks(zone, routes, co),
  ]);

  const cards = (items: Offer[]) => items.map((o) => <Card key={o.id} o={o} zone={zone} mine={!!user} nom={nom} />);
  // fila fără oferte: pe PC cardurile de început, nu un rând gol (telefonul rămâne cu textul, până se reface)
  const pc = !(await peTelefon());
  const start = (load: boolean) => (pc ? <Start load={load} zone={zone} user={!!user} routes={routes.length} /> : undefined);
  // ambele file apar mereu; din cont se alege doar care e deschisă întâi
  const tabs: Fila[] = [
    { key: "marfa", label: "Marfă", all: "Vezi toate mărfurile", href: "/marfuri", count: loads.length, cards: cards(loads), empty: loads.length ? undefined : start(true) },
    { key: "camioane", label: "Camioane", all: "Vezi toate camioanele", href: "/camioane", count: trucks.length, cards: cards(trucks), empty: trucks.length ? undefined : start(false) },
  ];
  const all = [...loads, ...trucks];
  // rândul se completează cu oferte de mai departe când în zonă sunt prea puține: o spunem
  const near = all.some((o) => o.inZone || o.onRoute);
  const far = all.some((o) => !o.inZone && !o.onRoute);
  const onlyRoutes = all.length > 0 && all.every((o) => o.onRoute);
  const title = zone ? `Aproape de ${zone.city}` : routes.length && onlyRoutes ? "Pe rutele tale" : "Oferte noi";
  const area = !zone ? "" : zone.radiusKm == null ? nom.countryName(zone.country) : `${zone.radiusKm} km${user ? " de tine" : ""}`;
  const radius = !zone ? "" : zone.radiusKm == null ? `Din toată țara: ${area}` : `Până la ${area}`;
  // PC, fără oraș ales: alegerea orașului stă pe rândul titlului („Oferte noi lângă [oraș]”), nu într-un bloc separat deasupra
  const inline = !saved && !zone && title === "Oferte noi" && !(await peTelefon());
  const text = inline
    ? "Cele mai noi mărfuri și camioane libere."
    : zone
    ? far && !near
      ? `Acum nu e nimic ${zone.radiusKm == null ? `în ${area}` : `pe ${area}`}. Iată cele mai apropiate.`
      : `${radius}${routes.length ? " și pe rutele tale" : ""}${far ? ", apoi cele mai apropiate" : ""}.`
    : user && routes.length
      ? "Alege și orașul, ca să vezi ce e aproape de tine."
      : "Alege orașul și vezi ce e aproape de tine.";

  return (
    <section id="aproape" className={s.sec}>
      {!saved && !inline && <CampOras countries={countries} place={zone ? { text: zone.city, country: zone.country } : undefined} ascuns={!!zone} />}
      <Carusel
        key={`${zone?.country}|${zone?.city}|${zone?.radiusKm}|${want}|${routes.map((r) => r.id).join()}`}
        tabs={tabs}
        first={want === "camioane" ? 1 : 0}
        head={
          <div>
            {inline ? (
              <div className={s.titluOras}>
                <h2>{title}</h2>
                <span className={s.langa}>lângă</span>
                <CampOras countries={countries} inline />
              </div>
            ) : (
              <h2>{title}</h2>
            )}
            <p className={s.sub}>
              {text}{" "}
              {user ? (
                (zone || !routes.length) && (
                  <Link href={zone ? "/cont/zona" : "/cont/zona#rute"} className={s.link}>
                    {zone ? "Schimbă zona" : "Adaugă rutele tale"}
                  </Link>
                )
              ) : (
                zone && <SchimbaOras className={s.link} />
              )}
            </p>
          </div>
        }
      />
      {/* când ambele file au cardurile de început, al doilea card spune deja asta */}
      {!user && !(pc && !loads.length && !trucks.length) && (
        <p className={s.sub}>
          Cu cont, ținem minte orașul și rutele tale.{" "}
          <Link href="/cont/inregistrare" className={s.link}>
            Fă-ți cont
          </Link>
        </p>
      )}
    </section>
  );
}

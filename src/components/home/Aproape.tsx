import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { fmtDate, fmtNum, fmtPrice } from "@/lib/format";
import { listCountries } from "@/lib/places";
import { getRef, type Ref } from "@/lib/ref";
import { recommendLoads, recommendTrucks, type Offer } from "@/lib/recomandari";
import { getRoutes, getZone, visitorZone, type Zone } from "@/lib/zona";
import camioaneImg from "../../../public/brand/acasa-camioane.webp";
import dubaImg from "../../../public/brand/oferta-duba.webp";
import frigorificImg from "../../../public/brand/oferta-frigorific.webp";
import platformaImg from "../../../public/brand/oferta-platforma.webp";
import prelataImg from "../../../public/brand/oferta-prelata.webp";
import { CampOras, SchimbaOras } from "./CampOras";
import { Carusel, type Fila } from "./Carusel";
import { Ruta } from "./Ruta";
import s from "./Aproape.module.css";

const PHOTO: Record<string, StaticImageData> = {
  prelata: prelataImg,
  mega: prelataImg,
  jumbo: prelataImg,
  frigorific: frigorificImg,
  izoterm: frigorificImg,
  duba: dubaImg,
  platforma: platformaImg,
  "trailer-jos": platformaImg,
};

/** „3 – 5 dec.” */
function days(o: Offer) {
  if (!o.dateTo || o.dateTo === o.date) return fmtDate(o.date);
  return `${o.dateTo.slice(0, 7) === o.date.slice(0, 7) ? Number(o.date.slice(8)) : fmtDate(o.date)} – ${fmtDate(o.dateTo)}`;
}

function Card({ o, zone, mine, nom }: { o: Offer; zone: Zone | null; mine: boolean; nom: Ref }) {
  const load = o.kind === "marfa";
  const near = !zone || o.away == null ? null : o.away < 8 ? (mine ? "În orașul tău" : `În ${zone.city}`) : `La ${Math.round(o.away)} km de ${mine ? "tine" : zone.city}`;
  const perKm = o.price && o.currency === "EUR" && o.km && o.km > 30 ? (o.price / o.km).toFixed(2).replace(".", ",") : null;
  const tons = o.tons != null ? `${fmtNum(o.tons)} t` : null;
  return (
    <Link href={`/${load ? "marfa" : "camioane"}/${o.id}`} className={s.card}>
      <span className={s.photo}>
        <Image src={PHOTO[o.vehicle] ?? camioaneImg} alt="" fill sizes="(max-width: 767px) 100vw, (max-width: 1219px) 50vw, 25vw" placeholder="blur" />
        {o.onRoute && <span className={s.tag}>Pe ruta ta</span>}
      </span>
      <Ruta from={o.fromCity} fromCountry={o.fromCountry} to={o.toCity || (o.toCountry ? nom.countryName(o.toCountry) : "Oriunde")} toCountry={o.toCity ? o.toCountry : null} />
      <span className={s.meta}>
        {near && (
          <>
            {near}
            <br />
          </>
        )}
        {days(o)} · {nom.vehicleShort(o.vehicle)}
        {load && tons && `, ${tons}`}
      </span>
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
    </Link>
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
    want === "camioane" ? null : recommendLoads(zone, routes, co),
    want === "marfa" ? null : recommendTrucks(zone, routes, co),
  ]);

  const cards = (items: Offer[]) => items.map((o) => <Card key={o.id} o={o} zone={zone} mine={!!user} nom={nom} />);
  const tabs: Fila[] = [];
  if (loads) tabs.push({ key: "marfa", label: "Marfă", all: "Vezi toate mărfurile", href: "/am-camion-liber", count: loads.length, cards: cards(loads) });
  if (trucks) tabs.push({ key: "camioane", label: "Camioane", all: "Vezi toate camioanele", href: "/am-marfa", count: trucks.length, cards: cards(trucks) });

  const only = tabs.length > 1 ? "" : loads ? "Marfă " : "Camioane ";
  const all = [...(loads ?? []), ...(trucks ?? [])];
  // rândul se completează cu oferte de mai departe când în zonă sunt prea puține: o spunem
  const near = all.some((o) => o.inZone || o.onRoute);
  const far = all.some((o) => !o.inZone && !o.onRoute);
  const onlyRoutes = all.length > 0 && all.every((o) => o.onRoute);
  const title = zone ? `${only ? `${only}aproape` : "Aproape"} de ${zone.city}` : routes.length && onlyRoutes ? `${only}${only ? "pe" : "Pe"} rutele tale` : "Oferte noi";
  const area = !zone ? "" : zone.radiusKm == null ? nom.countryName(zone.country) : `${zone.radiusKm} km${user ? " de tine" : ""}`;
  const radius = !zone ? "" : zone.radiusKm == null ? `Din toată țara: ${area}` : `Până la ${area}`;
  const text = zone
    ? far && !near
      ? `Acum nu e nimic ${zone.radiusKm == null ? `în ${area}` : `pe ${area}`}. Iată cele mai apropiate.`
      : `${radius}${routes.length ? " și pe rutele tale" : ""}${far ? ", apoi cele mai apropiate" : ""}.`
    : user && routes.length
      ? "Alege și orașul, ca să vezi ce e aproape de tine."
      : "Alege orașul și vezi ce e aproape de tine.";

  return (
    <section id="aproape" className={s.sec}>
      {!saved && <CampOras countries={countries} place={zone ? { text: zone.city, country: zone.country } : undefined} ascuns={!!zone} />}
      <Carusel
        key={`${zone?.country}|${zone?.city}|${zone?.radiusKm}|${want}|${routes.map((r) => r.id).join()}`}
        tabs={tabs}
        head={
          <div>
            <h2>{title}</h2>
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
      {!user && (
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

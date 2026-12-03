import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { CurrentUser } from "@/lib/auth";
import { Bell, Check, ChevronRight, Phone, Pin, Plus, RouteIcon } from "@/components/icons";
import { countOf, loadsOf } from "@/components/phone/ui";
import { lastMonth, nextTrip, todos } from "@/lib/cont-stats";
import { addDaysISO, fmtDate, fmtInt, fmtNum, fmtPrice, todayISO } from "@/lib/format";
import { getRef } from "@/lib/ref";
import { directions, routeMarket } from "@/lib/recomandari";
import { getRoutes, getZone, type End } from "@/lib/zona";
import cursaImg from "../../../public/brand/cursa-urmatoare.webp";
import { Ruta } from "./Ruta";
import s from "./Aproape.module.css";

const Clock = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3.5 2" />
  </svg>
);
const ic = { width: 26, height: 26 };

const weekday = new Intl.DateTimeFormat("ro-RO", { weekday: "long", timeZone: "UTC" });
/** „Mâine, 4 dec.” */
function when(iso: string) {
  const today = todayISO();
  const d = iso === today ? "Azi" : iso === addDaysISO(today, 1) ? "Mâine" : weekday.format(new Date(`${iso}T00:00:00Z`));
  return `${d[0].toUpperCase()}${d.slice(1)}, ${fmtDate(iso)}`;
}
const dec = (n: number) => n.toFixed(2).replace(".", ",");

function Line({ label, value, note, good }: { label: string; value: string; note?: string; good?: boolean }) {
  return (
    <div className={s.line}>
      <span className={s.what}>
        {label}
        {note && <small className={good ? s.good : undefined}>{note}</small>}
      </span>
      <span className={s.val}>{value}</span>
    </div>
  );
}

/** Pentru cine e în cont: cursa următoare, ce are de făcut, ultimele 30 de zile și rutele lui. */
export async function ContulTau({ user }: { user: CurrentUser }) {
  const co = user.company.id;
  const [nom, zone, routes] = await Promise.all([getRef(), getZone(user.id), getRoutes(user.id)]);
  const dirs = directions(routes).slice(0, 4);
  const [trip, todo, month, market] = await Promise.all([nextTrip(co), todos(co, routes), lastMonth(co), Promise.all(dirs.map((d) => routeMarket(d)))]);

  const endName = (e: End) => e.city ?? nom.countryName(e.country);
  const endCode = (e: End) => (e.city ? e.country : null);
  const wantsTrucks = zone?.want === "camioane";

  const rows: { icon: ReactNode; title: string; act: string; href: string }[] = todo.map((t) => {
    if (t.kind === "accepted") return { icon: <Check {...ic} />, title: t.n === 1 ? "O ofertă de-a ta a fost acceptată" : `${t.n} oferte de-ale tale au fost acceptate`, act: "Vezi telefonul firmei", href: "/cont" };
    if (t.kind === "expiring")
      return {
        icon: <Clock />,
        title: t.n > 1 ? `${t.n} anunțuri de-ale tale dispar în curând` : `${t.what === "camion" ? "Camionul" : "Marfa"} din ${t.city} dispare ${t.tomorrow ? "mâine" : "poimâine"}`,
        act: "Publică din nou",
        href: t.what === "camion" ? "/cauta-marfa" : "/cauta-camion",
      };
    return { icon: <Bell {...ic} />, title: t.n === 1 ? "O marfă nouă azi pe rutele tale" : `${loadsOf(t.n)} noi azi pe rutele tale`, act: t.n === 1 ? "Vezi-o" : "Vezi-le", href: "#aproape" };
  });
  if (rows.length < 3 && !zone) rows.push({ icon: <Pin {...ic} />, title: "Spune-ne în ce oraș ești", act: "Îți arătăm ofertele din apropiere", href: "/cont/zona" });
  if (rows.length < 3 && !routes.length) rows.push({ icon: <RouteIcon {...ic} />, title: "Adaugă rutele pe care le faci", act: "Vezi ce marfă e pe ele", href: "/cont/zona#rute" });
  if (rows.length < 3) rows.push({ icon: <Plus {...ic} />, title: wantsTrucks ? "Publică o marfă" : "Publică un camion liber", act: "Firmele interesate te sună direct", href: wantsTrucks ? "/cauta-camion" : "/cauta-marfa" });

  const diff = month.perKm != null && month.site != null ? month.perKm - month.site : null;
  const note = diff == null || Math.abs(diff) < 0.01 ? undefined : `cu ${dec(Math.abs(diff))} € ${diff > 0 ? "peste" : "sub"} media de pe site`;

  return (
    <section className={s.sec}>
      <div className={s.top}>
        <h2>Contul tău</h2>
        <Link href="/cont" className={s.link}>
          Vezi tot contul
        </Link>
      </div>
      <div className={s.tiles}>
        <div className={`${s.box} ${s.wide} ${s.next}`}>
          <div className={s.nextPhoto}>
            <Image src={cursaImg} alt="" fill sizes="(max-width: 767px) 100vw, 520px" placeholder="blur" />
          </div>
          <div className={s.pad}>
            <h3>Cursa următoare</h3>
            {trip ? (
              <>
                <span className={s.date}>{when(trip.date)}</span>
                <Ruta from={trip.fromCity} fromCountry={trip.fromCountry} to={trip.toCity || (trip.toCountry ? nom.countryName(trip.toCountry) : "Oriunde")} toCountry={trip.toCity ? trip.toCountry : null} />
                <span className={s.meta}>
                  {trip.company}
                  <br />
                  {nom.vehicleShort(trip.vehicle)}
                  {trip.tons != null && `, ${fmtNum(trip.tons)} t`}
                  {trip.price ? (
                    <>
                      <br />
                      {fmtPrice(trip.price)}
                    </>
                  ) : null}
                </span>
                {trip.phone ? (
                  <a href={`tel:${trip.phone.replace(/\s/g, "")}`} className={s.btn}>
                    <Phone width={24} height={24} />
                    Sună firma
                  </a>
                ) : (
                  <Link href="/cont" className={s.btn}>
                    Vezi în cont
                  </Link>
                )}
              </>
            ) : (
              <>
                <p className={s.empty}>Nu ai nicio cursă. Când accepți o ofertă, o vezi aici, cu telefonul firmei.</p>
                <Link href={wantsTrucks ? "/am-marfa" : "/am-camion-liber"} className={s.btn}>
                  {wantsTrucks ? "Vezi camioanele" : "Vezi marfa"}
                </Link>
              </>
            )}
          </div>
        </div>

        <div className={`${s.box} ${s.narrow}`}>
          <div className={s.pad}>
            <h3>De făcut</h3>
            {rows.slice(0, 3).map((r) => (
              <Link key={r.title} href={r.href} className={s.line}>
                <span className={s.icon}>{r.icon}</span>
                <span className={s.what}>
                  <b>{r.title}</b>
                  <small>{r.act}</small>
                </span>
                <ChevronRight width={22} height={22} strokeWidth={3} />
              </Link>
            ))}
          </div>
        </div>

        <div className={`${s.box} ${s.narrow}`}>
          <div className={s.pad}>
            <h3>Ultimele 30 de zile</h3>
            {month.trips > 0 ? (
              <>
                {month.money > 0 && <Line label={month.shipper ? "Ai plătit" : "Ai câștigat"} value={`${fmtInt(month.money)} €`} />}
                <Line label={month.shipper ? "Transporturi" : "Curse"} value={fmtInt(month.trips)} />
                {month.km > 0 && <Line label={month.shipper ? "Drum plătit" : "Drum cu marfă"} value={`≈ ${fmtInt(month.km)} km`} />}
                {month.perKm != null && <Line label="Media ta" value={`${dec(month.perKm)} €/km`} note={note} good={diff != null && (month.shipper ? diff < 0 : diff > 0)} />}
              </>
            ) : (
              <>
                <p className={s.empty}>Nu ai curse în ultimele 30 de zile. Aici vezi cât câștigi și la ce preț pe km.</p>
                {month.site != null && <Line label="Media de pe site" value={`${dec(month.site)} €/km`} />}
              </>
            )}
          </div>
        </div>

        <div className={`${s.box} ${s.wide}`}>
          <div className={s.pad}>
            <h3>Rutele tale</h3>
            {dirs.length ? (
              <>
                <p className={s.hint}>Câte mărfuri sunt și prețul obișnuit</p>
                {dirs.map((d, i) => {
                  const q = new URLSearchParams({ din: d.from.country, spre: d.to.country });
                  if (d.from.city) q.set("oras_din", d.from.city);
                  if (d.to.city) q.set("oras_spre", d.to.city);
                  if (d.from.city || d.to.city) q.set("raza", "1");
                  const m = market[i];
                  return (
                    <Link key={i} href={`/am-camion-liber?${q}`} className={s.line}>
                      <span className={s.what}>
                        <Ruta from={endName(d.from)} fromCountry={endCode(d.from)} to={endName(d.to)} toCountry={endCode(d.to)} />
                        <small>{m.open ? `${loadsOf(m.open)} acum` : "nicio marfă acum"}</small>
                      </span>
                      {m.price != null && <span className={s.val}>{fmtPrice(m.price)}</span>}
                      <ChevronRight width={22} height={22} strokeWidth={3} />
                    </Link>
                  );
                })}
                {routes.length > 2 && (
                  <Link href="/cont/zona#rute" className={s.more}>
                    Vezi toate cele {countOf(routes.length, "rută", "rute")}
                  </Link>
                )}
              </>
            ) : (
              <>
                <p className={s.empty}>Adaugă rutele pe care le faci des. Aici vezi câte mărfuri sunt pe ele și cât se plătește.</p>
                <Link href="/cont/zona#rute" className={s.btn}>
                  Adaugă rutele tale
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

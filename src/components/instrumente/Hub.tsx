import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  AVG_PRICE_KM, BORDERS, FEATURE, FORMS, GLOSSARY, NEWS, ROUTE_PRICES, TIP_CMR, TIP_MOBILITY, TOLLS, WEEKEND_BANS, nextHolidays, thisWeek,
} from "@/lib/instrumente";
import type { Bnr, Diesel } from "@/lib/piata";
import { Convertor, JumpTo, MiniCursa, MiniLdm, NewsColumn } from "./HubClient";
import s from "./Hub.module.css";

const n2 = (n: number, d = 2) => n.toLocaleString("ro-RO", { minimumFractionDigits: d, maximumFractionDigits: d });
const arrow = (n: number) => (n >= 0 ? "▲" : "▼");
/** „2026-12-07” → „7 dec.” */
const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("ro-RO", { day: "numeric", month: "short", timeZone: "UTC" });

function Tile({ id, className, children }: { id?: string; className: string; children: ReactNode }) {
  return (
    <section id={id} className={`${s.tile} ${className}`}>
      {children}
    </section>
  );
}
const K = ({ children }: { children: ReactNode }) => <span className={s.k}>{children}</span>;
const H = ({ children }: { children: ReactNode }) => <h2 className={s.h}>{children}</h2>;
const More = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className={s.more}>
    {children}
  </Link>
);

/** O poză cu text peste ea (știre sau sfat). `first`: se vede imediat la deschidere, deci se încarcă prima. */
function Photo({ img, tag, title, text, sizes, className, id, first }: { img: string; tag: string; title: string; text?: string; sizes: string; className: string; id?: string; first?: boolean }) {
  return (
    <section id={id} className={`${s.tile} ${s.pic} ${className}`}>
      <Image src={img} alt="" fill sizes={sizes} className="object-cover" {...(first && { loading: "eager", fetchPriority: "high" })} />
      <div className={s.over}>
        <span className={s.tag}>{tag}</span>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
    </section>
  );
}

/**
 * Pagina „Instrumente”: bara de azi sus, apoi un mozaic de unelte mici, informații și sfaturi,
 * cu știrile într-o coloană în dreapta (pe ecrane mari rămâne pe loc când derulezi).
 */
export function Hub({ loads, trucks, bnr, diesel }: { loads: number; trucks: number; bnr: Bnr | null; diesel: Diesel | null }) {
  const ro = diesel?.prices.find((d) => d.code === "RO");
  const lei = (eur: number) => (bnr ? eur * bnr.eur : null);
  const week = thisWeek();
  const holidays = nextHolidays(4);
  const max = Math.max(...ROUTE_PRICES.map(([, p]) => p));

  return (
    <div data-fundal-cald className={s.page}>
      <JumpTo />
      <div data-banda className={s.today}>
        <div className={s.todayIn}>
          <div className={s.todayTitle}>
            <p className={s.crumbs}>Acasă / Instrumente</p>
            <h1>Instrumente</h1>
            <p>Ce contează azi, apoi uneltele și știrile.</p>
          </div>
          <div className={s.todayRow}>
            <div>
              <small>Curs BNR, 1 €</small>
              {bnr ? (
                <>
                  <b>{n2(bnr.eur, 4)} lei</b>
                  <em>
                    <span className={bnr.change >= 0 ? s.up : s.dn}>
                      {arrow(bnr.change)} {n2(Math.abs(bnr.change), 4)}
                    </span>{" "}
                    față de ziua anterioară
                  </em>
                </>
              ) : (
                <b>—</b>
              )}
            </div>
            <div>
              <small>Motorină RO, 1 l</small>
              {ro ? (
                <>
                  <b>
                    {n2(ro.eur)} € {lei(ro.eur) != null && <span className={s.alt}>· {n2(lei(ro.eur)!)} lei</span>}
                  </b>
                  <em>media în țară, buletinul UE din {day(diesel!.date)}</em>
                </>
              ) : (
                <b>—</b>
              )}
            </div>
            <div>
              <small>Weekendul ăsta</small>
              <b>{WEEKEND_BANS.length} țări închise</b>
              <em>{WEEKEND_BANS.map(([c]) => c).join(", ")}</em>
            </div>
            <div>
              <small>Prețul pe km</small>
              <b>{n2(AVG_PRICE_KM)} €</b>
              <em>media RO → UE, 30 de zile</em>
            </div>
          </div>
        </div>
      </div>

      <div className={s.cols} data-bucati>
        <div className={s.grid} data-bucati>
          <Photo first id="stiri" className={`${s.s8} ${s.r5} ${s.feat}`} img={FEATURE.img} tag="Știrea săptămânii" title={FEATURE.title} text={FEATURE.text} sizes="(min-width: 768px) min(60vw, 1000px), 100vw" />

          <Tile id="curs" className={`${s.s4} ${s.r3} ${s.dark} ${s.bnr}`}>
            <div>
              <K>{bnr ? `BNR, ${day(bnr.date)}` : "Curs BNR"}</K>
              {bnr ? (
                <>
                  <p className={s.big}>{n2(bnr.eur, 4)}</p>
                  <span className={bnr.change >= 0 ? s.up : s.dn}>
                    {arrow(bnr.change)} {n2(Math.abs(bnr.change), 4)} lei / €
                  </span>
                  <p className={s.p}>
                    USD {n2(bnr.usd, 4)}
                    <br />
                    GBP {n2(bnr.gbp, 4)}
                  </p>
                </>
              ) : (
                <p className={s.p}>Cursul nu poate fi citit acum de la BNR.</p>
              )}
            </div>
            <div>
              <K>Motorină, 1 l</K>
              {diesel ? (
                <>
                  <div className={`${s.rows} ${s.fuel}`}>
                    <div>
                      <span />
                      <i>€</i>
                      <i>lei</i>
                    </div>
                    {diesel.prices.map((d) => (
                      <div key={d.code}>
                        <span>{d.code}</span>
                        <b>{n2(d.eur)}</b>
                        <b>{lei(d.eur) != null ? n2(lei(d.eur)!) : "—"}</b>
                      </div>
                    ))}
                  </div>
                  <p className={s.src}>Buletin UE, {day(diesel.date)}</p>
                </>
              ) : (
                <p className={s.p}>Prețurile nu pot fi citite acum.</p>
              )}
            </div>
          </Tile>
          <Tile className={`${s.s4} ${s.r2}`}>
            <K>Lei ↔ euro</K>
            {bnr ? (
              <>
                <Convertor rate={bnr.eur} />
                <p className={s.p}>la cursul BNR din {day(bnr.date)}</p>
              </>
            ) : (
              <p className={s.p}>Cursul nu poate fi citit acum de la BNR.</p>
            )}
          </Tile>

          <Tile id="ldm" className={`${s.s5} ${s.r3}`}>
            <K>Calculator LDM</K>
            <H>Câți metri ocupă marfa?</H>
            <MiniLdm />
            <More href="/instrumente/calculator-ldm">Calculatorul întreg</More>
          </Tile>
          <Tile id="restrictii" className={`${s.s4} ${s.r5}`}>
            <K>Restricții · săptămâna asta</K>
            <H>Sâmbătă și duminică nu circuli în {WEEKEND_BANS.length} țări</H>
            <div className={s.week}>
              {week.map((d) => (
                <div key={d.name} className={`${d.weekend ? s.x : ""} ${d.today ? s.now : ""}`}>
                  {d.name}
                  <b>{d.day}</b>
                </div>
              ))}
            </div>
            <div className={s.flags}>
              {WEEKEND_BANS.map(([c, t]) => (
                <span key={c}>
                  <b>{c}</b> {t}
                </span>
              ))}
            </div>
            <p className={s.note}>Camioane de peste 7,5 t. Orele sunt ale țării respective.</p>
          </Tile>
          <Photo className={`${s.s3} ${s.r5}`} img={TIP_CMR.img} tag="Sfat" title={TIP_CMR.title} sizes="(min-width: 768px) 22vw, 100vw" />
          <Tile className={`${s.s5} ${s.r2} ${s.red} ${s.tip}`}>
            <K>Știai că?</K>
            <q>Un TIR ia 33 de paleți EUR. Stivuiți, 66.</q>
          </Tile>

          <Tile id="preturi" className={`${s.s7} ${s.r4}`}>
            <K>Prețuri pe rute · ultimele 30 de zile</K>
            <H>Cât se plătește acum</H>
            <div className={s.rows}>
              {ROUTE_PRICES.map(([r, p]) => (
                <div key={r}>
                  <span className={s.grow}>{r}</span>
                  <span className={s.bar}>
                    <i style={{ width: `${Math.round((p / max) * 100)}%` }} />
                  </span>
                  <b>{n2(p)} €/km</b>
                </div>
              ))}
            </div>
          </Tile>
          <Tile id="vama" className={`${s.s5} ${s.r4} ${s.dark}`}>
            <K>Vama acum · camioane</K>
            <H>Cât stai la ieșirea din țară</H>
            <div className={s.rows}>
              {BORDERS.map((b) => (
                <div key={b.name}>
                  <span className={s.grow}>{b.name}</span>
                  <span className={s.bar}>
                    <i className={s[b.lvl]} style={{ width: `${b.pct}%` }} />
                  </span>
                  <b>{b.wait}</b>
                </div>
              ))}
            </div>
          </Tile>

          <Tile id="cursa" className={`${s.s5} ${s.r3}`}>
            <K>Calculator de cursă</K>
            <H>Cât ceri pe cursa asta?</H>
            <MiniCursa diesel={ro?.eur ?? 1.9} />
          </Tile>
          <Tile id="timp-condus" className={`${s.s4} ${s.r3}`}>
            <K>Timp de condus</K>
            <H>Cât poți conduce</H>
            <div className={s.clock} aria-hidden>
              <span>4 h 30</span>
              <span className={s.pause}>45′</span>
              <span>4 h 30</span>
            </div>
            <ul className={s.rules}>
              <li>
                Pe zi: <b>9 h</b>, de două ori pe săptămână <b>10 h</b>
              </li>
              <li>
                Pe săptămână: <b>56 h</b>, pe două: <b>90 h</b>
              </li>
              <li>
                Odihna zilnică: <b>11 h</b> (redusă 9 h)
              </li>
            </ul>
          </Tile>
          <Tile className={`${s.s3} ${s.r3}`}>
            <K>Glosar</K>
            <dl className={s.gl}>
              {GLOSSARY.map(([t, d]) => (
                <div key={t}>
                  <dt>{t}</dt>
                  <dd>{d}</dd>
                </div>
              ))}
            </dl>
          </Tile>

          <Tile id="taxe" className={`${s.s4} ${s.r3}`}>
            <K>Taxe de drum · 40 t, Euro 6</K>
            <H>Cât plătești</H>
            <div className={s.rows}>
              {TOLLS.map(([c, n, p]) => (
                <div key={c}>
                  <i className={s.cc}>{c}</i>
                  <span className={s.grow}>{n}</span>
                  <b>{p}</b>
                </div>
              ))}
            </div>
          </Tile>
          <Photo className={`${s.s4} ${s.r3}`} img={TIP_MOBILITY.img} tag={TIP_MOBILITY.cat} title={TIP_MOBILITY.title} sizes="(min-width: 768px) 28vw, 100vw" />
          <Tile className={`${s.s4} ${s.r3}`}>
            <K>Sărbători care opresc camioanele</K>
            <div className={s.hol}>
              {holidays.map((h) => (
                <div key={h.name + h.day}>
                  <time>
                    {h.day}
                    <small>{h.month}</small>
                  </time>
                  <span>
                    <b>{h.name}</b> · {h.where}
                  </span>
                </div>
              ))}
            </div>
          </Tile>

          <Tile id="formulare" className={`${s.s8} ${s.r3}`}>
            <K>Formulare</K>
            <H>Actele de pe drum, gata de completat</H>
            <div className={s.docs}>
              {FORMS.map(([t, n, d]) => (
                <div key={n} className={s.doc}>
                  <i>{t}</i>
                  <span>
                    {n}
                    <small>{d}</small>
                  </span>
                  <em>în curând</em>
                </div>
              ))}
            </div>
          </Tile>
          <Tile className={`${s.s4} ${s.r3} ${s.stat}`}>
            <K>Pe Mărfuri.ro azi</K>
            <div>
              <p className={s.big}>{loads.toLocaleString("ro-RO")}</p>
              <p className={s.p}>
                {loads === 1 ? "marfă activă" : "mărfuri active"} · {trucks.toLocaleString("ro-RO")} {trucks === 1 ? "camion liber" : "de camioane libere"}
              </p>
            </div>
            <More href="/marfuri">Caută marfă</More>
          </Tile>
        </div>

        <aside className={s.side} aria-label="Știri și sfaturi">
          <h2 className={s.sideH}>Știri și sfaturi</h2>
          <NewsColumn items={NEWS} />
        </aside>
      </div>
    </div>
  );
}

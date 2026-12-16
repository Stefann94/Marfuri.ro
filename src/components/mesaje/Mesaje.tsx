import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { CurrentUser } from "@/lib/auth";
import { fmtDay, fmtPrice } from "@/lib/format";
import { getRef } from "@/lib/ref";
import { firmCover } from "@/lib/pozeFirme";
import { FirmAvatar } from "@/components/FirmAvatar";
import { photoUrl } from "@/lib/poze";
import { PHOTO } from "@/lib/pozeExemplu";
import { getThread, listConversations, markThreadRead, type Ad, type ConvItem, type Msg, type Thread } from "@/lib/mesaje";
import { answerOffer } from "@/lib/mesaje-actions";
import { Composer, InapoiLista, LiveThread, OfferReply, UrmaLista } from "./MesajeClient";
import s from "./Mesaje.module.css";

export type Filter = "toate" | "necitite" | "marfa" | "camion";
/* iconițele filtrelor (contur, 24×24) */
const FILTERS: [Filter, string, string][] = [
  ["toate", "Toate", "M4 6h16M4 12h16M4 18h10"],
  ["necitite", "Necitite", "M4 5h16v11H8l-4 4zM9 10.5h6"],
  ["marfa", "Mărfuri", "M12 3 3 7.5v9L12 21l9-4.5v-9zM3 7.5 12 12l9-4.5M12 12v9"],
  ["camion", "Camioane", "M3 6h11v10H3zM14 9h4l3 3v4h-7M7 17.5a1.8 1.8 0 1 0 .01 0M17 17.5a1.8 1.8 0 1 0 .01 0"],
];

const tz = "Europe/Bucharest";
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: tz });
const hm = (d: Date) => d.toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit", timeZone: tz });
/** „14:32”, „ieri”, „lun.”, „12 dec.” */
function when(d: Date) {
  const today = dayKey(new Date());
  const k = dayKey(d);
  if (k === today) return hm(d);
  const diff = (Date.parse(today) - Date.parse(k)) / 86_400_000;
  if (diff === 1) return "ieri";
  if (diff < 7) return d.toLocaleDateString("ro-RO", { weekday: "short", timeZone: tz });
  return d.toLocaleDateString("ro-RO", { day: "numeric", month: "short", timeZone: tz });
}
function dayLabel(d: Date) {
  const today = dayKey(new Date());
  const k = dayKey(d);
  if (k === today) return "Azi";
  if ((Date.parse(today) - Date.parse(k)) / 86_400_000 === 1) return "Ieri";
  return d.toLocaleDateString("ro-RO", { weekday: "long", day: "numeric", month: "long", timeZone: tz });
}

const Check = () => (
  <span className={s.ver} aria-label="Firmă verificată">
    <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12 5 5L20 7" />
    </svg>
  </span>
);
const I = ({ d, size = 18 }: { d: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);
const PHONE = "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z";
const BACK = "M19 12H5M11 6l-6 6 6 6";

const adThumb = (ad: Ad) => (ad.photoIds[0] ? photoUrl(ad.photoIds[0]) : (PHOTO[ad.vehicle] ?? PHOTO.prelata));
const adRoute = (ad: Ad) => (
  <>
    {ad.from} <span className={s.arr}>→</span> {ad.to ?? "oriunde"}
  </>
);
const adTag = (ad: Ad, mine: boolean) => (ad.kind === "marfa" ? (mine ? "Marfa ta" : "Marfă") : mine ? "Camionul tău" : "Camion");

function preview(c: ConvItem) {
  const m = c.last;
  if (!m) return <span className={s.mut}>Conversație nouă</span>;
  if (m.kind === "offer") return <>{m.fromMe ? "Tu: " : ""}Ofertă: {fmtPrice(m.amount, m.currency ?? "EUR")}</>;
  if (m.kind === "system") return <em>{m.body}</em>;
  return (
    <>
      {m.fromMe ? "Tu: " : ""}
      {m.body}
    </>
  );
}

/** Coloana cu conversațiile. */
function List({ items, active, filter, counts }: { items: ConvItem[]; active?: number; filter: Filter; counts: Record<Filter, number> }) {
  const q = (f: Filter) => (f === "toate" ? "" : `?f=${f}`);
  return (
    <div className={s.list}>
      <div className={s.lh}>
        <h1>Mesaje</h1>
        <nav className={s.chips} aria-label="Filtre">
          {FILTERS.map(([f, label, icon]) => (
            <Link key={f} href={`/cont/mesaje${q(f)}`} className={`${s.chip} ${f === filter ? s.on : ""}`} aria-current={f === filter ? "page" : undefined}>
              <I d={icon} size={17} />
              <span>{label}</span>
              {/* necitite: cerc roșu; restul: câte conversații sunt, mic și gri */}
              {f === "necitite" ? counts.necitite > 0 && <em>{counts.necitite}</em> : counts[f] > 0 && <small>{counts[f]}</small>}
            </Link>
          ))}
        </nav>
      </div>
      <div className={s.scroll} data-lista>
        <UrmaLista />
        {items.length === 0 ? (
          <p className={s.empty}>
            {filter === "toate" ? (
              <>
                Nu ai încă mesaje. Ca să scrii unei firme, deschide anunțul ei și apasă <b>„Scrie firmei”</b>.
              </>
            ) : (
              "Nicio conversație aici."
            )}
          </p>
        ) : (
          items.map((c) => (
            <Link key={c.id} href={`/cont/mesaje/${c.id}${q(filter)}`} className={`${s.conv} ${c.id === active ? s.cur : ""} ${c.unread ? s.unread : ""}`}>
              <FirmAvatar name={c.other.name} size={48} />
              <span className={s.mid}>
                <span className={s.l1}>
                  <b>{c.other.name}</b>
                  {c.other.verified && <Check />}
                  <time>{when(c.lastAt)}</time>
                </span>
                {c.ad && (
                  <span className={s.l2}>
                    <em>{adTag(c.ad, c.mine)}</em> · {c.ad.from} → {c.ad.to ?? "oriunde"}
                  </span>
                )}
                <span className={s.l3}>
                  <span>{preview(c)}</span>
                  {c.unread > 0 && <i className={s.cnt}>{c.unread}</i>}
                </span>
              </span>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

function Bubble({ m, last }: { m: Msg; last: boolean }) {
  if (m.kind === "system")
    return (
      <div className={s.sys}>
        <I d="M12 3a9 9 0 1 0 .01 0M12 8v5M12 16v.5" size={17} />
        <span>{m.body}</span>
        <time>{hm(m.at)}</time>
      </div>
    );
  if (m.kind === "offer") {
    const st = m.offerStatus;
    return (
      <div className={`${s.offer} ${m.fromMe ? s.offerMe : ""} ${st !== "pending" ? s.offerDone : ""}`}>
        <div className={s.ot}>
          <span className={s.k}>{m.fromMe ? "Oferta ta" : "Ofertă de preț"}</span>
          <b className={s.price}>{fmtPrice(m.amount, m.currency ?? "EUR")}</b>
          {m.body && <p>{m.body}</p>}
          <small>
            {hm(m.at)}
            {st === "accepted" && <span className={s.okTag}>Acceptată</span>}
            {st === "declined" && <span className={s.noTag}>Refuzată</span>}
            {st === "replaced" && <span className={s.oldTag}>Înlocuită</span>}
            {st === "pending" && m.fromMe && <span className={s.oldTag}>Așteaptă răspuns</span>}
          </small>
        </div>
        {st === "pending" && !m.fromMe && (
          <div className={s.oa}>
            <form action={answerOffer.bind(null, m.id, true)}>
              <button type="submit" className={s.acc}>
                Acceptă
              </button>
            </form>
            <OfferReply />
            <form action={answerOffer.bind(null, m.id, false)}>
              <button type="submit">Refuză</button>
            </form>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className={`${s.b} ${m.fromMe ? s.me : s.they}`}>
      {m.body}
      <small>
        {hm(m.at)}
        {m.fromMe && last && m.readAt ? " · văzut" : ""}
      </small>
    </div>
  );
}

function ThreadView({ t, kindLabel, back }: { t: Thread; kindLabel: string; back: string }) {
  const groups: { label: string; items: Msg[] }[] = [];
  for (const m of t.messages) {
    const label = dayLabel(m.at);
    if (groups.at(-1)?.label !== label) groups.push({ label, items: [] });
    groups.at(-1)!.items.push(m);
  }
  const lastMine = [...t.messages].reverse().find((m) => m.fromMe && m.kind === "text")?.id;
  const ad = t.ad;
  return (
    <div className={s.thread}>
      <div className={s.th}>
        <InapoiLista href={back} className={s.back}>
          <I d={BACK} />
        </InapoiLista>
        <FirmAvatar name={t.other.name} size={40} className="self-center" />
        <div className={s.thw}>
          <b>
            {t.other.name}
            {t.other.verified && <Check />}
          </b>
          <span>
            {kindLabel} · {t.other.city}
          </span>
        </div>
        {t.other.phone && (
          <a href={`tel:${t.other.phone.replace(/\s/g, "")}`} className={s.call}>
            <I d={PHONE} size={16} />
            <span>Sună</span>
          </a>
        )}
      </div>
      {ad && (
        <Link href={ad.href} className={s.pin}>
          <span className={s.ph}>
            <Image src={adThumb(ad)} alt="" fill sizes="64px" className="object-cover" />
          </span>
          <span className={s.pinTxt}>
            <span className={s.tag}>{adTag(ad, t.mine)}</span>
            <b className={s.route}>{adRoute(ad)}</b>
            <span className={s.mut}>
              {[ad.meta, `${ad.kind === "marfa" ? "încărcare" : "liber din"} ${fmtDay(ad.date)}`].filter(Boolean).join(" · ")}
            </span>
          </span>
          {ad.status !== "active" ? (
            <span className={s.closed}>{ad.status === "accepted" ? "Dată" : "Închis"}</span>
          ) : (
            ad.price != null && <b className={s.pinPrice}>{fmtPrice(ad.price, ad.currency)}</b>
          )}
        </Link>
      )}
      <LiveThread count={t.messages.length} className={s.msgs}>
        {t.messages.length === 0 && <p className={s.hint}>Scrie primul mesaj. Firma îl vede în „Mesaje” și primește o notificare.</p>}
        {groups.map((g) => (
          <div key={g.label} className={s.group}>
            <span className={s.day}>{g.label}</span>
            {g.items.map((m) => (
              <Bubble key={m.id} m={m} last={m.id === lastMine} />
            ))}
          </div>
        ))}
      </LiveThread>
      <Composer convId={t.id} owner={t.mine} kind={ad?.kind ?? "marfa"} />
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <small>{label}</small>
      <b>{children}</b>
    </div>
  );
}

function Side({ t, kindLabel }: { t: Thread; kindLabel: string }) {
  const f = t.other;
  return (
    <aside className={s.side}>
      <div className={s.cover}>
        <Image src={firmCover(f.name)} alt="" fill sizes="320px" className="object-cover" />
      </div>
      <div className={s.who}>
        <FirmAvatar name={f.name} size={64} ring="white" />
        <h2>
          {f.name}
          {f.verified && <Check />}
        </h2>
        <p>
          {kindLabel} · {f.city}
        </p>
      </div>
      <div className={s.facts}>
        <Fact label="CUI">{f.vatCode ?? "—"}</Fact>
        <Fact label="Pe site din">{f.since}</Fact>
        <Fact label="Camioane">{f.fleet ?? "—"}</Fact>
        <Fact label="Anunțuri active">{f.ads}</Fact>
      </div>
      <div className={s.sbox}>
        <span className={s.k}>Verificare</span>
        {f.verified ? <p>✓ Verificată la ANAF, după CUI</p> : <p className={s.mut}>Firma nu e încă verificată la ANAF.</p>}
      </div>
      {f.phone && (
        <div className={s.sbox}>
          <span className={s.k}>Contact</span>
          <a href={`tel:${f.phone.replace(/\s/g, "")}`} className={s.tel}>
            {f.phone}
          </a>
        </div>
      )}
      {f.together > 0 && (
        <div className={s.sbox}>
          <span className={s.k}>Ați mai lucrat împreună</span>
          <p>
            {f.together} {f.together === 1 ? "cursă" : "curse"} pe Mărfuri.ro
          </p>
        </div>
      )}
      <div className={s.sbox}>
        <Link href={`/firme/${f.slug}`} className={s.firmBtn}>
          Vezi pagina firmei
        </Link>
      </div>
    </aside>
  );
}

/** Pagina „Mesaje”: conversațiile în stânga, discuția în mijloc, firma în dreapta (pe telefon: lista sau discuția). */
export async function Mesaje({ user, convId, filter }: { user: CurrentUser; convId?: number; filter: Filter }) {
  const [items, all, ref] = await Promise.all([
    listConversations(user.company.id, filter),
    filter === "toate" ? null : listConversations(user.company.id),
    getRef(),
  ]);
  const every = all ?? items;
  const counts: Record<Filter, number> = {
    toate: every.length,
    necitite: every.filter((c) => c.unread > 0).length,
    marfa: every.filter((c) => c.ad?.kind === "marfa").length,
    camion: every.filter((c) => c.ad?.kind === "camion").length,
  };
  const thread = convId ? await getThread(convId, user.company.id) : null;
  if (thread) await markThreadRead(thread.id, user.company.id);
  const kindLabel = thread ? ref.kindLabel(thread.other.kind) : "";
  const back = `/cont/mesaje${filter === "toate" ? "" : `?f=${filter}`}`;

  return (
    <div className={`${s.page} ${thread ? s.hasThread : ""}`} data-fara-subsol data-mesaje>
      <div className={s.wrap}>
        <List items={items} active={thread?.id} filter={filter} counts={counts} />
        {thread ? (
          <>
            <ThreadView t={thread} kindLabel={kindLabel} back={back} />
            <Side t={thread} kindLabel={kindLabel} />
          </>
        ) : (
          <div className={s.none}>
            <I d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" size={34} />
            <p>{convId ? "Conversația nu există sau nu e a ta." : "Alege o conversație din stânga."}</p>
          </div>
        )}
      </div>
    </div>
  );
}

import Link from "next/link";
import type { CurrentUser } from "@/lib/auth";
import { CATEGORIES, SOURCE, isPlatform, listNotifications, openNotification, type CategoryKey, type Notification } from "@/lib/inbox";
import { LinkFereastra } from "@/components/fereastra/Fereastra";
import s from "./Notificari.module.css";

export type NotifFilter = CategoryKey | "toate" | "necitite";
export const NOTIF_FILTERS: NotifFilter[] = ["toate", "necitite", ...CATEGORIES.map((c) => c.key)];

const tz = "Europe/Bucharest";
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: tz });
const hm = (d: Date) => d.toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit", timeZone: tz });
const daysAgo = (d: Date) => (Date.parse(dayKey(new Date())) - Date.parse(dayKey(d))) / 86_400_000;
function when(d: Date) {
  const n = daysAgo(d);
  if (n === 0) return hm(d);
  if (n === 1) return "ieri";
  if (n < 7) return d.toLocaleDateString("ro-RO", { weekday: "short", timeZone: tz });
  return d.toLocaleDateString("ro-RO", { day: "numeric", month: "short", timeZone: tz });
}
function bucket(d: Date) {
  const n = daysAgo(d);
  if (n === 0) return "Azi";
  if (n === 1) return "Ieri";
  if (n < 7) return "Săptămâna asta";
  if (n < 31) return "Luna asta";
  return "Mai demult";
}
const fullDate = (d: Date) => d.toLocaleString("ro-RO", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: tz });

/* iconițele (contur, 24×24) */
export const P = {
  bell: "M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0",
  route: "M6 17a2 2 0 1 0 .01 0M18 3a2 2 0 1 0 .01 0M8 19h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8",
  check: "m5 12 5 5L20 7",
  truck: "M3 6h11v10H3zM14 9h4l3 3v4h-7M7 17.5a1.8 1.8 0 1 0 .01 0M17 17.5a1.8 1.8 0 1 0 .01 0",
  star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z",
  crown: "m3 7 4 4 5-6 5 6 4-4-2 11H5z",
  card: "M2 5h20v14H2zM2 10h20M6 15h4",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM9 12l2 2 4-4",
  doc: "M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h6",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
  wrench: "M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.5-.6-.6-2.5z",
  back: "M19 12H5M11 6l-6 6 6 6",
  dot: "M12 10a2 2 0 1 0 .01 0",
  gear: "M12 9a3 3 0 1 0 .01 0M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
};
export const I = ({ d, size = 19 }: { d: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);
const KIND_ICON: Record<string, string> = {
  load: P.route,
  offer: P.check,
  ad: P.truck,
  rating: P.star,
  plan: P.crown,
  pay: P.card,
  security: P.shield,
  verify: P.shield,
  doc: P.doc,
  news: P.spark,
  works: P.wrench,
};
const CAT_ICON: Record<CategoryKey, string> = {
  rute: P.route,
  oferte: P.check,
  anunturi: P.truck,
  evaluari: P.star,
  abonament: P.crown,
  siguranta: P.shield,
  verificare: P.doc,
  noutati: P.spark,
};
const badgeCls = (kind: string) => (isPlatform(kind) ? s.bP : kind === "load" ? s.bR : kind === "offer" ? s.bG : kind === "ad" ? s.bB : s.bK);

function Badge({ kind, big }: { kind: string; big?: boolean }) {
  return (
    <span className={`${s.badge} ${badgeCls(kind)} ${big ? s.badgeBig : ""}`}>
      <I d={KIND_ICON[kind] ?? P.bell} size={big ? 22 : 19} />
    </span>
  );
}

const q = (f: NotifFilter) => (f === "toate" ? "" : `?f=${f}`);

export function Menu({ filter, counts, totalUnread, totalAll }: { filter: NotifFilter | "setari" } & Pick<Awaited<ReturnType<typeof listNotifications>>, "counts" | "totalUnread" | "totalAll">) {
  const item = (key: NotifFilter, label: string, icon: string, unread: number, all: number) => (
    <Link key={key} href={`/cont/notificari${q(key)}`} className={`${s.mi} ${filter === key ? s.on : ""}`} aria-current={filter === key ? "page" : undefined}>
      <I d={icon} />
      <span>{label}</span>
      {unread > 0 ? <i className={s.cnt}>{unread}</i> : all > 0 ? <span className={s.c0}>{all}</span> : null}
    </Link>
  );
  const groups = ["Curse", "Mărfuri.ro"] as const;
  return (
    <nav className={s.menu} aria-label="Categorii">
      <h1>Notificări</h1>
      <div className={s.menuRow}>
        {item("toate", "Toate", P.bell, totalUnread, totalAll)}
        {item("necitite", "Necitite", P.dot, 0, totalUnread)}
        {groups.map((g) => (
          <div key={g} className={s.grp}>
            <span className={s.grpT}>{g}</span>
            {CATEGORIES.filter((c) => c.group === g).map((c) => item(c.key, c.label, CAT_ICON[c.key], counts[c.key].unread, counts[c.key].all))}
          </div>
        ))}
        <Link href="/cont/notificari/setari" className={`${s.mi} ${s.setLink} ${filter === "setari" ? s.on : ""}`} aria-current={filter === "setari" ? "page" : undefined}>
          <I d={P.gear} />
          <span>Ce primesc și unde</span>
        </Link>
      </div>
    </nav>
  );
}

function Actions({ n }: { n: Notification }) {
  const first = n.href ? { href: n.href, label: n.action ?? "Deschide" } : null;
  const second = n.href2 && n.action2 ? { href: n.href2, label: n.action2 } : null;
  if (!first && !second) return null;
  return (
    <div className={s.acts}>
      {/* se deschid într-o fereastră peste notificări; ctrl-clic le deschide ca pagini */}
      {first && (
        <LinkFereastra href={first.href} className={s.red}>
          {first.label}
        </LinkFereastra>
      )}
      {second && (
        <LinkFereastra href={second.href} className={s.ghost}>
          {second.label}
        </LinkFereastra>
      )}
    </div>
  );
}

function Detail({ n, back }: { n: Notification; back: string }) {
  return (
    <article className={s.det}>
      <Link href={back} className={s.back}>
        <I d={P.back} size={18} /> Toate notificările
      </Link>
      <div className={s.dh}>
        <Badge kind={n.kind} big />
        <span className={s.k}>{SOURCE[n.kind] ?? "Notificare"}</span>
        <h2>{n.title}</h2>
        <time>{fullDate(n.createdAt)}</time>
      </div>
      {n.body && (
        <div className={s.body}>
          {n.body.split(/\n+/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      )}
      <Actions n={n} />
    </article>
  );
}

function Summary({ unread }: { unread: number }) {
  return (
    <div className={s.sum}>
      <I d={P.bell} size={34} />
      <p>{unread ? `Ai ${unread} ${unread === 1 ? "notificare necitită" : "notificări necitite"}.` : "Le-ai citit pe toate."}</p>
      <span>Alege una din listă ca s-o deschizi aici.</span>
      {unread > 0 && (
        <form action="/cont/notificari-citite" method="post">
          <button type="submit" className={s.ghost}>
            Marchează toate ca citite
          </button>
        </form>
      )}
    </div>
  );
}

/** Pagina „Notificări”: categoriile în stânga, lista pe zile în mijloc, notificarea deschisă în dreapta. */
export async function Notificari({ user, filter, openId }: { user: CurrentUser; filter: NotifFilter; openId?: number }) {
  // întâi deschiderea (o marchează citită), apoi lista, ca numerele să fie la zi
  const open = openId ? await openNotification(openId, user.company.id) : null;
  const { items, counts, totalUnread, totalAll, urgent } = await listNotifications(user.company.id, filter);
  const back = `/cont/notificari${q(filter)}`;
  const groups: { label: string; items: Notification[] }[] = [];
  for (const n of items) {
    const label = bucket(n.createdAt);
    if (groups.at(-1)?.label !== label) groups.push({ label, items: [] });
    groups.at(-1)!.items.push(n);
  }
  const cat = CATEGORIES.find((c) => c.key === filter);

  return (
    <div className={`${s.page} ${open ? s.hasOpen : ""}`} data-fara-subsol={open ? "" : undefined}>
      <div className={s.wrap}>
        <Menu filter={filter} counts={counts} totalUnread={totalUnread} totalAll={totalAll} />
        <section className={s.feed} aria-label="Lista de notificări">
          {urgent && urgent.id !== open?.id && (
            <Link href={`/cont/notificari/${urgent.id}${q(filter)}`} className={s.alert}>
              <I d={KIND_ICON[urgent.kind] ?? P.bell} size={20} />
              <span>
                <b>{urgent.title}</b>
                {urgent.body && <span>{urgent.body.split("\n")[0]}</span>}
              </span>
              <em>{urgent.action ?? "Vezi"}</em>
            </Link>
          )}
          <div className={s.fh}>
            <b>{cat?.label ?? (filter === "necitite" ? "Necitite" : "Toate")}</b>
            {totalUnread > 0 && (
              <form action="/cont/notificari-citite" method="post">
                <button type="submit">Marchează toate ca citite</button>
              </form>
            )}
          </div>
          {items.length === 0 ? (
            <p className={s.empty}>{filter === "necitite" ? "Nu ai notificări necitite." : "Nu ai notificări aici încă."}</p>
          ) : (
            groups.map((g) => (
              <div key={g.label}>
                <h3 className={s.gh}>{g.label}</h3>
                {g.items.map((n) => (
                  <Link
                    key={n.id}
                    href={`/cont/notificari/${n.id}${q(filter)}`}
                    className={`${s.it} ${n.id === open?.id ? s.cur : ""} ${!n.readAt && n.id !== open?.id ? s.unread : ""}`}
                    aria-current={n.id === open?.id ? "true" : undefined}
                  >
                    <Badge kind={n.kind} />
                    <span className={s.mid}>
                      <span className={s.src}>{SOURCE[n.kind] ?? "Notificare"}</span>
                      <b>{n.title}</b>
                      {n.body && <span className={s.txt}>{n.body.split("\n")[0]}</span>}
                    </span>
                    <time>{when(n.createdAt)}</time>
                  </Link>
                ))}
              </div>
            ))
          )}
        </section>
        <div className={s.right}>{open ? <Detail n={open} back={back} /> : openId ? <p className={s.empty}>Notificarea nu există.</p> : <Summary unread={totalUnread} />}</div>
      </div>
    </div>
  );
}

import Link from "next/link";
import type { CurrentUser } from "@/lib/auth";
import { myAccepted, myPublished } from "@/lib/cereri";
import { closeOwn } from "@/lib/cereri-actions";
import { getRef } from "@/lib/ref";
import { fmtDate, fmtInt, fmtNum } from "@/lib/format";
import { CC, Ico, ICONS, VerifiedPill, ago } from "@/components/cereri/ui";
import { LinkFereastra } from "@/components/fereastra/Fereastra";
import { IC } from "@/components/cont/meniu";
import { TrimiteWhatsApp } from "@/components/TrimiteWhatsApp";
import { mesajCamion, mesajMarfa } from "@/lib/whatsapp";

const STATUS: Record<string, [string, string]> = {
  active: ["Așteaptă", "bg-[#EEEEF0] text-graphite"],
  accepted: ["Acceptată", "bg-[#E6F4EA] text-[#157F3B]"],
  closed: ["Închisă", "bg-[#F4F4F5] text-[#6B717A]"],
};

function Phone({ phone }: { phone: string | null }) {
  if (!phone) return null;
  return (
    <a href={`tel:${phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 font-extrabold text-brand-600 underline underline-offset-[3px]">
      <Ico d={ICONS.phone} size={16} />
      {phone}
    </a>
  );
}

function Section({ title, empty, children, count }: { title: string; empty: React.ReactNode; children: React.ReactNode; count: number }) {
  return (
    <section className="mt-8 first:mt-0">
      <h2 className="mb-3 font-logo text-[22px] font-normal tracking-normal">
        {title} <span className="text-[#6B717A]">({count})</span>
      </h2>
      {count === 0 ? <div className="rounded-lg bg-white px-6 py-8 text-center text-[15px] text-[#3A404A] shadow-[0_1px_2px_rgb(16_18_22/0.06)]">{empty}</div> : <div className="flex flex-col gap-3">{children}</div>}
    </section>
  );
}

/* Ce fel de anunț e: marfă (cutia, roșu) sau camion (camionul, grafit) */
const FEL = {
  marfa: { icon: ICONS.box, tile: "bg-[#FDECEA] text-brand-600", tag: "text-brand-600" },
  camion: { icon: ICONS.truck, tile: "bg-[#E9EAEC] text-graphite", tag: "text-graphite" },
} as const;

/* „Vezi” deschide anunțul (cu pozele lui) într-o fereastră peste Panou; tot chenarul face la fel */
function Row({ kind, href, tag, route, meta, status, children, close, share }: { kind: keyof typeof FEL; href: string; tag: string; route: React.ReactNode; meta: React.ReactNode; status?: string; children?: React.ReactNode; close?: () => Promise<void>; /** „Trimite pe WhatsApp”, la ce încă așteaptă */ share?: React.ReactNode }) {
  const [label, cls] = STATUS[status ?? "accepted"] ?? STATUS.active;
  const f = FEL[kind];
  return (
    <article className="relative flex gap-3.5 transition-shadow hover:shadow-[0_1px_2px_rgb(16_18_22/0.06),0_8px_20px_-8px_rgb(16_18_22/0.28)] rounded-lg bg-white px-4 py-3.5 shadow-[0_1px_2px_rgb(16_18_22/0.06),0_4px_12px_-8px_rgb(16_18_22/0.18)] sm:gap-4 sm:px-5">
      <span className={`grid size-10 shrink-0 place-items-center rounded-[10px] sm:size-11 ${f.tile}`}>
        <Ico d={f.icon} size={21} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
          <div className="min-w-0">
            <div className={`text-[11.5px] font-extrabold tracking-[0.06em] uppercase ${f.tag}`}>{tag}</div>
            <div className="mt-0.5 flex flex-wrap items-center gap-[7px] text-[15.5px] font-extrabold">{route}</div>
          </div>
          <div className="flex items-center gap-2.5">
            {share}
            <LinkFereastra
              href={href}
              label="Anunțul"
              className="inline-flex h-[30px] items-center gap-1.5 rounded-[5px] border border-[#D4D4D8] bg-white px-3 text-[13px] font-bold after:absolute after:inset-0 after:rounded-lg after:content-[''] hover:border-graphite"
            >
              <Ico d={IC.ochi} size={15} />
              Vezi
            </LinkFereastra>
            {status && <span className={`inline-flex h-[26px] items-center rounded-[5px] px-2.5 text-[12.5px] font-bold ${cls}`}>{label}</span>}
            {close && (
              <form action={close} className="relative z-[1]">
                <button type="submit" className="cursor-pointer text-[13px] font-bold text-[#6B717A] underline underline-offset-[3px] hover:text-brand-600">
                  Închide
                </button>
              </form>
            )}
          </div>
        </div>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[13px] font-semibold text-[#3A404A]">{meta}</div>
        {children && <div className="mt-2.5 rounded-md [&_a]:relative [&_a]:z-[1] bg-[#F4F4F5] px-3.5 py-2.5 text-[14px]">{children}</div>}
      </div>
    </article>
  );
}

const routeWith = (countryName: (code: string | null) => string) => (from: string, fc: string, to: string | null, tc: string | null) => (
  <>
    {from}
    <CC code={fc} />
    <Ico d={ICONS.right} size={17} className="text-brand-600" />
    {tc ? (
      <>
        {to || countryName(tc)}
        <CC code={tc} />
      </>
    ) : (
      <span className="font-bold text-[#6B717A]">Orice destinație</span>
    )}
  </>
);

/** „Panoul meu”: ce ai publicat și ce ai acceptat (în dreapta coloanei contului). */
export async function Panou({ user }: { user: CurrentUser }) {
  const ref = await getRef();
  const { vehicleShort, countryName } = ref;
  const route = routeWith(countryName);
  const [pub, acc] = await Promise.all([myPublished(user.company.id), myAccepted(user.company.id)]);
  const published = pub.loads.length + pub.trucks.length;
  const accepted = acc.loads.length + acc.trucks.length;
  return (
    <>
      <div>
        <Section
          title="Ce am publicat"
          count={published}
          empty={
            <>
              Încă nu ai publicat nimic. Ai marfă? <Link href="/publica/marfa" className="font-bold text-brand-600 underline">Caută camion</Link>. Ai camion liber?{" "}
              <Link href="/publica/camion" className="font-bold text-brand-600 underline">Caută marfă</Link>.
            </>
          }
        >
          {pub.loads.map((l) => (
            <Row
              key={`l${l.id}`}
              href={`/marfuri/${l.id}`}
              kind="marfa"
              tag="Marfă publicată"
              status={l.status}
              route={route(l.fromCity, l.fromCountry, l.toCity, l.toCountry)}
              meta={
                <>
                  <span>încărcare {fmtDate(l.date)}</span>
                  {l.weightT != null && <span>{fmtNum(l.weightT)} t</span>}
                  <span>{vehicleShort(l.vehicle)}</span>
                  <span>{l.price ? `${fmtInt(l.price)} €` : "aștepți oferte"}</span>
                  <span className="text-[#6B717A]">publicată {ago(l.createdAt)}</span>
                </>
              }
              close={l.status === "active" ? closeOwn.bind(null, "load", l.id) : undefined}
              share={l.status === "active" ? <TrimiteWhatsApp scurt text={mesajMarfa({ ...l, loadDate: l.date }, ref)} /> : undefined}
            >
              {l.status === "accepted" && l.accCompany && (
                <>
                  <b>Acceptată de {l.accCompany}</b> {l.accVerified && <VerifiedPill ok />} {l.acceptedAt && <span className="text-[#6B717A]">· {ago(l.acceptedAt)}</span>}
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                    {l.accName && <span>{l.accName}</span>}
                    <Phone phone={l.accPhone} />
                    {l.accEmail && <a href={`mailto:${l.accEmail}`} className="underline">{l.accEmail}</a>}
                  </div>
                  {l.acceptNote && <div className="mt-1 text-[#3A404A]">Camion: {l.acceptNote}</div>}
                  {l.acceptPrice && <div className="mt-1 text-[#3A404A]">Preț propus: {fmtInt(l.acceptPrice)} €</div>}
                </>
              )}
            </Row>
          ))}
          {pub.trucks.map((t) => (
            <Row
              key={`t${t.id}`}
              href={`/camioane/${t.id}`}
              kind="camion"
              tag="Camion liber publicat"
              status={t.status}
              route={route(t.fromCity, t.fromCountry, t.toCity, t.toCountry)}
              meta={
                <>
                  <span>liber de la {fmtDate(t.date)}</span>
                  <span>{vehicleShort(t.vehicle)}</span>
                  {t.capacityT != null && <span>{fmtNum(t.capacityT)} t</span>}
                  <span className="text-[#6B717A]">publicat {ago(t.createdAt)}</span>
                </>
              }
              close={t.status === "active" ? closeOwn.bind(null, "truck", t.id) : undefined}
              share={t.status === "active" ? <TrimiteWhatsApp scurt text={mesajCamion({ ...t, availableFrom: t.date }, ref)} /> : undefined}
            >
              {t.status === "accepted" && t.accCompany && (
                <>
                  <b>Acceptat de {t.accCompany}</b> {t.accVerified && <VerifiedPill ok />} {t.acceptedAt && <span className="text-[#6B717A]">· {ago(t.acceptedAt)}</span>}
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                    {t.accName && <span>{t.accName}</span>}
                    <Phone phone={t.accPhone} />
                    {t.accEmail && <a href={`mailto:${t.accEmail}`} className="underline">{t.accEmail}</a>}
                  </div>
                  {t.acceptNote && <div className="mt-1 text-[#3A404A]">Marfa: {t.acceptNote}</div>}
                  {t.acceptPrice && <div className="mt-1 text-[#3A404A]">Preț propus: {fmtInt(t.acceptPrice)} €</div>}
                </>
              )}
            </Row>
          ))}
        </Section>

        <Section
          title="Ce am acceptat"
          count={accepted}
          empty={
            <>
              Încă n-ai acceptat nimic. Vezi <Link href="/marfuri" className="font-bold text-brand-600 underline">marfa care caută camion</Link> sau{" "}
              <Link href="/camioane" className="font-bold text-brand-600 underline">camioanele libere</Link>.
            </>
          }
        >
          {acc.loads.map((l) => (
            <Row
              key={`al${l.id}`}
              href={`/marfuri/${l.id}`}
              kind="marfa"
              tag="Marfă luată cu camionul meu"
              route={route(l.fromCity, l.fromCountry, l.toCity, l.toCountry)}
              meta={
                <>
                  <span>încărcare {fmtDate(l.date)}</span>
                  {l.weightT != null && <span>{fmtNum(l.weightT)} t</span>}
                  <span>{l.price ? `${fmtInt(l.price)} €` : l.acceptPrice ? `ai propus ${fmtInt(l.acceptPrice)} €` : "preț de stabilit"}</span>
                </>
              }
            >
              <b>{l.company}</b> {l.verified && <VerifiedPill ok />}
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                {l.contactName && <span>{l.contactName}</span>}
                <Phone phone={l.contactPhone} />
              </div>
            </Row>
          ))}
          {acc.trucks.map((t) => (
            <Row
              key={`at${t.id}`}
              href={`/camioane/${t.id}`}
              kind="camion"
              tag="Camion găsit pentru marfa mea"
              route={route(t.fromCity, t.fromCountry, t.toCity, t.toCountry)}
              meta={
                <>
                  <span>liber de la {fmtDate(t.date)}</span>
                  <span>{vehicleShort(t.vehicle)}</span>
                  {t.capacityT != null && <span>{fmtNum(t.capacityT)} t</span>}
                </>
              }
            >
              <b>{t.company}</b> {t.verified && <VerifiedPill ok />}
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                {t.contactName && <span>{t.contactName}</span>}
                <Phone phone={t.contactPhone} />
              </div>
              {t.acceptNote && <div className="mt-1 text-[#3A404A]">Marfa trimisă: {t.acceptNote}</div>}
            </Row>
          ))}
        </Section>
      </div>
    </>
  );
}

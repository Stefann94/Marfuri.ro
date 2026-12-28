import { Band } from "@/components/Band";
import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { LIST_SIZE, LOAD_SORTS, listOpenLoads, type LoadSort } from "@/lib/cereri";
import { parseFilters } from "@/lib/queries";
import { listCountries } from "@/lib/places";
import { getRef } from "@/lib/ref";
import { fmtDate, fmtInt, fmtNum, fmtWeekday } from "@/lib/format";
import { Skew, Tail, TripCard, ago, btnCls, isFresh } from "@/components/cereri/ui";
import { logoProba } from "@/components/home/LogouriProba";
import { AcceptLoad } from "@/components/cereri/client";
import { CereriShell } from "@/components/cereri/pages";
import { ListPhone } from "@/components/phone/pages";
import { ListFilters } from "@/components/cereri/ListFilters";
import { SortMenu } from "@/components/cereri/SortMenu";
import { Pagination } from "@/components/ui";
import { NoResults } from "@/components/cereri/NoResults";
import { DoarPC } from "@/components/DoarPC";
import { TrimiteWhatsApp } from "@/components/TrimiteWhatsApp";
import { mesajMarfa } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Mărfuri",
  description: "Cererile firmelor cu marfă. Acceptă una potrivită pentru camionul tău și firma primește datele tale.",
  alternates: { canonical: "/marfuri" },
};

type SP = Record<string, string | string[] | undefined>;

export default async function AmCamionLiberPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const ref = await getRef();
  const { vehicleShort, countryName } = ref;
  const f = parseFilters(sp, ref);
  const verified = sp.verificat === "1";
  const newId = Number(sp.nou) || 0;
  const sort: LoadSort = LOAD_SORTS.find((s) => s.value === sp.ordine)?.value ?? "noi";
  const [user, { items, total }, countries] = await Promise.all([
    getCurrentUser(),
    listOpenLoads({ from: f.from, to: f.to, fromCity: f.fromCity, toCity: f.toCity, date: f.date, vehicle: f.vehicle, weight: f.weight, near: f.near, verified, page: f.page, sort }),
    listCountries(),
  ]);
  const pages = Math.max(1, Math.ceil(total / LIST_SIZE));
  const qs = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v && k !== "pagina" && k !== "nou") q.set(k, v);
    if (p > 1) q.set("pagina", String(p));
    const s = q.toString();
    return `/marfuri${s ? `?${s}` : ""}`;
  };
  // aceeași listă, altă ordine (de la prima pagină)
  const sortHref = (v: LoadSort) => {
    const q = new URLSearchParams();
    for (const [k, val] of Object.entries(sp)) if (typeof val === "string" && val && !["pagina", "nou", "ordine"].includes(k)) q.set(k, val);
    if (v !== "noi") q.set("ordine", v);
    const s = q.toString();
    return `/marfuri${s ? `?${s}` : ""}`;
  };

  return (
    <>
    <ListPhone kind="marfa" items={items} action="/marfuri" f={f} total={total} pages={pages} href={qs} myCompany={user?.company.id} newId={newId} />
    <DoarPC>
    <div className="t-pc">
    <CereriShell band={<Band img="autostrada" crumbs={<>Acasă / Mărfuri</>} title="Marfă care caută camion" sub="Alege o cursă și sună direct firma." />}>
      <div className="grid grid-cols-1 items-start gap-[26px] pt-[26px] pb-[70px] lg:grid-cols-[280px_minmax(0,1fr)]">
        <ListFilters action="/marfuri" p={{ from: f.from, to: f.to, fromCity: f.fromCity, toCity: f.toCity, date: f.date, vehicle: f.vehicle, weight: f.weight, verified }} countries={countries} weightLabel="Greutate până la" />
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <b className="text-[15px] font-bold">
              <span className="font-logo font-normal">{fmtInt(total)}</span> {total === 1 ? "marfă disponibilă" : total % 100 >= 20 || (total > 0 && total % 100 === 0) ? "de mărfuri disponibile" : "mărfuri disponibile"}
            </b>
            <div className="flex flex-wrap items-center gap-3">
              <SortMenu
                current={LOAD_SORTS.find((s) => s.value === sort)?.label ?? ""}
                items={LOAD_SORTS.map((s) => ({ href: sortHref(s.value), label: s.label, on: s.value === sort }))}
              />
              <Link href="/publica/marfa" className={`${btnCls("sm", "light")} has-tail`}>
                <Skew tone="light" />
                Ai marfă? Publică o cerere
                <Tail light />
              </Link>
            </div>
          </div>
          {items.length === 0 ? (
            <NoResults f={f} href="/publica/camion" vehicleShort={vehicleShort} what="Nicio marfă" sub="Anunță camionul liber și te găsesc clienții." button="Anunță camionul liber" datePrefix="liber din " toWhole={countryName} />
          ) : (
            <div className="flex flex-col gap-3">
              {items.map((l) => {
                const mine = user?.company.id === l.companyId;
                const size = [l.weightT != null && `${fmtNum(l.weightT)} t`, l.ldm != null && `${fmtNum(l.ldm)} m`].filter(Boolean).join(" · ");
                const perKm = l.price && l.currency === "EUR" && l.km && l.km > 30 ? `${(l.price / l.km).toFixed(2).replace(".", ",")} €/km` : null;
                const logo = logoProba(l.companyName);
                return (
                  <TripCard
                    key={l.id}
                    id={`c${l.id}`}
                    highlight={l.id === newId}
                    mine={mine}
                    from={l.fromCity}
                    fromCountry={countryName(l.fromCountry)}
                    to={l.toCity}
                    toCountry={countryName(l.toCountry)}
                    km={l.km}
                    when={`încărcare ${fmtWeekday(l.loadDate)}, ${fmtDate(l.loadDate)}`}
                    tags={[vehicleShort(l.vehicle), size, l.goods].filter((x): x is string => !!x)}
                    isNew={isFresh(l.createdAt)}
                    share={<TrimiteWhatsApp scurt text={mesajMarfa(l, ref)} />}
                    price={
                      l.price ? (
                        <div>
                          <b className="block font-logo text-[26px] leading-none font-normal">
                            {fmtInt(l.price)} {l.currency === "EUR" ? "€" : l.currency}
                          </b>
                          {perKm && <small className="mt-1 block text-[13px] font-semibold text-[#6B717A]">{perKm}</small>}
                        </div>
                      ) : (
                        <div>
                          <b className="block text-[15px] font-bold text-[#3A404A]">Preț de stabilit</b>
                          <small className="mt-0.5 block text-[13px] font-semibold text-[#6B717A]">Spui tu prețul</small>
                        </div>
                      )
                    }
                    action={
                      mine ? (
                        <span className="inline-flex h-[30px] items-center justify-center bg-[#EEEEF0] px-3 text-[13px] font-bold text-graphite">Cererea ta · așteaptă</span>
                      ) : (
                        <AcceptLoad
                          id={l.id}
                          route={{ from: l.fromCity, to: l.toCity }}
                          hasPrice={l.price != null}
                          loggedIn={!!user}
                          next={qs(f.page)}
                          summary={
                            <>
                              <span className="flex flex-wrap items-center gap-1.5 text-[16px] font-extrabold">
                                {l.fromCity} ({l.fromCountry}) → {l.toCity} ({l.toCountry})
                              </span>
                              <span className="mt-1 block font-medium text-[#3A404A]">
                                Încărcare {fmtDate(l.loadDate)}
                                {size && ` · ${size}`} · {vehicleShort(l.vehicle)}
                                {l.price ? ` · ${fmtInt(l.price)} €` : ""}
                              </span>
                              <span className="mt-2 flex items-center gap-2">
                                {logo ? (
                                  <span className="size-6 shrink-0 overflow-hidden border border-[#E4E4E7] [&_svg]:size-full" aria-hidden>
                                    {logo}
                                  </span>
                                ) : (
                                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-graphite text-[9.5px] font-extrabold text-white" aria-hidden>
                                    {initials(l.companyName)}
                                  </span>
                                )}
                                {l.companyName}
                              </span>
                            </>
                          }
                        />
                      )
                    }
                    logo={
                      logo ? (
                        <span className="size-[30px] shrink-0 overflow-hidden border border-[#E4E4E7] [&_svg]:size-full" aria-hidden>
                          {logo}
                        </span>
                      ) : (
                        <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-graphite text-[11px] font-extrabold text-white" aria-hidden>
                          {initials(l.companyName)}
                        </span>
                      )
                    }
                    company={mine ? `${l.companyName} · cererea ta` : l.companyName}
                    verified={l.verified}
                    posted={ago(l.createdAt)}
                  />
                );
              })}
            </div>
          )}
          {pages > 1 && (
            <div className="mt-6">
              <Pagination page={f.page} totalPages={pages} href={qs} />
            </div>
          )}
        </div>
      </div>
    </CereriShell>
    </div>
    </DoarPC>
    </>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[\p{L}\d]/u.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

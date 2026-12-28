import { PhotoStrip } from "@/components/cereri/Poze";
import { truckPhotos } from "@/lib/poze";
import { Band } from "@/components/Band";
import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { LIST_SIZE, TRUCK_SORTS, listOpenTrucks, myOpenLoads, type TruckSort } from "@/lib/cereri";
import { parseFilters } from "@/lib/queries";
import { listCountries } from "@/lib/places";
import { getRef } from "@/lib/ref";
import { fmtDate, fmtInt, fmtNum, fmtWeekday } from "@/lib/format";
import { Skew, Tail, TruckCard, ago, btnCls } from "@/components/cereri/ui";
import { TrimiteWhatsApp } from "@/components/TrimiteWhatsApp";
import { mesajCamion } from "@/lib/whatsapp";
import { SortMenu } from "@/components/cereri/SortMenu";
import { logoProba } from "@/components/home/LogouriProba";
import { AcceptTruck } from "@/components/cereri/client";
import { CereriShell } from "@/components/cereri/pages";
import { ListPhone } from "@/components/phone/pages";
import { ListFilters } from "@/components/cereri/ListFilters";
import { Pagination } from "@/components/ui";
import { NoResults } from "@/components/cereri/NoResults";
import { DoarPC } from "@/components/DoarPC";

export const metadata: Metadata = {
  title: "Camioane libere care caută marfă",
  description: "Transportatorii care au anunțat un camion liber. Acceptă unul potrivit pentru marfa ta și transportatorul primește datele tale.",
  alternates: { canonical: "/camioane" },
};

type SP = Record<string, string | string[] | undefined>;

export default async function AmMarfaPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const ref = await getRef();
  const { vehicleShort, countryName } = ref;
  const f = parseFilters(sp, ref);
  const verified = sp.verificat === "1";
  const newId = Number(sp.nou) || 0;
  const sort: TruckSort = TRUCK_SORTS.find((s) => s.value === sp.ordine)?.value ?? "noi";
  const user = await getCurrentUser();
  const [{ items, total }, mine, countries] = await Promise.all([
    listOpenTrucks({ from: f.from, to: f.to, fromCity: f.fromCity, toCity: f.toCity, date: f.date, vehicle: f.vehicle, weight: f.weight, verified, page: f.page, sort }),
    user ? myOpenLoads(user.company.id) : Promise.resolve([]),
    listCountries(),
  ]);
  const myLoads = mine.map((l) => ({ id: l.id, label: `${l.fromCity} → ${l.toCity}, ${fmtDate(l.loadDate)}${l.weightT ? `, ${fmtNum(l.weightT)} t` : ""}` }));
  const pages = Math.max(1, Math.ceil(total / LIST_SIZE));
  const qs = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v && k !== "pagina" && k !== "nou") q.set(k, v);
    if (p > 1) q.set("pagina", String(p));
    const s = q.toString();
    return `/camioane${s ? `?${s}` : ""}`;
  };
  // aceeași listă, altă ordine (de la prima pagină)
  const sortHref = (v: TruckSort) => {
    const q = new URLSearchParams();
    for (const [k, val] of Object.entries(sp)) if (typeof val === "string" && val && !["pagina", "nou", "ordine"].includes(k)) q.set(k, val);
    if (v !== "noi") q.set("ordine", v);
    const s = q.toString();
    return `/camioane${s ? `?${s}` : ""}`;
  };

  return (
    <>
    <ListPhone kind="camion" items={items} action="/camioane" f={f} total={total} pages={pages} href={qs} myCompany={user?.company.id} newId={newId} />
    <DoarPC>
    <div className="t-pc">
    <CereriShell band={<Band img="camioane" crumbs={<>Acasă / Am marfă de transportat</>} title="Camioane libere care caută marfă" sub="Transportatorii care au anunțat un camion liber, la „Caută marfă”. Acceptă unul potrivit pentru marfa ta: îi trimiți marfa, iar el primește datele tale." />}>
      <div className="grid grid-cols-1 items-start gap-[26px] pt-[26px] pb-[70px] lg:grid-cols-[280px_minmax(0,1fr)]">
        <ListFilters action="/camioane" p={{ from: f.from, to: f.to, fromCity: f.fromCity, toCity: f.toCity, date: f.date, vehicle: f.vehicle, weight: f.weight, verified }} countries={countries} weightLabel="Capacitate de cel puțin" />
        <div>
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
            <b className="text-[15px] font-bold">
              <span className="font-logo font-normal">{fmtInt(total)}</span> {total === 1 ? "camion liber" : "camioane libere"}
            </b>
            <div className="flex flex-wrap items-center gap-3">
              <SortMenu
                current={TRUCK_SORTS.find((s) => s.value === sort)?.label ?? ""}
                items={TRUCK_SORTS.map((s) => ({ href: sortHref(s.value), label: s.label, on: s.value === sort }))}
              />
              <Link href="/publica/camion" className={`${btnCls("sm", "light")} has-tail`}>
                <Skew tone="light" />
                Ai camion? Anunță-l
                <Tail light />
              </Link>
            </div>
          </div>
          {items.length === 0 ? (
            <NoResults f={f} href="/publica/marfa" vehicleShort={ref.vehicleShort} what="Niciun camion" sub="Publică cererea și te găsesc ei." button="Publică cererea" />
          ) : (
            <div className="flex flex-col gap-3">
              {items.map((t) => {
                const own = user?.company.id === t.companyId;
                const until = t.availableTo && t.availableTo !== t.availableFrom ? ` – ${fmtDate(t.availableTo)}` : "";
                const size = [t.capacityT != null && `${fmtNum(t.capacityT)} t`, t.ldm != null && `${fmtNum(t.ldm)} m`].filter(Boolean).join(" · ");
                const day = (iso: string) => Number(iso.slice(8, 10));
                const to = t.availableTo && t.availableTo !== t.availableFrom ? t.availableTo : null;
                const when = !to ? `Liber din ${fmtDate(t.availableFrom)}` : to.slice(0, 7) === t.availableFrom.slice(0, 7) ? `Liber ${day(t.availableFrom)}–${fmtDate(to)}` : `Liber ${fmtDate(t.availableFrom)} – ${fmtDate(to)}`;
                const whenSub = to ? `${fmtWeekday(t.availableFrom)} – ${fmtWeekday(to)}` : "oricând după";
                const logo = logoProba(t.companyName);
                const poze = truckPhotos(t);
                return (
                  <TruckCard
                    key={t.id}
                    id={`c${t.id}`}
                    highlight={t.id === newId}
                    mine={own}
                    from={t.fromCity}
                    fromCc={t.fromCountry}
                    to={t.toCountry ? t.toCity || countryName(t.toCountry) : null}
                    toCc={t.toCountry}
                    when={when}
                    whenSub={whenSub}
                    vehicle={t.vehicle}
                    vehicleName={vehicleShort(t.vehicle)}
                    size={size}
                    logo={logo && <span className="size-[34px] shrink-0 overflow-hidden border border-[#E4E4E7] [&_svg]:size-full" aria-hidden>{logo}</span>}
                    company={t.companyName}
                    verified={t.verified}
                    posted={ago(t.createdAt)}
                    share={<TrimiteWhatsApp scurt text={mesajCamion(t, ref)} />}
                    photos={poze.length}
                    action={
                      own ? (
                        <span className="inline-flex h-[30px] items-center gap-1.5 bg-[#FFF1D6] px-3 text-[13px] font-bold whitespace-nowrap text-[#8A4B00] shadow-[inset_0_0_0_1px_#F7D9A0]">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 7v5l3 2" />
                          </svg>
                          Camionul tău · așteaptă
                        </span>
                      ) : (
                        <AcceptTruck
                          id={t.id}
                          route={{ from: t.fromCity, to: t.toCountry ? t.toCity || countryName(t.toCountry) : "orice destinație" }}
                          loggedIn={!!user}
                          next={qs(f.page)}
                          myLoads={myLoads}
                          summary={
                            <>
                              <span className="block text-[16px] font-extrabold">
                                {t.fromCity} ({t.fromCountry}) → {t.toCountry ? `${t.toCity || countryName(t.toCountry)} (${t.toCountry})` : "orice destinație"}
                              </span>
                              <span className="mt-1 block font-medium text-[#3A404A]">
                                Liber {fmtDate(t.availableFrom)}
                                {until} · {vehicleShort(t.vehicle)}
                                {size && ` · ${size}`}
                              </span>
                              <span className="mt-1 block">{t.companyName}</span>
                              <PhotoStrip photos={poze} label={`${t.companyName} · ${vehicleShort(t.vehicle)}${size ? ` · ${size}` : ""}`} />
                            </>
                          }
                        />
                      )
                    }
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

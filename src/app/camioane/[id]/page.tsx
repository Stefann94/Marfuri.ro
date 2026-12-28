import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTruck, searchLoads, searchTrucks } from "@/lib/queries";
import { fmtDate, fmtDay, fmtNum } from "@/lib/format";
import { AcceptTruck } from "@/components/cereri/client";
import { myOpenLoads } from "@/lib/cereri";
import { TruckPhone } from "@/components/phone/pages";
import { FirmBox, MoreOffers, OfferAction, OfferPage, OfferPhoto, OfferSheet } from "@/components/Detail";
import { Breadcrumbs } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { findCityByName } from "@/lib/places";
import { getRef } from "@/lib/ref";
import { TrimiteWhatsApp } from "@/components/TrimiteWhatsApp";
import { mesajCamion } from "@/lib/whatsapp";
import { truckPhotos } from "@/lib/poze";


type Props = { params: Promise<{ id: string }> };

async function load(params: Props["params"]) {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const row = await getTruck(id);
  if (!row) notFound();
  return row;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { countryName, vehicleLabel } = await getRef();
  const { truck: t, isActive } = await load(params);
  const dest = t.toCity ?? (t.toCountry ? countryName(t.toCountry) : "orice destinație");
  return {
    title: `Camion liber ${t.fromCity} → ${dest}, ${fmtDate(t.availableFrom)} (${vehicleLabel(t.vehicle).toLowerCase()})`,
    description: `Camion liber în ${t.fromCity} (${countryName(t.fromCountry)}), disponibil din ${fmtDate(t.availableFrom)}, direcția ${dest}. ${vehicleLabel(t.vehicle)}${t.capacityT ? `, ${fmtNum(t.capacityT)} t` : ""}.`,
    alternates: { canonical: `/camioane/${t.id}` },
    robots: isActive ? undefined : { index: false, follow: true },
  };
}

export default async function TruckDetailPage({ params }: Props) {
  const ref = await getRef();
  const { countryName, countryPath, vehicleLabel } = ref;
  const { truck: t, company, isActive } = await load(params);
  const [matchingLoads, otherTrucks, toCity] = await Promise.all([
    searchLoads({ from: t.fromCountry, to: t.toCountry ?? undefined, page: 1 }, 5),
    searchTrucks({ from: t.fromCountry, page: 1 }, 6),
    t.toCountry && t.toCity ? findCityByName(t.toCountry, t.toCity) : undefined,
  ]);
  const dest = t.toCity ?? (t.toCountry ? countryName(t.toCountry) : "orice destinație");
  const range = !!t.availableTo && t.availableTo !== t.availableFrom;
  const poze = truckPhotos(t);
  const user = await getCurrentUser();
  const mine = user?.company.id === t.companyId;
  const accepted = !!user && t.acceptedByCompanyId === user.company.id;
  const myLoads = user && isActive && !mine ? await myOpenLoads(user.company.id) : [];

  return (
    <>
    <TruckPhone t={t} company={company} isActive={isActive} photos={poze} />
    <OfferPage
      crumbs={
        <Breadcrumbs
          items={[
            { name: "Camioane libere", href: "/camioane" },
            { name: countryName(t.fromCountry), href: countryPath(t.fromCountry) },
            { name: `${t.fromCity} → ${dest}`, href: `/camioane/${t.id}` },
          ]}
        />
      }
      photo={<OfferPhoto photos={poze} label={`${company.name} · ${vehicleLabel(t.vehicle)}`} vehicle={t.vehicle} />}
      sheet={
        <OfferSheet
          title={`Camion liber în ${t.fromCity}, direcția ${dest}`}
          label={`Camion liber nr. ${t.id}`}
          createdAt={t.createdAt}
          from={{ city: t.fromCity, country: countryName(t.fromCountry), when: `E liber ${range ? "din " : ""}${fmtDay(t.availableFrom)}` }}
          to={{
            city: t.toCity ?? (t.toCountry ? countryName(t.toCountry) : "Oriunde"),
            country: t.toCity && t.toCountry ? countryName(t.toCountry) : t.toCountry ? "orice oraș" : "orice destinație",
            when: range && t.availableTo ? `Liber până ${fmtDay(t.availableTo)}` : undefined,
          }}
          coords={{ fromLat: t.fromLat, fromLng: t.fromLng, toLat: toCity?.lat ?? null, toLng: toCity?.lng ?? null }}
          rows={[
            ["Camion", vehicleLabel(t.vehicle)],
            ["Duce până la", t.capacityT != null ? `${fmtNum(t.capacityT)} t` : null],
            ["Lungime", t.ldm != null ? `${fmtNum(t.ldm)} m` : null],
          ]}
          notes={t.notes}
        />
      }
      side={
        <>
          <OfferAction
            kind="camion"
            id={t.id}
            path={`/camioane/${t.id}`}
            loggedIn={!!user}
            mine={mine}
            isActive={isActive}
            accepted={accepted}
            price={t.capacityT != null ? `${fmtNum(t.capacityT)} t loc liber` : "Camion liber"}
            say="Îi trimiți marfa ta, iar firma confirmă."
            contact={{ name: t.contactName, phone: t.contactPhone ?? company.phone }}
            share={<TrimiteWhatsApp mare text={mesajCamion(t, ref)} />}
          >
          <AcceptTruck
            wide
            id={t.id}
            route={{ from: t.fromCity, to: dest }}
            loggedIn={!!user}
            next={`/camioane/${t.id}`}
            myLoads={myLoads.map((l) => ({ id: l.id, label: `${l.fromCity} → ${l.toCity}, ${fmtDate(l.loadDate)}${l.weightT ? `, ${fmtNum(l.weightT)} t` : ""}` }))}
            summary={
              <>
                <span className="block text-[16px] font-extrabold">
                  {t.fromCity} ({t.fromCountry}) → {dest}
                </span>
                <span className="mt-1 block font-medium text-[#3A404A]">
                  {[`Liber ${fmtDate(t.availableFrom)}${t.availableTo && t.availableTo !== t.availableFrom ? ` – ${fmtDate(t.availableTo)}` : ""}`, vehicleLabel(t.vehicle), t.capacityT != null && `${fmtNum(t.capacityT)} t`].filter(Boolean).join(" · ")}
                </span>
                <span className="mt-1 block">{company.name}</span>
              </>
            }
          />
          </OfferAction>
          <FirmBox c={company} />
        </>
      }
    >
      <MoreOffers
        kind="marfa"
        title="Marfă potrivită pentru camionul ăsta"
        href={`/marfuri?din=${t.fromCountry}${t.toCountry ? `&spre=${t.toCountry}` : ""}`}
        items={matchingLoads.items}
      />
      <MoreOffers kind="camion" title={`Alte camioane libere în ${countryName(t.fromCountry)}`} href={`/camioane?din=${t.fromCountry}`} items={otherTrucks.items.filter((x) => x.id !== t.id).slice(0, 5)} />
    </OfferPage>
    </>
  );
}

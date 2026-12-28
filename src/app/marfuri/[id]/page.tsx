import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLoad, searchLoads } from "@/lib/queries";
import { fmtDate, fmtDay, fmtNum, fmtPrice } from "@/lib/format";
import { AcceptLoad } from "@/components/cereri/client";
import { LoadPhone } from "@/components/phone/pages";
import { FirmBox, MoreOffers, OfferAction, OfferPage, OfferPhoto, OfferSheet } from "@/components/Detail";
import { Breadcrumbs } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getRef } from "@/lib/ref";
import { TrimiteWhatsApp } from "@/components/TrimiteWhatsApp";
import { mesajMarfa } from "@/lib/whatsapp";
import { loadPhotos } from "@/lib/poze";

// ISR: pagina se generează la prima vizită și se reîmprospătează la 5 minute.

type Props = { params: Promise<{ id: string }> };

async function load(params: Props["params"]) {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const row = await getLoad(id);
  if (!row) notFound();
  return row;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { countryName, vehicleLabel } = await getRef();
  const { load: l, isActive } = await load(params);
  const what = [l.weightT != null && `${fmtNum(l.weightT)} t`, vehicleLabel(l.vehicle).toLowerCase()].filter(Boolean).join(", ");
  return {
    title: `Marfă ${l.fromCity} → ${l.toCity}, ${fmtDate(l.loadDate)} (${what})`,
    description: `Ofertă de transport marfă din ${l.fromCity} (${countryName(l.fromCountry)}) în ${l.toCity} (${countryName(l.toCountry)}), încărcare ${fmtDate(l.loadDate)}. ${l.goods ?? ""} ${what}.`.trim(),
    alternates: { canonical: `/marfuri/${l.id}` },
    robots: isActive ? undefined : { index: false, follow: true },
  };
}

export default async function LoadDetailPage({ params }: Props) {
  const ref = await getRef();
  const { countryName, routePath, vehicleLabel } = ref;
  const { load: l, company, isActive } = await load(params);
  const similar = (await searchLoads({ from: l.fromCountry, to: l.toCountry, page: 1 }, 6)).items.filter((x) => x.id !== l.id).slice(0, 5);
  const route = routePath(l.fromCountry, l.toCountry);
  const poze = loadPhotos(l);
  const user = await getCurrentUser();
  const mine = user?.company.id === l.companyId;
  const accepted = !!user && l.acceptedByCompanyId === user.company.id;

  return (
    <>
    <LoadPhone l={l} company={company} isActive={isActive} photos={poze} />
    <OfferPage
      crumbs={
        <Breadcrumbs
          items={[
            { name: "Marfă", href: "/marfuri" },
            { name: `${countryName(l.fromCountry)} – ${countryName(l.toCountry)}`, href: route },
            { name: `${l.fromCity} → ${l.toCity}`, href: `/marfuri/${l.id}` },
          ]}
        />
      }
      photo={<OfferPhoto photos={poze} label={`${l.fromCity} → ${l.toCity}${l.goods ? ` · ${l.goods}` : ""}`} vehicle={l.vehicle} />}
      sheet={
        <OfferSheet
          title={`Transport marfă ${l.fromCity} → ${l.toCity}`}
          label={`Marfă nr. ${l.id}`}
          createdAt={l.createdAt}
          from={{ city: l.fromCity, country: countryName(l.fromCountry), when: `Se încarcă ${fmtDay(l.loadDate)}` }}
          to={{ city: l.toCity, country: countryName(l.toCountry), when: l.unloadDate ? `Se descarcă ${fmtDay(l.unloadDate)}` : undefined }}
          coords={l}
          rows={[
            ["Marfă", l.goods],
            ["Greutate", l.weightT != null ? `${fmtNum(l.weightT)} t` : null],
            ["Lungime ocupată", l.ldm != null ? `${fmtNum(l.ldm)} m` : null],
            ["Volum", l.volumeM3 != null ? `${fmtNum(l.volumeM3)} m³` : null],
            ["Camion cerut", vehicleLabel(l.vehicle)],
          ]}
          notes={l.notes}
        />
      }
      side={
        <>
          <OfferAction
            kind="marfa"
            id={l.id}
            path={`/marfuri/${l.id}`}
            loggedIn={!!user}
            mine={mine}
            isActive={isActive}
            accepted={accepted}
            price={fmtPrice(l.price, l.currency) ?? "Preț de stabilit"}
            say={l.price != null ? "Prețul firmei, pentru toată cursa." : "Spui tu prețul când accepți."}
            contact={{ name: l.contactName, phone: l.contactPhone ?? company.phone }}
            share={<TrimiteWhatsApp mare text={mesajMarfa(l, ref)} />}
          >
          <AcceptLoad
            wide
            id={l.id}
            route={{ from: l.fromCity, to: l.toCity }}
            hasPrice={l.price != null}
            loggedIn={!!user}
            next={`/marfuri/${l.id}`}
            summary={
              <>
                <span className="block text-[16px] font-extrabold">
                  {l.fromCity} ({l.fromCountry}) → {l.toCity} ({l.toCountry})
                </span>
                <span className="mt-1 block font-medium text-[#3A404A]">
                  {[`Încărcare ${fmtDate(l.loadDate)}`, l.weightT != null && `${fmtNum(l.weightT)} t`, vehicleLabel(l.vehicle), fmtPrice(l.price, l.currency)].filter(Boolean).join(" · ")}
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
      <MoreOffers kind="marfa" title={l.fromCountry === l.toCountry ? `Alte mărfuri în ${countryName(l.fromCountry)}` : `Alte mărfuri din ${countryName(l.fromCountry)} în ${countryName(l.toCountry)}`} href={route} items={similar} />
    </OfferPage>
    </>
  );
}

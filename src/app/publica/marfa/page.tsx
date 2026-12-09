import { Band } from "@/components/Band";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { CereriShell, NeedAccountCard, formData } from "@/components/cereri/pages";
import { PublishPhone } from "@/components/phone/pages";
import { PublishLoadForm, type LoadPrefill } from "@/components/cereri/PublishForms";
import { parseFilters } from "@/lib/queries";
import { getRef } from "@/lib/ref";
import { fmtNum } from "@/lib/format";
import { findCityByName } from "@/lib/places";
import type { Place } from "@/components/home/PlacePicker";

type SP = Record<string, string | string[] | undefined>;

/** Datele venite din căutarea fără rezultate de pe /camioane (aceiași parametri ca filtrele). */
async function prefillFrom(sp: SP): Promise<LoadPrefill | undefined> {
  const f = parseFilters(sp, await getRef());
  // orașul cu coordonatele lui (pentru „≈ km” dintre câmpuri), ca atunci când e ales din listă
  const place = async (city?: string, country?: string): Promise<Place | undefined> => {
    if (!city) return undefined;
    const c = country ? await findCityByName(country, city) : undefined;
    return c ? { text: c.name, country, lat: c.lat, lng: c.lng } : { text: city, country };
  };
  const [from, to] = await Promise.all([place(f.fromCity, f.from), place(f.toCity, f.to)]);
  const p: LoadPrefill = {
    from,
    to,
    date: f.date,
    tons: f.weight ? fmtNum(f.weight) : undefined,
    vehicle: f.vehicle,
  };
  return Object.values(p).some(Boolean) ? p : undefined;
}

export const metadata: Metadata = {
  title: "Caută camion pentru marfa ta",
  description: "Completezi cererea o singură dată, iar transportatorii cu camion liber o văd și o pot accepta. Doar firme cu CUI.",
  alternates: { canonical: "/publica/marfa" },
};

export default async function CautaCamionPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const prefill = await prefillFrom(sp);
  const qs = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : []))).toString();
  return (
    <>
    <PublishPhone kind="marfa" />
    <div className="t-pc">
    <CereriShell band={<Band img="paleti" crumbs={<>Acasă / Caută camion</>} title="Caută camion pentru marfa ta" sub="Completezi cererea o singură dată. Transportatorii o văd la „Am camion liber” și o pot accepta; tu primești datele firmei care a acceptat." />}>
      {user ? (
        <PublishLoadForm who={{ company: user.company.name, verified: user.company.verified, name: user.name, phone: user.phone }} {...(await formData())} prefill={prefill} />
      ) : (
        <NeedAccountCard next={qs ? `/publica/marfa?${qs}` : "/publica/marfa"} what="publici cererea" />
      )}
    </CereriShell>
    </div>
    </>
  );
}

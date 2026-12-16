import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCompany } from "@/lib/queries";
import { getRef } from "@/lib/ref";
import { absUrl } from "@/lib/site";
import { getCurrentUser } from "@/lib/auth";
import { JsonLd } from "@/components/ui";
import { Firma } from "@/components/firma/Firma";

type Props = { params: Promise<{ slug: string }> };

async function resolve(params: Props["params"]) {
  const data = await getCompany((await params).slug);
  if (!data) notFound();
  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { company: c } = await resolve(params);
  const { kindLabel, countryName } = await getRef();
  return {
    title: `${c.name} – ${kindLabel(c.kind)} din ${c.city}`,
    description: `${c.name}, ${kindLabel(c.kind).toLowerCase()} din ${c.city}, ${countryName(c.country)}. Oferte de transport active și date despre firmă.`,
    alternates: { canonical: `/firme/${c.slug}` },
  };
}

export default async function CompanyPage({ params }: Props) {
  const [data, ref, user] = await Promise.all([resolve(params), getRef(), getCurrentUser()]);
  const c = data.company;
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: c.name,
          url: absUrl(`/firme/${c.slug}`),
          ...(c.website ? { sameAs: [c.website] } : {}),
          ...(c.vatCode ? { vatID: c.vatCode } : {}),
          address: { "@type": "PostalAddress", addressLocality: c.city, addressCountry: c.country },
        }}
      />
      <Firma data={data} nom={ref} mine={user?.company.id === c.id} />
    </>
  );
}

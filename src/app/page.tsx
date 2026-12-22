import { connection } from "next/server";
import { SITE, absUrl } from "@/lib/site";
import { HeroAlege } from "@/components/home/HeroAlege";
import { HeroCarusel } from "@/components/home/HeroCarusel";import { Sectiuni } from "@/components/home/Sectiuni";
import { HomePhone } from "@/components/phone/HomePhone";
import { JsonLd } from "@/components/ui";
import { DoarPC } from "@/components/DoarPC";

export const metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  await connection(); // conținut proaspăt la fiecare cerere
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "Organization", "@id": absUrl("/#org"), name: SITE.name, url: absUrl("/"), logo: absUrl("/icon.svg") },
            {
              "@type": "WebSite",
              "@id": absUrl("/#website"),
              name: SITE.name,
              url: absUrl("/"),
              inLanguage: "ro-RO",
              publisher: { "@id": absUrl("/#org") },
              potentialAction: {
                "@type": "SearchAction",
                target: { "@type": "EntryPoint", urlTemplate: `${absUrl("/marfuri")}?oras_din={search_term_string}` },
                "query-input": "required name=search_term_string",
              },
            },
          ],
        }}
      />

      <HomePhone />
      <DoarPC>
      <div data-scalare className="@container t-pc">
        {/* HERO: Am camion / Am marfă, primul slide din carusel */}
        <HeroCarusel>
          <HeroAlege />
        </HeroCarusel>
      </div>
      </DoarPC>
      <Sectiuni />
    </>
  );
}

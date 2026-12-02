import Link from "next/link";
import { SITE } from "@/lib/site";
import { getRef } from "@/lib/ref";
import { TruckLogo } from "@/components/brand/TruckLogo";

export async function SiteFooter() {
  const { countries, popular, countryName, routePath } = await getRef();
  const year = new Date().getFullYear();
  return (
    <footer className="bg-gradient-to-b from-[#363B43] to-[#1B1E23] text-white mt-10 md:mt-24">
      <div className="t-foot t-tel">
        <Link href="/am-camion-liber">Caută marfă</Link>
        <Link href="/am-marfa">Caută camion</Link>
        <Link href="/firme">Firme verificate</Link>
        <Link href="/ghiduri">Ghiduri</Link>
        <Link href="/transport-marfa">Toate rutele</Link>
        <details>
          <summary>Rute din România</summary>
          {popular.slice(0, 6).map((c) => (
            <Link key={c} href={routePath("RO", c)}>{countryName(c)}</Link>
          ))}
        </details>
        <details>
          <summary>Rute spre România</summary>
          {popular.slice(0, 6).map((c) => (
            <Link key={c} href={routePath(c, "RO")}>{countryName(c)}</Link>
          ))}
        </details>
        <p>© {year} {SITE.name}</p>
      </div>
      <div className="t-pc">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" aria-label={`${SITE.name}, pagina principală`} className="inline-block">
            <TruckLogo idPrefix="mff" className="h-[52px] w-auto" />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#C9CDD2]">
            {SITE.tagline} pentru România și Europa. Transportatori și expeditori verificați, care se găsesc rapid unii pe alții.
          </p>
        </div>
        <FooterCol title="Platformă">
          <FooterLink href="/marfa">Caută marfă</FooterLink>
          <FooterLink href="/camioane">Caută camion</FooterLink>
          <FooterLink href="/firme">Firme verificate</FooterLink>
          <FooterLink href="/instrumente">Instrumente</FooterLink>
          <FooterLink href="/ghiduri">Ghiduri</FooterLink>
          <FooterLink href="/preturi">Prețuri</FooterLink>
          <FooterLink href="/transport-marfa">Toate rutele</FooterLink>
        </FooterCol>
        <FooterCol title="Din România spre">
          {popular.slice(0, 6).map((c) => (
            <FooterLink key={c} href={routePath("RO", c)}>Transport marfă {countryName(c)}</FooterLink>
          ))}
        </FooterCol>
        <FooterCol title="Spre România din">
          {popular.slice(0, 6).map((c) => (
            <FooterLink key={c} href={routePath(c, "RO")}>Transport {countryName(c)} – România</FooterLink>
          ))}
        </FooterCol>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-[#9AA0A8] sm:flex-row sm:justify-between">
          <p>© {year} {SITE.name}. Toate drepturile rezervate.</p>
          <p>Acoperim {countries.length} de țări din Europa.</p>
        </div>
      </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-sm font-semibold text-white">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="text-[#C9CDD2] hover:text-white">{children}</Link>
    </li>
  );
}

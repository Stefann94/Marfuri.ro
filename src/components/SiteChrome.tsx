import Link from "next/link";
import { SITE } from "@/lib/site";
import { getRef } from "@/lib/ref";
import { Logo } from "@/components/brand/Logo";
import { DoarPC } from "@/components/DoarPC";
import { PAGINI } from "@/components/legal/Legal";

/** Soluționarea alternativă a litigiilor (ANPC); platforma europeană SOL s-a închis în iulie 2025. */
const ANPC = "https://anpc.ro/ce-este-sal/";

export async function SiteFooter() {
  const { countries, popular, countryName, routePath } = await getRef();
  const year = new Date().getFullYear();
  return (
    <footer className="bg-gradient-to-b from-[#0F2D4D] to-[#0A2038] text-white mt-10 md:mt-24">
      <div className="t-foot t-tel">
        <Link href="/marfuri">Caută marfă</Link>
        <Link href="/camioane">Caută camion</Link>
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
        <details>
          <summary>Informații legale</summary>
          {PAGINI.map((p) => (
            <Link key={p.href} href={p.href}>{p.label}</Link>
          ))}
          <a href={ANPC} target="_blank" rel="noopener noreferrer">ANPC – soluționarea litigiilor</a>
        </details>
        <p>© {year} {SITE.name}</p>
      </div>
      <DoarPC>
      <div data-scalare className="@container t-pc">
      <div className="container-page grid gap-10 py-14 @min-[640px]:grid-cols-2 @min-[1024px]:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" aria-label={`${SITE.name}, pagina principală`} className="inline-block">
            <Logo onDark className="h-[38px] w-auto" />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#C9CDD2]">
            {SITE.tagline}: oferte de marfă și camioane libere în România și Europa.
          </p>
        </div>
        <FooterCol title="Platformă">
          <FooterLink href="/marfuri">Caută marfă</FooterLink>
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
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-[#9AA0A8] @min-[640px]:flex-row @min-[640px]:justify-between">
          <p>© {year} {SITE.name}. Toate drepturile rezervate.</p>
          <nav aria-label="Informații legale" className="flex flex-wrap gap-x-5 gap-y-2">
            {PAGINI.map((p) => (
              <Link key={p.href} href={p.href} className="hover:text-white">{p.label}</Link>
            ))}
            <a href={ANPC} target="_blank" rel="noopener noreferrer" className="hover:text-white">ANPC – soluționarea litigiilor</a>
          </nav>
          <p>Acoperim {countries.length} de țări din Europa.</p>
        </div>
      </div>
      </div>
      </DoarPC>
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

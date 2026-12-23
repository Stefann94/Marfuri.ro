import type { Metadata, Viewport } from "next";
import "./globals.css";
import { fonturi } from "./fonturi";
import { SITE } from "@/lib/site";
import { SiteFooter } from "@/components/SiteChrome";
import { bannereMeniu } from "@/components/Band";
import { PozeInainte } from "@/components/PozeInainte";
import { PregatireHover } from "@/components/PregatireHover";
import { PeBucati } from "@/components/PeBucati";
import { TelefonPeLat } from "@/components/DoarPC";
import { ScrollToTop } from "@/components/ScrollToTop";
import { FereastraHost } from "@/components/fereastra/Fereastra";
import { Asistent } from "@/components/asistent/Asistent";
import { asistentPermis } from "@/lib/asistent/acces";
import { SiteHeader, type NavUser } from "@/components/nav/SiteHeader";
import { getCurrentUser, initials } from "@/lib/auth";
import { navInbox } from "@/lib/inbox";
import { peTelefon } from "@/lib/telefon";
import { siteStats } from "@/lib/queries";
import { ago } from "@/components/cereri/ui";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} – Bursă de transport marfă: curse și camioane libere`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: { type: "website", locale: "ro_RO", siteName: SITE.name },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
  robots: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [me, stats] = await Promise.all([getCurrentUser(), siteStats().catch(() => null)]);
  const inbox = me ? await navInbox(me.company.id) : null;
  const navUser: NavUser | null =
    me && inbox
      ? {
          name: me.name,
          company: me.company.name,
          initials: initials(me.company.name),
          verified: me.company.verified,
          unreadMessages: inbox.unreadMessages,
          notifications: inbox.notifications.map(({ createdAt, ...n }) => ({ ...n, when: ago(createdAt) })),
        }
      : null;
  return (
    <html lang="ro" suppressHydrationWarning data-telefon={(await peTelefon()) ? "" : undefined} className={fonturi}>
      {/* pe telefon lăsăm loc pentru bara de jos */}
      <body className="flex min-h-dvh flex-col pb-[calc(80px+env(safe-area-inset-bottom))] md:pb-0">
        {/* pagina deschisă într-o fereastră (vezi Fereastra.tsx): fără antet, subsol și bara de jos, înainte să apară */}
        <script dangerouslySetInnerHTML={{ __html: "if(window.top!==window.self)document.documentElement.setAttribute('data-fereastra','')" }} />
        <TelefonPeLat />
        <div className="contents" data-cadru>
          <a href="#continut" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:px-3 focus:py-2">
            Sari la conținut
          </a>
          <SiteHeader user={navUser} loads={stats?.loads} trucks={stats?.trucks} />
        </div>
        <ScrollToTop />
        <PeBucati />
        <PozeInainte bannere={bannereMeniu()} />
        <PregatireHover />
        <main id="continut" className="flex-1">
          {children}
        </main>
        <div className="contents" data-cadru>
          <SiteFooter />
          {/* asistentul (butonul din dreapta jos); nu apare în paginile deschise într-o fereastră */}
          {/* doar cu cheia Anthropic și, în perioada de test, doar pentru conturile din ASISTENT_CONTURI (vezi lib/asistent/acces.ts) */}
          {asistentPermis(me?.email) && <Asistent />}
        </div>
        <FereastraHost />
      </body>
    </html>
  );
}

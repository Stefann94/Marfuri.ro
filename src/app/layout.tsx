import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { SITE } from "@/lib/site";
import { SiteFooter } from "@/components/SiteChrome";
import { ScrollToTop } from "@/components/ScrollToTop";
import { FereastraHost } from "@/components/fereastra/Fereastra";
import { SiteHeader, type NavUser } from "@/components/nav/SiteHeader";
import { getCurrentUser, initials } from "@/lib/auth";
import { navInbox } from "@/lib/inbox";
import { siteStats } from "@/lib/queries";
import { ago } from "@/components/cereri/ui";

const inter = Inter({ subsets: ["latin", "latin-ext"], display: "swap", variable: "--font-inter" });
// Fontul titlurilor și al meniului: Russo One cu Ț/ț corecte (vezi src/app/fonts/MarfuriTitluri-OFL.txt)
const russo = localFont({ src: "./fonts/MarfuriTitluri.woff2", weight: "400", display: "swap", variable: "--font-russo" });
// Titlurile și cifrele din pagini, pe PC (logoul rămâne cu Russo One)
// Barlow Semi Condensed Bold cu virgula de sub Ș/ș/Ț/ț vizibilă (vezi src/app/fonts/MarfuriTitluriPC-OFL.txt)
const titlu = localFont({ src: "./fonts/MarfuriTitluriPC.woff2", weight: "700", display: "swap", variable: "--font-titlu" });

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
    <html lang="ro" suppressHydrationWarning className={`${inter.variable} ${russo.variable} ${titlu.variable}`}>
      {/* pe telefon lăsăm loc pentru bara de jos */}
      <body className="flex min-h-dvh flex-col pb-[calc(80px+env(safe-area-inset-bottom))] md:pb-0">
        {/* pagina deschisă într-o fereastră (vezi Fereastra.tsx): fără antet, subsol și bara de jos, înainte să apară */}
        <script dangerouslySetInnerHTML={{ __html: "if(window.top!==window.self)document.documentElement.setAttribute('data-fereastra','')" }} />
        <div className="contents" data-cadru>
          <a href="#continut" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:px-3 focus:py-2">
            Sari la conținut
          </a>
          <SiteHeader user={navUser} loads={stats?.loads} trucks={stats?.trucks} />
        </div>
        <ScrollToTop />
        <main id="continut" className="flex-1">
          {children}
        </main>
        <div className="contents" data-cadru>
          <SiteFooter />
        </div>
        <FereastraHost />
      </body>
    </html>
  );
}

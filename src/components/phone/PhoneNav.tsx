"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { SITE } from "@/lib/site";
import { AuthLink, useAuthHref } from "@/components/nav/AuthLink";
import { MenuButton, type PhoneUser } from "./PhoneMenu";
import { Sheet } from "./Sheet";
import { TIc, TOption, type TIcon } from "./ui";

/* Pe paginile de publicare, rândul „Înapoi / Pasul” și bara de jos le pune chiar formularul. */
const WIZARD = ["/publica/camion", "/publica/marfa"];
/* Pagini „din interior”: sub bara cu logoul apare un rând cu Înapoi. */
const INNER: [RegExp, string][] = [
  [/^\/marfuri\/\d+$/, "Marfă"],
  [/^\/camioane\/\d+$/, "Camion liber"],
  [/^\/firme\/.+/, "Firmă"],
  [/^\/meniu$/, "Meniu"],
  [/^\/cont\/mesaje$/, "Mesaje"],
  [/^\/cont\/notificari(\/\d+)?$/, "Notificări"],
  [/^\/cont\/notificari\/setari$/, "Setări notificări"],
  [/^\/cont\/(?!mesaje\/\d+$).+/, "Cont"],
];

/** `logo` vine gata desenat de la server, ca SVG-ul logoului să nu intre în JavaScript. */
export function PhoneHeader({ user, loads, trucks, logo }: { user: PhoneUser | null; loads?: number; trucks?: number; logo: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const inner = INNER.find(([re]) => re.test(path));
  return (
    <>
    {/* pe formulare și pe paginile din interior, banda cu telefonul lipsește, ca să rămână loc pentru conținut */}
    {!inner && !WIZARD.includes(path) && !/^\/cont\/mesaje\/\d+$/.test(path) && (
    <div className="t-trust t-tel">
      {SITE.phone ? (
        <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="flex h-full items-center gap-2 font-bold text-white">
          <TIc n="phone" size={18} w={2.2} />
          Sună-ne: {SITE.phone}
        </a>
      ) : (
        <>
          <TIc n="shield" size={18} w={2.2} />
          Verificare la ANAF
        </>
      )}
    </div>
    )}
    <header className="t-top t-tel">
      <Link href="/" aria-label="Mărfuri.ro, pagina principală">
        {logo}
      </Link>
      <div className="t-top-r">
        {user ? (
          <>
            <Link href="/cont/mesaje" className="t-top-ic" aria-label={`Mesaje${user.messages ? `, ${user.messages} necitite` : ""}`}>
              <TIc n="chat" size={22} w={2} />
              {user.messages > 0 && <span className="t-top-b">{user.messages}</span>}
            </Link>
            <Link href="/cont/notificari" className="t-top-ic" aria-label={`Notificări${user.notifications ? `, ${user.notifications} noi` : ""}`}>
              <TIc n="bell" size={22} w={2} />
              {user.notifications > 0 && <span className="t-top-b">{user.notifications}</span>}
            </Link>
          </>
        ) : (
          <AuthLink to="autentificare" className="t-top-in">
            <TIc n="user" size={18} w={2.2} />
            Intră
          </AuthLink>
        )}
        <MenuButton user={user} loads={loads} trucks={trucks} />
      </div>
    </header>
    {inner && (
      <div className="t-sub t-tel">
        <button type="button" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}>
          <TIc n="back" size={20} w={2.5} />
          Înapoi
        </button>
        <span>{inner[1]}</span>
      </div>
    )}
    </>
  );
}

/** Bara de jos: Acasă, Marfă, Publică, Camioane, Cont. */
export function PhoneTabs({ loggedIn, unread }: { loggedIn: boolean; unread: number }) {
  const path = usePathname();
  const login = useAuthHref("autentificare");
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  // paginile cu un buton propriu jos (publicare, ofertă) nu au bara
  // conversația are câmpul de scris jos, ca o aplicație de mesaje
  if (WIZARD.includes(path) || /^\/(marfuri|camioane)\/\d+$/.test(path) || /^\/cont\/mesaje\/\d+$/.test(path)) return null;
  const tab = (href: string, icon: TIcon, label: string, on: boolean, badge = 0) => (
    <Link href={href} className="t-tab" aria-current={on ? "page" : undefined}>
      <TIc n={icon} size={22} />
      {label}
      {badge > 0 && <span className="t-dot">{badge}</span>}
    </Link>
  );
  return (
    <>
      <nav className="t-tabs t-tel" aria-label="Navigare principală">
        {tab("/", "home", "Acasă", path === "/")}
        {tab("/marfuri", "box", "Marfă", path === "/marfuri")}
        <button type="button" className="t-tab t-tab-pub" onClick={() => setOpen(true)}>
          <TIc n="plus" size={22} w={2.6} />
          Publică
        </button>
        {tab("/camioane", "truck", "Camioane", path === "/camioane")}
        {tab(loggedIn ? "/cont" : login, "user", "Cont", path === "/cont" || path.startsWith("/cont/"), unread)}
      </nav>
      <Sheet open={open} title="Ce publici?" onClose={() => setOpen(false)}>
        <TOption href="/publica/camion" icon="truck" title="Un camion liber" text="Firmele cu marfă te sună" onClick={() => setOpen(false)} />
        <TOption href="/publica/marfa" icon="box" title="O marfă" text="Transportatorii te sună" dark onClick={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

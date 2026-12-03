"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { SITE } from "@/lib/site";
import { Sheet } from "./Sheet";
import { TIc, TOption, type TIcon } from "./ui";

/* Pe paginile de publicare bara de sus și cea de jos le pune chiar formularul (Înapoi, pasul, Mai departe). */
const WIZARD = ["/cauta-marfa", "/cauta-camion"];
/* Pagini „din interior”: sus apare Înapoi în locul logo-ului. */
const INNER: [RegExp, string][] = [
  [/^\/marfa\/\d+$/, "Marfă"],
  [/^\/camioane\/\d+$/, "Camion liber"],
  [/^\/firme\/.+/, "Firmă"],
  [/^\/meniu$/, "Meniu"],
  [/^\/cont\/.+/, "Cont"],
];

export function PhoneHeader({ unread }: { unread: number }) {
  const path = usePathname();
  const router = useRouter();
  if (WIZARD.includes(path)) return null;
  const inner = INNER.find(([re]) => re.test(path));
  if (inner)
    return (
      <header className="t-sub t-tel">
        <button type="button" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}>
          <TIc n="back" size={28} w={2.5} />
          Înapoi
        </button>
        <span>{inner[1]}</span>
      </header>
    );
  return (
    <>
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
    <header className="t-top t-tel">
      <Link href="/" aria-label="Mărfuri.ro, pagina principală">
        <Logo className="t-logo" />
      </Link>
      <Link href="/meniu" className="t-top-menu">
        <TIc n="menu" size={26} w={2.6} />
        Meniu
        {unread > 0 && <span className="t-dot" aria-label={`${unread} noi`}>{unread}</span>}
      </Link>
    </header>
    </>
  );
}

/** Bara de jos: Acasă, Marfă, Publică, Camioane, Cont. */
export function PhoneTabs({ loggedIn, unread }: { loggedIn: boolean; unread: number }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  // paginile cu un buton propriu jos (publicare, ofertă) nu au bara
  if (WIZARD.includes(path) || /^\/(marfa|camioane)\/\d+$/.test(path)) return null;
  const tab = (href: string, icon: TIcon, label: string, on: boolean, badge = 0) => (
    <Link href={href} className="t-tab" aria-current={on ? "page" : undefined}>
      <TIc n={icon} size={28} />
      {label}
      {badge > 0 && <span className="t-dot">{badge}</span>}
    </Link>
  );
  return (
    <>
      <nav className="t-tabs t-tel" aria-label="Navigare principală">
        {tab("/", "home", "Acasă", path === "/")}
        {tab("/am-camion-liber", "box", "Marfă", path === "/am-camion-liber" || path === "/marfa")}
        <button type="button" className="t-tab t-tab-pub" onClick={() => setOpen(true)}>
          <TIc n="plus" size={28} w={2.6} />
          Publică
        </button>
        {tab("/am-marfa", "truck", "Camioane", path === "/am-marfa" || path === "/camioane")}
        {tab(loggedIn ? "/cont" : "/cont/autentificare", "user", "Cont", path === "/cont" || path.startsWith("/cont/"), unread)}
      </nav>
      <Sheet open={open} title="Ce publici?" onClose={() => setOpen(false)}>
        <TOption href="/cauta-marfa" icon="truck" title="Un camion liber" text="Firmele cu marfă te sună" onClick={() => setOpen(false)} />
        <TOption href="/cauta-camion" icon="box" title="O marfă" text="Transportatorii te sună" dark onClick={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { fmtInt } from "@/lib/format";
import { SITE } from "@/lib/site";
import { TIc, type TIcon } from "./ui";

export type PhoneUser = { company: string; initials: string; verified: boolean; messages: number; notifications: number };

const ACCOUNT: [string, TIcon, string][] = [
  ["/cont/zona", "pin", "Zona și rutele mele"],
  ["/cont/firma", "building", "Firma mea"],
  ["/cont/flota", "truck", "Flota mea"],
  ["/cont/evaluari", "star", "Evaluări și incidente"],
  ["/cont/echipa", "users", "Echipa"],
  ["/cont/abonament", "card", "Abonament și facturi"],
  ["/cont/setari", "gear", "Setări"],
];
const TOOLS: [string, string][] = [
  ["/instrumente/calculator-cursa", "Calculator de cursă"],
  ["/instrumente/preturi-rute", "Prețuri medii pe rute"],
  ["/instrumente/restrictii", "Restricții de circulație"],
  ["/instrumente/motorina-curs", "Motorină și curs BNR"],
  ["/instrumente/formulare", "Formulare"],
  ["/instrumente/calculator-ldm", "Calculator LDM și paleți"],
];

const badge = (n: number) => (n > 0 ? <span className="t-m-b">{n}</span> : null);

function Row({ href, icon, children, end, sub }: { href: string; icon: TIcon; children: ReactNode; end?: ReactNode; sub?: string }) {
  return (
    <Link href={href} className="t-m-row">
      <TIc n={icon} size={20} w={2} />
      <span className="t-m-l">
        {children}
        {sub && <small>{sub}</small>}
      </span>
      <span className="t-m-e">{end ?? <TIc n="chev" size={16} w={2.4} />}</span>
    </Link>
  );
}

/** Conținutul meniului de pe telefon (în panoul din dreapta și în pagina /meniu). Fără hooks: merge și pe server. */
export function MenuContent({ user, loads, trucks }: { user: PhoneUser | null; loads?: number; trucks?: number }) {
  return (
    <>
      {user ? (
        <Link href="/cont" className="t-m-prof">
          <span className="t-m-av">{user.initials}</span>
          <span className="t-m-pt">
            <b>{user.company}</b>
            {user.verified ? (
              <small className="t-m-ok">
                <TIc n="check" size={13} w={3} />
                Verificată ANAF
              </small>
            ) : (
              <small>Neverificată încă</small>
            )}
          </span>
          <TIc n="chev" size={18} w={2.4} />
        </Link>
      ) : (
        <div className="t-m-guest">
          <b>Intră în cont</b>
          <span>Vezi telefoanele firmelor și publici oferte.</span>
          <div className="t-m-two">
            <Link href="/cont/autentificare" className="t-m-btn t-m-red">
              Intră în cont
            </Link>
            <Link href="/cont/inregistrare" className="t-m-btn">
              Fă cont nou
            </Link>
          </div>
        </div>
      )}
      <div className="t-m-two">
        <Link href="/publica/marfa" className="t-m-btn t-m-red">
          <TIc n="box" size={18} w={2.2} />
          Publică marfa
        </Link>
        <Link href="/publica/camion" className="t-m-btn">
          <TIc n="truck" size={18} w={2.2} />
          Anunță camionul
        </Link>
      </div>

      <div className="t-m-sec">
        <h3>Caută</h3>
        <Row href="/marfuri" icon="box" end={loads != null ? <em>{fmtInt(loads)}</em> : undefined}>
          Mărfuri
        </Row>
        <Row href="/camioane" icon="truck" end={trucks != null ? <em>{fmtInt(trucks)}</em> : undefined}>
          Camioane libere
        </Row>
        <Row href="/firme" icon="shield">
          Firme verificate
        </Row>
      </div>

      {user && (
        <div className="t-m-sec">
          <h3>Contul meu</h3>
          <Row href="/cont" icon="grid">
            Panoul meu
          </Row>
          <Row href="/cont/mesaje" icon="chat" end={badge(user.messages) ?? undefined}>
            Mesaje
          </Row>
          <Row href="/cont/alerte" icon="bell" end={badge(user.notifications) ?? undefined}>
            Notificări
          </Row>
          {ACCOUNT.map(([href, icon, label]) => (
            <Row key={href} href={href} icon={icon}>
              {label}
            </Row>
          ))}
        </div>
      )}

      <div className="t-m-sec">
        <h3>Unelte</h3>
        <details className="t-m-det">
          <summary className="t-m-row">
            <TIc n="calc" size={20} w={2} />
            <span className="t-m-l">Instrumente</span>
            <span className="t-m-e">
              <TIc n="down" size={16} w={2.4} />
            </span>
          </summary>
          {TOOLS.map(([href, label]) => (
            <Link key={href} href={href} className="t-m-sub">
              {label}
            </Link>
          ))}
        </details>
        <Row href="/ghiduri" icon="book">
          Ghiduri
        </Row>
        <Row href="/preturi" icon="tag" sub="Abonamente, în lei">
          Prețuri
        </Row>
      </div>

      {SITE.phone && (
        <div className="t-m-sec">
          <h3>Ajutor</h3>
          <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="t-m-call">
            <span className="t-m-ci">
              <TIc n="phone" size={19} w={2.2} />
            </span>
            <span>
              <small>Ajutor la telefon</small>
              <b>{SITE.phone}</b>
            </span>
          </a>
        </div>
      )}

      {user && (
        <form action="/cont/iesire" method="post">
          <button type="submit" className="t-m-out">
            <TIc n="out" size={18} w={2.2} />
            Ieși din cont
          </button>
        </form>
      )}
    </>
  );
}

/** Butonul „Meniu” din antet și panoul care vine din dreapta. Fără JavaScript, butonul duce la pagina /meniu. */
export function MenuButton({ user, loads, trucks }: { user: PhoneUser | null; loads?: number; trucks?: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);
  return (
    <>
      <Link
        href="/meniu"
        className="t-mbtn"
        aria-haspopup="dialog"
        onClick={(e) => {
          e.preventDefault();
          setOpen(true);
        }}
      >
        <TIc n="menu" size={19} w={2.4} />
        Meniu
      </Link>
      {open && (
        <dialog
          ref={ref}
          className="t-drawer t-tel"
          aria-label="Meniu"
          onClose={() => setOpen(false)}
          onClick={(e) => {
            const d = ref.current;
            // apăsat pe fundalul întunecat (în stânga panoului): închide
            if (d && e.target === d && e.clientX < d.getBoundingClientRect().left) setOpen(false);
            // apăsat pe un link din meniu: închide (pagina nouă se încarcă dedesubt)
            else if ((e.target as HTMLElement).closest("a[href]")) setOpen(false);
          }}
        >
          <div className="t-drawer-h">
            <b>Meniu</b>
            <button type="button" className="t-mbtn" onClick={() => setOpen(false)}>
              <TIc n="x" size={18} w={2.4} />
              Închide
            </button>
          </div>
          <div className="t-drawer-in">
            <MenuContent user={user} loads={loads} trucks={trucks} />
          </div>
        </dialog>
      )}
    </>
  );
}

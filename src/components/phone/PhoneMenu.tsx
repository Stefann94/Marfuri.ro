"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { fmtInt } from "@/lib/format";
import { SITE } from "@/lib/site";
import { AuthLink } from "@/components/nav/AuthLink";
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
  ["/instrumente", "Toate instrumentele"],
  ["/instrumente#ldm", "Calculator LDM și paleți"],
  ["/instrumente#cursa", "Calculator de cursă"],
  ["/instrumente#preturi", "Prețuri medii pe rute"],
  ["/instrumente#restrictii", "Restricții de circulație"],
  ["/instrumente#curs", "Motorină și curs BNR"],
  ["/instrumente#vama", "Cozi la vamă"],
  ["/instrumente#formulare", "Formulare"],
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
            <AuthLink to="autentificare" className="t-m-btn t-m-red">
              Intră în cont
            </AuthLink>
            <AuthLink to="inregistrare" className="t-m-btn">
              Fă cont nou
            </AuthLink>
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
          <Row href="/cont/notificari" icon="bell" end={badge(user.notifications) ?? undefined}>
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

type Drag = { x: number; y: number; dx: number; on: boolean | null; lx: number; lt: number; v: number };

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Butonul „Meniu” din antet și panoul care alunecă din dreapta. Se închide cu „Închide”, pe fundal, cu Esc
 *  sau trăgându-l cu degetul spre dreapta. Fără JavaScript, butonul duce la pagina /meniu. */
export function MenuButton({ user, loads, trucks }: { user: PhoneUser | null; loads?: number; trucks?: number }) {
  const [mounted, setMounted] = useState(false); // fereastra e în pagină
  const [shown, setShown] = useState(false); // panoul e tras pe ecran (pornește tranziția)
  const ref = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const drag = useRef<Drag | null>(null);
  const dragged = useRef(false);
  const path = usePathname();

  const finish = useCallback(() => {
    window.clearTimeout(timer.current);
    if (ref.current?.open) ref.current.close();
    document.documentElement.style.overflow = "";
    setMounted(false);
  }, []);
  /** pornește alunecarea spre dreapta; fereastra se închide după ce panoul a ieșit din ecran */
  const hide = useCallback(() => {
    setShown(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(finish, reducedMotion() ? 0 : 320);
  }, [finish]);

  // deschis: fereastra apare cu panoul în afara ecranului, iar din cadrul următor alunecă înăuntru
  useEffect(() => {
    if (!mounted) return;
    const d = ref.current;
    if (d && !d.open) {
      d.showModal();
      d.scrollLeft = 0; // browserele fără overflow: clip derulează spre butonul care primește focusul
    }
    document.documentElement.style.overflow = "hidden";
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => setShown(true));
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [mounted]);
  // pagină nouă (link din meniu, butonul Înapoi): închide
  useEffect(() => {
    if (ref.current?.open) hide();
  }, [path, hide]);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      document.documentElement.style.overflow = "";
    },
    [],
  );

  /* tras cu degetul spre dreapta: panoul urmează degetul; dacă a ieșit peste o treime sau a fost aruncat repede, se închide.
     Ascultători nativi, ca tragerea în lateral să poată opri derularea în sus și în jos. */
  useEffect(() => {
    const p = panel.current;
    if (!mounted || !p) return;
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 1 || !ref.current?.classList.contains("is-in")) return;
      const t = e.touches[0];
      drag.current = { x: t.clientX, y: t.clientY, dx: 0, on: null, lx: t.clientX, lt: e.timeStamp, v: 0 };
    };
    const move = (e: TouchEvent) => {
      const g = drag.current;
      if (!g) return;
      const t = e.touches[0];
      const dx = t.clientX - g.x;
      const dy = t.clientY - g.y;
      if (g.on === null) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        g.on = dx > 0 && Math.abs(dx) > Math.abs(dy) * 1.2;
        if (!g.on) {
          drag.current = null;
          return;
        }
        ref.current?.setAttribute("data-drag", "");
      }
      if (e.cancelable) e.preventDefault();
      const dt = e.timeStamp - g.lt;
      if (dt > 0) g.v = (t.clientX - g.lx) / dt;
      g.lx = t.clientX;
      g.lt = e.timeStamp;
      g.dx = Math.max(0, dx);
      p.style.transform = `translateX(${g.dx}px)`;
      if (dim.current) dim.current.style.opacity = String(Math.max(0, 1 - g.dx / p.offsetWidth));
    };
    const end = (e: TouchEvent) => {
      const g = drag.current;
      drag.current = null;
      if (!g?.on) return;
      ref.current?.removeAttribute("data-drag");
      p.style.transform = "";
      if (dim.current) dim.current.style.opacity = "";
      dragged.current = true;
      window.setTimeout(() => (dragged.current = false), 0);
      // altfel panoul revine singur la loc, cu tranziția din CSS
      if (e.type === "touchend" && (g.dx > p.offsetWidth / 3 || g.v > 0.45)) hide();
    };
    p.addEventListener("touchstart", start, { passive: true });
    p.addEventListener("touchmove", move, { passive: false });
    p.addEventListener("touchend", end);
    p.addEventListener("touchcancel", end);
    return () => {
      p.removeEventListener("touchstart", start);
      p.removeEventListener("touchmove", move);
      p.removeEventListener("touchend", end);
      p.removeEventListener("touchcancel", end);
    };
  }, [mounted, hide]);

  return (
    <>
      <Link
        href="/meniu"
        className="t-mbtn"
        aria-haspopup="dialog"
        onClick={(e) => {
          e.preventDefault();
          window.clearTimeout(timer.current);
          if (mounted) setShown(true);
          else setMounted(true);
        }}
      >
        <TIc n="menu" size={19} w={2.4} />
        Meniu
      </Link>
      {mounted && (
        <dialog
          ref={ref}
          className={`t-drawer t-tel${shown ? " is-in" : ""}`}
          aria-label="Meniu"
          onCancel={(e) => {
            e.preventDefault(); // Esc: închide tot cu alunecare
            hide();
          }}
          onClose={finish}
          onClickCapture={(e) => {
            if (!dragged.current) return;
            e.preventDefault();
            e.stopPropagation();
          }}
          onClick={(e) => {
            // apăsat pe un link din meniu: panoul iese, pagina nouă se încarcă dedesubt
            if ((e.target as HTMLElement).closest("a[href]")) hide();
          }}
        >
          <div ref={dim} className="t-drawer-dim" onClick={hide} aria-hidden />
          <div ref={panel} className="t-drawer-p">
            <div className="t-drawer-h">
              <b>Meniu</b>
              <button type="button" className="t-mbtn" onClick={hide}>
                <TIc n="x" size={18} w={2.4} />
                Închide
              </button>
            </div>
            <div className="t-drawer-in">
              <MenuContent user={user} loads={loads} trucks={trucks} />
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import s from "./Fereastra.module.css";

/*
 * „Fereastra”: deschide o pagină a site-ului peste pagina pe care ești, fără s-o părăsești.
 * Pagina se încarcă întreagă (într-un iframe), așa că merge orice: liste, filtre, butoane, formulare,
 * și se așază singură după mărimea ferestrei (telefon sau PC). În fereastră nu apar antetul și subsolul site-ului.
 *
 * Folosire: <LinkFereastra href="/marfuri?din=RO&spre=DE">Vezi mărfurile</LinkFereastra>
 * sau, din cod: deschideFereastra("/marfuri/2290").
 * Ctrl/⌘-clic, clicul cu rotița și fără JavaScript rămân link-uri obișnuite.
 * Înapoi (din browser sau de pe telefon) merge înapoi în fereastră, iar de la prima pagină o închide.
 */

const EV = "mf-fereastra";
type Open = { href: string; label?: string };
type FrameWin = Window & { __mfFereastra?: boolean };

/** Pagina curentă e deschisă într-o fereastră? */
export const inFereastra = () => typeof window !== "undefined" && window.top !== window.self;

export function deschideFereastra(href: string, label?: string) {
  window.dispatchEvent(new CustomEvent<Open>(EV, { detail: { href, label } }));
}

const local = (href: string) => href.startsWith("/") && !href.startsWith("//");

/* Fereastra e doar pentru detalii (anunțuri, firme). Contul (mesaje, panou…) și publicarea nu se deschid în ea:
   dacă din fereastră ajungi acolo (ex. „Scrie firmei” → Mesaje), fereastra se închide și pagina se deschide normal. */
const PE_PAGINA = /^\/(cont|publica)(\/|$)/;

export function LinkFereastra({ href, label, className, children }: { href: string; label?: string; className?: string; children: ReactNode }) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    // în fereastră nu deschidem altă fereastră: mergem pe pagină, tot în ea
    if (!local(href) || inFereastra() || PE_PAGINA.test(href)) return;
    e.preventDefault();
    deschideFereastra(href, label);
  };
  return (
    <Link href={href} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}

const cleanTitle = (t: string) => t.replace(/\s*\|\s*[^|]+$/, "").trim();

const Ic = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

/** Fereastra propriu-zisă. Stă o singură dată în pagină (în layout). */
export function FereastraHost() {
  const router = useRouter();
  const dlg = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [depth, setDepth] = useState(0);
  const [loading, setLoading] = useState(true);
  const depthRef = useRef(0);
  const loads = useRef(0);
  const pushed = useRef(false);
  const goTo = useRef<string | null>(null);
  const leaving = useRef(false);

  // închiderea de tot: după ce istoria a revenit la pagina de sub fereastră
  const finish = useCallback(() => {
    pushed.current = false;
    dlg.current?.close();
    document.documentElement.style.removeProperty("overflow");
    setOpen(null);
    const next = goTo.current;
    goTo.current = null;
    // după ce routerul a terminat cu „înapoi”-ul din istorie, altfel ne-ar readuce pe pagina de sub fereastră
    if (next) setTimeout(() => router.push(next), 60);
    else router.refresh(); // ce ai făcut în fereastră (citit, acceptat) se vede și dedesubt
  }, [router]);

  // „×”, Esc, clic pe fundal: scoatem din istorie paginile din fereastră și intrarea ei
  const close = useCallback(() => {
    if (pushed.current) history.go(-(depthRef.current + 1));
    else finish();
  }, [finish]);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const d = (e as CustomEvent<Open>).detail;
      if (inFereastra() || !local(d.href)) return;
      depthRef.current = 0;
      loads.current = 0;
      leaving.current = false;
      setDepth(0);
      setTitle(d.label ?? "");
      setUrl(d.href);
      setLoading(true);
      setOpen(d);
    };
    // Înapoi din browser cu fereastra la prima pagină: istoria a ieșit din fereastră, o închidem
    const onPop = () => {
      if (pushed.current && !history.state?.mfFereastra) finish();
    };
    window.addEventListener(EV, onOpen);
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener(EV, onOpen);
      window.removeEventListener("popstate", onPop);
    };
  }, [finish]);

  useEffect(() => {
    const d = dlg.current;
    if (!open || !d) return;
    if (!d.open) d.showModal();
    document.documentElement.style.overflow = "hidden";
    if (!pushed.current) {
      history.pushState({ ...history.state, mfFereastra: true }, "");
      pushed.current = true;
    }
    // adresa, titlul și cât de adânc ai mers în fereastră (pentru „Înapoi”)
    const t = setInterval(() => {
      try {
        const w = frame.current?.contentWindow;
        if (!w) return;
        const u = w.location.pathname + w.location.search;
        setUrl((x) => (x === u ? x : u));
        const tt = cleanTitle(w.document.title);
        if (tt) setTitle((x) => (x === tt ? x : tt));
        const n = Number(w.history.state?.mfIdx ?? 0);
        depthRef.current = n;
        // întâi adâncimea la zi (ca închiderea să scoată toate paginile din istorie), apoi ieșirea
        if (PE_PAGINA.test(w.location.pathname) && w.history.state?.mfIdx != null) {
          if (!leaving.current) {
            leaving.current = true;
            goTo.current = u;
            close();
          }
          return;
        }
        setDepth((x) => (x === n ? x : n));
      } catch {
        // o pagină din afara site-ului: n-o putem citi
      }
    }, 200);
    return () => clearInterval(t);
  }, [open, close]);

  // la fiecare încărcare din fereastră: numărăm paginile, ca „Înapoi” și „×” să știe câte sunt
  const onLoad = () => {
    setLoading(false);
    try {
      const w = frame.current?.contentWindow as FrameWin | null;
      if (!w) return;
      const h = w.history;
      const rep = h.replaceState.bind(h);
      if (h.state?.mfIdx == null) rep({ ...h.state, mfIdx: loads.current ? depthRef.current + 1 : 0 }, "");
      loads.current++;
      if (!w.__mfFereastra) {
        const push = h.pushState.bind(h);
        h.pushState = (st, u, href) => push({ ...st, mfIdx: Number(h.state?.mfIdx ?? 0) + 1 }, u, href);
        h.replaceState = (st, u, href) => rep({ ...st, mfIdx: Number(h.state?.mfIdx ?? 0) }, u, href);
        w.__mfFereastra = true;
      }
    } catch {}
  };

  const full = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    goTo.current = url;
    close();
  };

  return (
    <dialog
      ref={dlg}
      className={s.win}
      aria-label={title || "Fereastră"}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => e.target === dlg.current && close()}
    >
      {open && (
        <>
          <div className={s.bar}>
            {depth > 0 ? (
              <button type="button" className={s.back} onClick={() => frame.current?.contentWindow?.history.back()}>
                <Ic d="M19 12H5M11 6l-6 6 6 6" />
                <span>Înapoi</span>
              </button>
            ) : (
              <span className={s.dot} aria-hidden />
            )}
            <b className={s.title}>{title}</b>
            <a href={url} className={s.full} onClick={full} title="Deschide ca pagină întreagă">
              <Ic d="M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
              <span>Pagina întreagă</span>
            </a>
            <button type="button" className={s.x} onClick={close} aria-label="Închide">
              <Ic d="M6 6l12 12M18 6 6 18" />
            </button>
          </div>
          <div className={s.body}>
            {loading && <span className={s.load} aria-hidden />}
            <iframe ref={frame} src={open.href} title={title || "Pagina deschisă"} onLoad={onLoad} />
          </div>
        </>
      )}
    </dialog>
  );
}

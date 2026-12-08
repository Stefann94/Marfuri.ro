"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { WinClose, winPanel } from "@/components/cereri/Win";

type Pos = { left: number; top: number; width: number; above: boolean; maxH: number };

const GAP = 8; // distanța dintre câmp și fereastră
const EDGE = 8; // marginea minimă față de ecran

/**
 * Fereastra care se deschide sub un câmp din căutarea hero-ului (varianta A: foaie albă cu antet grafit).
 * - săgeata pornește din mijlocul câmpului apăsat;
 * - fereastra se aliniază la câmp, dar nu iese din chenar și nici din ecran;
 * - pe ecrane înguste ia toată lățimea chenarului;
 * - dacă nu are loc dedesubt, se deschide deasupra (săgeata în jos); conținutul lung derulează în interior.
 */
export function HeroPopover({
  anchor,
  card,
  width,
  title,
  onClose,
  children,
  id,
}: {
  anchor: RefObject<HTMLElement | null>;
  card: RefObject<HTMLElement | null>;
  width: number;
  title: string;
  onClose: () => void;
  children: ReactNode;
  id?: string;
}) {
  const head = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<Pos | null>(null);
  const scrolled = useRef(false);

  const place = useCallback(() => {
    const a = anchor.current;
    const c = card.current;
    if (!a || !c || !head.current || !body.current) return;
    const ar = a.getBoundingClientRect();
    const cr = c.getBoundingClientRect();
    const vv = window.visualViewport;
    const vw = document.documentElement.clientWidth;
    const vh = vv?.height ?? window.innerHeight;

    const w = Math.min(cr.width < 560 ? cr.width : Math.min(width, cr.width), vw - 2 * EDGE);
    let left = Math.min(Math.max(ar.left - 4, cr.left), cr.right - w);
    left = Math.max(EDGE, Math.min(left, vw - w - EDGE));

    const natural = head.current.offsetHeight + body.current.scrollHeight + 3; // + linia roșie de sus
    const headerBottom = Math.max(0, document.querySelector("header")?.getBoundingClientRect().bottom ?? 0);
    const tabBar = vw < 768 ? 76 : 0; // bara de jos de pe telefon
    const spaceBelow = vh - tabBar - ar.bottom - GAP - EDGE;
    const spaceAbove = ar.top - headerBottom - GAP - EDGE;
    // La deschidere, dacă fereastra nu încape dedesubt, derulăm pagina (cât se poate) ca să încapă sub câmp.
    if (!scrolled.current) {
      scrolled.current = true;
      const need = Math.min(natural - spaceBelow, ar.top - headerBottom - EDGE);
      const room = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
      const by = Math.min(need, room);
      if (by > 0) {
        window.scrollBy({ top: by, behavior: "instant" });
        return; // evenimentul de derulare repoziționează fereastra
      }
    }
    const above = natural > spaceBelow && spaceAbove > spaceBelow;
    const maxH = Math.max(200, above ? spaceAbove : spaceBelow);
    const h = Math.min(natural, maxH);
    setPos({ left, top: above ? ar.top - GAP - h : ar.bottom + GAP, width: w, above, maxH });
  }, [anchor, card, width]);

  useLayoutEffect(place, [place]);

  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(place);
    };
    window.addEventListener("scroll", on, { passive: true, capture: true });
    window.addEventListener("resize", on);
    window.visualViewport?.addEventListener("resize", on);
    const ro = new ResizeObserver(on);
    if (inner.current) ro.observe(inner.current);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on, { capture: true });
      window.removeEventListener("resize", on);
      window.visualViewport?.removeEventListener("resize", on);
      ro.disconnect();
    };
  }, [place]);

  return (
    <div
      id={id}
      role="dialog"
      aria-label={title}
      className="fixed z-30"
      style={pos ? { left: pos.left, top: pos.top, width: pos.width } : { left: 0, top: 0, width, visibility: "hidden" }}
    >
      <div className={`relative flex flex-col ${winPanel}`} style={{ maxHeight: pos?.maxH }}>
        <div ref={head} className="flex min-h-[50px] shrink-0 items-center gap-2.5 pr-2 pl-5">
          <span className="min-w-0 truncate font-[family-name:var(--font-titlu)] text-[20px] leading-[1.4] font-bold text-ink">{title}</span>
          <span className="ml-auto">
            <WinClose onClose={onClose} />
          </span>
        </div>
        <div ref={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div ref={inner}>{children}</div>
        </div>
      </div>
    </div>
  );
}

/** Rândul unei liste: gri la hover sau la tastatură, roz deschis și bifă roșie când e ales. */
export function PickRow({
  selected,
  active,
  onPick,
  onHover,
  children,
  h = 46,
  id,
}: {
  selected?: boolean;
  active?: boolean;
  onPick: () => void;
  onHover?: () => void;
  children: ReactNode;
  h?: number;
  id?: string;
}) {
  return (
    <button
      type="button"
      id={id}
      role="option"
      aria-selected={!!selected}
      onClick={onPick}
      onMouseEnter={onHover}
      className={`relative flex w-full cursor-pointer items-center gap-3 px-5 text-left text-ink transition-colors ${selected ? "bg-[#FBECEB]" : active ? "bg-[#F4F4F5]" : "hover:bg-[#F4F4F5]"}`}
      style={{ minHeight: h }}
    >
      {children}
      {selected && (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#C8201A" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      )}
    </button>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="px-5 pt-2.5 pb-1.5 text-[11.5px] leading-none font-bold tracking-[0.08em] text-[#6B717B] uppercase">{children}</div>;
}

export function CountryBadge({ code }: { code: string }) {
  return (
    <span className="flex h-[22px] min-w-[30px] shrink-0 items-center justify-center rounded px-[5px] bg-[#F4F4F5] text-[11px] font-bold tracking-[0.04em] text-[#4A505A]">
      {code}
    </span>
  );
}

/** Buton mic (scurtături: Azi, Mâine, țări); cel ales e roșu deschis. */
export function Chip({ on, onClick, children }: { on?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`inline-flex cursor-pointer items-center gap-[7px] rounded-[6px] border-[1.5px] px-3 py-1.5 text-[13px] whitespace-nowrap transition-colors ${
        on ? "border-brand-600 bg-[#FBECEB] font-extrabold text-brand-700" : "border-[#D4D4D8] bg-white font-bold text-ink hover:border-ink"
      }`}
    >
      {children}
    </button>
  );
}

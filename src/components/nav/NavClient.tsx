"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Meniul „Pistă înclinată” (varianta F): butoanele stau pe o pistă grafit înclinată ca diagonala;
 * fiecare buton are în spate un segment înclinat care se aprinde roșu când ești pe pagina lui.
 */
export const navTrack =
  "absolute inset-0 -skew-x-[14deg] rounded-[6px] bg-gradient-to-b from-[#363B43] to-[#1B1E23] shadow-[inset_0_1px_0_rgb(255_255_255/0.12)]";
export const skewBg = "absolute inset-0 -skew-x-[14deg] rounded-[4px] transition-colors";
export const skewActive = "bg-gradient-to-b from-[#DC2A21] to-[#B8190F] shadow-[0_0_14px_rgb(200_32_26/0.55)]";

/** Link din meniul principal: titlu cu fontul din logo, cifra live dedesubt; segment roșu când ești pe pagina lui. */
export function NavLink({ href, children, sub }: { href: string; children: ReactNode; sub?: ReactNode }) {
  const path = usePathname();
  const active = path === href || path.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className="group relative flex flex-col justify-center px-3.5 py-[7px] wide:px-3 xwide:px-3.5">
      <span aria-hidden className={`${skewBg} ${active ? skewActive : "group-hover:bg-white/10"}`} />
      <span className={`relative flex items-center gap-1.5 font-logo text-[13px] wide:text-[14px] xwide:text-[15px] tracking-[0.03em] uppercase ${active ? "text-white" : "text-[#E6E9EC]"}`}>
        {children}
      </span>
      {sub && <span className={`relative mt-0.5 text-[11px] wide:text-xs font-semibold whitespace-nowrap ${active ? "text-white/85" : "text-[#9AA0A8]"}`}>{sub}</span>}
    </Link>
  );
}

/** Meniu care se deschide la clic și se închide cu Esc, clic în afară sau la navigare. */
export function Dropdown({
  trigger,
  children,
  label,
  align = "left",
  className = "",
  buttonClass,
  openClass = "",
  panelClass = "",
  title,
  meta,
  footer,
  width,
}: {
  trigger: ReactNode;
  children: ReactNode;
  label?: string;
  className?: string;
  align?: "left" | "right";
  buttonClass: string;
  openClass?: string;
  /** clasele conținutului (spațiere, grilă) */
  panelClass?: string;
  /** titlul din antetul grafit al meniului */
  title: string;
  /** text mic în dreapta antetului */
  meta?: ReactNode;
  /** bandă deschisă la culoare, jos, cu legături */
  footer?: ReactNode;
  /** lățimea meniului, în pixeli */
  width: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  // poziția meniului: începe sub linia barei de sus; săgeata stă deasupra butonului
  const [place, setPlace] = useState<{ top: number; arrow: number } | null>(null);
  const path = usePathname();

  useLayoutEffect(() => {
    if (!open) return setPlace(null);
    const measure = () => {
      const box = ref.current?.getBoundingClientRect();
      const header = ref.current?.closest("header")?.getBoundingClientRect();
      const b = btn.current?.getBoundingClientRect();
      const p = pop.current?.getBoundingClientRect();
      if (!box || !header || !b || !p) return;
      const arrow = Math.min(Math.max(b.left + b.width / 2 - p.left, 22), p.width - 22);
      setPlace({ top: header.bottom - box.top + 12, arrow });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [open]);

  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={label}
        ref={btn}
        onClick={() => setOpen((o) => !o)}
        className={`${buttonClass} ${open ? openClass : ""}`}
      >
        {trigger}
      </button>
      {/* Fundal închis, foarte ușor estompat, sub meniu (pagina din spate trece în plan secund).
          Stă în body, sub bara de sus (z-40): un element fixed din bară ar fi limitat de backdrop-blur-ul ei. */}
      {open &&
        createPortal(
          <div aria-hidden className="fixed inset-0 z-30 animate-[dd-fade_.18s_ease-out] bg-[rgb(14_16_20/0.24)] backdrop-blur-[3px]" />,
          document.body,
        )}
      {open && (
        <div
          ref={pop}
          className={`absolute z-50 ${align === "right" ? "right-0" : "left-0"} ${place ? "animate-[dd-drop_.18s_ease-out]" : "invisible top-full"}`}
          style={place ? { top: place.top } : undefined}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setOpen(false);
          }}
        >
          {/* săgeata spre butonul care a deschis meniul, în culoarea antetului */}
          <span aria-hidden className="absolute -top-[7px] z-10 size-[15px] -translate-x-1/2 rotate-45 rounded-[3px] bg-[#363B43]" style={{ left: place?.arrow ?? 24 }} />
          {/* varianta A: antet grafit cu linie roșie (ca ferestrele din căutarea hero), conținut alb */}
          <div
            className="relative overflow-hidden rounded-[14px] border border-[#D2CBC9] bg-white shadow-[0_28px_56px_-18px_rgb(0_0_0/0.55),0_4px_14px_rgb(20_22_26/0.18)]"
            style={{ width }}
          >
            <div className="flex h-[42px] items-center justify-between gap-3 border-b-[3px] border-brand-600 bg-gradient-to-b from-[#363B43] to-[#1B1E23] px-4 text-white">
              <span className="font-logo text-xs tracking-[0.07em] uppercase">{title}</span>
              {meta && <span className="truncate text-xs font-semibold text-[#AEB3BA]">{meta}</span>}
            </div>
            <div className={panelClass}>{children}</div>
            {footer && (
              <div className="flex items-center justify-between gap-3 border-t border-line bg-[#F7F5F4] px-4 py-3 text-[13.5px]">{footer}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

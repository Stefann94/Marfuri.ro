"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { navItem, navItemIdle, navItemOn } from "./styles";
import { winPanel } from "@/components/cereri/Win";

export function NavLink({ href, icon, children }: { href: string; icon?: ReactNode; children: ReactNode }) {
  const path = usePathname();
  const active = path === href || path.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={`${navItem} ${active ? navItemOn : navItemIdle}`}>
      {icon}
      {children}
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
  href,
}: {
  /** dacă e dat, clicul pe buton duce la pagină, iar meniul se deschide la trecerea mouse-ului */
  href?: string;
  trigger: ReactNode;
  children: ReactNode;
  label?: string;
  className?: string;
  align?: "left" | "right";
  buttonClass: string;
  openClass?: string;
  /** clasele conținutului (spațiere, grilă) */
  panelClass?: string;
  /** titlul din antetul meniului */
  title: string;
  /** text mic în dreapta antetului */
  meta?: ReactNode;
  /** bandă jos, cu legături */
  footer?: ReactNode;
  /** lățimea meniului, în pixeli */
  width: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  // poziția meniului: începe chiar sub linia barei de sus
  const [place, setPlace] = useState<{ top: number } | null>(null);
  const path = usePathname();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hover = (on: boolean) => {
    if (!href) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(on), on ? 120 : 220);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  useLayoutEffect(() => {
    if (!open) return setPlace(null);
    const measure = () => {
      const box = ref.current?.getBoundingClientRect();
      const header = ref.current?.closest("[data-rand], header")?.getBoundingClientRect();
      const p = pop.current?.getBoundingClientRect();
      if (!box || !header || !p) return;
      setPlace({ top: header.bottom - box.top + 8 });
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
    <div ref={ref} className={`relative ${className}`} onMouseEnter={() => hover(true)} onMouseLeave={() => hover(false)}>
      {href ? (
        <Link
          href={href}
          aria-expanded={open}
          aria-haspopup="true"
          aria-label={label}
          onClick={() => setOpen(false)}
          onFocus={() => setOpen(true)}
          className={`${buttonClass} ${open ? openClass : ""}`}
        >
          {trigger}
        </Link>
      ) : (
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
      )}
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
          <div className={winPanel} style={{ width }}>
            <div className="flex min-h-[50px] items-center gap-3 px-5">
              <span className="font-[family-name:var(--font-titlu)] text-[20px] leading-none font-bold text-ink">{title}</span>
              {meta && <span className="ml-auto truncate text-[13px] font-semibold text-[#6B717B]">{meta}</span>}
            </div>
            <div className={panelClass}>{children}</div>
            {footer && (
              <div className="flex items-center justify-between gap-3 border-t border-[#BFCDDD] px-5 py-3.5 text-[15px]">{footer}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

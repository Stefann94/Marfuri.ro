"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Field, Ico, ICONS } from "./ui";

/* Fereastra comună a site-ului (varianta „Antet grafit”): antet grafit cu linie roșie, ca meniurile din bara de sus. */

export function WinHead({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex h-11 items-center justify-between border-b-[3px] border-brand-600 bg-gradient-to-b from-[#363B43] to-[#1B1E23] pr-1.5 pl-4">
      <span className="truncate font-logo text-[13px] tracking-[0.06em] text-white uppercase">{title}</span>
      <button type="button" onClick={onClose} aria-label="Închide" className="flex size-9 shrink-0 items-center justify-center rounded-md text-[#D9DCE1] transition-colors hover:bg-white/10 hover:text-white">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </div>
  );
}

/** Banda de jos a ferestrei: ce e ales acum și „Gata”. */
export function WinFoot({ children, onDone }: { children?: ReactNode; onDone: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#E4E0DE] bg-[#F7F5F4] px-4 py-2.5 text-[14.5px] font-bold text-[#3A404A]">
      <span>{children}</span>
      <button type="button" onClick={onDone} className="group relative isolate flex h-[38px] items-center px-[22px] font-extrabold text-white">
        <span aria-hidden className="absolute inset-0 -z-10 -skew-x-[10deg] rounded-[5px] bg-gradient-to-b from-[#DC2A21] to-[#B8190F] transition group-hover:brightness-110" />
        Gata
      </button>
    </div>
  );
}

/** Rând dintr-o listă: dungă roșie în stânga, bifă când e ales. */
export function WinRow({ on, onPick, children, center }: { on: boolean; onPick: () => void; children: ReactNode; center?: boolean }) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={on}
      onClick={onPick}
      className={`relative flex min-h-[42px] w-full items-center gap-2.5 px-4 text-left text-[15.5px] font-bold transition-colors ${center ? "justify-center" : ""} ${
        on ? (center ? "bg-graphite text-white" : "bg-[#F7F4F3] before:opacity-100") : "hover:bg-[#F7F4F3] hover:before:opacity-100"
      } ${center ? "" : "before:absolute before:top-[7px] before:bottom-[7px] before:left-0 before:w-[3px] before:rounded-r-[3px] before:bg-brand-600 before:opacity-0"}`}
    >
      <span className="min-w-0 truncate">{children}</span>
      {on && !center && (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#C8201A" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="ml-auto shrink-0">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      )}
    </button>
  );
}

export function WinChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`h-[38px] flex-1 rounded-[10px] border-[1.5px] px-2 text-[14.5px] font-bold whitespace-nowrap transition-colors ${on ? "border-graphite bg-graphite text-white" : "border-[#D9D2D0] bg-white text-ink hover:border-graphite"}`}
    >
      {children}
    </button>
  );
}

type Props = {
  label: string;
  optional?: boolean;
  icon: keyof typeof ICONS;
  /** ce scrie în câmp; `empty` = încă nimic ales (se arată ca text de ajutor) */
  text: ReactNode;
  empty: boolean;
  /** semnul din dreapta textului (codul țării) */
  end?: ReactNode;
  /** pentru cititoarele de ecran, când eticheta nu e afișată aici */
  ariaText?: string;
  open: boolean;
  setOpen: (o: boolean) => void;
  /** se schimbă odată cu valoarea: anunță formularul (pentru previzualizare) */
  notify: string;
  /** verificat de browser la trimitere; dacă lipsește, se deschide fereastra */
  required?: boolean;
  filled?: boolean;
  inputs?: ReactNode;
  width?: number;
  bare?: boolean;
  compact?: boolean;
  footer?: ReactNode;
  children: ReactNode;
};

/** Câmp care deschide fereastra comună: se închide cu Esc, cu clic în afară sau cu ×; stă deasupra câmpului dacă nu încape sub el. */
export function WinField({ label, optional, icon, text, empty, end, ariaText, open, setOpen, notify, required, filled, inputs, width = 340, bare, compact, footer, children }: Props) {
  const id = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ up: boolean; right: boolean; shift: number }>({ up: false, right: false, shift: 0 });

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    wrap.current?.closest("form")?.dispatchEvent(new Event("input", { bubbles: true }));
  }, [notify]);

  const close = useCallback(() => {
    setOpen(false);
    btn.current?.focus();
  }, [setOpen]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen, close]);

  useLayoutEffect(() => {
    const el = pop.current;
    if (!open || !el || !btn.current) return;
    const measure = () => {
      const b = btn.current!.getBoundingClientRect();
      const need = el.offsetHeight + 16;
      // 140 px = bara de sus, care rămâne lipită
      const up = b.bottom + need > window.innerHeight && b.top - need > 140;
      const over = up ? 0 : b.bottom + need - window.innerHeight;
      // coloana de filtre e lipită de ecran: derularea n-o mișcă, așa că fereastra urcă peste câmp cât lipsește
      let sticky = false;
      for (let n = wrap.current?.parentElement; n && !sticky; n = n.parentElement) sticky = getComputedStyle(n).position === "sticky";
      setPlace({ up, right: b.left + el.offsetWidth > window.innerWidth - 12, shift: sticky && over > 0 ? Math.max(0, Math.min(over, b.bottom + 10 - 146)) : 0 });
      // în rest derulăm pagina cât lipsește, fără să ascundem câmpul sub bara de sus
      const missing = Math.min(over, b.top - 150);
      if (!sticky && missing > 0) window.scrollBy({ top: missing, behavior: "smooth" });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);

  const box = (
    <div ref={wrap} className="relative">
      <button
        ref={btn}
        id={`${id}-b`}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={bare && ariaText ? `${label}: ${ariaText}` : undefined}
        onClick={() => setOpen(!open)}
        className={`flex w-full items-center gap-2.5 rounded-[11px] border-[1.5px] bg-white text-left transition-colors ${compact ? "h-11 px-3" : "h-[50px] px-3.5"} ${
          open ? "border-graphite border-b-brand-600 shadow-[0_0_0_3px_rgb(42_46_53/0.12)]" : "border-[#D9D2D0] hover:border-[#B9B1AF]"
        }`}
      >
        <Ico d={ICONS[icon]} size={18} className="text-[#6B717A]" />
        <span className={`min-w-0 flex-1 truncate text-[15.5px] ${empty ? "text-[#71767E]" : "font-semibold text-ink"}`}>{text}</span>
        {end}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 text-graphite transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {required && (
        <input
          tabIndex={-1}
          aria-hidden
          required
          value={filled ? "da" : ""}
          onChange={() => {}}
          onInvalid={(e) => {
            // în locul bulei browserului deschidem fereastra, doar la primul câmp necompletat
            e.preventDefault();
            if (e.currentTarget.form?.querySelector("input:invalid, select:invalid, textarea:invalid") === e.currentTarget) {
              setOpen(true);
              btn.current?.scrollIntoView({ block: "center", behavior: "smooth" });
            }
          }}
          className="pointer-events-none absolute bottom-0 left-4 h-px w-px opacity-0"
        />
      )}
      {inputs}
      {open && (
        <div
          ref={pop}
          role="dialog"
          aria-label={label}
          className={`absolute z-20 w-full animate-[dd-drop_.16s_ease-out] sm:w-[max(100%,var(--w))] ${place.right ? "right-0" : "left-0"} ${place.up ? "bottom-full mb-2.5" : "top-full mt-2.5"}`}
          style={{ "--w": `${width}px`, marginTop: place.shift ? 10 - place.shift : undefined } as React.CSSProperties}
        >
          {/* săgeata spre câmp: grafit sus (din antet), albă jos */}
          <span
            aria-hidden
            hidden={place.shift > 0}
            className={`absolute size-3.5 rotate-45 rounded-[2px] ${place.right ? "right-6" : "left-6"} ${place.up ? "-bottom-[7px] border-r border-b border-[#D2CBC9] bg-white" : "-top-[6px] bg-[#363B43]"}`}
          />
          <div className="relative overflow-hidden rounded-[14px] border border-[#D2CBC9] bg-white shadow-[0_22px_44px_-16px_rgb(0_0_0/0.4),0_4px_12px_rgb(20_22_26/0.12)]">
            <WinHead title={label} onClose={close} />
            {children}
            {footer}
          </div>
        </div>
      )}
    </div>
  );
  return bare ? (
    box
  ) : (
    <Field label={label} optional={optional} htmlFor={`${id}-b`}>
      {box}
    </Field>
  );
}

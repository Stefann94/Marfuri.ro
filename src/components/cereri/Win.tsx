"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Field, Ico, ICONS } from "./ui";

/* Fereastra comună a site-ului (varianta C din machete/ferestre-2): albă, cu linie roșie sus și colțuri ușor rotunjite,
   titlu Barlow, rânduri fără dungă, buton „Gata” roșu plat, ca butoanele din hero și din navbar. */

/** Panoul alb al ferestrei: linia roșie de sus și umbra. */
export const winPanel =
  "overflow-hidden border-t-[3px] border-brand-600 bg-white shadow-[0_0_0_1px_rgb(16_18_22/0.08),0_22px_48px_-12px_rgb(16_18_22/0.32)]";

/**
 * Fundalul estompat de sub o fereastră deschisă (același ca sub meniurile din bara de sus).
 * Se pune în interiorul câmpului, care primește `z-30` cât e deschis: așa câmpul și fereastra rămân clare, restul paginii se estompează.
 * Un clic pe el închide fereastra.
 */
export function WinVeil({ onClose }: { onClose: () => void }) {
  return <div aria-hidden onPointerDown={onClose} className="fixed inset-0 -z-10 animate-[dd-fade_.18s_ease-out] bg-[rgb(14_16_20/0.24)] backdrop-blur-[3px]" />;
}

/** Butonul × din colțul ferestrei. */
export function WinClose({ onClose }: { onClose: () => void }) {
  return (
    <button type="button" onClick={onClose} aria-label="Închide" className="flex size-10 shrink-0 items-center justify-center text-[#4A505A] transition-colors hover:bg-[#F4F4F5] hover:text-ink">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
  );
}

/** `small`: în filtrele înguste titlul e cu fontul de text (fontul de titluri are nevoie de minimum 22 px, altfel se închide „a”) */
export function WinHead({ title, onClose, count, small }: { title: string; onClose: () => void; count?: ReactNode; small?: boolean }) {
  return (
    <div className="flex min-h-[50px] items-center gap-2.5 pr-2 pl-5">
      <span className={`min-w-0 truncate leading-[1.4] text-ink ${small ? "text-[19px] font-extrabold" : "font-[family-name:var(--font-titlu)] text-[22px] font-bold"}`}>{title}</span>
      {count != null && <span className="ml-auto shrink-0 text-[13px] font-semibold text-[#6B717B]">{count}</span>}
      <span className={count != null ? "" : "ml-auto"}>
        <WinClose onClose={onClose} />
      </span>
    </div>
  );
}

/** Butonul roșu plat „Gata”: drept, colțuri de 4 px. */
export function WinDone({ onDone, children = "Gata", className = "" }: { onDone: () => void; children?: ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onDone} className={`group relative isolate flex h-11 shrink-0 items-center px-[26px] text-[16px] font-extrabold text-white ${className}`}>
      <span aria-hidden className="btn-bg absolute inset-0 -z-10 rounded-[4px] bg-brand-600 transition-colors group-hover:bg-[#A8180F]" />
      {children}
    </button>
  );
}

/** Banda de jos a ferestrei: ce e ales acum și „Gata”. */
export function WinFoot({ children, onDone }: { children?: ReactNode; onDone: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#E4E4E7] py-3 pr-4 pl-5 text-[14.5px] font-bold text-[#4A505A]">
      <span>{children}</span>
      <WinDone onDone={onDone} />
    </div>
  );
}

/** Rând dintr-o listă: gri la hover, roz deschis și bifă roșie când e ales. */
export function WinRow({ on, onPick, children, center }: { on: boolean; onPick: () => void; children: ReactNode; center?: boolean }) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={on}
      onClick={onPick}
      className={`relative flex min-h-[46px] w-full items-center gap-3 px-5 text-left text-[16px] font-semibold transition-colors ${center ? "justify-center" : ""} ${
        on ? (center ? "bg-brand-600 text-white" : "bg-[#FBECEB]") : "hover:bg-[#F4F4F5]"
      }`}
    >
      <span className="min-w-0 truncate">{children}</span>
      {on && !center && (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C8201A" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="ml-auto shrink-0">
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
      className={`h-[40px] flex-1 border-[1.5px] px-2 text-[14.5px] font-bold whitespace-nowrap transition-colors ${on ? "border-brand-600 bg-[#FBECEB] text-brand-700" : "border-[#D4D4D8] bg-white text-ink hover:border-ink"}`}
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
  /** câmp înalt, cu textul mare (traseul din „Anunță camionul liber”) */
  big?: boolean;
  /** iconița în dreapta și textul aliniat la dreapta (câmpul din dreapta al traseului) */
  flip?: boolean;
  footer?: ReactNode;
  children: ReactNode;
};

/** Câmp care deschide fereastra comună: se închide cu Esc, cu clic în afară sau cu ×; stă deasupra câmpului dacă nu încape sub el. */
export function WinField({ label, optional, icon, text, empty, end, ariaText, open, setOpen, notify, required, filled, inputs, width = 340, bare, compact, big, flip, footer, children }: Props) {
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
      // pe telefon pagina nu se mișcă: dacă fereastra ar intra sub bara de jos, urcă peste câmp cât lipsește,
      // cu 12 px liberi deasupra barei și sub antet (56 px)
      if (window.matchMedia("(max-width: 767px)").matches) {
        const bar = [...document.querySelectorAll<HTMLElement>(".t-bar, .t-tabs")].filter((n) => n.offsetHeight > 0).map((n) => n.getBoundingClientRect().top);
        const over = b.bottom + 8 + el.offsetHeight + 12 - Math.min(window.innerHeight, ...bar);
        setPlace({ up: false, right: false, shift: over > 0 ? Math.max(0, Math.min(over + 2, b.bottom + 10 - 68)) : 0 });
        return;
      }
      // 140 px = bara de sus, care rămâne lipită (de la 1280 px, cu bara de scurtături, 18 px în plus)
      const sus = window.matchMedia("(min-width: 1280px)").matches ? 18 : 0;
      const up = b.bottom + need > window.innerHeight && b.top - need > 140 + sus;
      const over = up ? 0 : b.bottom + need - window.innerHeight;
      // coloana de filtre e lipită de ecran: derularea n-o mișcă, așa că fereastra urcă peste câmp cât lipsește
      let sticky = false;
      for (let n = wrap.current?.parentElement; n && !sticky; n = n.parentElement) sticky = getComputedStyle(n).position === "sticky";
      setPlace({ up, right: b.left + el.offsetWidth > window.innerWidth - 12, shift: sticky && over > 0 ? Math.max(0, Math.min(over, b.bottom + 10 - 146 - sus)) : 0 });
      // în rest derulăm pagina cât lipsește, fără să ascundem câmpul sub bara de sus
      const missing = Math.min(over, b.top - 150 - sus);
      if (!sticky && missing > 0) window.scrollBy({ top: missing, behavior: "smooth" });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);

  const box = (
    <div ref={wrap} className={`relative ${open ? "z-30" : ""}`}>
      {open && <WinVeil onClose={() => setOpen(false)} />}
      <button
        ref={btn}
        id={`${id}-b`}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={bare && ariaText ? `${label}: ${ariaText}` : undefined}
        onClick={() => setOpen(!open)}
        className={`flex w-full items-center gap-2.5 border-[1.5px] bg-white transition-colors ${flip ? "flex-row-reverse text-right" : "text-left"} ${
          big ? "h-14 px-3.5" : compact ? "h-11 px-3" : "h-[50px] px-3.5"
        } ${open ? "border-ink shadow-[0_0_0_3px_rgb(42_46_53/0.1)]" : "border-[#D4D4D8] hover:border-[#A1A1AA]"} ${open && place.shift ? "max-md:opacity-0" : ""}`}
      >
        <Ico d={ICONS[icon]} size={big ? 19 : 18} className={big ? "text-[#3A404A]" : "text-[#6B717A]"} />
        <span
          className={`min-w-0 flex-1 truncate ${
            big
              ? `font-[family-name:var(--font-titlu)] font-bold ${empty ? "text-[22px] text-[#8A9099]" : "text-[24px] text-ink"}`
              : `text-[15.5px] ${empty ? "text-[#71767E]" : "font-semibold text-ink"}`
          }`}
        >
          {text}
        </span>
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
          className={`absolute z-20 w-full animate-[dd-drop_.16s_ease-out] sm:w-[max(100%,var(--w))] ${place.right ? "right-0" : "left-0"} ${place.up ? "bottom-full mb-2" : "top-full mt-2"}`}
          style={{ "--w": `var(--win-w, ${width}px)`, marginTop: place.shift ? 10 - place.shift : undefined } as React.CSSProperties}
        >
          {/* în filtrele înguste (compact) tot conținutul ferestrei e cu 10% mai mic, ca să se potrivească cu coloana din spate */}
          <div className={`relative ${winPanel} ${compact ? "[zoom:0.9]" : ""}`}>
            <WinHead title={label} onClose={close} small={compact} />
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

/* ——— piesele listelor cu țări și orașe (PlacePicker, PlaceField) ——— */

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

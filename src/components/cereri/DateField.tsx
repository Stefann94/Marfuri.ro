"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Field, Ico, ICONS } from "./ui";

const MONTHS = ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie"];
const DAYS = ["LU", "MA", "MI", "JO", "VI", "SÂ", "DU"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const parts = (s: string) => s.split("-").map(Number) as [number, number, number];
const dLabel = new Intl.DateTimeFormat("ro-RO", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" });
const label = (s: string) => dLabel.format(new Date(`${s}T00:00:00Z`));
const plus = (s: string, n: number) => {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/**
 * Câmp de dată pentru paginile de pe PC: același buton și aceeași fereastră albă ca la „De unde” (PlaceField),
 * cu calendarul în stilul site-ului. Valoarea pleacă în formular ca AAAA-LL-ZZ; gol înseamnă oricând.
 */
export function DateField({ label: title, name, today, defaultValue = "", placeholder = "Oricând" }: { label: string; name: string; today: string; defaultValue?: string; placeholder?: string }) {
  const id = useId();
  const [value, setValue] = useState(/^\d{4}-\d{2}-\d{2}$/.test(defaultValue) ? defaultValue : "");
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [view, setView] = useState({ y: 0, m: 0 });
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // dacă nu încape sub câmp, fereastra se deschide deasupra lui
  useLayoutEffect(() => {
    if (!open || !pop.current || !btn.current) return;
    const b = btn.current.getBoundingClientRect();
    const need = pop.current.offsetHeight + 16;
    setUp(b.bottom + need > window.innerHeight && b.top - need > 0);
  }, [open, view]);

  const toggle = () => {
    const [y, m] = parts(value || today);
    setView({ y, m: m - 1 });
    setUp(false);
    setOpen((o) => !o);
  };
  const pick = (d: string) => {
    setValue(d);
    setOpen(false);
    btn.current?.focus();
  };
  const move = (k: number) => setView((v) => ({ y: v.y + Math.floor((v.m + k) / 12), m: (v.m + k + 12) % 12 }));

  const [ty, tm] = parts(today);
  const atFirst = view.y === ty && view.m === tm - 1;
  const lead = (new Date(Date.UTC(view.y, view.m, 1)).getUTCDay() + 6) % 7; // luni = prima zi
  const count = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: count }, (_, i) => iso(view.y, view.m, i + 1))];
  const quick: [string, string][] = [
    ["Oricând", ""],
    ["Azi", today],
    ["Mâine", plus(today, 1)],
  ];
  const arrow = "flex size-9 items-center justify-center rounded-lg border-[1.5px] border-[#D2CBC9] text-ink transition-colors enabled:hover:border-graphite disabled:opacity-35";

  return (
    <Field label={title} htmlFor={`${id}-b`}>
      <div ref={wrap} className="relative">
        <button
          ref={btn}
          id={`${id}-b`}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={toggle}
          className={`flex h-[50px] w-full cursor-pointer items-center gap-2.5 rounded-[11px] border-[1.5px] bg-white px-3.5 text-left transition-colors ${open ? "border-graphite shadow-[0_0_0_3px_rgb(42_46_53/0.1)]" : "border-[#D9D2D0] hover:border-[#B9B1AF]"}`}
        >
          <Ico d={ICONS.cal} size={18} className="shrink-0 text-[#6B717A]" />
          <span className={`min-w-0 flex-1 truncate text-[15.5px] ${value ? "font-semibold text-ink" : "text-[#8A9099]"}`}>{value ? label(value) : placeholder}</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 text-graphite transition-transform ${open ? "rotate-180" : ""}`}>
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        {value && <input type="hidden" name={name} value={value} />}

        {open && (
          <div ref={pop} role="dialog" aria-label={title} className={`absolute left-0 z-20 w-full animate-[dd-drop_.16s_ease-out] sm:w-[max(100%,330px)] ${up ? "bottom-full mb-2.5" : "top-full mt-2.5"}`}>
            <div className="overflow-hidden rounded-[14px] border border-[#D2CBC9] bg-white shadow-[0_22px_44px_-16px_rgb(0_0_0/0.4),0_4px_12px_rgb(20_22_26/0.12)]">
              <div className="flex gap-2 border-b border-[#EEE7E6] px-3 py-2.5">
                {quick.map(([t, d]) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={value === d}
                    onClick={() => pick(d)}
                    className={`h-9 flex-1 rounded-[10px] border-[1.5px] text-sm font-bold transition-colors ${value === d ? "border-graphite bg-graphite text-white" : "border-[#D9D2D0] bg-white text-ink hover:border-graphite"}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between px-3 pt-2.5 pb-1">
                <button type="button" onClick={() => move(-1)} disabled={atFirst} aria-label="Luna dinainte" className={arrow}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="m15 6-6 6 6 6" />
                  </svg>
                </button>
                <span aria-live="polite" className="font-logo text-[15px] text-ink first-letter:uppercase">
                  {MONTHS[view.m]} {view.y}
                </span>
                <button type="button" onClick={() => move(1)} aria-label="Luna următoare" className={arrow}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="m9 6 6 6-6 6" />
                  </svg>
                </button>
              </div>
              <div className="grid grid-cols-7 px-3 pb-3">
                {DAYS.map((d) => (
                  <span key={d} className="py-1 text-center text-[11px] font-extrabold tracking-[0.06em] text-[#5E636B]">
                    {d}
                  </span>
                ))}
                {cells.map((d, i) => {
                  if (!d) return <span key={`x${i}`} className="h-9" />;
                  const past = d < today;
                  return (
                    <span key={d} className="flex h-9 items-center justify-center">
                      <button
                        type="button"
                        disabled={past}
                        onClick={() => pick(d)}
                        aria-pressed={d === value}
                        aria-label={`${parts(d)[2]} ${MONTHS[view.m]} ${view.y}`}
                        className={`flex size-[34px] items-center justify-center rounded-full text-[15px] transition-colors ${
                          d === value
                            ? "bg-gradient-to-b from-[#DC2A21] to-[#B8190F] font-extrabold text-white"
                            : past
                              ? "font-semibold text-[#5E636B] opacity-45"
                              : `font-bold text-ink hover:bg-[#EEEAE9] ${d === today ? "ring-[1.5px] ring-graphite ring-inset" : ""}`
                        }`}
                      >
                        {parts(d)[2]}
                      </button>
                    </span>
                  );
                })}
              </div>
            </div>
            {/* săgeata spre câmp, ca la „De unde” */}
            <span aria-hidden className={`absolute left-6 size-3.5 rotate-45 rounded-[2px] border-[#D2CBC9] bg-white ${up ? "-bottom-[7px] border-r border-b" : "-top-[7px] border-t border-l"}`} />
          </div>
        )}
      </div>
    </Field>
  );
}

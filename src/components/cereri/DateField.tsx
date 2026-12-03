"use client";

import { useState } from "react";
import { WinChip, WinField } from "./Win";

const MONTHS = ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie"];
const DAYS = ["LU", "MA", "MI", "JO", "VI", "SÂ", "DU"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const parts = (s: string) => s.split("-").map(Number) as [number, number, number];
const dLabel = new Intl.DateTimeFormat("ro-RO", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" });
const nice = (s: string) => dLabel.format(new Date(`${s}T00:00:00Z`));
const plus = (s: string, n: number) => {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Câmp de dată cu calendarul în fereastra comună. Pleacă în formular ca AAAA-LL-ZZ; gol (dacă nu e obligatoriu) înseamnă oricând. */
export function DateField({
  label,
  name,
  today,
  defaultValue = "",
  placeholder = "Oricând",
  clearLabel = "Oricând",
  required,
  optional,
  bare,
  compact,
}: {
  label: string;
  name: string;
  today: string;
  defaultValue?: string;
  placeholder?: string;
  /** cum se numește scurtătura care golește data */
  clearLabel?: string;
  required?: boolean;
  optional?: boolean;
  bare?: boolean;
  compact?: boolean;
}) {
  const [value, setValue] = useState(/^\d{4}-\d{2}-\d{2}$/.test(defaultValue) ? defaultValue : "");
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ y: 0, m: 0 });

  const toggle = (o: boolean) => {
    if (o) {
      const [y, m] = parts(value || today);
      setView({ y, m: m - 1 });
    }
    setOpen(o);
  };
  const pick = (d: string) => {
    setValue(d);
    setOpen(false);
  };
  const move = (k: number) => setView((v) => ({ y: v.y + Math.floor((v.m + k) / 12), m: (v.m + k + 12) % 12 }));

  const [ty, tm] = parts(today);
  const atFirst = view.y === ty && view.m === tm - 1;
  const lead = (new Date(Date.UTC(view.y, view.m, 1)).getUTCDay() + 6) % 7; // luni = prima zi
  const count = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: count }, (_, i) => iso(view.y, view.m, i + 1))];
  const quick: [string, string][] = [...(required ? [] : ([[clearLabel, ""]] as [string, string][])), ["Azi", today], ["Mâine", plus(today, 1)], ...(required ? ([["Poimâine", plus(today, 2)]] as [string, string][]) : [])];
  const arrow = "flex size-9 items-center justify-center rounded-lg border-[1.5px] border-[#D2CBC9] text-ink transition-colors enabled:hover:border-graphite disabled:opacity-35";

  return (
    <WinField
      label={label}
      optional={optional}
      icon="cal"
      text={value ? nice(value) : placeholder}
      ariaText={value ? nice(value) : placeholder}
      empty={!value}
      open={open}
      setOpen={toggle}
      notify={value}
      required={required}
      filled={!!value}
      inputs={value && <input type="hidden" name={name} value={value} />}
      bare={bare}
      compact={compact}
    >
      <div className="flex gap-2 px-3 pt-3">
        {quick.map(([t, d]) => (
          <WinChip key={t} on={value === d} onClick={() => pick(d)}>
            {t}
          </WinChip>
        ))}
      </div>
      <div className="flex items-center justify-between px-3 pt-2.5 pb-1">
        <button type="button" onClick={() => move(-1)} disabled={atFirst} aria-label="Luna dinainte" className={arrow}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m15 6-6 6 6 6" />
          </svg>
        </button>
        <span aria-live="polite" className="font-logo text-[15.5px] text-ink first-letter:uppercase">
          {MONTHS[view.m]} {view.y}
        </span>
        <button type="button" onClick={() => move(1)} aria-label="Luna următoare" className={arrow}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m9 6 6 6-6 6" />
          </svg>
        </button>
      </div>
      <div className="grid grid-cols-7 px-3 pb-3">
        {DAYS.map((d) => (
          <span key={d} className="py-1 text-center text-[11.5px] font-extrabold text-[#5E636B]">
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
                className={`flex size-9 items-center justify-center rounded-full text-[15px] transition-colors ${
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
    </WinField>
  );
}

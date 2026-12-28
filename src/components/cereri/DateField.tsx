"use client";

import { useState, type ReactNode } from "react";
import { addDaysISO, fmtDate, laNevoie } from "@/lib/format";
import { WinChip, WinField } from "./Win";

const MONTHS = ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie"];
const DAYS = ["LU", "MA", "MI", "JO", "VI", "SÂ", "DU"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const parts = (s: string) => s.split("-").map(Number) as [number, number, number];
const dLabel = laNevoie(() => new Intl.DateTimeFormat("ro-RO", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" }));
const nice = (s: string) => dLabel().format(new Date(`${s}T00:00:00Z`));
const plus = addDaysISO;
const short = fmtDate;
const ARROW = "flex size-9 items-center justify-center border-[1.5px] border-[#D4D4D8] text-ink transition-colors enabled:hover:border-ink disabled:opacity-35";

/** săgețile și numele lunii, comune ambelor calendare */
function MonthNav({ view, atFirst, move }: { view: { y: number; m: number }; atFirst: boolean; move: (k: number) => void }) {
  return (
    <div className="flex items-center justify-between px-3 pt-2.5 pb-1">
      <button type="button" onClick={() => move(-1)} disabled={atFirst} aria-label="Luna dinainte" className={ARROW}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m15 6-6 6 6 6" />
        </svg>
      </button>
      <span aria-live="polite" className="font-logo text-[15.5px] text-ink first-letter:uppercase">
        {MONTHS[view.m]} {view.y}
      </span>
      <button type="button" onClick={() => move(1)} aria-label="Luna următoare" className={ARROW}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m9 6 6 6-6 6" />
        </svg>
      </button>
    </div>
  );
}

function monthCells(view: { y: number; m: number }) {
  const lead = (new Date(Date.UTC(view.y, view.m, 1)).getUTCDay() + 6) % 7; // luni = prima zi
  const count = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  return [...Array<null>(lead).fill(null), ...Array.from({ length: count }, (_, i) => iso(view.y, view.m, i + 1))] as (string | null)[];
}

/**
 * Două date legate („Se încarcă” / „descarcă până la”, „Liber de la” / „până la”) cu un singur calendar: oricare câmp deschide aceeași fereastră,
 * alegi prima dată, apoi pe a doua (intervalul se colorează), apoi „Gata”. Iksul, Esc sau clicul în afară lasă datele de dinainte.
 * Pleacă în formular ca `startName` (mereu) și `endName` (doar dacă e aleasă), AAAA-LL-ZZ.
 */
export function DateRangeFields({
  startName,
  endName,
  startLabel,
  endLabel,
  today,
  between,
  tabs = ["Se încarcă", "Descarcă până la"],
  defaultStart,
  defaultEnd,
}: {
  startName: string;
  endName: string;
  startLabel: string;
  endLabel: string;
  today: string;
  /** ce stă între cele două câmpuri („descarcă până la”) */
  between?: ReactNode;
  /** titlurile celor două file din fereastră */
  tabs?: [string, string];
  /** prima dată, venită din filtre (doar dacă nu e în trecut) */
  defaultStart?: string;
  /** a doua dată, venită completată (doar dacă nu e înaintea primei) */
  defaultEnd?: string;
}) {
  const s0 = defaultStart && defaultStart > today ? defaultStart : today;
  const [saved, setSaved] = useState({ start: s0, end: defaultEnd && defaultEnd >= s0 ? defaultEnd : "" });
  const [draft, setDraft] = useState(saved);
  const [tab, setTab] = useState<0 | 1>(0);
  const [open, setOpen] = useState<0 | 1 | null>(null);
  const [view, setView] = useState({ y: 0, m: 0 });

  const show = (which: 0 | 1, o: boolean) => {
    if (o) {
      setDraft(saved);
      setTab(which);
      const [y, m] = parts((which === 1 && saved.end) || saved.start);
      setView({ y, m: m - 1 });
    }
    setOpen(o ? which : null);
  };
  const choose = (d: string) => {
    if (tab === 0 || d < draft.start) {
      setDraft({ start: d, end: draft.end && draft.end >= d ? draft.end : "" });
      setTab(1);
    } else setDraft({ ...draft, end: d === draft.end ? "" : d });
  };
  const done = () => {
    setSaved(draft);
    setOpen(null);
  };
  const move = (k: number) => setView((v) => ({ y: v.y + Math.floor((v.m + k) / 12), m: (v.m + k + 12) % 12 }));

  const [ty, tm] = parts(today);
  const atFirst = view.y === ty && view.m === tm - 1;
  // filele: fără fundal, cea aleasă cu linie roșie jos și eticheta roșie
  const tabCls = (on: boolean) =>
    `min-w-0 flex-1 px-1 pt-2 pb-[9px] text-left text-xs font-semibold transition-colors ${on ? "text-brand-600 shadow-[inset_0_-3px_0_var(--color-brand-600)]" : "text-[#6B717A] hover:text-ink"}`;

  const body = (
    <>
      <div className="mx-3 mt-1.5 flex gap-3 border-b border-[#E4E4E7]">
        <button type="button" onClick={() => setTab(0)} aria-pressed={tab === 0} className={tabCls(tab === 0)}>
          {tabs[0]}
          <b className={`block truncate text-[14.5px] ${tab === 0 ? "font-bold text-ink" : "font-semibold text-[#3A404A]"}`}>{nice(draft.start)}</b>
        </button>
        <button type="button" onClick={() => setTab(1)} aria-pressed={tab === 1} className={tabCls(tab === 1)}>
          {tabs[1]}
          <b className={`block truncate text-[14.5px] ${tab === 1 ? "font-bold text-ink" : "font-semibold text-[#3A404A]"}`}>{draft.end ? nice(draft.end) : "nu contează"}</b>
        </button>
      </div>
      <MonthNav view={view} atFirst={atFirst} move={move} />
      <div className="grid grid-cols-7 px-3 pb-3">
        {DAYS.map((d) => (
          <span key={d} className="py-1 text-center text-[11.5px] font-extrabold text-[#5E636B]">
            {d}
          </span>
        ))}
        {monthCells(view).map((d, i) => {
          if (!d) return <span key={`x${i}`} className="h-9" />;
          const past = d < today;
          const edge = d === draft.start || d === draft.end;
          const inside = !!draft.end && d > draft.start && d < draft.end;
          return (
            <span key={d} className="flex h-9 items-center justify-center">
              <button
                type="button"
                disabled={past}
                onClick={() => choose(d)}
                aria-pressed={edge}
                aria-label={`${parts(d)[2]} ${MONTHS[view.m]} ${view.y}`}
                className={`flex size-9 items-center justify-center text-[15px] transition-colors ${
                  edge
                    ? "rounded-full bg-brand-600 font-extrabold text-white"
                    : inside
                      ? "bg-[#FBECEB] font-bold text-[#8E1712]"
                      : past
                        ? "rounded-full font-semibold text-[#5E636B] opacity-45"
                        : `rounded-full font-bold text-ink hover:bg-[#F4F4F5] ${d === today ? "ring-[1.5px] ring-ink ring-inset" : ""}`
                }`}
              >
                {parts(d)[2]}
              </button>
            </span>
          );
        })}
      </div>
    </>
  );
  const footer = (
    <div className="flex items-center gap-2.5 border-t border-[#EFEFF1] bg-[#FAFAFA] py-3 pr-3 pl-4">
      <b className="min-w-0 flex-1 truncate text-[15px] text-ink">
        {short(draft.start)} → {draft.end ? short(draft.end) : "oricând"}
      </b>
      {tab === 1 && draft.end && (
        <button type="button" onClick={() => setDraft({ ...draft, end: "" })} className="h-[42px] border-[1.5px] border-[#D4D4D8] bg-white px-3 text-sm font-bold text-ink transition-colors hover:border-ink">
          Nu contează
        </button>
      )}
      <button type="button" onClick={done} className="h-[42px] bg-brand-600 px-[18px] text-[15px] font-bold text-white transition-colors hover:bg-brand-700">
        Gata
      </button>
    </div>
  );

  return (
    <>
      <WinField
        label={startLabel}
        icon="cal"
        text={nice(saved.start)}
        ariaText={nice(saved.start)}
        empty={false}
        open={open === 0}
        setOpen={(o) => show(0, o)}
        notify={saved.start}
        filled
        inputs={<input type="hidden" name={startName} value={saved.start} />}
        footer={footer}
        bare
      >
        {body}
      </WinField>
      {between}
      <WinField
        label={endLabel}
        optional
        icon="cal"
        text={saved.end ? nice(saved.end) : "nu contează"}
        ariaText={saved.end ? nice(saved.end) : "nu contează"}
        empty={!saved.end}
        open={open === 1}
        setOpen={(o) => show(1, o)}
        notify={saved.end}
        filled={!!saved.end}
        inputs={saved.end && <input type="hidden" name={endName} value={saved.end} />}
        footer={footer}
        bare
      >
        {body}
      </WinField>
    </>
  );
}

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
  const arrow = "flex size-9 items-center justify-center border-[1.5px] border-[#D4D4D8] text-ink transition-colors enabled:hover:border-ink disabled:opacity-35";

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
                    ? "bg-brand-600 font-extrabold text-white"
                    : past
                      ? "font-semibold text-[#5E636B] opacity-45"
                      : `font-bold text-ink hover:bg-[#F4F4F5] ${d === today ? "ring-[1.5px] ring-ink ring-inset" : ""}`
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

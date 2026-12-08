"use client";

import { useEffect, useRef, useState } from "react";
import { VehicleIcon } from "@/components/VehicleIcon";
import type { ICONS } from "./ui";
import { WinChip, WinField, WinFoot, WinRow } from "./Win";

/* Câmpurile cu alegere, toate în fereastra comună: listă simplă, interval orar, tip de camion, greutate. */

const listCls = "pp-scroll overflow-y-auto overscroll-contain";

/** Duce lista la rândul ales când se deschide. */
function useShowPicked() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = ref.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (ref.current && on) ref.current.scrollTop = on.offsetTop - ref.current.clientHeight / 2 + on.offsetHeight / 2;
  }, []);
  return ref;
}

/* ——— listă simplă ——— */

export function SelectField({ label, name, options, icon, defaultValue, optional, bare, compact }: { label: string; name: string; options: { value: string; label: string }[]; icon: keyof typeof ICONS; defaultValue?: string; optional?: boolean; bare?: boolean; compact?: boolean }) {
  const [value, setValue] = useState(defaultValue ?? options[0]?.value ?? "");
  const [open, setOpen] = useState(false);
  const text = options.find((o) => o.value === value)?.label ?? "Alege";
  return (
    <WinField label={label} optional={optional} icon={icon} text={text} ariaText={text} empty={!value} open={open} setOpen={setOpen} notify={value} inputs={<input type="hidden" name={name} value={value} />} width={260} bare={bare} compact={compact}>
      <OptionList
        options={options}
        value={value}
        onPick={(v) => {
          setValue(v);
          setOpen(false);
        }}
      />
    </WinField>
  );
}

function OptionList({ options, value, onPick }: { options: { value: string; label: string }[]; value: string; onPick: (v: string) => void }) {
  const ref = useShowPicked();
  return (
    <div ref={ref} role="listbox" className={`relative max-h-[264px] py-1.5 ${listCls}`}>
      {options.map((o) => (
        <WinRow key={o.value} on={o.value === value} onPick={() => onPick(o.value)}>
          {o.label}
        </WinRow>
      ))}
    </div>
  );
}

/* ——— interval orar ——— */

const HOURS = Array.from({ length: 15 }, (_, i) => `${String(i + 6).padStart(2, "0")}:00`); // 06:00–20:00
const DAYPARTS: [string, string, string][] = [
  ["Dimineața", "08:00", "12:00"],
  ["După-amiaza", "12:00", "18:00"],
  ["Toată ziua", "08:00", "18:00"],
];

export function TimeField({ label, name, optional }: { label: string; name: string; optional?: boolean }) {
  const [v, setV] = useState<{ a: string; b: string } | null>(null);
  const [open, setOpen] = useState(false);
  const text = v ? `${v.a} – ${v.b}` : "Oricând";
  const at = (i: number) => HOURS[Math.min(HOURS.length - 1, Math.max(0, i))];
  const setA = (a: string) => setV((o) => ({ a, b: o && o.b > a ? o.b : at(HOURS.indexOf(a) + 4) }));
  const setB = (b: string) => setV((o) => ({ b, a: o && o.a < b ? o.a : at(HOURS.indexOf(b) - 4) }));
  return (
    <WinField
      label={label}
      optional={optional}
      icon="clock"
      text={text}
      empty={!v}
      open={open}
      setOpen={setOpen}
      notify={text}
      inputs={v && <input type="hidden" name={name} value={text} />}
      width={400}
      footer={
        <WinFoot onDone={() => setOpen(false)}>
          {v ? (
            <button type="button" onClick={() => setV(null)} className="underline underline-offset-[3px] hover:text-brand-600">
              Șterge: {text}
            </button>
          ) : (
            "Oricând"
          )}
        </WinFoot>
      }
    >
      <div className="flex gap-2 p-3">
        {DAYPARTS.map(([t, a, b]) => (
          <WinChip key={t} on={v?.a === a && v.b === b} onClick={() => setV({ a, b })}>
            {t}
          </WinChip>
        ))}
      </div>
      <div className="grid grid-cols-2 divide-x divide-[#E4E4E7] border-t border-[#E4E4E7]">
        <HourList title="De la" value={v?.a} hours={HOURS.slice(0, -1)} onPick={setA} />
        <HourList title="Până la" value={v?.b} hours={HOURS.slice(1)} onPick={setB} />
      </div>
    </WinField>
  );
}

function HourList({ title, value, hours, onPick }: { title: string; value?: string; hours: string[]; onPick: (h: string) => void }) {
  const ref = useShowPicked();
  return (
    <div>
      <p className="pt-2.5 pb-1 text-center text-[11.5px] font-extrabold tracking-[0.07em] text-[#5E636B] uppercase">{title}</p>
      <div ref={ref} role="listbox" aria-label={title} className={`relative max-h-[176px] ${listCls}`}>
        {hours.map((h) => (
          <WinRow key={h} center on={h === value} onPick={() => onPick(h)}>
            {h}
          </WinRow>
        ))}
      </div>
    </div>
  );
}

/* ——— tipul camionului ——— */

export function TruckField({ label, name, vehicles, multi, defaultValue }: { label: string; name: string; vehicles: { slug: string; short: string }[]; multi?: boolean; defaultValue: string[] }) {
  const [sel, setSel] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const text = sel.map((s) => vehicles.find((v) => v.slug === s)?.short ?? s).join(", ");
  const pick = (slug: string) => {
    if (!multi) {
      setSel([slug]);
      setOpen(false);
    } else setSel((o) => (o.includes(slug) ? (o.length > 1 ? o.filter((x) => x !== slug) : o) : [...o, slug]));
  };
  return (
    <WinField
      label={label}
      icon="truck"
      text={text}
      empty={false}
      open={open}
      setOpen={setOpen}
      notify={sel.join()}
      inputs={sel.map((s) => (
        <input key={s} type="hidden" name={name} value={s} />
      ))}
      width={420}
      footer={multi && <WinFoot onDone={() => setOpen(false)}>{sel.length === 1 ? "1 ales" : `${sel.length} alese`}</WinFoot>}
    >
      <div className={`grid max-h-[300px] grid-cols-3 gap-2 p-3 ${listCls}`}>
        {vehicles.map((v) => {
          const on = sel.includes(v.slug);
          return (
            <button
              key={v.slug}
              type="button"
              aria-pressed={on}
              onClick={() => pick(v.slug)}
              className={`flex min-h-[86px] flex-col items-center justify-center gap-1.5 rounded-[6px] border-[1.5px] px-1 text-center text-[14.5px] leading-tight font-bold transition-colors ${
                on ? "border-brand-600 bg-[#FBECEB] shadow-[inset_0_0_0_1px_#C8201A]" : "border-[#D4D4D8] bg-white hover:border-ink"
              }`}
            >
              <VehicleIcon slug={v.slug} width={52} height={32} strokeWidth={1.4} />
              {v.short}
            </button>
          );
        })}
      </div>
    </WinField>
  );
}

/* ——— greutate ——— */

const PRESETS = ["1,5", "3,5", "7,5", "12", "24"];
const MAX_T = 40;
const toNum = (s: string) => Number.parseFloat(s.replace(/\./g, "").replace(",", ".")) || 0;
const toText = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");

export function WeightField({ label, name, defaultValue, required, placeholder = "Câte tone", compact }: { label: string; name: string; defaultValue?: number; required?: boolean; placeholder?: string; compact?: boolean }) {
  const [value, setValue] = useState(defaultValue ? toText(defaultValue) : "");
  const [open, setOpen] = useState(false);
  const n = toNum(value);
  const ok = n > 0 && n <= MAX_T;
  const step = (k: number) => setValue(toText(Math.min(MAX_T, Math.max(0.5, n ? n + k : k > 0 ? 1 : 0.5))));
  const btn = "flex size-[50px] shrink-0 items-center justify-center rounded-[8px] border-[1.5px] border-[#D4D4D8] transition-colors hover:border-ink";
  const text = ok ? `${value} t` : placeholder;
  return (
    <WinField
      label={label}
      icon="weight"
      text={text}
      empty={!ok}
      open={open}
      setOpen={setOpen}
      notify={value}
      required={required}
      filled={ok}
      inputs={ok && <input type="hidden" name={name} value={value} />}
      width={350}
      compact={compact}
      footer={
        <WinFoot onDone={() => setOpen(false)}>
          {n > MAX_T ? <span className="text-brand-700">Cel mult {MAX_T} de tone</span> : `cel mult ${MAX_T} de tone`}
        </WinFoot>
      }
    >
      <div className="flex items-center gap-2.5 px-3 pt-3.5 pb-1">
        <button type="button" aria-label="Mai puțin" onClick={() => step(-1)} className={btn}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
            <path d="M5 12h14" />
          </svg>
        </button>
        <label className="flex min-w-0 flex-1 items-baseline justify-center gap-2">
          <input
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/[^\d.,]/g, "").slice(0, 5))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                setOpen(false);
              }
            }}
            inputMode="decimal"
            placeholder="0"
            aria-label={`${label}, în tone`}
            className="w-[96px] rounded-md border-b-2 border-[#D4D4D8] bg-transparent text-center font-logo text-[30px] leading-[1.2] outline-none placeholder:text-[#B4B4BB] focus:border-brand-600"
          />
          <span className="font-bold text-[#6B717A]">tone</span>
        </label>
        <button type="button" aria-label="Mai mult" onClick={() => step(1)} className={btn}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>
      {/* butoane strânse, ca rândul să încapă și în ferestrele înguste din filtre (290 px) */}
      <div className="flex gap-1.5 p-3 [&>button]:px-1.5 [&>button]:text-[14px]">
        {!required && (
          <WinChip
            on={!value}
            onClick={() => {
              setValue("");
              setOpen(false);
            }}
          >
            Oricât
          </WinChip>
        )}
        {(required ? PRESETS : PRESETS.slice(1)).map((p) => (
          <WinChip key={p} on={value === p} onClick={() => setValue(p)}>
            {p} t
          </WinChip>
        ))}
      </div>
    </WinField>
  );
}

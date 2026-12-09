"use client";

import { useEffect, useRef, useState } from "react";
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
  const btn = "flex size-[50px] shrink-0 items-center justify-center border-[1.5px] border-[#D4D4D8] transition-colors hover:border-ink";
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
            className="w-[96px] border-b-2 border-[#D4D4D8] bg-transparent text-center font-logo text-[30px] leading-[1.2] outline-none placeholder:text-[#B4B4BB] focus:border-brand-600"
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

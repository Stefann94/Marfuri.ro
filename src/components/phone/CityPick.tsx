"use client";

import { useEffect, useState } from "react";
import type { CityItem } from "@/lib/places";

export type City = { name: string; country: string };

/** Alegerea orașului pe telefon: scrii câteva litere și apeși pe orașul potrivit (căutare în toate țările din baza de date). */
export function CityPick({ value, onPick, quick, countryName, label, autoFocus }: { value?: City; onPick: (c: City | undefined) => void; quick: City[]; countryName: (code: string) => string; label: string; autoFocus?: boolean }) {
  const inQuick = value && quick.some((c) => c.name === value.name && c.country === value.country);
  const [q, setQ] = useState(value && !inQuick ? value.name : "");
  const [found, setFound] = useState<{ q: string; items: CityItem[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const needle = q.trim();
  const searching = needle.length >= 2 && value?.name !== needle;

  useEffect(() => {
    if (!searching) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/localitati?q=${encodeURIComponent(needle)}`, { signal: ctrl.signal });
        if (!r.ok) throw new Error();
        const j = await r.json();
        setFailed(false);
        setFound({ q: needle, items: j.cities ?? [] });
      } catch {
        if (!ctrl.signal.aborted) setFailed(true);
      }
    }, 200);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [needle, searching]);

  const pick = (c: City, typed: boolean) => {
    setQ(typed ? c.name : "");
    onPick({ name: c.name, country: c.country });
  };
  const row = (c: City & { region?: string | null }, typed: boolean, key: string | number) => (
    <button key={key} type="button" className="t-pick" aria-pressed={value?.name === c.name && value?.country === c.country} onClick={() => pick(c, typed)}>
      <span>
        {c.name}
        {typed && <small>{[c.region !== c.name ? c.region : null, countryName(c.country)].filter(Boolean).join(", ")}</small>}
      </span>
    </button>
  );

  return (
    <>
      <input
        className="t-in mt-[18px]"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          if (value) onPick(undefined);
        }}
        placeholder="Scrie orașul"
        aria-label={label}
        autoComplete="off"
        autoCapitalize="words"
        autoFocus={autoFocus}
        enterKeyHint="search"
      />
      {searching ? (
        <div className="t-ch" aria-live="polite">
          {failed ? (
            <p>Nu merge internetul acum. Mai încearcă o dată.</p>
          ) : found?.q !== needle ? (
            <p>Caut…</p>
          ) : found.items.length ? (
            found.items.slice(0, 6).map((c) => row(c, true, c.id))
          ) : (
            <p>Nu am găsit „{needle}”. Verifică cum e scris.</p>
          )}
        </div>
      ) : needle && value ? (
        <div className="t-ch">{row(value, true, "ales")}</div>
      ) : (
        <div className="t-ch t-ch-2">{quick.map((c) => row(c, false, c.name))}</div>
      )}
    </>
  );
}

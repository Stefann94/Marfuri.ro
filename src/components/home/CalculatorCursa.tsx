"use client";

import { useEffect, useState } from "react";
import type { CountryItem } from "@/lib/places";
import { PlaceField } from "@/components/cereri/PlaceField";
import { Field } from "@/components/cereri/ui";
import { Fuel } from "@/components/icons";
import type { Place } from "./PlacePicker";
import s from "./Sectiuni.module.css";

const num = (v: string) => Math.max(0, parseFloat(v.replace(",", ".")) || 0);
const fmt = (n: number) => new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 0 }).format(n);

/** „Cât te costă cursa?”: kilometri aproximativi între două orașe și motorina lor. */
export function CalculatorCursa({ countries }: { countries: CountryItem[] }) {
  const [from, setFrom] = useState<Place>();
  const [to, setTo] = useState<Place>();
  const [use, setUse] = useState("30");
  const [price, setPrice] = useState("");
  const [road, setRoad] = useState<{ key: string; km?: number; error?: string } | null>(null);

  const key =
    from?.text && to?.text && from.country && to.country
      ? new URLSearchParams({ din: from.country, oras_din: from.text, spre: to.country, oras_spre: to.text }).toString()
      : "";
  const same = !!key && from?.text === to?.text && from?.country === to?.country;

  useEffect(() => {
    if (!key || same) return;
    const ctrl = new AbortController();
    (async () => {
      try {
        const r = await fetch(`/api/distanta?${key}`, { signal: ctrl.signal });
        const j = await r.json();
        setRoad(j.ok ? { key, km: j.km } : { key, error: j.motiv });
      } catch {
        if (!ctrl.signal.aborted) setRoad({ key, error: "Nu merge internetul acum. Mai încearcă o dată." });
      }
    })();
    return () => ctrl.abort();
  }, [key, same]);

  const cur = !same && road?.key === key ? road : null;
  const km = cur?.km;
  const liters = km != null && num(use) ? (km * num(use)) / 100 : null;
  const cost = liters != null && num(price) ? liters * num(price) : null;
  const note = same
    ? "Alege două orașe diferite."
    : cur?.error
      ? cur.error
      : !key
        ? "Alege cele două orașe și calculăm pe loc."
        : km == null
          ? "Calculez…"
          : cost == null
            ? "Scrie consumul și prețul motorinei, ca să vezi costul."
            : "Kilometrii sunt aproximativi. Taxele de drum nu sunt incluse.";

  return (
    <>
      <div className={s.calc}>
        <PlaceField label="De unde" cityName="c_din" countryName="c_tara_din" countries={countries} allowWhole={false} placeholder="Alege orașul" onPlace={setFrom} />
        <PlaceField label="Până unde" cityName="c_spre" countryName="c_tara_spre" countries={countries} allowWhole={false} placeholder="Alege orașul" onPlace={setTo} />
        <Field label="Consum" htmlFor="c-consum">
          <div className={s.input}>
            <Fuel width={24} height={24} />
            <input id="c-consum" value={use} onChange={(e) => setUse(e.target.value)} inputMode="decimal" autoComplete="off" maxLength={5} />
            <small>litri / 100 km</small>
          </div>
        </Field>
        <Field label="Prețul motorinei" htmlFor="c-pret">
          <div className={s.input}>
            <Fuel width={24} height={24} />
            <input id="c-pret" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="ex. 7,50" inputMode="decimal" autoComplete="off" maxLength={6} />
            <small>lei / litru</small>
          </div>
        </Field>
      </div>
      <div className={s.totals} aria-live="polite">
        <p>
          <span>Distanță</span>
          <b>{km != null ? `≈ ${fmt(km)} km` : "–"}</b>
        </p>
        <p>
          <span>Motorină</span>
          <b>{liters != null ? `${fmt(liters)} litri` : "–"}</b>
        </p>
        <p>
          <span>Te costă</span>
          <b>{cost != null ? `${fmt(cost)} lei` : "–"}</b>
        </p>
      </div>
      <p className={s.note}>{note}</p>
    </>
  );
}

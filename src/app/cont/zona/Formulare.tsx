"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { PlaceField } from "@/components/cereri/PlaceField";
import { ButonLocatie } from "@/components/home/CampOras";
import type { Place } from "@/components/home/PlacePicker";
import { Check, Plus } from "@/components/icons";
import type { CountryItem } from "@/lib/places";
import type { Zone } from "@/lib/zona";
import { addRoute, saveZone, type ZoneState } from "@/lib/zona-actions";
import a from "@/components/home/Aproape.module.css";
import s from "./zona.module.css";

const KM = [
  ["50", "50 km"],
  ["100", "100 km"],
  ["200", "200 km"],
  ["tara", "Toată țara"],
] as const;
const WANT = [
  ["marfa", "Marfă pentru camionul meu"],
  ["camioane", "Camioane pentru marfa mea"],
  ["ambele", "Amândouă"],
] as const;

function Choices({ name, options, value }: { name: string; options: readonly (readonly [string, string])[]; value: string }) {
  return (
    <div className={s.choices}>
      {options.map(([v, label]) => (
        <label key={v}>
          <input type="radio" name={name} value={v} defaultChecked={v === value} />
          <span>
            <Check width={20} height={20} strokeWidth={3.2} />
            {label}
          </span>
        </label>
      ))}
    </div>
  );
}

const Err = ({ text }: { text?: string }) =>
  text ? (
    <p className={a.err} role="alert">
      {text}
    </p>
  ) : null;

/* Trimitem datele din onSubmit, nu din action: altfel React golește câmpurile după salvare. */
const send = (action: (fd: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  startTransition(() => action(fd));
};

export function ZonaForm({ countries, zone }: { countries: CountryItem[]; zone: Zone | null }) {
  const [state, action, pending] = useActionState<ZoneState, FormData>(saveZone, {});
  const [place, setPlace] = useState<Place | undefined>(zone ? { text: zone.city, country: zone.country } : undefined);
  const [err, setErr] = useState("");
  const [dirty, setDirty] = useState(false);
  const save = send(action);
  return (
    <form
      onInput={() => setDirty(true)}
      onSubmit={(e) => {
        setErr("");
        setDirty(false);
        save(e);
      }}
    >
      <section className={s.part}>
        <h2>Unde ești?</h2>
        <div className={`${s.row} ${a.joined}`}>
          <div className={a.field}>
            <PlaceField bare key={`${place?.country}|${place?.text}`} label="Orașul tău" cityName="oras" countryName="tara" countries={countries} defaultPlace={place} placeholder="Alege orașul" allowWhole={false} onPlace={setPlace} />
          </div>
          <ButonLocatie
            onPlace={(p) => {
              setPlace(p);
              setDirty(true);
            }}
            onError={setErr}
          />
        </div>
        <Err text={err || (dirty ? undefined : state.error)} />
        <h3>Cât de departe cauți?</h3>
        <Choices name="km" options={KM} value={zone ? String(zone.radiusKm ?? "tara") : "100"} />
      </section>
      <section className={s.part}>
        <h2>Ce vrei să vezi?</h2>
        <Choices name="vreau" options={WANT} value={zone?.want ?? "ambele"} />
      </section>
      <div className={s.save}>
        <button type="submit" className={a.btn} disabled={pending}>
          {pending ? "Salvez…" : "Salvează"}
        </button>
        {state.ok && !pending && !dirty && (
          <span role="status">
            <Check width={22} height={22} strokeWidth={3} />
            Salvat.
          </span>
        )}
      </div>
    </form>
  );
}

export function RutaNoua({ countries }: { countries: CountryItem[] }) {
  const [state, action, pending] = useActionState<ZoneState, FormData>(addRoute, {});
  return (
    <form onSubmit={send(action)}>
      <div className={s.row}>
        <div className={a.field}>
          <PlaceField label="De unde" cityName="din_oras" countryName="din_tara" countries={countries} placeholder="Alege locul" allowWhole />
        </div>
        <div className={a.field}>
          <PlaceField label="Până unde" cityName="spre_oras" countryName="spre_tara" countries={countries} placeholder="Alege locul" allowWhole />
        </div>
        <button type="submit" className={a.locate} disabled={pending}>
          <Plus width={24} height={24} strokeWidth={3} />
          {pending ? "Adaug…" : "Adaugă ruta"}
        </button>
      </div>
      <Err text={state.error} />
    </form>
  );
}

"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import type { CountryItem } from "@/lib/places";
import { PlaceField } from "@/components/cereri/PlaceField";
import { setCity, type ZoneState } from "@/lib/zona-actions";
import type { Place } from "./PlacePicker";
import s from "./Aproape.module.css";

const Target = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden>
    <circle cx="12" cy="12" r="3.5" />
    <circle cx="12" cy="12" r="7.5" />
    <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
  </svg>
);

/** „Folosește locația mea”: cere locația de la browser și găsește cel mai apropiat oraș. */
export function ButonLocatie({ onPlace, onError, busy }: { onPlace: (p: Place) => void; onError: (t: string) => void; busy?: boolean }) {
  const [wait, setWait] = useState(false);
  const fail = () => {
    setWait(false);
    onError("Nu am putut afla locația. Alege orașul din listă.");
  };
  const locate = () => {
    onError("");
    if (!navigator.geolocation) return fail();
    setWait(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const r = await fetch(`/api/localitati?lat=${coords.latitude.toFixed(3)}&lng=${coords.longitude.toFixed(3)}`);
          const { city } = await r.json();
          if (!city) return fail();
          setWait(false);
          onPlace({ text: city.name, country: city.country });
        } catch {
          fail();
        }
      },
      fail,
      { timeout: 12_000, maximumAge: 600_000 },
    );
  };
  return (
    <button type="button" className={s.locate} onClick={locate} disabled={wait || busy}>
      <Target />
      {wait ? (
        "Caut…"
      ) : (
        <>
          <span className={s.long}>Folosește locația mea</span>
          <span className={s.short}>Locația mea</span>
        </>
      )}
    </button>
  );
}

const SCHIMBA = "mf-schimba-oras";

/** Linkul „Schimbă orașul”: arată din nou câmpul de sus. */
export function SchimbaOras({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(SCHIMBA))}>
      Schimbă orașul
    </button>
  );
}

/** Orașul, ales direct pe prima pagină. Se salvează imediat ce e ales.
    `ascuns`: orașul e deja ales, așa că nu-l mai cerem; câmpul apare doar la „Schimbă orașul”.
    `inline`: pe PC, mic, pe rândul titlului („Oferte noi lângă [oraș] · Locația mea”). */
export function CampOras({ countries, place, ascuns = false, inline = false }: { countries: CountryItem[]; place?: Place; ascuns?: boolean; inline?: boolean }) {
  const [state, action, pending] = useActionState<ZoneState, FormData>(setCity, {});
  const [cur, setCur] = useState(place);
  const [err, setErr] = useState("");
  const [arata, setArata] = useState(!ascuns);
  useEffect(() => {
    if (!ascuns) return;
    const on = () => setArata(true);
    window.addEventListener(SCHIMBA, on);
    return () => window.removeEventListener(SCHIMBA, on);
  }, [ascuns]);
  // după ce l-a ales, câmpul se ascunde din nou
  useEffect(() => {
    if (state.ok && ascuns) setArata(false);
  }, [state, ascuns]);
  const pick = (p: Place) => {
    if (!p.country || !p.text || p.whole) return;
    setErr("");
    setCur(p);
    const fd = new FormData();
    fd.set("oras", p.text);
    fd.set("tara", p.country);
    startTransition(() => action(fd));
  };
  const error = err || state.error;
  if (!arata) return null;
  return (
    <div className={`${s.city} ${inline ? s.inline : ""}`}>
      <div className={`${s.cityRow} ${s.joined}`}>
        <div className={s.field}>
          <PlaceField key={`${cur?.country}|${cur?.text}`} label="În ce oraș ești?" cityName="oras" countryName="tara" countries={countries} defaultPlace={cur} placeholder="Alege orașul" allowWhole={false} onPlace={pick} />
        </div>
        <ButonLocatie onPlace={pick} onError={setErr} busy={pending} />
      </div>
      {error && (
        <p className={s.err} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

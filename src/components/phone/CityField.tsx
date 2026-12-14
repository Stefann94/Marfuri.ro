"use client";

import { useEffect, useRef } from "react";
import type { CountryItem } from "@/lib/places";
import { PlaceField } from "@/components/cereri/PlaceField";
import type { City } from "./CityPick";

const same = (a: City | undefined, b: City) => a?.name === b.name && a.country === b.country;

/** Orașul, la publicarea pe telefon: câmpul cu listă și căutare (același ca pe prima pagină), iar sub el câteva orașe mari, la o apăsare. */
export function CityField({ value, onPick, quick, countries, label, reveal }: { value?: City; onPick: (c: City) => void; quick: City[]; countries: CountryItem[]; label: string; /** când apare, pagina se derulează până se vede (altfel rămâne sub bara de jos pe ecranele mici) */ reveal?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reveal) box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [reveal]);
  return (
    <div ref={box} className="t-city">
      <PlaceField
        key={value ? `${value.country}|${value.name}` : ""}
        bare
        label={label}
        cityName="oras"
        countryName="tara"
        countries={countries}
        defaultPlace={value && { text: value.name, country: value.country }}
        placeholder="Alege orașul"
        allowWhole={false}
        onPlace={(p) => p.country && onPick({ name: p.text, country: p.country })}
      />
      {quick.length > 0 && (
        <>
          <p className="t-f">Orașe mari</p>
          <div className="t-ch t-ch-2">
            {quick.map((c) => (
              <button key={c.name} type="button" className="t-pick" aria-pressed={same(value, c)} onClick={() => onPick(c)}>
                {c.name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

"use client";

import { useRef, useState } from "react";
import type { CountryItem } from "@/lib/places";
import type { Place } from "@/components/home/PlacePicker";
import { PlaceField } from "./PlaceField";

/** „De unde” și „Până unde” din filtre, cu butonul care le schimbă între ele. */
export function PlacePair({ countries, from, to, compact }: { countries: CountryItem[]; from?: Place; to?: Place; compact?: boolean }) {
  // ce e ales acum în fiecare câmp; la schimb, câmpurile repornesc cu valorile inversate
  const cur = useRef<{ from?: Place; to?: Place }>({ from, to });
  const [start, setStart] = useState<{ n: number; from?: Place; to?: Place }>({ n: 0, from, to });

  const swap = () => {
    const next = { from: cur.current.to, to: cur.current.from };
    cur.current = next;
    setStart((s) => ({ n: s.n + 1, ...next }));
  };

  return (
    <>
      <PlaceField
        key={`din-${start.n}`}
        label="De unde"
        cityName="oras_din"
        countryName="din"
        countries={countries}
        defaultPlace={start.from}
        onPlace={(p) => (cur.current.from = p)}
        placeholder="Oriunde"
        compact={compact}
      />
      {/* eticheta „Până unde” cu linkul „Inversează” în dreapta ei; câmpul e fără etichetă proprie */}
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-extrabold tracking-[0.06em] text-[#4A4F57] uppercase">Până unde</span>
          <button
            type="button"
            onClick={swap}
            aria-label="Inversează „De unde” și „Până unde”"
            className="inline-flex items-center gap-[5px] text-[12.5px] font-bold text-[#6B717A] transition-colors hover:text-brand-600"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
              className="transition-transform duration-200"
              style={{ transform: `rotate(${start.n * 180}deg)` }}
            >
              <path d="M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4" />
            </svg>
            Inversează
          </button>
        </div>
        <PlaceField
          key={`spre-${start.n}`}
          label="Până unde"
          cityName="oras_spre"
          countryName="spre"
          countries={countries}
          defaultPlace={start.to}
          onPlace={(p) => (cur.current.to = p)}
          placeholder="Oriunde"
          compact={compact}
          bare
        />
      </div>
    </>
  );
}

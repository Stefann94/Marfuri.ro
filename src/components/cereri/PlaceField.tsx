"use client";

import { useId, useState } from "react";
import type { CountryItem } from "@/lib/places";
import { PlacePicker, type Place } from "@/components/home/PlacePicker";
import { CountryBadge } from "@/components/home/HeroPopover";
import { WinField } from "./Win";

/**
 * Câmp de locație pentru paginile de cereri (formulare și filtre): țara, apoi orașele ei, în fereastra comună.
 * Valoarea pleacă în formular prin `cityName` (orașul; gol la „Toată țara”) și `countryName` (codul țării).
 */
export function PlaceField({
  label,
  cityName,
  countryName,
  countries,
  defaultPlace,
  placeholder = "Alege țara și orașul",
  required = false,
  optional,
  allowWhole = !required,
  compact = false,
  bare = false,
  big = false,
  flip = false,
  onPlace,
}: {
  label: string;
  cityName: string;
  countryName: string;
  countries: CountryItem[];
  defaultPlace?: Place;
  placeholder?: string;
  /** orașul e obligatoriu (la publicare) */
  required?: boolean;
  optional?: boolean;
  allowWhole?: boolean;
  /** varianta mai joasă (44px), pentru formularul de căutare de pe /marfuri și /camioane */
  compact?: boolean;
  /** fără eticheta de deasupra (o pune pagina) */
  bare?: boolean;
  /** câmp înalt cu text mare; „Toată țara” apare ca etichetă lângă nume */
  big?: boolean;
  flip?: boolean;
  /** anunță părintele ce s-a ales (pentru butonul de schimb din filtre) */
  onPlace?: (p: Place) => void;
}) {
  const id = useId();
  const [place, setPlace] = useState<Place>(defaultPlace ?? { text: "" });
  const [open, setOpen] = useState(false);
  const empty = !place.text;
  const city = place.whole ? "" : place.text.trim();

  return (
    <WinField
      label={label}
      optional={optional}
      icon="pin"
      text={empty ? placeholder : place.whole && !big ? <>Toată țara - {place.text}</> : place.text}
      ariaText={empty ? placeholder : place.text}
      empty={empty}
      end={
        !empty && place.whole && big ? (
          <span className="shrink-0 bg-[#EEEEF0] px-[7px] py-0.5 text-[12px] font-extrabold whitespace-nowrap text-[#3A404A]">toată țara</span>
        ) : (
          !empty && place.country && !place.whole && <CountryBadge code={place.country} />
        )
      }
      open={open}
      setOpen={setOpen}
      notify={`${place.country ?? ""}|${city}|${place.whole ? 1 : 0}`}
      required={required}
      filled={!!city}
      inputs={
        <>
          {city && <input type="hidden" name={cityName} value={city} />}
          {place.country && <input type="hidden" name={countryName} value={place.country} />}
        </>
      }
      width={360}
      bare={bare}
      compact={compact}
      big={big}
      flip={flip}
    >
      <PlacePicker
        which={`${id}-pp`}
        place={place}
        countries={countries}
        onPick={(p) => {
          setPlace(p);
          onPlace?.(p);
          setOpen(false);
        }}
        allowWhole={allowWhole}
        // în filtre lista crește cu ecranul (~8 țări pe laptop), dar nu sub 240 px și nu peste 368 px
        listMax={compact ? "clamp(240px, calc(100dvh - 330px), 368px)" : 240}
      />
    </WinField>
  );
}

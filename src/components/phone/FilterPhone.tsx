"use client";

import Link from "next/link";
import { useState } from "react";
import { CityPick, type City } from "./CityPick";
import { Sheet } from "./Sheet";
import { TIc } from "./ui";

/** Un singur buton de filtrare; foaia întreabă doar de unde și până unde. */
export function FilterPhone({ action, summary, total, countries, from, to, submit }: { action: string; summary?: string; total: string; countries: { code: string; name: string }[]; from?: City; to?: City; submit: string }) {
  const [open, setOpen] = useState(false);
  const [a, setA] = useState<City | undefined>(from);
  const [b, setB] = useState<City | undefined>(to);
  const countryName = (code: string) => countries.find((c) => c.code === code)?.name ?? code;
  return (
    <>
      <button type="button" className="t-flt" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <TIc n="search" size={30} w={2.4} />
        <span>
          <b>{summary ?? "Alege de unde și până unde"}</b>
          <small>{summary ? `${total} · apasă ca să schimbi` : `Acum vezi tot: ${total}`}</small>
        </span>
      </button>
      {summary && (
        <Link href={action} className="t-more !mt-0 mb-4">
          <TIc n="x" size={24} w={2.6} />
          Arată tot
        </Link>
      )}
      <Sheet open={open} title="Ce cauți?" onClose={() => setOpen(false)}>
        <form action={action}>
          <p className="t-f">De unde</p>
          <CityPick value={a} onPick={setA} quick={[]} countryName={countryName} label="De unde" />
          <p className="t-f">Până unde</p>
          <CityPick value={b} onPick={setB} quick={[]} countryName={countryName} label="Până unde" />
          {a && (
            <>
              <input type="hidden" name="din" value={a.country} />
              <input type="hidden" name="oras_din" value={a.name} />
            </>
          )}
          {b && (
            <>
              <input type="hidden" name="spre" value={b.country} />
              <input type="hidden" name="oras_spre" value={b.name} />
            </>
          )}
          <button type="submit" className="t-b mt-5">
            <TIc n="search" size={27} w={2.4} />
            {submit}
          </button>
        </form>
      </Sheet>
    </>
  );
}

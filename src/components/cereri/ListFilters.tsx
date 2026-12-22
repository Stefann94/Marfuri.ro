import Link from "next/link";
import { getRef } from "@/lib/ref";
import type { CountryItem } from "@/lib/places";
import { todayISO } from "@/lib/format";
import { DateField } from "./DateField";
import { SelectField, WeightField } from "./PickFields";
import { PlacePair } from "./PlacePair";
import { startPlace } from "@/lib/start-place";
import { Skew, btnCls } from "./ui";

export type ListParams = { from?: string; to?: string; fromCity?: string; toCity?: string; date?: string; vehicle?: string; weight?: number; verified?: boolean };

/** Filtrele din stânga listelor (formular GET, merge și fără JavaScript).
    Pe PC coloana e compactă și stă lipită sus doar când încape toată pe ecran (de ex. laptop 15,6" cu 125% din Windows);
    pe ecrane mai joase derulează cu pagina, ca butonul să poată fi apăsat mereu.
    Ferestrele câmpurilor de aici sunt mai înguste (290 px), pe măsura coloanei. */
export async function ListFilters({ action, p, weightLabel, countries }: { action: string; p: ListParams; weightLabel: string; countries: CountryItem[] }) {
  const { vehicles } = await getRef();
  const n = [p.from || p.fromCity, p.to || p.toCity, p.date, p.vehicle, p.weight, p.verified].filter(Boolean).length;
  // lipită sus doar dacă încape toată pe ecran (bara de sus + coloana ≈ 690 px pe ecrane late, 745 px pe cele de 1024–1279)
  return (
    <div className="lg:top-[165px] xl:top-[112px] lg:[@media(min-height:745px)]:sticky xl:[@media(min-height:690px)]:sticky">
      {/* Pe ecrane înguste filtrele stau ascunse sub un buton, ca rezultatele să apară imediat (merge fără JavaScript). */}
      <input type="checkbox" id="arata-filtre" className="peer sr-only" />
      <label
        htmlFor="arata-filtre"
        className="flex cursor-pointer items-center justify-between border border-[#BFCDDD] bg-white px-[18px] py-3.5 font-logo text-base peer-checked:border-b-0 peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500 lg:hidden"
      >
        <span>Filtrează{n > 0 && <span className="ml-2 rounded-full bg-brand-600 px-2 py-0.5 font-sans text-xs font-bold text-white">{n}</span>}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </label>
      <form
        action={action}
        className="hidden flex-col border border-[#BFCDDD] bg-white [--win-w:290px] peer-checked:flex peer-checked:border-t-0 lg:flex lg:rounded-xl lg:shadow-[0_1px_2px_rgb(16_18_22/0.06),0_10px_22px_-16px_rgb(16_18_22/0.4)]"
      >
        <div className="flex flex-col gap-3 px-4 pt-4 pb-3">
          {/* PC: titlul pe o bandă bleumarin, ca antet al casetei */}
          <div className="hidden items-baseline justify-between lg:-mx-4 lg:-mt-4 lg:mb-1.5 lg:flex lg:rounded-t-[11px] lg:bg-[#0E2A47] lg:px-4 lg:py-[13px]">
            <h2 className="font-logo text-base font-normal tracking-normal lg:text-white">Filtrează</h2>
            {n > 0 && (
              <Link href={action} className="text-[13px] font-bold text-brand-600 hover:underline hover:underline-offset-[3px] lg:text-[#FF9A92]">
                Șterge tot
              </Link>
            )}
          </div>
          <PlacePair countries={countries} from={startPlace(p.from, p.fromCity, countries)} to={startPlace(p.to, p.toCity, countries)} compact />
          <DateField label="De la data" name="data" today={todayISO()} defaultValue={p.date} compact />
          <WeightField label={weightLabel} name="tone" defaultValue={p.weight} placeholder="Oricât" compact />
          <SelectField
            label="Tip camion"
            name="vehicul"
            icon="truck"
            defaultValue={p.vehicle ?? ""}
            options={[{ value: "", label: "Oricare" }, ...vehicles.filter((v) => v.common).map((v) => ({ value: v.slug, label: v.short }))]}
            compact
          />
          <label className="inline-flex cursor-pointer items-center gap-[9px] text-[14.5px] font-semibold">
            <input type="checkbox" name="verificat" value="1" defaultChecked={p.verified} className="peer sr-only" />
            <span className="flex size-5 items-center justify-center border-[1.5px] border-[#B4B4BB] bg-white text-transparent peer-checked:border-brand-600 peer-checked:bg-brand-600 peer-checked:text-white">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            </span>
            Doar firme verificate ANAF
          </label>
        </div>
        <div className="border-t border-[#BFCDDD] px-4 pt-3 pb-4">
          <button type="submit" className={`${btnCls("md", "dark")} h-11 w-full`}>
            <Skew tone="dark" />
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            Arată rezultatele
          </button>
          {n > 0 && (
            <Link href={action} className="mt-2.5 block text-center text-sm font-bold text-brand-600 underline underline-offset-[3px] lg:hidden">
              Șterge filtrele
            </Link>
          )}
        </div>
      </form>
    </div>
  );
}

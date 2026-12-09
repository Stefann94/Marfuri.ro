import type { CountryItem } from "@/lib/places";
import { todayISO } from "@/lib/format";
import { DateField } from "./cereri/DateField";
import { SelectField } from "./cereri/PickFields";
import { PlaceField } from "./cereri/PlaceField";
import { startPlace } from "@/lib/start-place";
import { getRef } from "@/lib/ref";
import type { Filters } from "@/lib/queries";
import { Box, Search, Truck } from "./icons";

/**
 * Formular GET simplu, funcționează fără JavaScript.
 * Cele două butoane trimit același formular spre /marfuri sau /camioane (formAction).
 */
export async function SearchForm({ defaults, mode = "both", countries }: { defaults?: Partial<Filters>; mode?: "both" | "loads" | "trucks"; countries: CountryItem[] }) {
  const d = defaults ?? {};
  const { vehicles: VEHICLES } = await getRef();
  return (
    <form method="get" action={mode === "trucks" ? "/camioane" : "/marfuri"} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_11.5rem_11.5rem_auto] lg:items-end">
      <div className="min-w-0">
        <span className="field-label">De la</span>
        <PlaceField bare compact label="De la" cityName="oras_din" countryName="din" countries={countries} defaultPlace={startPlace(d.from, d.fromCity, countries)} placeholder="Oricare" />
      </div>
      <div className="min-w-0">
        <span className="field-label">Până la</span>
        <PlaceField bare compact label="Până la" cityName="oras_spre" countryName="spre" countries={countries} defaultPlace={startPlace(d.to, d.toCity, countries)} placeholder="Oricare" />
      </div>
      <div className="min-w-0">
        <span className="field-label">Data</span>
        <DateField bare compact label="Data" name="data" today={todayISO()} defaultValue={d.date} />
      </div>
      <div className="min-w-0">
        <span className="field-label">Vehicul</span>
        <SelectField bare compact label="Vehicul" name="vehicul" icon="truck" defaultValue={d.vehicle ?? ""} options={[{ value: "", label: "Orice tip" }, ...VEHICLES.map((v) => ({ value: v.slug, label: v.short }))]} />
      </div>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
        {mode !== "trucks" && (
          <button type="submit" formAction="/marfuri" className="btn btn-primary h-11 flex-1 lg:flex-none">
            {mode === "both" ? <Box width={18} height={18} /> : <Search />}
            {mode === "both" ? "Caută marfă" : "Caută"}
          </button>
        )}
        {mode !== "loads" && (
          <button type="submit" formAction="/camioane" className={`btn h-11 flex-1 lg:flex-none ${mode === "both" ? "btn-accent" : "btn-primary"}`}>
            {mode === "both" ? <Truck width={18} height={18} /> : <Search />}
            {mode === "both" ? "Caută camioane" : "Caută"}
          </button>
        )}
      </div>
    </form>
  );
}

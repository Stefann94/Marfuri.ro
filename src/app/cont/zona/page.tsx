import type { Metadata } from "next";
import { Band } from "@/components/Band";
import { CereriShell } from "@/components/cereri/pages";
import { Ruta } from "@/components/home/Ruta";
import { loadsOf, trucksOf } from "@/components/phone/ui";
import { requireUser } from "@/lib/auth";
import { listCountries } from "@/lib/places";
import { zoneCounts } from "@/lib/recomandari";
import { getRef } from "@/lib/ref";
import { getRoutes, getZone, type End } from "@/lib/zona";
import { deleteRoute } from "@/lib/zona-actions";
import { RutaNoua, ZonaForm } from "./Formulare";
import s from "./zona.module.css";

export const metadata: Metadata = { title: "Zona și rutele mele", robots: { index: false, follow: false } };

export default async function ZonaPage() {
  const user = await requireUser("/cont/zona");
  const [zone, routes, countries, { countryName }] = await Promise.all([getZone(user.id), getRoutes(user.id), listCountries(), getRef()]);
  const n = await zoneCounts(zone, routes, user.company.id);
  const name = (e: End) => e.city ?? countryName(e.country);
  const some = (n: number) => (n ? loadsOf(n) : "Nicio marfă");
  const near = (x: { loads: number; trucks: number }) => (zone?.want === "camioane" ? (x.trucks ? trucksOf(x.trucks) : "Niciun camion") : zone?.want === "marfa" ? some(x.loads) : `${some(x.loads)} și ${x.trucks ? trucksOf(x.trucks) : "niciun camion"}`);

  return (
    <CereriShell band={<Band img="drona" crumbs={<>Acasă / Contul meu / Zona și rutele mele</>} title="Zona și rutele mele" sub="După ele alegem ofertele de pe prima pagină." />}>
      <div className={s.page}>
        <div className={s.form}>
          <ZonaForm countries={countries} zone={zone} />

          <section id="rute" className={s.part}>
            <h2>Rutele pe care le faci des</h2>
            {routes.map((r) => (
              <div key={r.id} className={s.route}>
                <Ruta from={name(r.from)} fromCountry={r.from.city ? r.from.country : null} to={name(r.to)} toCountry={r.to.city ? r.to.country : null} />
                <span>Dus-întors</span>
                <form action={deleteRoute.bind(null, r.id)}>
                  <button type="submit" aria-label={`Șterge ruta ${name(r.from)} – ${name(r.to)}`}>
                    Șterge
                  </button>
                </form>
              </div>
            ))}
            <RutaNoua key={routes.length} countries={countries} />
          </section>
        </div>

        <aside className={s.side}>
          <h2>Ce găsim pentru tine acum</h2>
          {zone ? (
            <p>
              <b>{near(n.near)}</b>
              {zone.radiusKm == null ? `în toată țara (${countryName(zone.country)})` : `la cel mult ${zone.radiusKm} km de ${zone.city}`}
            </p>
          ) : (
            <p>Alege orașul în care ești și apasă „Salvează”.</p>
          )}
          {routes.map((r, i) => (
            <p key={r.id}>
              <b>{some(n.perRoute[i])}</b>
              {name(r.from)} – {name(r.to)}, dus-întors
            </p>
          ))}
          <p>Orașul și rutele tale nu se văd la alte firme.</p>
        </aside>
      </div>
    </CereriShell>
  );
}

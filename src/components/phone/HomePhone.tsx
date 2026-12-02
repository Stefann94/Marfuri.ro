import Link from "next/link";
import { getImageProps, type StaticImageData } from "next/image";
import { listOpenLoads, listOpenTrucks } from "@/lib/cereri";
import { getRef } from "@/lib/ref";
import type { Faq } from "@/components/ui";
import camionImg from "../../../public/brand/hero-camion.webp";
import marfaImg from "../../../public/brand/hero-marfa.webp";
import { ChoiceCards } from "./ChoiceCards";
import { TIc, TLoadCard, TTruckCard, loadsOf, trucksOf } from "./ui";

const EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/** Poza se descarcă doar pe telefon (pe PC rămâne un pixel gol). */
function PhonePhoto({ src }: { src: StaticImageData }) {
  const { props } = getImageProps({ src, alt: "", sizes: "170vw", quality: 75 });
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={props.srcSet} sizes={props.sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={EMPTY} alt="" width={props.width} height={props.height} decoding="async" fetchPriority="high" />
    </picture>
  );
}

/** Prima pagină pe telefon: o singură alegere, apoi pe scurt ce e nou. */
export async function HomePhone({ routes, faq }: { routes: { from: string; to: string; n: number }[]; faq: Faq[] }) {
  const [ref, loads, trucks] = await Promise.all([getRef(), listOpenLoads({ page: 1 }), listOpenTrucks({ page: 1 })]);
  return (
    <div className="t-home t-tel">
      <div className="t-choose">
        <h1 className="t-h1">Ce ai?</h1>
        <ChoiceCards loads={loadsOf(loads.total)} trucks={trucksOf(trucks.total)} camion={<PhonePhoto src={camionImg} />} marfa={<PhonePhoto src={marfaImg} />} />
      </div>

      <section className="t-sec">
        <h2 className="t-h2">Cea mai nouă marfă</h2>
        {loads.items.slice(0, 3).map((l) => (
          <TLoadCard key={l.id} l={l} n={ref} />
        ))}
        <Link href="/am-camion-liber" className="t-more">
          Vezi toate: {loadsOf(loads.total)}
          <TIc n="chev" size={24} />
        </Link>
      </section>

      <section className="t-sec">
        <h2 className="t-h2">Camioane libere</h2>
        {trucks.items.slice(0, 2).map((t) => (
          <TTruckCard key={t.id} t={t} n={ref} verified={t.verified} />
        ))}
        <Link href="/am-marfa" className="t-more">
          Vezi toate: {trucksOf(trucks.total)}
          <TIc n="chev" size={24} />
        </Link>
      </section>

      <section className="t-sec">
        <h2 className="t-h2">Verifică o firmă</h2>
        <form action="/firme" className="t-box">
          <label className="sr-only" htmlFor="t-verifica">Numele sau CUI-ul firmei</label>
          <input id="t-verifica" name="q" className="t-in !mt-0" placeholder="Numele sau CUI-ul firmei" autoComplete="off" />
          <button type="submit" className="t-b mt-3.5">
            <TIc n="shield" size={26} />
            Verifică
          </button>
        </form>
      </section>

      <section className="t-sec">
        <h2 className="t-h2">Cum merge</h2>
        <ol className="t-box t-steps">
          {["Alegi: am camion sau am marfă", "Vezi ofertele sau publici a ta", "Vă sunați și stabiliți cursa"].map((s, i) => (
            <li key={s}>
              <i>{i + 1}</i>
              {s}
            </li>
          ))}
        </ol>
      </section>

      <section className="t-sec">
        <h2 className="t-h2">Rute căutate</h2>
        {routes.slice(0, 4).map((r) => (
          <Link key={`${r.from}-${r.to}`} href={ref.routePath(r.from, r.to)} className="t-rl">
            {ref.countryName(r.from)} → {ref.countryName(r.to)}
            <TIc n="chev" size={24} />
          </Link>
        ))}
      </section>

      <section className="t-sec">
        <h2 className="t-h2">Întrebări</h2>
        {faq.map((f) => (
          <details key={f.q} className="t-faq">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>
    </div>
  );
}

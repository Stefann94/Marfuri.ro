import Link from "next/link";
import { getImageProps, type StaticImageData } from "next/image";
import autostradaImg from "../../../public/brand/tel-autostrada.webp";
import { siteStats } from "@/lib/queries";
import { fmtInt } from "@/lib/format";
import { TIc } from "./ui";

const EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/** Poza se descarcă doar pe telefon (pe PC rămâne un pixel gol). Decupată cu mult cer sus, pentru titlu. */
function PhonePhoto({ src }: { src: StaticImageData }) {
  const { props } = getImageProps({ src, alt: "", sizes: "100vw", quality: 75 });
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={props.srcSet} sizes={props.sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={EMPTY} alt="" width={props.width} height={props.height} decoding="async" fetchPriority="high" />
    </picture>
  );
}

/** Hero-ul primei pagini pe telefon: o poză cu titlul pe cer, o casetă cu „Am camion” / „Am marfă” și butoanele de publicare. */
export async function HomePhone() {
  const st = await siteStats();
  const rows = [
    { k: "camion", href: "/marfuri", icon: "box", title: "Am camion", sub: "Caut marfă de dus", n: st.loads },
    { k: "marfa", href: "/camioane", icon: "truck", title: "Am marfă", sub: "Caut un camion liber", n: st.trucks },
  ] as const;
  return (
    <section className="t-home t-tel t-hero" aria-labelledby="t-hero-h">
      <div className="t-hero-ph">
        <PhonePhoto src={autostradaImg} />
        <div className="t-hero-t">
          <h1 id="t-hero-h">Marfă și camioane libere, în toată Europa</h1>
          <p>
            <TIc n="shield" size={15} w={2.2} />
            De la firme verificate la ANAF
          </p>
        </div>
      </div>
      <div className="t-hero-card">
        {rows.map((r) => (
          <Link key={r.k} href={r.href} className={`t-hero-row t-hero-${r.k}`}>
            <span className="t-hero-ri">
              <TIc n={r.icon} size={22} w={2} />
            </span>
            <span className="t-hero-rt">
              <b>{r.title}</b>
              <small>{r.sub}</small>
            </span>
            <em>{fmtInt(r.n)}</em>
            <TIc n="chev" size={18} w={2.4} />
          </Link>
        ))}
      </div>
      <div className="t-hero-pub">
        <Link href="/publica/camion">
          <TIc n="plus" size={16} w={2.6} />
          Anunță camionul liber
        </Link>
        <Link href="/publica/marfa">
          <TIc n="plus" size={16} w={2.6} />
          Publică marfa
        </Link>
      </div>
    </section>
  );
}

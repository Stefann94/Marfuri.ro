import Link from "next/link";
import { getImageProps, type StaticImageData } from "next/image";
import camionImg from "../../../public/brand/tel-camion.webp";
import marfaImg from "../../../public/brand/tel-marfa.webp";
import { TIc } from "./ui";

const EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/** Poza se descarcă doar pe telefon (pe PC rămâne un pixel gol). Decupată pe înălțime, special pentru placa de telefon. */
function PhonePhoto({ src }: { src: StaticImageData }) {
  const { props } = getImageProps({ src, alt: "", sizes: "55vw", quality: 75 });
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={props.srcSet} sizes={props.sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={EMPTY} alt="" width={props.width} height={props.height} decoding="async" fetchPriority="high" />
    </picture>
  );
}

const TILES = [
  { k: "camion", href: "/marfuri", title: "Am camion", see: "Vezi mărfuri", img: camionImg, pub: "/publica/camion", pubText: "Anunță camionul liber" },
  { k: "marfa", href: "/camioane", title: "Am marfă", see: "Vezi camioanele", img: marfaImg, pub: "/publica/marfa", pubText: "Publică marfa" },
] as const;

/** Hero-ul primei pagini pe telefon: cele două poze de pe PC, una lângă alta, tăiate pe diagonală; sub fiecare, linkul de publicare. */
export function HomePhone() {
  return (
    <section className="t-home t-tel t-hero" aria-label="Am camion sau am marfă">
      <div className="t-hero-tiles">
        {TILES.map((t) => (
          <Link key={t.k} href={t.href} className={`t-tile t-tile-${t.k}`}>
            <PhonePhoto src={t.img} />
            <span className="t-tile-t">
              <span className="t-tile-h">{t.title}</span>
              <span className="t-tile-go">
                {t.see}
                <TIc n="next" size={13} w={2.6} />
              </span>
            </span>
          </Link>
        ))}
      </div>
      <div className="t-hero-pub">
        {TILES.map((t) => (
          <Link key={t.k} href={t.pub}>
            <TIc n="plus" size={13} w={2.6} />
            <span>{t.pubText}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

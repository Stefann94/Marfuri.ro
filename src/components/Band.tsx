import { getImageProps, type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import camion from "../../public/brand/intra-in-cont.webp";
import drona from "../../public/brand/hero-drona.jpg";
import marfa from "../../public/brand/hero-marfa.webp";
import paleti from "../../public/brand/banner-paleti.webp";
import autostrada from "../../public/brand/banner-autostrada.webp";
import camioane from "../../public/brand/banner-camioane-2.webp";
import firma from "../../public/brand/banda-firme.webp";
import s from "./Band.module.css";

const PHOTOS: Record<"camion" | "camionLiber" | "camioane" | "marfa" | "paleti" | "drona" | "autostrada" | "firma", StaticImageData> = { camion, camionLiber: camion, camioane, marfa, paleti, drona, autostrada, firma };
/** cât din lățimea ecranului ocupă poza și la ce calitate o recomprimă Next (implicit 70% și 75) */
const FIT: Partial<Record<keyof typeof PHOTOS, { sizes: string; quality: number }>> = { autostrada: { sizes: "100vw", quality: 90 }, camionLiber: { sizes: "100vw", quality: 90 }, camioane: { sizes: "120vw", quality: 90 }, paleti: { sizes: "100vw", quality: 90 } };
const EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/**
 * Banda cu poză din capul paginilor (PC și tabletă): titlul pe grafit, poza în dreapta, linie roșie jos.
 * Pe telefon rămâne doar textul, iar poza nici nu se descarcă.
 */
export function Band({
  img,
  crumbs,
  eyebrow,
  title,
  sub,
  wide,
  children,
}: {
  /** fără poză: doar banda grafit (instrumentele) */
  img?: keyof typeof PHOTOS;
  /** firul paginilor: „Acasă / …” */
  crumbs?: ReactNode;
  eyebrow?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  /** paginile pe containerul mai lat (container-page) */
  wide?: boolean;
  /** butoanele de sub text */
  children?: ReactNode;
}) {
  const props = img ? getImageProps({ src: PHOTOS[img], alt: "", sizes: FIT[img]?.sizes ?? "70vw", quality: FIT[img]?.quality ?? 75 }).props : null;
  return (
    <div data-banda className={`${s.band} ${img ? (s[`band-${img}`] ?? "") : ""}`}>
      {img && props && (
        <picture>
          <source media="(min-width: 768px)" srcSet={props.srcSet} sizes={props.sizes} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={EMPTY} alt="" width={props.width} height={props.height} decoding="async" fetchPriority="high" className={`${s.img} ${s[img]}`} />
        </picture>
      )}
      <div aria-hidden className={s.shade} />
      <div className={wide ? "container-page" : "px-(--margine)"}>
        {crumbs && <div className={s.crumbs}>{crumbs}</div>}
        {eyebrow && <p className={s.eyebrow}>{eyebrow}</p>}
        <h1 className={s.title}>{title}</h1>
        {sub && <div className={s.sub}>{sub}</div>}
        {children && <div className={s.acts}>{children}</div>}
      </div>
    </div>
  );
}

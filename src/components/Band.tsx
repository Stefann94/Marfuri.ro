import type { StaticImageData } from "next/image";
import type { ReactNode } from "react";
import camion from "../../public/brand/intra-in-cont.webp";
import drona from "../../public/brand/hero-drona.jpg";
import marfa from "../../public/brand/hero-marfa.webp";
import paleti from "../../public/brand/banner-paleti.webp";
import autostrada from "../../public/brand/banner-autostrada.webp";
import camioane from "../../public/brand/banner-camioane-2.webp";
import firma from "../../public/brand/banda-firme.webp";
import { PozaMare, pozaMare } from "./PozaMare";
import s from "./Band.module.css";

const PHOTOS: Record<"camion" | "camionLiber" | "camioane" | "marfa" | "paleti" | "drona" | "autostrada" | "firma", StaticImageData> = { camion, camionLiber: camion, camioane, marfa, paleti, drona, autostrada, firma };
/** cât din lățimea ecranului ocupă poza (implicit 70%); banda e cel mult 1480 px (cât navbarul), deci și poza are o limită */
const FIT: Partial<Record<keyof typeof PHOTOS, string>> = { autostrada: "min(100vw, 1480px)", camionLiber: "min(100vw, 1480px)", camioane: "min(120vw, 1776px)", paleti: "min(100vw, 1480px)" };
const fit = (img: keyof typeof PHOTOS) => FIT[img] ?? "min(70vw, 1036px)";

/** Bannerele paginilor din meniu, aduse din timp (vezi PozeInainte). */
export const bannereMeniu = () => (["autostrada", "camioane", "firma", "camionLiber", "paleti"] as const).map((k) => pozaMare(PHOTOS[k], fit(k))).map(({ avif, webp, sizes }) => ({ avif, webp, sizes }));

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
  return (
    <div data-banda className={`${s.band} ${img ? (s[`band-${img}`] ?? "") : ""}`}>
      {img && <PozaMare src={PHOTOS[img]} sizes={fit(img)} media="(min-width: 768px)" className={`${s.img} ${s[img]}`} />}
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

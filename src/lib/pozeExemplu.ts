import type { StaticImageData } from "next/image";
import dubaImg from "../../public/brand/oferta-duba.webp";
import frigorificImg from "../../public/brand/oferta-frigorific.webp";
import platformaImg from "../../public/brand/oferta-platforma.webp";
import prelataImg from "../../public/brand/oferta-prelata.webp";

/** Câte o poză exemplu pentru tipurile de camion, când firma nu a pus pozele ei. */
export const PHOTO: Record<string, StaticImageData> = {
  prelata: prelataImg,
  mega: prelataImg,
  jumbo: prelataImg,
  frigorific: frigorificImg,
  izoterm: frigorificImg,
  duba: dubaImg,
  platforma: platformaImg,
  "trailer-jos": platformaImg,
};

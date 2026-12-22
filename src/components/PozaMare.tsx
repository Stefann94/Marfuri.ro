import { getImageProps, type StaticImageData } from "next/image";

const EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/** Adresele unei poze mari, în AVIF și în WebP (ambele făcute de scripts/poze.mjs). */
export function pozaMare(src: StaticImageData, sizes: string) {
  const { srcSet: all = "", width, height } = getImageProps({ src, alt: "", sizes }).props;
  // treptele mai mici decât cea mai mică variantă duc la același fișier: rămâne o singură intrare, cu lățimea cea mai mare
  const seen = new Map<string, string>();
  for (const part of all.split(", ")) seen.set(part.split(" ")[0], part);
  const srcSet = [...seen.values()].join(", ");
  return { webp: srcSet, avif: srcSet.replaceAll(".webp ", ".avif "), sizes, width, height };
}

/** Poză pe toată lățimea ecranului, descărcată doar pe ecranele din `media` (pe celelalte rămâne un pixel gol). */
export function PozaMare({ src, sizes, media, className }: { src: StaticImageData; sizes: string; media: string; className?: string }) {
  const p = pozaMare(src, sizes);
  return (
    <picture>
      <source type="image/avif" media={media} srcSet={p.avif} sizes={sizes} />
      <source media={media} srcSet={p.webp} sizes={sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={EMPTY} alt="" width={p.width} height={p.height} decoding="async" fetchPriority="high" className={className} />
    </picture>
  );
}

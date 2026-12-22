import gata from "./poze-gata.json";

const LIST = gata as Record<string, { h: string; w: number[]; avif?: boolean }>;

/**
 * Adresa pozei la lățimea cerută de browser. Pozele site-ului sunt făcute dinainte în toate mărimile
 * (scripts/poze.mjs), deci vin ca fișiere simple, fără să fie prelucrate la cerere.
 */
export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }) {
  // pozele puse de firme stau în baza de date
  if (src.startsWith("/api/poze/")) return `${src}?w=${width}`;
  // „/_next/static/media/nume.amprentă.webp” (importate) sau „/brand/firme/f1.webp”
  const media = /^\/_next\/static\/(?:.*\/)?media\/([^/.]+)\./.exec(src);
  const key = media ? `brand/${media[1]}` : src.slice(1).replace(/\.\w+(\?.*)?$/, "");
  const p = LIST[key];
  if (!p) return src;
  return `/poze/${key}-${p.w.find((w) => w >= width) ?? p.w[p.w.length - 1]}.${p.h}.webp`;
}

/* Poze de probă pentru firme, până când firmele își pun pozele lor:
   aceeași firmă primește mereu aceeași poză (după nume), pe toate paginile. */

function hash(text: string, seed: number) {
  let h = seed;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

/** Poza rotundă a firmei (un om sau un camion). */
export const firmPhoto = (name: string) => `/brand/firme/f${hash(name, 0) % 9}.webp`;

/** Coperta firmei: flota, depozitul, drumul. */
export const firmCover = (name: string) => `/brand/firme/coperta-${hash(name, 7) % 9}.webp`;

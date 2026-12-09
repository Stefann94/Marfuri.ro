/* PROBĂ, doar pe local: poze inventate pentru camioanele de test, ca să vedem cum arată fereastra
   și lista când transportatorii își vor încărca pozele. Se scoate când apare încărcarea reală. */

const POOL = Array.from({ length: 8 }, (_, i) => `/proba/camion/${i + 1}.webp`);

/** Cam un camion din trei are 2–5 poze; mereu aceleași pentru același camion. */
export function pozeProba(truckId: number): string[] {
  if (truckId % 3 !== 0) return [];
  const n = 2 + (truckId % 4);
  return Array.from({ length: n }, (_, i) => POOL[(truckId + i * 3) % POOL.length]);
}

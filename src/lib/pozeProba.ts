/* PROBĂ: poze inventate pentru anunțurile de test, ca să vedem cum arată fereastra
   și lista când transportatorii își vor încărca pozele. Se scoate odată cu anunțurile de test. */

const POOL = Array.from({ length: 8 }, (_, i) => `/proba/camion/${i + 1}.webp`);

/** Cam un camion din trei are 2–5 poze; mereu aceleași pentru același camion. */
export function pozeProba(truckId: number): string[] {
  if (truckId % 3 !== 0) return [];
  const n = 2 + (truckId % 4);
  return Array.from({ length: n }, (_, i) => POOL[(truckId + i * 3) % POOL.length]);
}

/** La fel pentru marfă: 2–3 poze cu paleți (nu țin cont de tipul mărfii). */
export function pozeProbaMarfa(loadId: number): string[] {
  if (loadId % 3 !== 0) return [];
  return Array.from({ length: 2 + (loadId % 2) }, (_, i) => `/proba/marfa/${((loadId + i) % 3) + 1}.webp`);
}

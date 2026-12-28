/**
 * Textul asistentului, pregătit pentru voce: prescurtările pe care vocea le-ar citi greșit sau literă cu literă
 * devin cuvinte. Verificat cu vocea Emil (text → voce → recunoaștere vocală), 2026-12-28.
 * Ce vocea citește deja corect rămâne: km, kg, €, lei, date („22 dec.”), ore („08:30”), min, SRL, SA, ADR, CMR, TVA, ANAF, LDM.
 */

const TARI: { [cod: string]: string } = {
  RO: "România", DE: "Germania", AT: "Austria", NL: "Olanda", IT: "Italia", FR: "Franța", HU: "Ungaria", BG: "Bulgaria",
  PL: "Polonia", ES: "Spania", CZ: "Cehia", SK: "Slovacia", BE: "Belgia", GR: "Grecia", TR: "Turcia", MD: "Moldova",
  UA: "Ucraina", RS: "Serbia", SI: "Slovenia", HR: "Croația", CH: "Elveția", DK: "Danemarca", SE: "Suedia", PT: "Portugalia",
  GB: "Marea Britanie", UK: "Marea Britanie", LT: "Lituania", LV: "Letonia", EE: "Estonia", LU: "Luxemburg", FI: "Finlanda",
  NO: "Norvegia", IE: "Irlanda",
};
const ZILE: { [z: string]: string } = { lu: "luni", ma: "marți", mi: "miercuri", jo: "joi", vi: "vineri", sâ: "sâmbătă", du: "duminică" };

/* numerele 0–99 în cuvinte, pentru partea de după virgulă (cu cifre, vocea spune „opt zecimi”, „șaptezeci și șase sutimi”) */
const UNU = ["zero", "unu", "doi", "trei", "patru", "cinci", "șase", "șapte", "opt", "nouă", "zece", "unsprezece", "doisprezece", "treisprezece", "paisprezece", "cincisprezece", "șaisprezece", "șaptesprezece", "optsprezece", "nouăsprezece"];
const ZECI = ["", "", "douăzeci", "treizeci", "patruzeci", "cincizeci", "șaizeci", "șaptezeci", "optzeci", "nouăzeci"];
const cuvant = (n: number) => (n < 20 ? UNU[n] : ZECI[Math.floor(n / 10)] + (n % 10 ? ` și ${UNU[n % 10]}` : ""));
/** „0,76” → „zero virgulă șaptezeci și șase”, „4,05” → „4 virgulă zero cinci”, „13,6” → „13 virgulă șase” */
function zecimal(intreg: string, dupa: string) {
  const fata = intreg.replace(/\./g, "") === "0" ? "zero" : intreg;
  const parte = dupa.length > 2 ? dupa.split("").map((c) => UNU[Number(c)]).join(" ") : dupa.startsWith("0") ? dupa.split("").map((c) => UNU[Number(c)]).join(" ") : cuvant(Number(dupa));
  return `${fata} virgulă ${parte}`;
}

/** „de” în fața substantivului: 20 de tone, 100 de ore, dar 12 tone, 112 ore */
const cuDe = (nr: string) => {
  const n = /[.,]/.test(nr) ? NaN : Number(nr);
  return n >= 20 && (n % 100 >= 20 || n % 100 === 0);
};

export function deCitit(text: string): string {
  return (
    text
      // săgeata din rute: „Timișoara → Frankfurt”
      .replace(/\s*[→⟶]\s*/g, " spre ")
      // unități
      .replace(/€\s?\/\s?km\b/g, " euro pe kilometru")
      .replace(/lei\s?\/\s?km\b/g, "lei pe kilometru")
      .replace(/(\d)\s?m³/g, "$1 metri cubi")
      .replace(/(\d)\s?m²/g, "$1 metri pătrați")
      .replace(/\s?°\s?C\b/g, " grade")
      // intervale cu linie: „2–8”, „sâ 15 – du 22” (cratima simplă doar cu spații în jur, ca să nu prindă date sau coduri)
      .replace(/(\d)\s*[–—]\s*(?=\S)/g, "$1 până la ")
      .replace(/(\d) - (?=\S)/g, "$1 până la ")
      // zilele prescurtate din restricții, urmate de oră: „du 0”, „sâ 15”
      .replace(/(^|[\s(])(lu|ma|mi|jo|vi|sâ|du)\s(?=\d)/gi, (_, a: string, z: string) => `${a}${ZILE[z.toLowerCase()]} `)
      // numere lungi fără puncte (CUI, nr. de înregistrare, telefoane): cifră cu cifră
      .replace(/\d{7,}/g, (n) => n.split("").join(" "))
      // tone: „10 t” → „10 tone”, „1 t” → „o tonă”, „24 t” → „24 de tone” (doar t mic, după număr)
      .replace(/(\d+(?:[.,]\d+)?)\s?t(?=[\s.,;:!?)\]»”"-]|$)/g, (_, nr: string) => (nr === "1" ? "o tonă" : `${nr} ${cuDe(nr) ? "de " : ""}tone`))
      // ore: „1 h 40 min” → „o oră 40 min”
      .replace(/(\d+)\s?h(?=[\s.,;:!?)]|$)/g, (_, nr: string) => (nr === "1" ? "o oră" : `${nr} ${cuDe(nr) ? "de " : ""}ore`))
      // zecimale: „4,8” → „4 virgulă opt” (cu cifre, vocea spune „patru virgulă opt zecimi”)
      .replace(/(\d[\d.]*),(\d+)/g, (_, a: string, b: string) => zecimal(a, b))
      // adrese
      .replace(/\bStr\.\s?/g, "strada ")
      .replace(/\bstr\.\s?/g, "strada ")
      .replace(/\b[Nn]r\.\s?/g, "numărul ")
      // „8A” → „8 A”
      .replace(/(\d)([A-Z])\b/g, "$1 $2")
      // „1 € = 4,97 lei”
      .replace(/\s=\s/g, " este ")
      // codurile de țară scrise singure, cu majuscule: „DE”, „RO spre NL”
      .replace(/\b[A-Z]{2}\b/g, (c) => TARI[c] ?? c)
  );
}

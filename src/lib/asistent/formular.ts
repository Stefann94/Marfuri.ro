import type { Ref } from "@/lib/ref";

/**
 * Completarea formularului de publicare cu vocea: omul spune cererea într-o frază, iar modelul o împarte în câmpuri.
 * Modelul doar citește ce s-a spus; formularul îl verifică și îl publică omul.
 */

export const PLATI = ["La descărcare", "15 zile", "30 de zile", "45 de zile", "60 de zile"] as const;

const nul = <T extends "string" | "number" | "boolean">(t: T) => ({ anyOf: [{ type: t }, { type: "null" }] }) as const;

/** Câmpurile pe care le poate completa (null = n-a spus). */
export const SCHEMA_FORMULAR = {
  type: "object",
  additionalProperties: false,
  required: ["de_la_tara", "de_la_oras", "pana_la_tara", "pana_la_oras", "data", "marfa", "tone", "lungime", "paleti", "stivuibil", "adr", "temperatura", "tip_camion", "pret", "plata", "detalii", "neinteles"],
  properties: {
    de_la_tara: nul("string"),
    de_la_oras: nul("string"),
    pana_la_tara: nul("string"),
    pana_la_oras: nul("string"),
    data: nul("string"),
    marfa: nul("string"),
    tone: nul("number"),
    lungime: nul("number"),
    paleti: nul("number"),
    // da/nu simple (nu „necompletat”): serviciul acceptă cel mult 16 câmpuri care pot fi null
    stivuibil: { type: "boolean" },
    adr: { type: "boolean" },
    temperatura: { type: "boolean" },
    tip_camion: nul("string"),
    pret: nul("number"),
    plata: { anyOf: [{ type: "string", enum: [...PLATI] }, { type: "null" }] },
    detalii: nul("string"),
    neinteles: { type: "string", enum: ["", "nu_e_transport", "neclar"] },
  },
} as const;

export type CampuriFormular = {
  de_la_tara: string | null;
  de_la_oras: string | null;
  pana_la_tara: string | null;
  pana_la_oras: string | null;
  data: string | null;
  marfa: string | null;
  tone: number | null;
  lungime: number | null;
  paleti: number | null;
  stivuibil: boolean;
  adr: boolean;
  temperatura: boolean;
  tip_camion: string | null;
  pret: number | null;
  plata: (typeof PLATI)[number] | null;
  detalii: string | null;
  neinteles: "" | "nu_e_transport" | "neclar";
};

export function instructiuniFormular(ref: Ref) {
  const tipuri = ref.vehicles.map((v) => `${v.slug} (${v.short})`).join(", ");
  return `Completezi formularul de publicare a unei mărfi pe o bursă de transport din România, din ce a spus omul la microfon sau a scris într-un rezumat. Textul poate avea greșeli, prescurtări sau lipsă de diacritice (la voce, și cuvinte auzite greșit): gândește-te ce a vrut să spună, apoi pune fiecare informație în câmpul ei.

Pui în fiecare câmp doar ce reiese clar din ce a spus; ce n-a spus rămâne null (la câmpurile da/nu: false). Nu ghici.
- de_la_tara / pana_la_tara: codul ISO din 2 litere (RO, DE, IT, NL, FR, HU, AT…). Pentru un oraș românesc, RO.
- de_la_oras / pana_la_oras: numele oficial, cu diacritice (Cluj-Napoca, București, Iași, Timișoara, München).
- data: data încărcării, AAAA-LL-ZZ, calculată din data de azi pe care o primești („mâine”, „poimâine”, „luni”, „pe 5”).
- marfa: ce transportă, scurt, cu literă mare la început (ex. „Paleți cu piese auto”, „Cherestea”, „Electrocasnice în cutii”).
- tone: greutatea în tone (ex. „12 tone” → 12, „800 de kilograme” → 0.8).
- lungime: metri de podea ocupați (LDM), dacă îi spune. paleti: numărul de paleți.
- stivuibil, adr (marfă periculoasă), temperatura (frigorific / temperatură controlată): true doar dacă o spune.
- tip_camion: unul dintre: ${tipuri}. „Frigorific” înseamnă și temperatura true.
- pret: prețul oferit pe cursă, în euro (ex. „1.800 de euro” → 1800). Dacă spune lei, transformă cu aproximativ 5 lei = 1 euro.
- plata: termenul de plată, doar una dintre valorile permise; „la 30 de zile” → „30 de zile”.
- detalii: ce mai spune util pentru transportator și nu încape în celelalte câmpuri (rampă, documente, ore, cerințe), scurt.
- neinteles: „nu_e_transport” dacă ce a spus nu e o cerere de transport de marfă (alt subiect, o glumă, o întrebare oarecare); „neclar” dacă pare o cerere de transport, dar nu se înțelege; altfel "".

Dacă primești și valorile completate deja, omul face o corectare: păstrează valorile vechi și schimbă doar ce spune acum (ex. „nu, sunt 14 tone”).`;
}

/* ------------------------------------------------------------------ formularul de camion liber */

/** Dotările din formularul de camion (aceleași valori ca bifele de pe pagină). */
export const ECHIPAMENT = ["lift / oblon", "ADR", "prelată culisantă", "șofer cu experiență internațională"] as const;

/** Câmpurile formularului „Anunță camionul liber” (null = n-a spus; cel mult 16 câmpuri care pot fi null). */
export const SCHEMA_CAMION = {
  type: "object",
  additionalProperties: false,
  required: ["de_la_tara", "de_la_oras", "raza_km", "oriunde", "pana_la_tara", "pana_la_oras", "liber_de", "liber_pana", "tip_camion", "capacitate", "lungime", "volum", "nr_inmatriculare", "echipament", "pret_km", "pret_cursa", "detalii", "neinteles"],
  properties: {
    de_la_tara: nul("string"),
    de_la_oras: nul("string"),
    raza_km: nul("number"),
    oriunde: { type: "boolean" },
    pana_la_tara: nul("string"),
    pana_la_oras: nul("string"),
    liber_de: nul("string"),
    liber_pana: nul("string"),
    tip_camion: nul("string"),
    capacitate: nul("number"),
    lungime: nul("number"),
    volum: nul("number"),
    nr_inmatriculare: nul("string"),
    echipament: { type: "array", items: { type: "string", enum: [...ECHIPAMENT] } },
    pret_km: nul("number"),
    pret_cursa: nul("number"),
    detalii: nul("string"),
    neinteles: { type: "string", enum: ["", "nu_e_transport", "neclar"] },
  },
} as const;

export type CampuriCamion = {
  de_la_tara: string | null;
  de_la_oras: string | null;
  raza_km: number | null;
  oriunde: boolean;
  pana_la_tara: string | null;
  pana_la_oras: string | null;
  liber_de: string | null;
  liber_pana: string | null;
  tip_camion: string | null;
  capacitate: number | null;
  lungime: number | null;
  volum: number | null;
  nr_inmatriculare: string | null;
  echipament: (typeof ECHIPAMENT)[number][];
  pret_km: number | null;
  pret_cursa: number | null;
  detalii: string | null;
  neinteles: "" | "nu_e_transport" | "neclar";
};

/** Instrucțiunile pentru formularul de camion liber (fixe, ca să rămână în cache). */
export function instructiuniCamion(ref: Ref) {
  const tipuri = ref.vehicles.map((v) => `${v.slug} (${v.short})`).join(", ");
  return `Completezi formularul „Anunță camionul liber” de pe o bursă de transport din România, din ce a spus omul la microfon sau a scris într-un rezumat. Omul are un camion liber și vrea ca firmele cu marfă să-l găsească. Textul poate avea greșeli, prescurtări sau lipsă de diacritice (la voce, și cuvinte auzite greșit): gândește-te ce a vrut să spună, apoi pune fiecare informație în câmpul ei.

Pui în fiecare câmp doar ce reiese clar; ce n-a spus rămâne null (la câmpurile da/nu: false, la echipament: listă goală). Nu ghici.
- de_la_tara / de_la_oras: unde e camionul acum, de unde pleacă (cod ISO din 2 litere: RO, DE, IT, NL, FR, HU, AT…; orașul cu numele oficial, cu diacritice: Cluj-Napoca, București, Iași, München). Pentru un oraș românesc, RO.
- raza_km: câți km poate merge până la încărcare („pe o rază de 100 km”, „încarc până la 50 de km”).
- oriunde: true dacă spune că merge oriunde, în orice direcție.
- pana_la_tara / pana_la_oras: unde vrea să meargă („spre Germania” → doar țara DE; „spre München” → DE și orașul). Dacă spune „acasă”/„spre România”, RO.
- liber_de / liber_pana: de când și până când e liber, AAAA-LL-ZZ, calculate din data de azi pe care o primești (anul e cel de azi sau următorul) („de mâine”, „de luni până joi”, „pe 5”). Un singur moment → doar liber_de.
- tip_camion: unul dintre: ${tipuri}. „Frigorific”, „prelată”, „duba” etc. se potrivesc cu tipul cel mai apropiat.
- capacitate: câte tone duce (ex. „24 de tone” → 24; „3,5 tone” → 3.5).
- lungime: lungimea podelei în metri („13,6 metri” → 13.6). volum: metri cubi („90 de metri cubi” → 90).
- nr_inmatriculare: numărul de înmatriculare, cu litere mari și cu spațiile obișnuite (ex. „CJ 12 ABC”, „B 123 XYZ”).
- echipament: doar valorile permise, dacă le spune: lift / oblon, ADR (marfă periculoasă), prelată culisantă, șofer cu experiență internațională.
- pret_km: prețul dorit pe km, în euro („1,10 euro pe km” → 1.1). pret_cursa: prețul dorit pe toată cursa, în euro. Dacă spune lei, transformă cu aproximativ 5 lei = 1 euro.
- detalii: ce mai spune util pentru firmele cu marfă și nu încape în celelalte câmpuri (restricții, documente, preferințe), scurt.
- neinteles: „nu_e_transport” dacă ce a spus nu are legătură cu un camion liber sau cu transportul de marfă (alt subiect, o glumă, o întrebare oarecare); „neclar” dacă pare despre un camion, dar nu se înțelege; altfel "".

Dacă primești și valorile completate deja, omul face o corectare: păstrează valorile vechi și schimbă doar ce spune acum (ex. „nu, duce 22 de tone”).`;
}

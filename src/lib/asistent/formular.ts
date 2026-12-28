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
  return `Completezi formularul de publicare a unei mărfi pe o bursă de transport din România, din ce a spus omul la microfon. Textul vine din recunoașterea vocii, deci poate avea greșeli sau lipsă de diacritice: înțelege ce a vrut să spună.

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

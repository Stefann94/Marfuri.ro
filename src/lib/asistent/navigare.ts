import { SITE } from "@/lib/site";
import type { Ref } from "@/lib/ref";

/**
 * Navigarea cu AI (butonul cu microfon): omul spune unde vrea să ajungă, modelul alege doar „unde îl duc”,
 * iar serverul verifică (caută în listă, face linkul) și trimite pagina. Modelul nu inventează adrese:
 * paginile fixe sunt doar cele de mai jos, iar listele și formularele le face serverul din filtre.
 */

export const ACTIUNI = ["marfuri", "camioane", "publica_marfa", "publica_camion", "firma", "pagina", "neclar"] as const;
export type Actiune = (typeof ACTIUNI)[number];

/** Paginile fixe în care poate duce (cheia e ce alege modelul). */
export const PAGINI: Record<string, { href: string; nume: string }> = {
  acasa: { href: "/", nume: "prima pagină" },
  firme: { href: "/firme", nume: "firmele de pe site" },
  instrumente: { href: "/instrumente", nume: "instrumentele" },
  cost_cursa: { href: "/instrumente#cursa", nume: "calculatorul de cursă" },
  ldm: { href: "/instrumente#ldm", nume: "calculatorul LDM și paleți" },
  preturi_rute: { href: "/instrumente#preturi", nume: "prețurile medii pe rute" },
  taxe_drum: { href: "/instrumente#taxe", nume: "taxele de drum" },
  restrictii: { href: "/instrumente#restrictii", nume: "restricțiile de circulație" },
  curs_bnr: { href: "/instrumente#curs", nume: "motorina și cursul BNR" },
  timp_condus: { href: "/instrumente#timp-condus", nume: "timpii de condus" },
  vama: { href: "/instrumente#vama", nume: "cozile la vamă" },
  formulare: { href: "/instrumente#formulare", nume: "formularele (CMR, comandă)" },
  rute_populare: { href: "/transport-marfa", nume: "rutele populare" },
  ghiduri: { href: "/ghiduri", nume: "ghidurile" },
  preturi_abonament: { href: "/preturi", nume: "prețurile site-ului" },
  intrebari: { href: "/#intrebari", nume: "întrebările frecvente" },
  contul_meu: { href: "/cont", nume: "contul tău" },
  mesaje: { href: "/cont/mesaje", nume: "mesajele" },
  notificari: { href: "/cont/notificari", nume: "notificările" },
  zona_mea: { href: "/cont/zona", nume: "zona și rutele tale" },
  firma_mea: { href: "/cont/firma", nume: "firma ta" },
  setari: { href: "/cont/setari", nume: "setările contului" },
  intrare_cont: { href: "/cont/autentificare", nume: "intrarea în cont" },
  cont_nou: { href: "/cont/inregistrare", nume: "înregistrarea" },
  termeni: { href: "/termeni", nume: "termenii" },
  confidentialitate: { href: "/confidentialitate", nume: "confidențialitatea" },
};

const nul = <T extends "string" | "number">(t: T) => ({ anyOf: [{ type: t }, { type: "null" }] }) as const;

/** Răspunsul modelului, cu structură fixă. */
export const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["actiune", "de_la_tara", "de_la_oras", "pana_la_tara", "pana_la_oras", "data", "tone", "tip_camion", "cui", "pagina", "mesaj"],
  properties: {
    actiune: { type: "string", enum: [...ACTIUNI] },
    de_la_tara: nul("string"),
    de_la_oras: nul("string"),
    pana_la_tara: nul("string"),
    pana_la_oras: nul("string"),
    data: nul("string"),
    tone: nul("number"),
    tip_camion: nul("string"),
    cui: nul("string"),
    pagina: nul("string"),
    mesaj: { type: "string" },
  },
} as const;

export type Decizie = {
  actiune: Actiune;
  de_la_tara: string | null;
  de_la_oras: string | null;
  pana_la_tara: string | null;
  pana_la_oras: string | null;
  data: string | null;
  tone: number | null;
  tip_camion: string | null;
  cui: string | null;
  pagina: string | null;
  mesaj: string;
};

/** Instrucțiunile navigării: fixe (se țin în cache), cu tipurile de camion din nomenclator. */
export function instructiuniNavigare(ref: Ref) {
  const tipuri = ref.vehicles.map((v) => `${v.slug} (${v.short})`).join(", ");
  const pagini = Object.entries(PAGINI)
    .map(([k, p]) => `${k} – ${p.nume}`)
    .join("\n");
  return `Ești navigatorul vocal al site-ului ${SITE.name}, o bursă de transport marfă din România. Omul a apăsat microfonul și a spus unde vrea să ajungă. Textul vine din recunoașterea vocii, deci poate avea greșeli, lipsă de diacritice sau cuvinte auzite greșit: înțelege ce a vrut să spună.

Alegi o singură acțiune:
- marfuri – vrea să vadă mărfuri / curse / transporturi de marfă disponibile (de obicei are camion și caută marfă). „Arată-mi transporturi de marfă Cluj Olanda” înseamnă marfuri.
- camioane – are marfă și caută camion / transportator / camioane libere.
- publica_marfa – vrea să publice o marfă (o cerere de transport).
- publica_camion – vrea să anunțe un camion liber.
- firma – vrea să verifice o firmă: pune CUI-ul în „cui” (doar cifrele, fără RO). Fără CUI, alege pagina „firme”.
- pagina – vrea o pagină fixă din lista de mai jos: pune cheia ei în „pagina”.
- neclar – nu e clar ce vrea sau nu are legătură cu site-ul.

Filtre (doar pentru marfuri, camioane, publica_marfa, publica_camion; altfel null):
- de_la_tara / pana_la_tara: codul ISO din 2 litere (RO, NL, DE, IT, FR, HU, AT…). Olanda = NL. Dacă spune doar un oraș românesc, țara e RO.
- de_la_oras / pana_la_oras: numele oficial, cu diacritice (Cluj-Napoca, București, Iași, Timișoara, München). Fără oraș dacă a spus doar țara.
- data: AAAA-LL-ZZ, calculată din data de azi pe care o primești („mâine”, „luni”, „pe 5”). Null dacă n-a spus.
- tone: numărul de tone, dacă l-a spus.
- tip_camion: unul dintre: ${tipuri}. Null dacă n-a spus.
Ce nu s-a spus rămâne null. Nu ghici rute.

Paginile fixe (cheie – ce e):
${pagini}

mesaj: o propoziție scurtă, în română, cu „tu”, care spune ce faci (ex. „Îți arăt mărfurile de la Cluj-Napoca spre Olanda.”). Fără cifre despre rezultate: pe acelea le adaugă site-ul. La neclar: o întrebare scurtă care îl ajută să spună din nou (ex. „Nu am înțeles: cauți marfă sau camion?”).`;
}

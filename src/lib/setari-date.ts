/**
 * „Ce primesc și unde”: nivelurile, categoriile și orele (fără baza de date, se folosesc și în browser).
 * Pe site vin mereu toate notificările; aici se alege ce vine în plus pe e-mail și pe telefon.
 * Despre bani și siguranță, e-mailul nu se poate opri.
 */

export type Freq = "imediat" | "zilnic";
export type CatPref = { email: boolean; push: boolean; freq?: Freq };
export type Level = "tot" | "important" | "minim";

export const SET_CATS = [
  { key: "mesaje", label: "Mesaje noi", hint: "O firmă ți-a scris", icon: "chat", tone: "bB" },
  { key: "oferte", label: "Oferte și acceptări", hint: "Ofertă primită, preț acceptat, cursă acceptată", icon: "check", tone: "bG" },
  { key: "rute", label: "Mărfuri pe rutele mele", hint: "Mărfuri noi pe rutele din „Zona și rutele mele”", icon: "route", tone: "bR", freq: true },
  { key: "anunturi", label: "Anunțurile mele", hint: "Expiră, au fost văzute, s-au închis", icon: "truck", tone: "bB" },
  { key: "evaluari", label: "Evaluări", hint: "O firmă te-a evaluat", icon: "star", tone: "bK" },
  { key: "abonament", label: "Abonament și plăți", hint: "Plată eșuată, factură, abonament care expiră", icon: "crown", tone: "bP", lockEmail: true },
  { key: "siguranta", label: "Cont și siguranță", hint: "Intrare de pe un dispozitiv nou, parolă schimbată", icon: "shield", tone: "bP", lockEmail: true },
  { key: "verificare", label: "Verificarea firmei", hint: "ANAF, licența sau asigurarea care expiră", icon: "doc", tone: "bP" },
  { key: "noutati", label: "Noutăți și lucrări", hint: "Funcții noi (cel mult 1–2 pe lună), site oprit pentru lucrări", icon: "spark", tone: "bP" },
] as const;
export type CatKey = (typeof SET_CATS)[number]["key"];
export const isCat = (k: string): k is CatKey => SET_CATS.some((c) => c.key === k);
export const lockedEmail = (k: CatKey) => SET_CATS.some((c) => c.key === k && "lockEmail" in c);

const on = (email: boolean, push: boolean, freq?: Freq): CatPref => (freq ? { email, push, freq } : { email, push });

export const PRESETS: Record<Level, Record<CatKey, CatPref>> = {
  tot: {
    mesaje: on(true, true),
    oferte: on(true, true),
    rute: on(true, true, "imediat"),
    anunturi: on(true, true),
    evaluari: on(true, true),
    abonament: on(true, true),
    siguranta: on(true, true),
    verificare: on(true, true),
    noutati: on(true, false),
  },
  important: {
    mesaje: on(true, true),
    oferte: on(true, true),
    rute: on(true, false, "zilnic"),
    anunturi: on(true, false),
    evaluari: on(false, false),
    abonament: on(true, true),
    siguranta: on(true, true),
    verificare: on(true, false),
    noutati: on(false, false),
  },
  minim: {
    mesaje: on(false, false),
    oferte: on(false, false),
    rute: on(false, false, "zilnic"),
    anunturi: on(false, false),
    evaluari: on(false, false),
    abonament: on(true, false),
    siguranta: on(true, false),
    verificare: on(false, false),
    noutati: on(false, false),
  },
};

export const LEVELS: { key: Level; title: string; text: string; yes: string[]; no: string[] }[] = [
  { key: "tot", title: "Tot", text: "Pentru dispecerii care stau pe bursă toată ziua.", yes: ["Mesaje și oferte, imediat, pe telefon", "Fiecare marfă nouă pe rute, imediat", "Totul și pe e-mail"], no: [] },
  {
    key: "important",
    title: "Doar important",
    text: "Recomandat. Ce cere un răspuns de la tine.",
    yes: ["Mesaje și oferte, imediat, pe telefon", "Mărfurile de pe rute, o dată pe zi", "Bani și siguranță, pe e-mail"],
    no: ["Fără noutăți"],
  },
  { key: "minim", title: "Minim", text: "Intri tu pe site când ai nevoie.", yes: ["Bani și siguranță, pe e-mail"], no: ["Restul doar pe site", "Nimic pe telefon"] },
];

export type Prefs = {
  level: Level | "custom";
  cats: Record<CatKey, CatPref>;
  quiet: boolean;
  quietFrom: string;
  quietTo: string;
  digest: boolean;
  digestAt: string;
};

export const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}:00`);

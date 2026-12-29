/** Planurile de abonament: aceleași date pe pagina „Planuri” și, mai târziu, la plată și în cont. Prețuri în lei, fără TVA. */
export type PlanCheie = "gratuit" | "pro" | "firma";

/** Un rând din lista unui plan: `0` = nu e inclus (gri, cu liniuță), `2` = „Tot ce e în …” (îngroșat). */
export type PlanRand = [text: string, fel?: 0 | 1 | 2];

export type Plan = {
  key: PlanCheie;
  name: string;
  /** pentru cine e, sub nume */
  who: string;
  /** lei pe lună; 0 = gratuit */
  monthly: number;
  button: string;
  /** planul scos în față („Cel mai ales”) */
  featured?: boolean;
  rows: PlanRand[];
};

/** Plata pe un an costă cât 10 luni (2 luni gratuite). */
export const LUNI_PE_AN = 10;

export const PLANURI: Plan[] = [
  {
    key: "gratuit",
    name: "Gratuit",
    who: "Ca să vezi ce e pe bursă și să publici din când în când.",
    monthly: 0,
    button: "Începe gratuit",
    rows: [
      ["Cauți mărfuri și camioane libere"],
      ["Verifici orice firmă la ANAF"],
      ["Calculatoare, restricții, rute"],
      ["Publici până la 3 cereri pe lună"],
      ["Accepți oferte și vezi telefonul firmei", 0],
      ["Notificări pentru marfa de pe rutele tale", 0],
    ],
  },
  {
    key: "pro",
    name: "Pro",
    who: "Pentru un dispecer sau o firmă mică, cu un singur utilizator.",
    monthly: 149,
    button: "Alege Pro",
    featured: true,
    rows: [
      ["Tot ce e în Gratuit", 2],
      ["Accepți oferte și vezi telefonul firmei, fără limită"],
      ["Publici cereri fără limită"],
      ["Mesaje cu firmele"],
      ["Notificări pentru marfa de pe rutele tale"],
      ["Formularul completat cu vocea sau din rezumat (AI)"],
      ["Trimite și lipește din WhatsApp"],
      ["1 utilizator"],
    ],
  },
  {
    key: "firma",
    name: "Firmă",
    who: "Pentru firmele cu mai mulți oameni care lucrează pe bursă.",
    monthly: 349,
    button: "Alege Firmă",
    rows: [
      ["Tot ce e în Pro", 2],
      ["Până la 5 utilizatori din aceeași firmă"],
      ["Flota ta: toate camioanele, la un loc"],
      ["Fișa de încredere a firmei, completă"],
      ["Ajutor prioritar"],
    ],
  },
];

/** Întrebările despre plată, sub planuri. */
export const INTREBARI_PLATA: [q: string, a: string][] = [
  ["Cum plătesc?", "Cu cardul, prin NETOPIA Payments. Datele cardului nu ajung la noi."],
  ["Primesc factură?", "Da, factura vine pe e-mail imediat după plată și ajunge automat în e-Factura (SPV)."],
  ["Pot renunța oricând?", "Da. Abonamentul rămâne activ până la capătul perioadei plătite, apoi contul trece pe Gratuit."],
  ["Pot schimba planul?", "Da, oricând din „Abonament și facturi”. Diferența se calculează pe zilele rămase."],
];

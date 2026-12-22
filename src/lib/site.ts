export const SITE = {
  name: process.env.NEXT_PUBLIC_SITE_NAME ?? "Mărfuri.ro",
  // Adresa publică: setată explicit, altfel cea de producție de pe Vercel, altfel cea locală.
  url: (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
  ).replace(/\/$/, ""),
  tagline: "Bursă de transport marfă",
  description:
    "Bursă de transport marfă pentru România și Europa: oferte de marfă și camioane libere de la firme verificate. Publici rapid, găsești curse ușor.",
  // Telefonul afișat sus. Pe live apare doar dacă e setat NEXT_PUBLIC_PHONE; local ținem locul lui.
  phone: process.env.NEXT_PUBLIC_PHONE || (process.env.NODE_ENV === "development" ? "07XX XXX XXX" : ""),
};

/**
 * Firma care deține site-ul: apare în paginile legale (Termeni, Confidențialitate, Cookies).
 * Câmpurile goale apar acolo marcate cu galben, „de completat”: completează-le înainte de lansare.
 */
export const OPERATOR = {
  /** denumirea firmei, ex. „Exemplu Transport SRL” */
  firma: "",
  cui: "",
  regCom: "",
  /** sediul social, ca în certificatul de înregistrare */
  sediu: "",
  /** adresa la care oamenii scriu pentru date personale și reclamații */
  email: "",
  /** unde stau datele: furnizorul de găzduire și al bazei de date, cu țara (ex. „Hostico, România”) */
  gazduire: "",
};

export const absUrl = (path = "/") => `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;

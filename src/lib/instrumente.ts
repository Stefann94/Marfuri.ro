/**
 * Datele paginii „Instrumente”.
 * DE PROBĂ: cursul, motorina, cozile la vamă, taxele de drum, prețurile pe rute și știrile sunt scrise de mână,
 * până legăm surse reale (BNR, Poliția de Frontieră, cursele de pe site, o sursă de știri).
 */

export const BNR = { eur: 4.9772, change: 0.0021, usd: 4.581, gbp: 5.9324 };

export const DIESEL: [string, number][] = [
  ["RO", 1.47],
  ["HU", 1.52],
  ["AT", 1.61],
  ["DE", 1.68],
];
export const DIESEL_CHANGE = -0.02;

export const ROUTE_PRICES: [string, number][] = [
  ["București → München", 1.42],
  ["Cluj-Napoca → Stuttgart", 1.38],
  ["Arad → Viena", 1.51],
  ["Timișoara → Milano", 1.33],
  ["Iași → Varșovia", 1.24],
];
export const AVG_PRICE_KM = 1.38;

/** restricțiile de weekend pentru camioanele de peste 7,5 t */
export const WEEKEND_BANS: [string, string][] = [
  ["DE", "du 0–22"],
  ["AT", "sâ 15 – du 22"],
  ["FR", "sâ 22 – du 22"],
  ["IT", "du 9–22"],
  ["HU", "du 0–22"],
];

/** cozile la ieșirea din țară, pentru camioane; „lvl” colorează bara */
export const BORDERS: { name: string; wait: string; pct: number; lvl: "ok" | "mid" | "bad" }[] = [
  { name: "Nădlac II → HU", wait: "1 h 40", pct: 55, lvl: "mid" },
  { name: "Borș → HU", wait: "3 h 10", pct: 85, lvl: "bad" },
  { name: "Giurgiu → BG", wait: "25 min", pct: 20, lvl: "ok" },
  { name: "Petea → HU", wait: "35 min", pct: 28, lvl: "ok" },
  { name: "Siret → UA", wait: "2 h", pct: 60, lvl: "mid" },
];

/** taxe de drum, 40 t, Euro 6 */
export const TOLLS: [string, string, string][] = [
  ["DE", "Maut", "0,35 €/km"],
  ["AT", "GO-Maut", "0,46 €/km"],
  ["HU", "HU-GO", "0,31 €/km"],
  ["RO", "Rovinietă", "16 € / zi"],
];

export const GLOSSARY: [string, string][] = [
  ["LDM", "metru de podea"],
  ["FTL", "camion întreg"],
  ["LTL", "grupaj"],
  ["CMR", "scrisoarea de trăsură"],
  ["ADR", "marfă periculoasă"],
  ["T1", "tranzit vamal"],
];

export const FORMS: [string, string, string][] = [
  ["PDF", "Scrisoare CMR", "completabilă, RO / EN / DE"],
  ["DOC", "Comandă de transport", "cu clauzele de bază"],
  ["PDF", "Adeverință pentru șofer", "Reg. 561/2006"],
  ["PDF", "Proces-verbal de daună", "marfă lovită sau lipsă"],
];

/** zilele în care camioanele grele stau în multe țări din Europa */
const HOLIDAYS: [string, string, string][] = [
  ["2026-12-25", "Crăciunul", "aproape toată Europa"],
  ["2026-12-26", "A doua zi de Crăciun", "DE, AT, HU, PL"],
  ["2027-01-01", "Anul Nou", "toată Europa"],
  ["2027-01-06", "Boboteaza", "AT, IT, PL"],
  ["2027-03-26", "Vinerea Mare", "DE, AT, HU"],
  ["2027-03-29", "A doua zi de Paște", "DE, AT, FR, HU, PL"],
  ["2027-05-01", "Ziua Muncii", "toată Europa"],
  ["2027-05-06", "Înălțarea", "DE, AT, FR"],
  ["2027-05-17", "Rusaliile", "DE, AT, FR, HU"],
];
const MONTHS = ["ian", "feb", "mar", "apr", "mai", "iun", "iul", "aug", "sep", "oct", "noi", "dec"];

/** azi, în România, ca „AAAA-LL-ZZ” */
function todayRo() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest" }).format(new Date());
}

export function nextHolidays(n = 4) {
  const today = todayRo();
  return HOLIDAYS.filter(([d]) => d >= today)
    .slice(0, n)
    .map(([d, name, where]) => ({ day: Number(d.slice(8)), month: MONTHS[Number(d.slice(5, 7)) - 1], name, where }));
}

/** zilele săptămânii de acum (luni–duminică), cu weekendul marcat */
export function thisWeek() {
  const [y, m, d] = todayRo().split("-").map(Number);
  const now = new Date(Date.UTC(y, m - 1, d));
  const monday = new Date(now);
  monday.setUTCDate(now.getUTCDate() - ((now.getUTCDay() + 6) % 7));
  return ["Lu", "Ma", "Mi", "Jo", "Vi", "Sâ", "Du"].map((name, i) => {
    const x = new Date(monday);
    x.setUTCDate(monday.getUTCDate() + i);
    return { name, day: x.getUTCDate(), weekend: i >= 5, today: x.getTime() === now.getTime() };
  });
}

export type News = { img: string; title: string; cat: "Legislație" | "Drum" | "Sfaturi" | "Piață"; min: number };

/** știrea mare din mozaic */
export const FEATURE: News & { text: string } = {
  img: "/brand/hero-drona.jpg",
  title: "Taxa de drum în Germania: ce plătesc camioanele de peste 3,5 t",
  text: "Ce se schimbă, de când și cât te costă pe o cursă România–Germania.",
  cat: "Legislație",
  min: 4,
};
/** cele două sfaturi cu poză din mozaic */
export const TIP_CMR: News = { img: "/brand/acasa-depozit.webp", title: "Cum citești un CMR completat greșit, înainte să semnezi", cat: "Sfaturi", min: 3 };
export const TIP_MOBILITY: News = { img: "/brand/acasa-sofer.webp", title: "Pachetul Mobilitate: când trebuie să vină camionul acasă", cat: "Legislație", min: 6 };

/** coloana de știri: prima e cea mare */
export const NEWS: News[] = [
  { img: "/brand/banner-autostrada.webp", title: "Prețurile pe km au urcat cu 4% în decembrie, pe rutele spre Germania", cat: "Piață", min: 3 },
  { img: "/brand/oferta-frigorific.webp", title: "Frigorificul în vară: ce cere expeditorul la marfa sensibilă", cat: "Sfaturi", min: 5 },
  { img: "/brand/tel-autostrada.webp", title: "Cozile de la Nădlac și Borș: la ce oră treci mai repede", cat: "Drum", min: 2 },
  { img: "/brand/banner-paleti.webp", title: "Paleți EUR sau industriali: cum îi recunoști pe rampă", cat: "Sfaturi", min: 3 },
  { img: "/brand/oferta-prelata.webp", title: "Prelata ruptă la descărcare: cine plătește", cat: "Sfaturi", min: 4 },
  { img: "/brand/cursa-urmatoare.webp", title: "Cum găsești o cursă de întoarcere din Italia", cat: "Piață", min: 5 },
  { img: "/brand/acasa-camioane.webp", title: "Restricțiile de Crăciun: când nu circuli în Austria și Germania", cat: "Drum", min: 2 },
  { img: "/brand/acasa-sofer.webp", title: "Pachetul Mobilitate: când trebuie să vină camionul acasă", cat: "Legislație", min: 6 },
];

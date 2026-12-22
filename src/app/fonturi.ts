import { Inter } from "next/font/google";
import localFont from "next/font/local";

// Fontul textelor: Inter, doar cu literele latine și grosimile folosite (~jumătate din mărime; vezi src/app/fonts/Inter-OFL.txt).
// Numele constantei devine numele fontului, iar CSS-ul nu ține cont de majuscule: nu-i spune „inter”, s-ar amesteca cu „Inter” de mai jos.
const interLatin = localFont({
  src: "./fonts/InterLatin.woff2",
  weight: "400 800",
  display: "swap",
  variable: "--font-inter-latin",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+20-7E, U+A0-AC, U+AE-FF, U+131, U+152-153, U+2BC, U+2C6, U+2DA, U+2DC, U+2009, U+200B, U+2013-2014, U+2018-201A, U+201C-201E, U+2022, U+2026, U+2032-2033, U+2039-203A, U+2044, U+20AC, U+2122, U+2191, U+2193, U+2212, U+FEFF" }],
});
const interExtins = localFont({
  src: "./fonts/InterExtins.woff2",
  weight: "400 800",
  display: "swap",
  variable: "--font-inter-extins",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+100-130, U+132-148, U+14A-151, U+154-17F, U+218-21B, U+1E9E, U+20BA" }],
});
// Inter complet: se descarcă doar dacă apare un caracter care lipsește mai sus (ex. un nume în greacă sau chirilică)
const interRest = Inter({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-inter-rest" });
// Fontul meniului: Russo One cu Ț/ț corecte (vezi src/app/fonts/MarfuriTitluri-OFL.txt)
const russo = localFont({ src: "./fonts/MarfuriTitluri.woff2", weight: "400", display: "swap", variable: "--font-russo" });
// Titlurile și cifrele din pagini (logoul rămâne cu Russo One):
// Barlow Semi Condensed Bold cu virgula de sub Ș/ș/Ț/ț vizibilă (vezi src/app/fonts/MarfuriTitluriPC-OFL.txt)
const titlu = localFont({ src: "./fonts/MarfuriTitluriPC.woff2", weight: "700", display: "swap", variable: "--font-titlu" });

export const fonturi = [interLatin, interExtins, interRest, russo, titlu].map((f) => f.variable).join(" ");

import { headers } from "next/headers";
import { cache } from "react";

/**
 * Cererea vine de pe un telefon? Tabletele și calculatoarele (și „Versiunea pentru desktop” de pe telefon) dau false:
 * ele primesc și versiunea de telefon, și pe cea de PC, iar CSS-ul o arată pe cea potrivită ferestrei.
 */
export const peTelefon = cache(async () => {
  const h = await headers();
  const hint = h.get("sec-ch-ua-mobile");
  const ua = h.get("user-agent") ?? "";
  if (/iPad|Tablet/i.test(ua)) return false;
  return hint === "?1" || /Mobi/i.test(ua);
});

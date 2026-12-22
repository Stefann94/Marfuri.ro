import type { ReactNode } from "react";
import { peTelefon } from "@/lib/telefon";

/** Partea de PC a paginii: pe telefon nu se trimite deloc (înainte venea ascunsă și îl încetinea). */
export async function DoarPC({ children }: { children: ReactNode }) {
  return (await peTelefon()) ? null : <>{children}</>;
}

/**
 * Telefonul are doar versiunea lui, făcută pentru sub 768 px. Ținut pe lat, un telefon mare trece de 768 px,
 * așa că îi cerem să așeze pagina la 767 px și s-o potrivească pe ecran; când îl întorci, revine la normal.
 * Folosim o etichetă viewport a noastră, pusă ultima (cea din Next o reface React la fiecare pagină). Fără mărimea ecranului:
 * unele browsere (Brave) o ascund.
 */
const LAT = `(function(){var q=matchMedia('(min-width:768px)'),v=window.visualViewport,o=screen.orientation,m,on=false;
function set(lat){if(lat===on)return;on=lat;if(!m){m=document.createElement('meta');m.name='viewport'}m.content=(lat?'width=767':'width=device-width, initial-scale=1')+', viewport-fit=cover';document.head.appendChild(m)}
function up(){if(q.matches)set(true)}
function back(){set(false);setTimeout(up,60)}
up();q.addEventListener('change',up);
o&&o.addEventListener?o.addEventListener('change',back):addEventListener('orientationchange',back);
v&&v.addEventListener('resize',function(){if(on&&v.scale<0.98)back()});
new MutationObserver(function(){var a=document.querySelectorAll('meta[name=viewport]');if(m&&a[a.length-1]!==m)document.head.appendChild(m)}).observe(document.head,{childList:true})})()`;

/** Pornește așezarea pe bucăți (PeBucati.tsx). Nu la „Înapoi” și nici la o adresă cu #: acolo pagina trebuie să aibă din prima înălțimile adevărate. */
const TREPTAT = `(function(){var n=performance.getEntriesByType('navigation')[0];if(!location.hash&&(!n||n.type!='back_forward'))document.documentElement.setAttribute('data-treptat','')})();`;

export async function TelefonPeLat() {
  return (await peTelefon()) ? <script dangerouslySetInnerHTML={{ __html: TREPTAT + LAT }} /> : null;
}

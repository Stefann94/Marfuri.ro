"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Trecere rapidă între pagini: când ții mouse-ul pe un link (sau pui degetul pe el), pagina se cere de la server
 * în fundal, iar la clic e deja descărcată. Pe ecran nu se schimbă nimic.
 * Pagina pregătită e folosită cel mult 30 de secunde (staleTimes.static din next.config.ts); după aceea, la clic
 * se cere din nou, ca anunțurile să nu fie mai vechi de atât.
 */

/** Cât stai cu mouse-ul pe link înainte să pregătim pagina: doar trecând peste el, nu se cere nimic. */
const HOVER_MS = 65;
/** Cât ține o pregătire (la fel ca staleTimes.static). */
const TINE_MS = 30_000;
/**
 * Adrese care fac ceva doar pentru că sunt deschise: ieșirea din cont, mesajele și notificările (se marchează citite)
 * și adresele de date. Acestea nu se pregătesc niciodată.
 */
const NICIODATA = /^\/(api\/|cont\/(iesire|notificari-citite|mesaje|notificari)(\/|$))/;

export function PregatireHover() {
  const router = useRouter();

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const facute = new Map<string, number>();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const adresa = (t: EventTarget | null) => {
      const a = t instanceof Element ? t.closest<HTMLAnchorElement>("a[href]") : null;
      if (!a || a.hasAttribute("download") || (a.target && a.target !== "_self")) return null;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || NICIODATA.test(u.pathname) || /\.\w+$/.test(u.pathname)) return null;
      // aceeași pagină (doar alt #): nu e nimic de pregătit
      if (u.pathname === location.pathname && u.search === location.search) return null;
      return u.pathname + u.search;
    };
    const pregateste = (href: string) => {
      const acum = Date.now();
      if (acum - (facute.get(href) ?? 0) < TINE_MS) return;
      facute.set(href, acum);
      // „full”: pagina întreagă, cu datele ei (altfel, la paginile generate la fiecare vizită nu se pregătește nimic)
      router.prefetch(href, { kind: "full" } as unknown as Parameters<typeof router.prefetch>[1]);
    };

    const peste = (e: MouseEvent) => {
      const href = adresa(e.target);
      clearTimeout(timer);
      if (href) timer = setTimeout(() => pregateste(href), HOVER_MS);
    };
    const iese = (e: MouseEvent) => {
      // ieșit de pe link (nu doar trecut pe un element din el)
      const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (a && !(e.relatedTarget instanceof Node && a.contains(e.relatedTarget))) clearTimeout(timer);
    };
    const atinge = (e: TouchEvent | FocusEvent) => {
      const href = adresa(e.target);
      if (href) pregateste(href);
    };

    document.addEventListener("mouseover", peste, { passive: true });
    document.addEventListener("mouseout", iese, { passive: true });
    document.addEventListener("touchstart", atinge, { passive: true, capture: true });
    document.addEventListener("focusin", atinge);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mouseover", peste);
      document.removeEventListener("mouseout", iese);
      document.removeEventListener("touchstart", atinge, { capture: true });
      document.removeEventListener("focusin", atinge);
    };
  }, [router]);

  return null;
}

"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Telefon, prima pagină deschisă: ce e sub ecran nu se mai așază tot deodată (ținea telefonul blocat), ci bucată cu bucată,
 * cât procesorul e liber. La sfârșit, pagina e exact cum era fără asta. Regula CSS: `[data-treptat]` din telefon.css;
 * atributul îl pune scriptul din DoarPC.tsx.
 */
export function PeBucati() {
  const path = usePathname();
  useEffect(() => {
    const html = document.documentElement;
    if (!html.hasAttribute("data-treptat")) return;
    const list = [...document.querySelectorAll<HTMLElement>("[data-bucati] > *")];
    const show = (e: HTMLElement) => e.style.setProperty("content-visibility", "visible");
    let stop = false;
    let next = 0;
    const idle = (run: () => void) => (window.requestIdleCallback ? window.requestIdleCallback(run) : window.setTimeout(run, 50));
    const step = () => {
      if (stop) return;
      if (next < list.length) {
        show(list[next++]);
        idle(step);
      } else done();
    };
    // caseta atinsă se eliberează pe loc, ca ferestrele câmpurilor să poată ieși din ea
    const touch = (e: Event) => {
      for (let p = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-bucati] > *") : null; p; p = p.parentElement?.closest<HTMLElement>("[data-bucati] > *") ?? null) show(p);
    };
    // o legătură spre o bucată din pagină are nevoie de înălțimile adevărate
    const click = (e: Event) => {
      if (e.target instanceof Element && e.target.closest('a[href*="#"]')) done();
    };
    function done() {
      if (stop) return;
      stop = true;
      html.removeAttribute("data-treptat");
      list.forEach((e) => e.style.removeProperty("content-visibility"));
      window.removeEventListener("pointerdown", touch, true);
      window.removeEventListener("focusin", touch, true);
      window.removeEventListener("click", click, true);
    }
    window.addEventListener("pointerdown", touch, true);
    window.addEventListener("focusin", touch, true);
    window.addEventListener("click", click, true);
    idle(step);
    return done;
  }, [path]);
  return null;
}

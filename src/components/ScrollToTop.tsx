"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Regulă: orice pagină se deschide sus, în capul site-ului (inclusiv banda de sus) —
 * la trecerea pe altă pagină și la reîncărcare (refresh).
 * Next.js derulează doar până la începutul conținutului paginii, sub antetul lipit, așa că
 * uneori pagina nouă se deschidea puțin mai jos; la refresh, browserul revenea unde erai.
 * Excepții: Înapoi / Înainte în browser (acolo browserul revine unde erai) și legăturile
 * date anume spre o secțiune (#ancoră, ex. „Întrebări”).
 */
export function ScrollToTop() {
  const pathname = usePathname();
  const first = useRef(true);
  const back = useRef(false);

  useEffect(() => {
    const onPop = () => {
      back.current = true;
    };
    // la refresh, browserul nu mai revine unde erai: pagina pornește de sus
    const onLeave = () => {
      window.history.scrollRestoration = "manual";
    };
    if (!window.location.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    window.history.scrollRestoration = "auto";
    window.addEventListener("popstate", onPop);
    window.addEventListener("pagehide", onLeave);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("pagehide", onLeave);
    };
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (back.current) {
      back.current = false;
      return;
    }
    if (window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}

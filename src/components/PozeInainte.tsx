"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

type Poza = { avif: string; webp: string; sizes: string };

/**
 * Pe PC, după ce pagina s-a încărcat: aduce și pozele de mai jos, ca să fie deja acolo când derulezi,
 * apoi bannerele paginilor din meniu, ca să apară odată cu pagina. Pe telefon nu consumă date în plus.
 */
export function PozeInainte({ bannere }: { bannere: Poza[] }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!wide()) return;
    return whenIdle(() => {
      for (const img of document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')) {
        if (!img.getClientRects().length) continue; // ascunsă pe PC
        img.fetchPriority = "low";
        img.loading = "eager";
      }
    });
  }, [pathname]);

  useEffect(() => {
    if (!wide() || window.top !== window.self) return;
    let stop = false;
    const cancel = whenIdle(async () => {
      for (const b of bannere) {
        if (stop) return;
        await new Promise((done) => {
          const pic = document.createElement("picture");
          for (const [type, srcset] of [["image/avif", b.avif], ["image/webp", b.webp]]) {
            const s = document.createElement("source");
            s.type = type;
            s.sizes = b.sizes;
            s.srcset = srcset;
            pic.append(s);
          }
          const img = new Image();
          img.fetchPriority = "low";
          img.onload = img.onerror = done;
          pic.append(img);
          img.src = "data:,";
        });
      }
    }, 1200);
    return () => {
      stop = true;
      cancel();
    };
    // o singură dată, la prima pagină
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

const wide = () =>
  matchMedia("(min-width: 768px)").matches && !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

/** După încărcarea paginii, când browserul nu mai are treabă. */
function whenIdle(run: () => void, delay = 150) {
  let t: ReturnType<typeof setTimeout>;
  const start = () => {
    t = setTimeout(run, delay);
  };
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
  return () => {
    clearTimeout(t);
    window.removeEventListener("load", start);
  };
}

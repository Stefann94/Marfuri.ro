"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import firmeImg from "../../../public/brand/banda-firme.webp";
import autostradaImg from "../../../public/brand/banner-autostrada.webp";
import s from "./HeroCarusel.module.css";

type Slide = { img: typeof firmeImg; tag: string; title: string; text: string; cta: string; href: string; reclama?: boolean };

/**
 * Slide-urile de după hero-ul „Am camion / Am marfă” (care rămâne primul).
 * O reclamă se adaugă tot aici, cu `reclama: true` (eticheta devine galbenă, „Reclamă”).
 */
const SLIDES: Slide[] = [
  {
    img: firmeImg,
    tag: "Gratuit, fără cont",
    title: "Verifică orice firmă la ANAF",
    text: "Scrii CUI-ul și vezi pe loc dacă firma e activă. Lucrezi doar cu firme reale.",
    cta: "Verifică o firmă",
    href: "/firme",
  },
  {
    img: autostradaImg,
    tag: "Instrumente",
    title: "Cât te costă cursa? Afli în 10 secunde",
    text: "Kilometri, motorină, taxe de drum și prețul pe km, pe orice rută din Europa.",
    cta: "Calculează cursa",
    href: "/instrumente#cursa",
  },
];

/** Cât stă un slide pe ecran (se oprește cât ții mouse-ul deasupra sau ești cu tastatura în el). */
const PAUZA_MS = 6000;

/** Hero-ul primei pagini (doar PC) ca un carusel: primul slide e hero-ul de acum, apoi SLIDES. */
export function HeroCarusel({ children }: { children: ReactNode }) {
  const n = 1 + SLIDES.length;
  const [at, setAt] = useState(0);
  const [stop, setStop] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  const go = useCallback((i: number) => setAt(((i % n) + n) % n), [n]);

  useEffect(() => {
    // fără derulare singură pentru cine a cerut mai puțină mișcare
    if (stop || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timer.current = setInterval(() => setAt((i) => (i + 1) % n), PAUZA_MS);
    return () => clearInterval(timer.current);
  }, [stop, n, at]);

  const pause = { onMouseEnter: () => setStop(true), onMouseLeave: () => setStop(false), onFocus: () => setStop(true), onBlur: () => setStop(false) };

  return (
    <section aria-roledescription="carusel" aria-label="Prezentare" className={s.car} {...pause}>
      <div className={s.track} style={{ transform: `translateX(${-100 * at}%)` }}>
        <div className={s.slide} aria-hidden={at !== 0} inert={at !== 0}>
          {children}
        </div>
        {SLIDES.map((sl, i) => (
          <div key={sl.title} className={`${s.slide} ${s.promo}`} aria-roledescription="slide" aria-label={`${i + 2} din ${n}`} aria-hidden={at !== i + 1} inert={at !== i + 1}>
            <Image src={sl.img} alt="" fill sizes="min(100vw, 1480px)" className={s.img} />
            <div className={s.in}>
              <span className={`${s.tag} ${sl.reclama ? s.ad : ""}`}>{sl.reclama ? "Reclamă" : sl.tag}</span>
              <h2 className={s.title}>{sl.title}</h2>
              <p className={s.text}>{sl.text}</p>
              <Link href={sl.href} className={s.cta}>
                {sl.cta}
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
            </div>
          </div>
        ))}
      </div>
      <button type="button" className={`${s.nav} ${s.prev}`} aria-label="Slide-ul de dinainte" onClick={() => go(at - 1)}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>
      <button type="button" className={`${s.nav} ${s.next}`} aria-label="Slide-ul următor" onClick={() => go(at + 1)}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
      {/* liniile de jos: în spațiul lăsat liber sub butoanele hero-ului (--loc-puncte), fără să atingă nimic */}
      <div className={s.dots}>
        {Array.from({ length: n }, (_, i) => (
          <button key={i} type="button" aria-label={`Slide-ul ${i + 1}`} aria-current={i === at} className={i === at ? s.on : ""} onClick={() => go(i)} />
        ))}
      </div>
    </section>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import camioaneImg from "../../../public/brand/banner-camioane-2.webp";
import autostradaImg from "../../../public/brand/banner-autostrada.webp";
import firmeImg from "../../../public/brand/banda-firme.webp";
import s from "./HeroCarusel.module.css";

type Slide = { img: typeof firmeImg; tag: string; title: string; text: string; puncte: string[]; cta: string; href: string; reclama?: boolean };

/**
 * Slide-urile de după hero-ul „Am camion / Am marfă” (care rămâne primul).
 * O reclamă se adaugă tot aici, cu `reclama: true` (eticheta devine galbenă, „Reclamă”).
 */
const SLIDES: Slide[] = [
  {
    img: firmeImg,
    tag: "Firme verificate",
    title: "Lucrezi doar cu firme reale",
    text: "Fiecare firmă de pe site are CUI, iar noi îl verificăm la ANAF. Vezi cu cine vorbești înainte să încarci.",
    puncte: ["Verificare gratuită la ANAF după CUI", "Profil de firmă cu anunțuri, flotă și contact", "Bifă verde pentru firmele verificate"],
    cta: "Verifică o firmă",
    href: "/firme",
  },
  {
    img: camioaneImg,
    tag: "Direct, fără intermediari",
    title: "Vorbești direct cu firma, fără intermediari",
    text: "Fără comisioane și fără dispecerat la mijloc: scrii sau suni direct firma care a publicat anunțul.",
    puncte: ["Mesaje în site, pe fiecare anunț", "Ofertele de pe rutele tale, chiar pe prima pagină", "Accepți cursa dintr-un clic"],
    cta: "Alege-ți rutele",
    href: "/cont/zona",
  },
  {
    img: autostradaImg,
    tag: "Instrumente gratuite",
    title: "Calculezi cursa înainte să accepți",
    text: "Afli în câteva secunde dacă o cursă merită, pe orice rută din Europa.",
    puncte: ["Costul cursei din kilometri și consum", "Taxe de drum pe țări, pentru 40 t", "Calculator LDM: câți paleți încap în camion"],
    cta: "Calculează cursa",
    href: "/instrumente#cursa",
  },
];

/** Cât stă un slide pe ecran (se oprește cât ții mouse-ul deasupra sau ești cu tastatura în el). */
const PAUZA_MS = 7000;

/**
 * Hero-ul primei pagini (doar PC) ca un carusel: primul slide e hero-ul de acum, apoi SLIDES.
 * Merge mereu în direcția aleasă: de la ultimul la primul intră tot din dreapta, nu se derulează înapoi prin toate.
 */
export function HeroCarusel({ children }: { children: ReactNode }) {
  const n = 1 + SLIDES.length;
  // at = slide-ul de pe ecran, din = cel care tocmai iese (null la început), dir = 1 spre dreapta, -1 spre stânga
  const [st, setSt] = useState<{ at: number; din: number | null; dir: 1 | -1 }>({ at: 0, din: null, dir: 1 });
  const [stop, setStop] = useState(false);
  const { at, din, dir } = st;

  const go = useCallback(
    (i: number, d: 1 | -1) => setSt((p) => (i === p.at ? p : { at: ((i % n) + n) % n, din: p.at, dir: d })),
    [n],
  );

  useEffect(() => {
    // fără derulare singură pentru cine a cerut mai puțină mișcare
    if (stop || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => go(at + 1, 1), PAUZA_MS);
    return () => clearTimeout(t);
  }, [stop, at, go]);

  const pause = { onMouseEnter: () => setStop(true), onMouseLeave: () => setStop(false), onFocus: () => setStop(true), onBlur: () => setStop(false) };

  const stare = (i: number) =>
    i === at ? (din === null ? s.pe : dir > 0 ? s.intraDr : s.intraSt) : i === din ? (dir > 0 ? s.ieseSt : s.ieseDr) : s.ascuns;

  return (
    <section aria-roledescription="carusel" aria-label="Prezentare" className={s.car} {...pause}>
      <div className={s.track}>
        <div className={`${s.slide} ${stare(0)}`} aria-hidden={at !== 0} inert={at !== 0}>
          {children}
        </div>
        {SLIDES.map((sl, i) => (
          <div
            key={sl.title}
            className={`${s.slide} ${s.promo} ${stare(i + 1)}`}
            aria-roledescription="slide"
            aria-label={`${i + 2} din ${n}`}
            aria-hidden={at !== i + 1}
            inert={at !== i + 1}
          >
            <Image src={sl.img} alt="" fill sizes="min(100vw, 1480px)" className={s.img} />
            <div className={s.in}>
              <span className={`${s.tag} ${sl.reclama ? s.ad : ""}`}>{sl.reclama ? "Reclamă" : sl.tag}</span>
              <h2 className={s.title}>{sl.title}</h2>
              <p className={s.text}>{sl.text}</p>
              <ul className={s.puncte}>
                {sl.puncte.map((p) => (
                  <li key={p}>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="m5 12 5 5L20 7" />
                    </svg>
                    {p}
                  </li>
                ))}
              </ul>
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
      <button type="button" className={`${s.nav} ${s.prev}`} aria-label="Slide-ul de dinainte" onClick={() => go(at - 1, -1)}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>
      <button type="button" className={`${s.nav} ${s.next}`} aria-label="Slide-ul următor" onClick={() => go(at + 1, 1)}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
      {/* liniile de jos: în spațiul lăsat liber sub butoanele hero-ului (--loc-puncte), fără să atingă nimic */}
      <div className={s.dots}>
        {Array.from({ length: n }, (_, i) => (
          <button key={i} type="button" aria-label={`Slide-ul ${i + 1}`} aria-current={i === at} className={i === at ? s.on : ""} onClick={() => go(i, i > at ? 1 : -1)} />
        ))}
      </div>
    </section>
  );
}

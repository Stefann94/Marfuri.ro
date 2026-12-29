"use client";

import Link from "next/link";
import { useState } from "react";
import { Card, Check, Doc } from "@/components/icons";
import { INTREBARI_PLATA, LUNI_PE_AN, PLANURI, type Plan } from "@/lib/planuri";
import s from "./Planuri.module.css";

const lei = (n: number) => n.toLocaleString("ro-RO");

const Nu = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
    <path d="M6 12h12" />
  </svg>
);
const Renunti = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="12" cy="12" r="9" />
    <path d="m9 9 6 6M15 9l-6 6" />
  </svg>
);

function Pret({ p, anual }: { p: Plan; anual: boolean }) {
  if (!p.monthly)
    return (
      <>
        <div className={s.pret}>
          <b>0</b>
          <span>lei</span>
        </div>
        <div className={s.an}>Fără card, fără termen</div>
      </>
    );
  const peAn = p.monthly * LUNI_PE_AN;
  return (
    <>
      <div className={s.pret}>
        <b>{lei(anual ? Math.round(peAn / 12) : p.monthly)}</b>
        <span>lei / lună</span>
      </div>
      <div className={s.an}>{anual ? `${lei(peAn)} lei pe an · 2 luni gratuite` : `sau ${lei(peAn)} lei pe an`}</div>
    </>
  );
}

/** Pagina „Planuri”: Gratuit, Pro și Firmă, cu plată lunară sau anuală; dedesubt, întrebările despre plată. */
export function Planuri({ loggedIn }: { loggedIn: boolean }) {
  const [anual, setAnual] = useState(false);
  return (
    <div className={s.pagina}>
      <div className={s.cap}>
        <div>
          <h1>Alege planul potrivit firmei tale</h1>
          <p>Începi gratuit. Treci pe Pro sau Firmă când vrei să accepți oferte și să vorbești direct cu firmele.</p>
        </div>
        <div className={s.perioada} role="group" aria-label="Perioada de plată">
          <button type="button" aria-pressed={!anual} onClick={() => setAnual(false)}>
            Lunar
          </button>
          <button type="button" aria-pressed={anual} onClick={() => setAnual(true)}>
            Anual <em>2 luni gratuite</em>
          </button>
        </div>
      </div>

      <div className={s.carduri}>
        {PLANURI.map((p) => (
          <div key={p.key} className={`${s.plan} ${p.featured ? s.ales : ""}`}>
            {p.featured && <span className={s.alesEti}>Cel mai ales</span>}
            <h2>{p.name}</h2>
            <p className={s.cine}>{p.who}</p>
            <Pret p={p} anual={anual} />
            {!p.monthly && loggedIn ? (
              <span className={`${s.btn} ${s.alb} ${s.acum}`}>Planul tău acum</span>
            ) : (
              <Link href={p.monthly ? `/cont/abonament?plan=${p.key}&perioada=${anual ? "an" : "luna"}` : "/cont/inregistrare"} className={`${s.btn} ${p.featured ? s.rosu : s.alb}`}>
                {p.button}
              </Link>
            )}
            <ul className={s.lista}>
              {p.rows.map(([text, fel = 1]) => (
                <li key={text} className={fel === 0 ? s.nu : fel === 2 ? s.tot : undefined}>
                  {fel === 0 ? <Nu /> : <Check strokeWidth={2.8} aria-hidden />}
                  {text}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className={s.plata}>
        <span>
          <Card strokeWidth={2} aria-hidden />
          Plată cu cardul prin NETOPIA
        </span>
        <span>
          <Doc strokeWidth={2} aria-hidden />
          Factură pe e-mail și în e-Factura
        </span>
        <span>
          <Renunti />
          Renunți oricând
        </span>
        <span>
          <Doc strokeWidth={2} aria-hidden />
          Prețuri fără TVA
        </span>
      </div>

      <h2 className={s.titlu2}>Întrebări despre plată</h2>
      <div className={s.intrebari}>
        {INTREBARI_PLATA.map(([q, a]) => (
          <div key={q}>
            <b>{q}</b>
            <p>{a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { startConversation } from "@/lib/mesaje-actions";
import s from "./Firma.module.css";

const Ic = ({ d, size = 18 }: { d: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);
const CHAT = "M4 5h16v11H8l-4 4z";
const SHARE = "M4 12v7h16v-7M12 3v12M7 8l5-5 5 5";
/* pe telefon: iconița obișnuită de „share” (trei puncte legate) */
const SHARE_TEL = "M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4";

export type AdPick = { kind: "marfa" | "camion"; id: number; label: string; when: string };

/** Filele cu anunțurile: camioane libere / mărfuri. Se schimbă pe loc, fără să se schimbe adresa. */
export function Tabs({ tabs, first }: { tabs: { key: string; label: string; n: number; body: ReactNode }[]; first: string }) {
  const [on, setOn] = useState(first);
  const cur = tabs.find((t) => t.key === on) ?? tabs[0];
  return (
    <div>
      <div className={s.tabs} role="tablist">
        {tabs.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={t.key === cur.key} className={t.key === cur.key ? s.on : ""} onClick={() => setOn(t.key)}>
            {t.label} <span>{t.n}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel">{cur.body}</div>
    </div>
  );
}

/**
 * „Scrie firmei”: o conversație e mereu despre un anunț, așa că întâi alegi anunțul.
 * Cu un singur anunț, butonul deschide direct conversația.
 */
export function ScrieButon({ ads }: { ads: AdPick[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", off);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", off);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  if (!ads.length) return null;
  if (ads.length === 1) {
    return (
      <form action={startConversation.bind(null, ads[0].kind, ads[0].id)}>
        <button type="submit" className={s.btn}>
          <Ic d={CHAT} /> Scrie firmei
        </button>
      </form>
    );
  }
  return (
    <div ref={box} className={s.pickWrap}>
      <button type="button" className={s.btn} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Ic d={CHAT} /> Scrie firmei
      </button>
      {open && (
        <div className={s.pick}>
          <p>Despre ce anunț vrei să scrii?</p>
          {ads.map((a) => (
            <form key={`${a.kind}${a.id}`} action={startConversation.bind(null, a.kind, a.id)}>
              <button type="submit">
                <b>{a.label}</b>
                <span>{a.when}</span>
              </button>
            </form>
          ))}
        </div>
      )}
    </div>
  );
}

/** Trimite pagina firmei mai departe: meniul telefonului sau, pe PC, copiază adresa. */
export function Distribuie({ name }: { name: string }) {
  const [done, setDone] = useState(false);
  const go = async () => {
    const url = window.location.href;
    try {
      // pe telefon: fereastra telefonului cu aplicațiile (WhatsApp, Facebook, SMS…); pe PC: adresa se copiază
      const tel = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
      if (tel && navigator.share) await navigator.share({ title: name, text: `${name} pe Mărfuri.ro`, url });
      else {
        await navigator.clipboard.writeText(url);
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }
    } catch {}
  };
  return (
    <button type="button" className={`${s.btn} ${s.icon}`} onClick={go} aria-label="Distribuie pagina firmei" title={done ? "Adresa a fost copiată" : "Distribuie pagina firmei"}>
      {done ? (
        <Ic d="m5 12 5 5L20 7" />
      ) : (
        <>
          <span className="t-pc contents">
            <Ic d={SHARE} />
          </span>
          <span className="t-tel contents">
            <Ic d={SHARE_TEL} />
          </span>
        </>
      )}
      {done && <span className={s.copied}>Copiat</span>}
    </button>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { sendMessage, sendOffer, type SendState } from "@/lib/mesaje-actions";
import s from "./Mesaje.module.css";

const OFFER_EVENT = "mf-oferta";

/**
 * Lista de mesaje: pornește de jos, coboară singură când vine un mesaj nou
 * și cere mesajele noi de la server la câteva secunde, cât pagina e deschisă.
 */
export function LiveThread({ count, className, children }: { count: number; className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const seen = useRef(0);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
    if (seen.current === 0 || nearBottom || count > seen.current) el.scrollTop = el.scrollHeight;
    seen.current = count;
  }, [count]);

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const id = setInterval(tick, 8000);
    return () => clearInterval(id);
  }, [router]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

const DIN_LISTA = "mf-din-lista";

/**
 * Pe telefon: ține minte că o conversație a fost deschisă din listă (clic pe un rând din `[data-lista]`),
 * ca săgeata „Înapoi” din conversație să se întoarcă în istoric, nu să deschidă lista încă o dată.
 * Altfel „Înapoi” de sub navbar (din listă) ducea iar în conversație, și tot așa, în buclă.
 */
export function UrmaLista() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("[data-lista] a[href^='/cont/mesaje/']");
      if (a) sessionStorage.setItem(DIN_LISTA, new URL((a as HTMLAnchorElement).href).pathname);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}

/** Săgeata „Înapoi” din conversație: dacă ai venit din listă, te întoarce acolo prin istoric; altfel deschide lista. */
export function InapoiLista({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const router = useRouter();
  const fromList = useRef(false);
  useEffect(() => {
    if (sessionStorage.getItem(DIN_LISTA) === location.pathname) fromList.current = true;
    sessionStorage.removeItem(DIN_LISTA);
  }, []);
  return (
    <a
      href={href}
      className={className}
      aria-label="Înapoi la conversații"
      onClick={(e) => {
        e.preventDefault();
        if (fromList.current) router.back();
        else router.push(href);
      }}
    >
      {children}
    </a>
  );
}

/** „Contraofertă” pe o ofertă primită: deschide câmpul de preț de jos. */
export function OfferReply() {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OFFER_EVENT))}>
      Contraofertă
    </button>
  );
}

/* întrebările rapide: [eticheta scurtă de pe telefon, textul întreg care intră în câmp] */
const QUICK: Record<string, [string, string][]> = {
  "marfa-owner": [["Nr. camion?", "Ce număr de înmatriculare are camionul?"], ["Când încărcați?", "Când puteți încărca?"], ["Date șofer", "Trimiteți-mi datele șoferului, vă rog."]],
  "marfa-other": [["E disponibilă?", "Mai e disponibilă marfa?"], ["Mai devreme?", "Se poate încărca mai devreme?"], ["Se stivuiește?", "Marfa se poate stivui?"]],
  "camion-owner": [["Când e gata?", "Când e gata marfa?"], ["Ce greutate?", "Ce greutate are marfa?"], ["Unde descărcăm?", "Unde se descarcă exact?"]],
  "camion-other": [["Mai e liber?", "Mai e liber camionul?"], ["Rampă sau lift?", "Are rampă sau lift?"], ["Ce preț cereți?", "Ce preț ați cere pe cursa asta?"]],
};

const SEND = "m22 2-7 20-4-9-9-4zM22 2 11 13";

/** Câmpul de jos: mesaj obișnuit sau, cu „Trimite un preț”, o ofertă. */
export function Composer({ convId, owner, kind }: { convId: number; owner: boolean; kind: "marfa" | "camion" }) {
  const [mode, setMode] = useState<"text" | "offer">("text");
  const [msgState, msgAction, msgPending] = useActionState(sendMessage.bind(null, convId), {} as SendState);
  const [offState, offAction, offPending] = useActionState(sendOffer.bind(null, convId), {} as SendState);
  const text = useRef<HTMLTextAreaElement>(null);
  const sum = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const open = () => {
      setMode("offer");
      requestAnimationFrame(() => sum.current?.focus());
    };
    window.addEventListener(OFFER_EVENT, open);
    return () => window.removeEventListener(OFFER_EVENT, open);
  }, []);

  // după trimitere: câmpul se golește
  useEffect(() => {
    if (msgState.sent && text.current) {
      text.current.value = "";
      text.current.style.height = "";
    }
  }, [msgState.sent]);
  useEffect(() => {
    if (offState.sent) setMode("text");
  }, [offState.sent]);

  const grow = (el: HTMLTextAreaElement) => {
    el.style.height = "";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  if (mode === "offer")
    return (
      <form action={offAction} className={s.offerForm}>
        <div className={s.ofRow}>
          <label className={s.sumBox}>
            <span>Prețul tău</span>
            <input ref={sum} name="suma" inputMode="numeric" required placeholder="ex. 1850" autoComplete="off" />
            <b>€</b>
          </label>
          <input name="nota" maxLength={500} placeholder="Detalii (opțional): când încarci, plata la câte zile…" className={s.note} autoComplete="off" />
        </div>
        {offState.error && <p className={s.err}>{offState.error}</p>}
        <div className={s.ofActs}>
          <button type="button" onClick={() => setMode("text")} className={s.ghost}>
            Renunță
          </button>
          <button type="submit" disabled={offPending} className={s.red}>
            {offPending ? "Se trimite…" : "Trimite oferta"}
          </button>
        </div>
      </form>
    );

  return (
    <div className={s.composeWrap}>
      <div className={s.quick}>
        {QUICK[`${kind}-${owner ? "owner" : "other"}`].map(([short, q]) => (
          <button
            key={q}
            type="button"
            title={q}
            onClick={() => {
              if (!text.current) return;
              text.current.value = q;
              grow(text.current);
              text.current.focus();
            }}
          >
            <span className={s.qLung}>{q}</span>
            <span className={s.qScurt}>{short}</span>
          </button>
        ))}
      </div>
      <form ref={form} action={msgAction} className={s.compose}>
        <textarea
          ref={text}
          name="text"
          rows={1}
          maxLength={2000}
          placeholder="Scrie un mesaj…"
          aria-label="Mesaj"
          onInput={(e) => grow(e.currentTarget)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (e.currentTarget.value.trim()) form.current?.requestSubmit();
            }
          }}
        />
        <button type="button" onClick={() => setMode("offer")} className={s.priceBtn}>
          Trimite un preț
        </button>
        <button type="submit" disabled={msgPending} className={s.send} aria-label="Trimite">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d={SEND} />
          </svg>
        </button>
      </form>
      {msgState.error && <p className={s.err}>{msgState.error}</p>}
    </div>
  );
}

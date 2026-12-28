"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import s from "./Navigare.module.css";
import { asculta as pornesteAscultarea, citeste, deblocheazaSunetul, opresteVocea, poateAsculta, type Ascultare } from "./voce";

/**
 * Navigarea cu AI: butonul cu microfon. Omul spune unde vrea să ajungă, iar site-ul îl duce acolo
 * (lista cu rezultate, formularul completat, o pagină). Dacă nu găsește nimic, întreabă într-o fereastră
 * a ei (Da / Nu / Continuă cu asistentul). Ferestrele sunt diferite de chat, ca să se vadă că e altă cale.
 */

type Raspuns =
  | { tip: "du"; href: string; mesaj: string }
  | { tip: "intreaba"; ce: "marfuri" | "camioane"; titlu: string; ruta: string; titluVoce: string; mesaj: string; da: { text: string; href: string } }
  | { tip: "neclar"; mesaj: string; titlu?: string };

type Faza = "inchis" | "asculta" | "gandeste" | "intreaba" | "neclar" | "eroare";

const ERORI_MICROFON: Record<string, string> = {
  "not-allowed": "Browserul nu lasă site-ul să folosească microfonul. Permite-l din bara de adrese sau scrie aici ce cauți.",
  "service-not-allowed": "Browserul nu lasă site-ul să folosească microfonul. Scrie aici ce cauți.",
  network: "Microfonul nu merge în acest browser (de exemplu în Brave). Folosește Chrome sau Edge, sau scrie aici ce cauți.",
  "audio-capture": "Nu găsesc niciun microfon. Scrie aici ce cauți.",
  "no-speech": "Nu te-am auzit. Apasă din nou microfonul sau scrie aici.",
  server: "Nu am putut transforma vocea în text acum. Încearcă din nou sau scrie aici ce cauți.",
  limita: "S-a atins limita de azi pentru voce. Scrie aici ce cauți.",
  "fara-microfon": "Browserul tău nu poate folosi microfonul. Scrie aici ce cauți.",
};

export function Navigare({ pornire, voce, onContinua }: { pornire: number; voce: boolean; onContinua: (spus: string, raspuns: string) => void }) {
  const router = useRouter();
  const [faza, setFaza] = useState<Faza>("inchis");
  const [spus, setSpus] = useState("");
  const [scris, setScris] = useState("");
  const [raspuns, setRaspuns] = useState<Raspuns | null>(null);
  const [eroare, setEroare] = useState("");
  const [nota, setNota] = useState(""); // sub textul ascultat: de ce nu merge microfonul
  const [anunt, setAnunt] = useState(""); // după ce l-a dus pe pagină
  const asc = useRef<Ascultare | null>(null);
  const cerere = useRef<AbortController | null>(null);
  const camp = useRef<HTMLInputElement>(null);

  const inchide = useCallback(() => {
    opresteVocea();
    asc.current?.anuleaza();
    asc.current = null;
    cerere.current?.abort();
    setFaza("inchis");
  }, []);

  const trimite = useCallback(
    async (text: string) => {
      const t = text.trim();
      if (!t) return;
      // a scris în câmp cât asculta: ascultarea se oprește
      asc.current?.anuleaza();
      asc.current = null;
      setSpus(t);
      setScris("");
      setFaza("gandeste");
      const ctrl = new AbortController();
      cerere.current = ctrl;
      try {
        const r = await fetch("/api/asistent/navigare", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: t }), signal: ctrl.signal });
        const j = (await r.json().catch(() => null)) as (Raspuns & { eroare?: string }) | null;
        if (!r.ok || !j || j.eroare) throw new Error(j?.eroare || "Asistentul nu poate răspunde acum. Încearcă din nou.");
        setRaspuns(j);
        if (j.tip === "du") {
          setFaza("inchis");
          setAnunt(j.mesaj);
          // anunțul („Te duc la…”) pornește înainte de schimbarea paginii și nu se oprește la ea
          if (voce) citeste(j.mesaj, { pestePagina: true });
          router.push(j.href);
        } else {
          setFaza(j.tip);
          if (voce) void citeste(j.tip === "intreaba" ? `${j.titluVoce}. ${j.mesaj}` : j.mesaj);
        }
      } catch (e) {
        if (ctrl.signal.aborted) return;
        setEroare(e instanceof Error ? e.message : "Asistentul nu poate răspunde acum.");
        setFaza("eroare");
      }
    },
    [router, voce],
  );

  const asculta = useCallback(() => {
    opresteVocea();
    if (voce) deblocheazaSunetul();
    setSpus("");
    setScris("");
    setNota("");
    setRaspuns(null);
    setFaza("asculta");
    if (!poateAsculta()) {
      setNota(ERORI_MICROFON["fara-microfon"]);
      setTimeout(() => camp.current?.focus(), 50);
      return;
    }
    // recunoașterea din browser acolo unde merge, altfel (Brave, Firefox) Azure; vezi voce.ts
    const a: Ascultare = pornesteAscultarea({
      onSpus: (t) => setSpus(t),
      onTranscrie: () => setNota("Scriu ce ai spus…"),
      onFinal: (t) => {
        if (asc.current !== a) return;
        asc.current = null;
        void trimite(t);
      },
      onEroare: (cod) => {
        if (asc.current !== a) return;
        asc.current = null;
        setNota(ERORI_MICROFON[cod] ?? "Microfonul nu merge acum. Scrie aici ce cauți.");
      },
    });
    asc.current = a;
  }, [trimite, voce]);

  // butonul cu microfon (din Asistent.tsx) mărește „pornire”: deschide și ascultă
  useEffect(() => {
    if (pornire) asculta();
  }, [pornire]); // eslint-disable-line react-hooks/exhaustive-deps

  // anunțul de după navigare dispare singur
  useEffect(() => {
    if (!anunt) return;
    const t = setTimeout(() => setAnunt(""), 5000);
    return () => clearTimeout(t);
  }, [anunt]);

  useEffect(() => {
    if (faza === "inchis") return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && inchide();
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [faza, inchide]);

  const continua = () => {
    const r = raspuns && raspuns.tip !== "du" ? (raspuns.tip === "intreaba" ? `${raspuns.titluVoce}. ${raspuns.mesaj}` : raspuns.mesaj) : "";
    inchide();
    onContinua(spus, r);
  };
  const mergi = (href: string) => {
    inchide();
    router.push(href);
  };

  const marfa = raspuns?.tip === "intreaba" && raspuns.ce === "marfuri";

  return (
    <>
      {anunt && faza === "inchis" && (
        <div className={s.anunt} role="status">
          <span className={s.bifa} aria-hidden>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 12 5 5 9-10" />
            </svg>
          </span>
          {anunt}
        </div>
      )}

      {faza !== "inchis" && (
        <section className={s.fereastra} role="dialog" aria-label="Navigare cu AI">
          <span className={s.eticheta}>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden>
              <path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9zM19 15l.9 2.1 2.1.9-2.1.9L19 21l-.9-2.1-2.1-.9 2.1-.9z" />
            </svg>
            Navigare cu AI
          </span>
          <div className={s.corp}>
            <button type="button" className={s.x} onClick={inchide} aria-label="Închide">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>

            {faza === "asculta" && (
              <>
                <div className={s.centrat}>
                  <span className={s.micMare} aria-hidden>
                    <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="9" y="3" width="6" height="11" rx="3" />
                      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                    </svg>
                  </span>
                  <p className={s.spus}>{spus ? `„${spus}”` : "Te ascult…"}</p>
                  <p className={s.hint}>{nota || "Spune unde vrei să ajungi, de exemplu „mărfuri de la Cluj spre Olanda”"}</p>
                  <div className={s.unde} aria-hidden>
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
                <form
                  className={s.scrie}
                  onSubmit={(e) => {
                    e.preventDefault();
                    void trimite(scris);
                  }}
                >
                  <input ref={camp} value={scris} onChange={(e) => setScris(e.target.value)} placeholder="sau scrie aici…" aria-label="Unde vrei să mergi" maxLength={300} />
                  <button type="submit" disabled={!scris.trim()} aria-label="Du-mă acolo">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                </form>
              </>
            )}

            {faza === "gandeste" && (
              <div className={s.centrat}>
                <span className={`${s.micMare} ${s.gri}`} aria-hidden>
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" />
                  </svg>
                </span>
                <p className={`${s.spus} ${s.mai}`}>„{spus}”</p>
                <p className={s.hint}>Caut în site…</p>
                <div className={s.bara} aria-hidden>
                  <i />
                </div>
              </div>
            )}

            {faza === "intreaba" && raspuns?.tip === "intreaba" && (
              <>
                {spus && <p className={s.citat}>„{spus}”</p>}
                <div className={s.rand}>
                  <span className={s.patrat} aria-hidden>
                    {marfa ? (
                      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 8 12 3 3 8v8l9 5 9-5z" />
                        <path d="m3 8 9 5 9-5M12 13v8" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2.5 6h11v10.5h-11zM13.5 9.5h4l3 3.5v3.5h-7" />
                        <circle cx="6.5" cy="17.5" r="1.8" />
                        <circle cx="17" cy="17.5" r="1.8" />
                      </svg>
                    )}
                  </span>
                  <div className={s.text}>
                    <h2>{raspuns.titlu}</h2>
                    {raspuns.ruta && <p className={s.hint}>{raspuns.ruta} · acum</p>}
                  </div>
                </div>
                <p className={s.mesaj}>{raspuns.mesaj}</p>
                <div className={s.butoane}>
                  <button type="button" className={s.da} onClick={() => mergi(raspuns.da.href)}>
                    {marfa ? (
                      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M2.5 6h11v10.5h-11zM13.5 9.5h4l3 3.5v3.5h-7" />
                        <circle cx="6.5" cy="17.5" r="1.8" />
                        <circle cx="17" cy="17.5" r="1.8" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M21 8 12 3 3 8v8l9 5 9-5z" />
                        <path d="m3 8 9 5 9-5M12 13v8" />
                      </svg>
                    )}
                    {raspuns.da.text}
                  </button>
                  <div className={s.doi}>
                    <button type="button" className={s.continua} onClick={continua}>
                      Continuă cu asistentul
                    </button>
                    <button type="button" className={s.nu} onClick={inchide}>
                      Nu, mulțumesc
                    </button>
                  </div>
                </div>
              </>
            )}

            {(faza === "neclar" || faza === "eroare") && (
              <>
                {spus && <p className={s.citat}>„{spus}”</p>}
                <div className={s.rand}>
                  <span className={s.patrat} aria-hidden>
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.6M12 17h.01" />
                    </svg>
                  </span>
                  <div className={s.text}>
                    <h2>{faza === "neclar" ? (raspuns?.tip === "neclar" && raspuns.titlu) || "Nu am înțeles" : "Nu a mers"}</h2>
                  </div>
                </div>
                <p className={s.mesaj}>{faza === "neclar" && raspuns?.tip === "neclar" ? raspuns.mesaj : eroare}</p>
                <div className={s.butoane}>
                  <button type="button" className={s.da} onClick={asculta}>
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <rect x="9" y="3" width="6" height="11" rx="3" />
                      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                    </svg>
                    Spune din nou
                  </button>
                  <div className={s.doi}>
                    {faza === "neclar" ? (
                      <button type="button" className={s.continua} onClick={continua}>
                        Continuă cu asistentul
                      </button>
                    ) : (
                      <span />
                    )}
                    <button type="button" className={s.nu} onClick={inchide}>
                      Închide
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      )}
    </>
  );
}

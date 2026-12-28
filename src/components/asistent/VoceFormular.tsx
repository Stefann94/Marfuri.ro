"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import s from "./VoceFormular.module.css";
import { asculta as pornesteAscultarea, opresteVocea, poateAsculta, type Ascultare, type CodMicrofon } from "./voce";

/**
 * „Completează cu vocea” pe formularul de publicare (varianta A, cu butonul din antet în varianta 5C): omul spune cererea într-o frază,
 * AI-ul o împarte în câmpuri (/api/asistent/formular), iar pagina se redeschide cu formularul completat
 * (aceiași parametri ca la /publica/marfa?…). Câmpurile completate se marchează cu verde, iar sus apare un rezumat
 * cu ce a înțeles și ce mai lipsește. Nu publică nimic: omul verifică și apasă singur „Publică cererea”.
 */

type Rezultat = { query: string; rezumat: string[]; campuri: string[]; lipsa: string[]; sursa?: "voce" | "text" };
type Stare = null | { faza: "asculta" | "transcrie" | "completez"; spus: string } | { faza: "eroare"; mesaj: string };

const CHEIE = "voce_formular";
/** Butonul din antet pornește ascultarea printr-un eveniment (butonul și restul stau în locuri diferite ale formularului). */
const PORNESTE = "voce-formular-porneste";
const SCRIE = "voce-formular-scrie";

/**
 * Sclipirile AI din colțul iconițelor de pe butoane (varianta E, cu sclipiri goale, doar conturate):
 * arată că AI-ul completează formularul. O steluță mare și una mică, cu marginea albă ca să se despartă de iconiță.
 */
// sclipirile AI, mici, în textul de sub caseta de rezumat
const SCLIPIRI_MICI = (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
    <path d="M10 2l2 5.5L17.5 9.5 12 11.5 10 17l-2-5.5-5.5-2L8 7.5z" />
    <path d="M18.5 13.5l1 2.7 2.7 1-2.7 1-1 2.8-1-2.8-2.7-1 2.7-1z" />
  </svg>
);
const SCLIPIRI = (
  <span className={s.sclipiri} aria-hidden>
    <svg viewBox="0 0 24 24" width="14" height="14" fill="#fff" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M10 2l2 5.5L17.5 9.5 12 11.5 10 17l-2-5.5-5.5-2L8 7.5z" />
      <path d="M18.5 13.5l1 2.7 2.7 1-2.7 1-1 2.8-1-2.8-2.7-1 2.7-1z" />
    </svg>
  </span>
);

/** Butonul „Scrie rezumatul” din antet: deschide caseta în care omul scrie cererea, iar AI-ul completează formularul. */
export function TextButon() {
  return (
    <button type="button" className={s.pilulaText} onClick={() => dispatchEvent(new Event(SCRIE))}>
      <span className={s.iconita}>
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
          <path d="m13.5 6.5 4 4" />
        </svg>
        {SCLIPIRI}
      </span>
      Scrie rezumatul
    </button>
  );
}

/** Butonul „Completează cu vocea” din antetul formularului (roșu plin, colțuri de 4 px ca „Scrie rezumatul”). */
export function VoceButon() {
  return (
    <button type="button" className={s.pilula} onClick={() => dispatchEvent(new Event(PORNESTE))}>
      <span className={s.iconita}>
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
        {SCLIPIRI}
      </span>
      Completează cu vocea
      <em>nou</em>
    </button>
  );
}
const ERORI: Partial<Record<CodMicrofon, string>> = {
  "not-allowed": "Browserul nu lasă site-ul să folosească microfonul. Permite-l din iconița de lângă adresa site-ului, apoi încearcă din nou.",
  "service-not-allowed": "Browserul nu lasă site-ul să folosească microfonul. Permite-l din setările browserului.",
  "audio-capture": "Nu găsesc niciun microfon la calculator. Verifică dacă e conectat.",
  "no-speech": "Nu s-a auzit nimic. Se poate încerca din nou, vorbind după ce apare „Microfon pornit”.",
  server: "Nu am putut transforma vocea în text acum. Încearcă din nou.",
  limita: "S-a atins limita de azi pentru voce. Completează formularul de mână.",
  "fara-microfon": "Browserul tău nu poate folosi microfonul. Completează formularul de mână sau încearcă alt browser.",
};

const MIC = (w: number) => (
  <svg viewBox="0 0 24 24" width={w} height={w} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);

/** Textele care diferă între formularul de marfă și cel de camion liber. */
const TEXTE = {
  marfa: {
    eticheta: "Descrie cererea pe scurt",
    exemplu: "De exemplu: 12 tone de paleți cu piese auto, de la Cluj la München, încărcare poimâine, prelată, 1.800 €, plata la 30 de zile.",
    asculta: "Se precizează locul de încărcare și de descărcare, data, marfa, tonajul și tipul de camion. Formularul se completează automat la finalul vorbirii.",
    corectare: "Exemple: „sunt 14 tone” sau „descărcarea e la Stuttgart”.",
    buton: "Publică cererea",
  },
  camion: {
    eticheta: "Descrie camionul liber pe scurt",
    exemplu: "De exemplu: prelată de 24 de tone, 13,6 m, liberă la Arad de mâine până joi, merge spre Germania, 1,10 €/km, are lift.",
    asculta: "Se precizează unde e camionul, încotro merge, de când e liber, tipul camionului și câte tone duce. Formularul se completează automat la finalul vorbirii.",
    corectare: "Exemple: „duce 22 de tone” sau „e liber de luni”.",
    buton: "Publică camionul",
  },
};

/** Elementul vizibil al unui câmp din formular, după numele lui (ca să-l marcăm cu verde). */
function campVizibil(form: HTMLFormElement, nume: string): HTMLElement[] {
  // orașele: butonul care deschide lista („De unde” / „Până unde” la marfă, „Pleacă din” / „Merge spre” la camion)
  if (nume === "din_oras") return [form.querySelector<HTMLElement>('button[aria-label^="De unde"], button[aria-label^="Pleacă din"]')].filter(Boolean) as HTMLElement[];
  if (nume === "spre_oras") return [form.querySelector<HTMLElement>('button[aria-label^="Până unde"], button[aria-label^="Merge spre"]')].filter(Boolean) as HTMLElement[];
  // dotările camionului: toate bifele alese
  if (nume === "echipament")
    return [...form.querySelectorAll<HTMLInputElement>('input[name="echipament"]:checked')].flatMap((x) => x.closest("label")?.querySelector<HTMLElement>("span") ?? []);
  const el = form.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${nume}"]`);
  if (!el) return [];
  if (el instanceof HTMLTextAreaElement) return [el];
  if (nume === "vehicul") {
    // plăcuțele camionului: cele alese
    let n: HTMLElement | null = el.parentElement;
    for (let i = 0; i < 4 && n && !n.querySelector('button[aria-pressed="true"]'); i++) n = n.parentElement;
    return n ? [...n.querySelectorAll<HTMLElement>('button[aria-pressed="true"]')] : [];
  }
  if (el.type === "hidden") {
    // câmpurile cu fereastră (data, plata): butonul de lângă
    let n: HTMLElement | null = el.parentElement;
    for (let i = 0; i < 4 && n; i++) {
      const b = n.querySelector<HTMLElement>(':scope > button[aria-haspopup="dialog"]');
      if (b) return [b];
      n = n.parentElement;
    }
    return [];
  }
  if (el.type === "checkbox") {
    const span = el.closest("label")?.querySelector<HTMLElement>("span");
    return span ? [span] : [];
  }
  const l = el.closest("label");
  return l ? [l] : [];
}

export function VoceFormular({ tip = "marfa" }: { tip?: "marfa" | "camion" }) {
  const T = TEXTE[tip];
  const router = useRouter();
  const cale = usePathname();
  const radacina = useRef<HTMLDivElement>(null);
  const asc = useRef<Ascultare | null>(null);
  const cerere = useRef<AbortController | null>(null);
  const corectare = useRef(false);
  const [stare, setStare] = useState<Stare>(null);
  const [rezultat, setRezultat] = useState<Rezultat | null>(null);
  // caseta în care omul scrie cererea (butonul „Scrie rezumatul”)
  const [scris, setScris] = useState<null | string>(null);
  const campText = useRef<HTMLTextAreaElement>(null);
  // caseta de rezumat deschisă după ce vocea n-a mers: e scoasă în evidență până se închide
  const [dinEroare, setDinEroare] = useState(false);
  useEffect(() => {
    if (scris === null) setDinEroare(false);
  }, [scris]);

  // după completare pagina se redeschide cu formularul nou: arătăm rezumatul și marcăm câmpurile
  useEffect(() => {
    let r: Rezultat | null = null;
    try {
      const v = JSON.parse(sessionStorage.getItem(CHEIE) ?? "null") as (Rezultat & { cand: number }) | null;
      if (v && v.query === location.search.slice(1) && Date.now() - v.cand < 10 * 60_000) r = v;
    } catch {}
    if (!r) return;
    setRezultat(r);
    const form = radacina.current?.closest("form");
    if (!form) return;
    const t = setTimeout(() => {
      for (const nume of r!.campuri)
        for (const el of campVizibil(form, nume)) {
          if (getComputedStyle(el).position === "static") el.style.position = "relative";
          el.classList.add(s.dinVoce);
          if (r!.sursa === "text") el.classList.add(s.dinText);
          // când omul îl schimbă, nu mai e „din voce”
          const scoate = () => el.classList.remove(s.dinVoce, s.dinText);
          el.addEventListener("input", scoate, { once: true });
          el.addEventListener("click", scoate, { once: true });
        }
    }, 60);
    return () => clearTimeout(t);
  }, []);

  // butonul din antet (VoceButon)
  useEffect(() => {
    const porneste = () => vorbeste(false);
    const scrie = () => {
      setScris((x) => (x === null ? "" : null));
      setTimeout(() => campText.current?.focus(), 30);
    };
    addEventListener(PORNESTE, porneste);
    addEventListener(SCRIE, scrie);
    return () => {
      removeEventListener(PORNESTE, porneste);
      removeEventListener(SCRIE, scrie);
    };
  });

  useEffect(() => {
    if (!stare) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && inchide();
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  });

  const inchide = () => {
    asc.current?.anuleaza();
    asc.current = null;
    cerere.current?.abort();
    setStare(null);
  };

  const completeaza = async (text: string, sursa: "voce" | "text" = "voce") => {
    setStare({ faza: "completez", spus: text });
    const ctrl = new AbortController();
    cerere.current = ctrl;
    try {
      const r = await fetch("/api/asistent/formular", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, tip, actual: corectare.current ? location.search.slice(1) : "" }),
        signal: ctrl.signal,
      });
      const j = (await r.json().catch(() => null)) as (Rezultat & { eroare?: string }) | null;
      if (!r.ok || !j || j.eroare) throw new Error(j?.eroare || "Nu am putut completa formularul acum. Încearcă din nou.");
      try {
        sessionStorage.setItem(CHEIE, JSON.stringify({ ...j, sursa, cand: Date.now() }));
      } catch {}
      setStare(null);
      // aceeași adresă: doar rezumatul; altfel pagina se redeschide cu formularul completat
      if (j.query === location.search.slice(1)) setRezultat({ ...j, sursa });
      else router.replace(`${cale}?${j.query}`, { scroll: false });
    } catch (e) {
      if (ctrl.signal.aborted) return;
      setStare({ faza: "eroare", mesaj: e instanceof Error ? e.message : "Nu am putut completa formularul acum." });
    }
  };

  const vorbeste = (corectez = false) => {
    opresteVocea();
    corectare.current = corectez;
    if (!poateAsculta()) return setStare({ faza: "eroare", mesaj: ERORI["fara-microfon"]! });
    setStare({ faza: "asculta", spus: "" });
    const a: Ascultare = pornesteAscultarea({
      onSpus: (t) => setStare((x) => (x && x.faza === "asculta" ? { ...x, spus: t } : x)),
      onTranscrie: () => setStare((x) => (x && x.faza === "asculta" ? { faza: "transcrie", spus: x.spus } : x)),
      onFinal: (t) => {
        if (asc.current !== a) return;
        asc.current = null;
        void completeaza(t);
      },
      onEroare: (cod) => {
        if (asc.current !== a) return;
        asc.current = null;
        setStare({ faza: "eroare", mesaj: ERORI[cod] ?? "Microfonul nu merge acum. Încearcă din nou." });
      },
    });
    asc.current = a;
  };

  const trimiteScris = () => {
    const t = (scris ?? "").trim();
    if (!t) return;
    opresteVocea();
    corectare.current = !!rezultat;
    setScris(null);
    void completeaza(t, "text");
  };

  const sterge = () => {
    try {
      sessionStorage.removeItem(CHEIE);
    } catch {}
    setRezultat(null);
    router.replace(cale, { scroll: false });
  };

  return (
    <div ref={radacina}>
      {scris !== null && (
        // stă în formularul de publicare, deci nu e un <form> al lui: se trimite din buton sau cu Ctrl+Enter
        <div className={`${s.scris} ${dinEroare ? s.evidentiat : ""}`} role="group" aria-label="Rezumatul cererii">
          {dinEroare && <p className={s.inLoc}>Vocea nu a mers. Cererea se poate descrie aici, în scris.</p>}
          <label htmlFor="rezumat-publicare">{T.eticheta}</label>
          <textarea
            id="rezumat-publicare"
            ref={campText}
            value={scris}
            onChange={(e) => setScris(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                trimiteScris();
              }
              if (e.key === "Escape") setScris(null);
            }}
            rows={3}
            maxLength={800}
            placeholder={T.exemplu}
          />
          <div className={s.scrisJos}>
            <small>
              <span className={s.aiTot}>
                {SCLIPIRI_MICI}
                AI-ul completează automat tot formularul din rezumat.
              </span>{" "}
              Câmpurile se verifică înainte de publicare.
            </small>
            <button type="button" className={s.alb} onClick={() => setScris(null)}>
              Anulează
            </button>
            <button type="button" className={s.rosu} disabled={!scris.trim()} onClick={trimiteScris}>
              Completează formularul
            </button>
          </div>
        </div>
      )}

      {rezultat && (
        <div className={s.rezumat} role="status">
          <b>
            <i aria-hidden>✓</i>
            {rezultat.campuri.length === 1 ? "Am completat un câmp" : `Am completat ${rezultat.campuri.length} câmpuri`} din ce ai {rezultat.sursa === "text" ? "scris" : "spus"}
          </b>
          <p>Verifică-le (sunt marcate cu verde) și apasă „{T.buton}”.</p>
          <div className={s.etichete}>
            {rezultat.rezumat.map((x) => (
              <span key={x}>{x}</span>
            ))}
            {rezultat.lipsa.map((x) => (
              <span key={x} className={s.lipsa}>
                lipsește: {x}
              </span>
            ))}
          </div>
          <div className={s.jos}>
            <button type="button" className={s.alb} onClick={() => vorbeste(true)}>
              {MIC(15)}
              Corectează cu vocea
            </button>
            <button type="button" className={s.alb} onClick={sterge}>
              Șterge ce am completat
            </button>
          </div>
        </div>
      )}

      {stare && (
        <div className={s.fond} onClick={(e) => e.target === e.currentTarget && inchide()}>
          <div className={s.caseta} role="dialog" aria-label="Completează cu vocea" aria-live="polite">
            <button type="button" className={s.x} onClick={inchide} aria-label="Închide">
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
            {stare.faza === "eroare" ? (
              <>
                <span className={`${s.mic} ${s.gri}`} aria-hidden>
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="9" y="3" width="6" height="11" rx="3" />
                    <path d="M5 11a7 7 0 0 0 14 0M12 18v3M4 4l16 16" />
                  </svg>
                </span>
                <h3>Nu a mers</h3>
                <p>{stare.mesaj}</p>
                <div className={s.butoane}>
                  <button type="button" className={s.rosu} onClick={() => vorbeste(corectare.current)}>
                    Încearcă din nou
                  </button>
                  <button
                    type="button"
                    className={s.alb}
                    onClick={() => {
                      inchide();
                      setScris((x) => x ?? "");
                      setDinEroare(true);
                      setTimeout(() => {
                        campText.current?.focus({ preventScroll: true });
                        campText.current?.closest("[role=group]")?.scrollIntoView({ behavior: "smooth", block: "center" });
                      }, 30);
                    }}
                  >
                    Completez de mână
                  </button>
                </div>
              </>
            ) : (
              <>
                <span className={`${s.mic} ${stare.faza === "asculta" ? s.pulseaza : s.gri}`} aria-hidden>
                  {stare.faza === "completez" ? (
                    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                      <path d="M14 3v6h6M8 13h8M8 17h5" />
                    </svg>
                  ) : (
                    MIC(26)
                  )}
                </span>
                {stare.faza === "asculta" && (
                  <span className={s.valuri} aria-hidden>
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                )}
                {stare.faza !== "asculta" && (
                  <span className={s.bara} aria-hidden>
                    <i />
                  </span>
                )}
                <h3>{stare.faza === "asculta" ? (corectare.current ? "Corectare cu vocea" : "Microfon pornit") : stare.faza === "transcrie" ? "Transcriere în curs…" : "Completarea formularului…"}</h3>
                {stare.spus ? (
                  <p className={s.spus}>„{stare.spus.length > 220 ? `…${stare.spus.slice(-220)}` : stare.spus}”</p>
                ) : (
                  <p>
                    {corectare.current
                      ? T.corectare
                      : T.asculta}
                  </p>
                )}
                {stare.faza === "asculta" && (
                  <div className={s.butoane}>
                    <button type="button" className={s.rosu} onClick={() => asc.current?.gata()}>
                      Gata, completează
                    </button>
                    <button type="button" className={s.alb} onClick={inchide}>
                      Anulează
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import s from "./Asistent.module.css";
import { cititor, deblocheazaSunetul, opresteVocea, recunoastere, urmaresteCitirea, type Recunoastere } from "./voce";
import { Navigare } from "./Navigare";

type Fisa = { titlu: string; detalii: string; href: string; eticheta?: string };
type Mesaj = { rol: "user" | "asistent"; text: string; fise?: Fisa[]; linkuri?: { text: string; href: string }[]; caut?: string; eroare?: boolean };

const SUGESTII = ["Am un camion liber în Timișoara, ce marfă găsesc?", "Caut camion pentru 10 t din Cluj spre Germania", "Verifică o firmă după CUI", "Cum public o marfă?"];
const CHEIE = "asistent_conversatie";

/* —— formatare simplă: **îngroșat**, [link](/cale) doar spre site, liste cu „- ” —— */
function inline(t: string, k: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((\/[^)\s]*)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(t))) {
    if (m.index > last) out.push(t.slice(last, m.index));
    if (m[1]) out.push(<b key={`${k}b${i++}`}>{m[1]}</b>);
    else out.push(<Link key={`${k}a${i++}`} href={m[3]} className={s.inlink}>{m[2]}</Link>);
    last = re.lastIndex;
  }
  if (last < t.length) out.push(t.slice(last));
  return out;
}
function Formatat({ text }: { text: string }) {
  const blocuri: ReactNode[] = [];
  let lista: string[] = [];
  const golesteLista = (k: number) => {
    if (lista.length) blocuri.push(<ul key={`l${k}`}>{lista.map((x, j) => <li key={j}>{inline(x, `l${k}_${j}`)}</li>)}</ul>);
    lista = [];
  };
  text.split("\n").forEach((r, k) => {
    const li = /^\s*(?:[-•*]|\d+[.)])\s+(.*)$/.exec(r);
    if (li) return void lista.push(li[1]);
    golesteLista(k);
    if (r.trim()) blocuri.push(<p key={k}>{inline(r, `p${k}`)}</p>);
  });
  golesteLista(-1);
  return <>{blocuri}</>;
}

/** Asistentul: un buton în dreapta jos care deschide o fereastră de chat (scris sau vorbit). */
export function Asistent() {
  const path = usePathname();
  const [deschis, setDeschis] = useState(false);
  const [mesaje, setMesaje] = useState<Mesaj[]>([]);
  const [scrie, setScrie] = useState("");
  const [lucreaza, setLucreaza] = useState(false);
  const [voce, setVoce] = useState(false);
  const [asculta, setAsculta] = useState(false);
  const [pornireNav, setPornireNav] = useState(0); // butonul cu microfon: navigarea cu AI
  const [areMicrofon, setAreMicrofon] = useState(false);
  const [citesteAcum, setCitesteAcum] = useState(false); // vocea citește un răspuns (pentru butonul de stop)
  useEffect(() => urmaresteCitirea(setCitesteAcum), []);
  // alerta din fereastră: cere voie la microfon („cere”) sau explică unde se deblochează („blocat”)
  const [alertaMic, setAlertaMic] = useState<null | "cere" | "blocat">(null);
  const jos = useRef<HTMLDivElement>(null);
  const camp = useRef<HTMLTextAreaElement>(null);
  const rec = useRef<Recunoastere | null>(null);
  const oprire = useRef<AbortController | null>(null);

  // conversația ține cât e deschis tabul
  useEffect(() => {
    try {
      const v = sessionStorage.getItem(CHEIE);
      if (v) setMesaje(JSON.parse(v));
      setVoce(localStorage.getItem("asistent_voce") === "1");
    } catch {}
    setAreMicrofon(!!recunoastere());
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(CHEIE, JSON.stringify(mesaje.slice(-30)));
    } catch {}
    jos.current?.scrollIntoView({ block: "end" });
  }, [mesaje]);
  // la deschiderea ferestrei: dacă browserul n-a primit încă voie la microfon, îl întrebăm frumos (o dată pe vizită, dacă alege „Mai târziu”)
  useEffect(() => {
    if (!deschis || !areMicrofon) return;
    try {
      if (sessionStorage.getItem("asistent_mic_mai_tarziu")) return;
    } catch {}
    let gata = false;
    const p = navigator.permissions?.query({ name: "microphone" as PermissionName });
    if (!p) return;
    p.then((st) => {
      if (gata) return;
      if (st.state === "prompt") setAlertaMic("cere");
      else if (st.state === "denied") setAlertaMic("blocat");
    }).catch(() => {});
    return () => {
      gata = true;
    };
  }, [deschis, areMicrofon]);
  const permiteMicrofonul = async () => {
    try {
      const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
      flux.getTracks().forEach((t) => t.stop());
      setAlertaMic(null);
    } catch {
      setAlertaMic("blocat");
    }
  };
  const maiTarziu = () => {
    try {
      sessionStorage.setItem("asistent_mic_mai_tarziu", "1");
    } catch {}
    setAlertaMic(null);
  };

  useEffect(() => {
    if (!deschis) return;
    camp.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setDeschis(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [deschis]);

  const trimite = useCallback(
    async (text: string) => {
      const t = text.trim();
      if (!t || lucreaza) return;
      // din clicul omului, ca browserul să lase vocea să pornească după ce vine răspunsul
      if (voce) deblocheazaSunetul();
      setScrie("");
      const istoric = [...mesaje.filter((m) => !m.eroare), { rol: "user" as const, text: t }];
      setMesaje([...istoric, { rol: "asistent", text: "", caut: "Mă gândesc…" }]);
      setLucreaza(true);
      const actualizeaza = (f: (m: Mesaj) => Mesaj) => setMesaje((ms) => [...ms.slice(0, -1), f(ms.at(-1)!)]);
      const ctrl = new AbortController();
      oprire.current = ctrl;
      // cu vocea pornită, răspunsul se citește pe propoziții, pe măsură ce se scrie
      const cit = voce ? cititor() : null;
      try {
        const res = await fetch("/api/asistent", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ mesaje: istoric.map(({ rol, text }) => ({ rol, text })) }),
          signal: ctrl.signal,
        });
        if (!res.ok || !res.body) {
          const e = (await res.json().catch(() => null)) as { eroare?: string } | null;
          actualizeaza(() => ({ rol: "asistent", text: e?.eroare ?? "Asistentul nu poate răspunde acum.", eroare: true }));
          return;
        }
        const r = res.body.getReader();
        const dec = new TextDecoder();
        let rest = "";
        for (;;) {
          const { done, value } = await r.read();
          if (done) break;
          rest += dec.decode(value, { stream: true });
          const linii = rest.split("\n");
          rest = linii.pop() ?? "";
          for (const l of linii) {
            if (!l) continue;
            const e = JSON.parse(l) as { t: string; v?: unknown };
            if (e.t === "text") {
              cit?.adauga(e.v as string);
              actualizeaza((m) => ({ ...m, text: m.text + (e.v as string), caut: undefined }));
            } else if (e.t === "caut") actualizeaza((m) => ({ ...m, caut: e.v as string }));
            else if (e.t === "fise") actualizeaza((m) => ({ ...m, fise: [...(m.fise ?? []), ...(e.v as Fisa[])] }));
            else if (e.t === "link") actualizeaza((m) => ({ ...m, linkuri: [...(m.linkuri ?? []), e.v as { text: string; href: string }] }));
            else if (e.t === "eroare") actualizeaza((m) => ({ ...m, text: (m.text ? m.text + "\n\n" : "") + (e.v as string), eroare: !m.text, caut: undefined }));
          }
        }
        actualizeaza((m) => ({ ...m, caut: undefined }));
        cit?.gata();
      } catch {
        if (!ctrl.signal.aborted) actualizeaza((m) => ({ ...m, text: m.text || "Nu am putut ajunge la asistent. Verifică internetul și încearcă din nou.", eroare: !m.text, caut: undefined }));
        // oprit cu butonul de stop: rămâne ce apucase să scrie (sau o notă scurtă, care nu se trimite mai departe)
        else actualizeaza((m) => ({ ...m, text: m.text || "Ai oprit răspunsul.", eroare: !m.text, caut: undefined }));
      } finally {
        setLucreaza(false);
        oprire.current = null;
      }
    },
    [lucreaza, mesaje, voce],
  );

  const microfon = () => {
    if (asculta) return rec.current?.stop();
    const R = recunoastere();
    if (!R) return;
    opresteVocea();
    if (voce) deblocheazaSunetul();
    const r = new R();
    r.lang = "ro-RO";
    r.interimResults = true;
    r.continuous = false;
    let spus = "";
    r.onresult = (e) => {
      let t = "";
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      spus = t;
      setScrie(t);
    };
    r.onerror = () => setAsculta(false);
    r.onend = () => {
      setAsculta(false);
      if (spus.trim()) void trimite(spus);
    };
    rec.current = r;
    setAsculta(true);
    r.start();
  };

  const schimbaVoce = () => {
    const v = !voce;
    setVoce(v);
    try {
      localStorage.setItem("asistent_voce", v ? "1" : "");
    } catch {}
    if (!v) opresteVocea();
    else deblocheazaSunetul();
  };

  // butonul de stop: oprește răspunsul care se scrie și vocea care îl citește
  const opreste = () => {
    oprire.current?.abort();
    opresteVocea();
  };

  const nou = () => {
    oprire.current?.abort();
    opresteVocea();
    setMesaje([]);
  };

  // „Continuă cu asistentul” din navigare: chatul pornește de la ce a spus omul și ce i s-a răspuns
  const continuaInChat = (spus: string, raspuns: string) => {
    setMesaje((m) => [...m, ...(spus ? [{ rol: "user" as const, text: spus }] : []), ...(raspuns ? [{ rol: "asistent" as const, text: raspuns }] : [])]);
    setDeschis(true);
  };

  // butonul și chatul nu acoperă câmpul de scris din Mesaje și butoanele din formularele de publicare;
  // navigarea rămâne, ca să se vadă anunțul după ce te-a dus pe formular
  const ascunsAici = /^\/(cont\/mesaje|publica)(\/|$)/.test(path ?? "");
  const navigare = <Navigare pornire={pornireNav} voce={voce} onContinua={continuaInChat} />;
  if (ascunsAici) return navigare;

  return (
    <>
      {navigare}
      {/* un singur buton, cu două zone: „Întreabă” deschide chatul, microfonul pornește navigarea cu AI (spui unde vrei să ajungi) */}
      <div className={`${s.grup} ${deschis ? s.ascuns : ""}`}>
        <button type="button" className={s.buton} onClick={() => setDeschis(true)} aria-label="Deschide asistentul" aria-expanded={deschis}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z" />
            <path d="M9.8 9.6a2.3 2.3 0 0 1 4.4.9c0 1.6-2.2 1.9-2.2 3.3M12 16.3h.01" />
          </svg>
          <span>Întreabă</span>
        </button>
        <button
          type="button"
          className={s.butonMic}
          onClick={() => setPornireNav((n) => n + 1)}
          aria-label="Navighează cu vocea: spune unde vrei să ajungi"
          title="Spune unde vrei să ajungi (navigare cu AI)"
        >
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
          </svg>
        </button>
      </div>

      {deschis && alertaMic && <div className={s.umbra} onClick={maiTarziu} aria-hidden />}
      {deschis && (
        <section className={s.fereastra} role="dialog" aria-label="Asistentul Mărfuri.ro">
          <header className={s.cap}>
            <span className={s.semn} aria-hidden>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z" />
                <path d="M9.8 9.6a2.3 2.3 0 0 1 4.4.9c0 1.6-2.2 1.9-2.2 3.3M12 16.3h.01" />
              </svg>
            </span>
            <span className={s.titlu}>
              <b>Întreabă</b>
              <small>Caută marfă, camioane, verifică firme</small>
            </span>
            <button type="button" className={`${s.iconBtn} ${voce ? s.pornit : ""}`} onClick={schimbaVoce} aria-pressed={voce} title={voce ? "Nu mai citi răspunsurile" : "Citește răspunsurile cu voce tare"}>
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M11 5 6 9H3v6h3l5 4z" />
                {voce ? <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /> : <path d="m16 9 5 6M21 9l-5 6" />}
              </svg>
            </button>
            {mesaje.length > 0 && (
              <button type="button" className={s.iconBtn} onClick={nou} title="Conversație nouă">
                <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />
                </svg>
              </button>
            )}
            <button type="button" className={s.iconBtn} onClick={() => setDeschis(false)} aria-label="Închide asistentul">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </header>

          <div className={s.corp}>
            {mesaje.length === 0 ? (
              <div className={s.bun}>
                <p className={s.salut}>Bună! Spune-mi ce cauți, scris sau vorbit.</p>
                <p className={s.sub}>Caut mărfuri și camioane libere, verific firme la ANAF și îți pregătesc formularul de publicare.</p>
                <div className={s.sugestii}>
                  {SUGESTII.map((x) => (
                    <button key={x} type="button" onClick={() => void trimite(x)}>
                      {x}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              mesaje.map((m, i) => (
                <div key={i} className={m.rol === "user" ? s.eu : s.el}>
                  {m.text && (
                    <div className={`${s.bula} ${m.eroare ? s.err : ""}`}>
                      {m.rol === "user" ? m.text : <Formatat text={m.text} />}
                    </div>
                  )}
                  {m.caut && (
                    <div className={s.caut}>
                      <i />
                      {m.caut}
                    </div>
                  )}
                  {m.fise?.map((f) => (
                    <Link key={f.href + f.titlu} href={f.href} className={s.fisa}>
                      <b>{f.titlu}</b>
                      <span>{f.detalii}</span>
                      {f.eticheta && <em className={/inactiv/i.test(f.eticheta) ? s.rau : ""}>{f.eticheta}</em>}
                    </Link>
                  ))}
                  {m.linkuri?.map((l) => (
                    <Link key={l.href} href={l.href} className={s.actiune}>
                      {l.text}
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M5 12h14M13 6l6 6-6 6" />
                      </svg>
                    </Link>
                  ))}
                </div>
              ))
            )}
            <div ref={jos} />
          </div>

          <form
            className={s.scrie}
            onSubmit={(e) => {
              e.preventDefault();
              void trimite(scrie);
            }}
          >
            <textarea
              ref={camp}
              value={scrie}
              onChange={(e) => setScrie(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void trimite(scrie);
                }
              }}
              rows={1}
              maxLength={1500}
              placeholder={asculta ? "Te ascult…" : "Scrie ce cauți…"}
              aria-label="Mesaj pentru asistent"
            />
            {areMicrofon && (
              <button type="button" className={`${s.mic} ${asculta ? s.asculta : ""}`} onClick={microfon} aria-pressed={asculta} title={asculta ? "Oprește" : "Spune cu voce"} disabled={lucreaza}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </svg>
              </button>
            )}
            {lucreaza || citesteAcum ? (
              <button type="button" className={s.stop} onClick={opreste} aria-label="Oprește răspunsul" title={lucreaza ? "Oprește răspunsul" : "Oprește vocea"}>
                <span aria-hidden />
              </button>
            ) : (
              <button type="submit" className={s.trimite} disabled={!scrie.trim()} aria-label="Trimite">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            )}
          </form>
          <p className={s.nota}>Asistentul poate greși: verifică oferta înainte să accepți. Nu publică și nu acceptă nimic singur.</p>

          {alertaMic && (
            <div className={s.alertaMic} role="alertdialog" aria-labelledby="alerta-mic-titlu" aria-describedby="alerta-mic-text">
              <span className={`${s.alertaSemn} ${alertaMic === "blocat" ? s.alertaGri : ""}`} aria-hidden>
                <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                  {alertaMic === "blocat" && <path d="M4 4l16 16" />}
                </svg>
              </span>
              {alertaMic === "cere" ? (
                <>
                  <h3 id="alerta-mic-titlu">Vorbește cu asistentul</h3>
                  <p id="alerta-mic-text">
                    Permite accesul la microfon și spune-i direct ce cauți. Îți răspunde cu voce și te duce exact unde ai nevoie pe site, fără să mai scrii nimic.
                  </p>
                  <small>Microfonul pornește doar când apeși pe el. Poți schimba oricând din setările browserului.</small>
                  <button type="button" className={s.alertaDa} onClick={() => void permiteMicrofonul()}>
                    Permite microfonul
                  </button>
                  <button type="button" className={s.alertaNu} onClick={maiTarziu}>
                    Mai târziu
                  </button>
                </>
              ) : (
                <>
                  <h3 id="alerta-mic-titlu">Microfonul e blocat</h3>
                  <p id="alerta-mic-text">
                    Ca să vorbești cu asistentul, permite microfonul din iconița de lângă adresa site-ului, din bara de sus a browserului, apoi reîncarcă pagina.
                  </p>
                  <button type="button" className={s.alertaDa} onClick={maiTarziu}>
                    Am înțeles
                  </button>
                </>
              )}
            </div>
          )}
        </section>
      )}
    </>
  );
}

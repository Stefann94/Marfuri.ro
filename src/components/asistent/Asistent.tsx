"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import s from "./Asistent.module.css";

type Fisa = { titlu: string; detalii: string; href: string; eticheta?: string };
type Mesaj = { rol: "user" | "asistent"; text: string; fise?: Fisa[]; linkuri?: { text: string; href: string }[]; caut?: string; eroare?: boolean };

const SUGESTII = ["Am un camion liber în Timișoara, ce marfă găsesc?", "Caut camion pentru 10 t din Cluj spre Germania", "Verifică o firmă după CUI", "Cum public o marfă?"];
const CHEIE = "asistent_conversatie";

/* —— vorbirea din browser (Chrome, Edge, Safari): fără costuri, fără nimic instalat —— */
type Recunoastere = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};
const recunoastere = (): (new () => Recunoastere) | undefined =>
  typeof window === "undefined" ? undefined : ((window as unknown as Record<string, unknown>).SpeechRecognition ?? (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as (new () => Recunoastere) | undefined;

/** textul pentru citit cu voce: fără linkuri și semne de formatare */
const deCitit = (t: string) => t.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_#`>]/g, "").replace(/\s+/g, " ").trim();

/** vocea din browser: rezerva, când vocea Azure nu e pornită sau nu merge */
function citesteBrowser(t: string) {
  if (typeof speechSynthesis === "undefined" || !t) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = "ro-RO";
  const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith("ro"));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}

/* ce se citește acum: sunetul Azure și cererea lui (ca să le poată opri microfonul, butonul de voce sau conversația nouă) */
let sunet: HTMLAudioElement | null = null;
let cerereVoce: AbortController | null = null;
function opresteVocea() {
  cerereVoce?.abort();
  cerereVoce = null;
  if (sunet) {
    sunet.pause();
    URL.revokeObjectURL(sunet.src);
    sunet = null;
  }
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}

/** citește răspunsul: întâi cu vocea Azure (de pe server), iar dacă nu merge, cu vocea din browser */
async function citeste(t: string) {
  const text = deCitit(t);
  opresteVocea();
  if (!text) return;
  const ctrl = new AbortController();
  cerereVoce = ctrl;
  try {
    const r = await fetch("/api/asistent/voce", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }), signal: ctrl.signal });
    if (!r.ok) throw new Error(String(r.status));
    const blob = await r.blob();
    if (ctrl.signal.aborted) return;
    const a = new Audio(URL.createObjectURL(blob));
    sunet = a;
    a.onended = () => {
      URL.revokeObjectURL(a.src);
      if (sunet === a) sunet = null;
    };
    await a.play();
  } catch {
    if (!ctrl.signal.aborted) citesteBrowser(text);
  } finally {
    if (cerereVoce === ctrl) cerereVoce = null;
  }
}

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
  const [areMicrofon, setAreMicrofon] = useState(false);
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
      setScrie("");
      const istoric = [...mesaje.filter((m) => !m.eroare), { rol: "user" as const, text: t }];
      setMesaje([...istoric, { rol: "asistent", text: "", caut: "Mă gândesc…" }]);
      setLucreaza(true);
      const actualizeaza = (f: (m: Mesaj) => Mesaj) => setMesaje((ms) => [...ms.slice(0, -1), f(ms.at(-1)!)]);
      const ctrl = new AbortController();
      oprire.current = ctrl;
      let final = "";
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
              final += e.v as string;
              actualizeaza((m) => ({ ...m, text: m.text + (e.v as string), caut: undefined }));
            } else if (e.t === "caut") actualizeaza((m) => ({ ...m, caut: e.v as string }));
            else if (e.t === "fise") actualizeaza((m) => ({ ...m, fise: [...(m.fise ?? []), ...(e.v as Fisa[])] }));
            else if (e.t === "link") actualizeaza((m) => ({ ...m, linkuri: [...(m.linkuri ?? []), e.v as { text: string; href: string }] }));
            else if (e.t === "eroare") actualizeaza((m) => ({ ...m, text: (m.text ? m.text + "\n\n" : "") + (e.v as string), eroare: !m.text, caut: undefined }));
          }
        }
        actualizeaza((m) => ({ ...m, caut: undefined }));
        if (voce) void citeste(final);
      } catch {
        if (!ctrl.signal.aborted) actualizeaza((m) => ({ ...m, text: m.text || "Nu am putut ajunge la asistent. Verifică internetul și încearcă din nou.", eroare: !m.text, caut: undefined }));
        else actualizeaza((m) => ({ ...m, caut: undefined }));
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
  };

  const nou = () => {
    oprire.current?.abort();
    opresteVocea();
    setMesaje([]);
  };

  // nu acoperă câmpul de scris din Mesaje și butoanele din formularele de publicare
  if (/^\/(cont\/mesaje|publica)(\/|$)/.test(path ?? "")) return null;

  return (
    <>
      {/* un singur buton, cu două zone: „Asistent” deschide chatul, microfonul îl deschide direct ascultând */}
      <div className={`${s.grup} ${deschis ? s.ascuns : ""}`}>
        <button type="button" className={s.buton} onClick={() => setDeschis(true)} aria-label="Deschide asistentul" aria-expanded={deschis}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z" />
            <path d="M12 7.5v2M12 14.5v2M8.5 12h-2M17.5 12h-2" />
          </svg>
          <span>Asistent</span>
        </button>
        {areMicrofon && (
          <button
            type="button"
            className={s.butonMic}
            onClick={() => {
              setDeschis(true);
              microfon();
            }}
            aria-label="Spune-i asistentului cu voce"
            title="Spune-i asistentului cu voce"
          >
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
            </svg>
          </button>
        )}
      </div>

      {deschis && (
        <section className={s.fereastra} role="dialog" aria-label="Asistentul Mărfuri.ro">
          <header className={s.cap}>
            <span className={s.semn} aria-hidden>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z" />
              </svg>
            </span>
            <span className={s.titlu}>
              <b>Asistent</b>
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
            <button type="submit" className={s.trimite} disabled={lucreaza || !scrie.trim()} aria-label="Trimite">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </form>
          <p className={s.nota}>Asistentul poate greși: verifică oferta înainte să accepți. Nu publică și nu acceptă nimic singur.</p>
        </section>
      )}
    </>
  );
}

"use client";

import { useRef, useState, useTransition } from "react";
import { savePrefs } from "@/lib/setari-actions";
import { HOURS, LEVELS, PRESETS, SET_CATS, lockedEmail, type CatKey, type CatPref, type Level, type Prefs } from "@/lib/setari-date";
import s from "./Setari.module.css";

/* iconițele (contur, 24×24) */
const P: Record<string, string> = {
  chat: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  check: "m5 12 5 5L20 7",
  route: "M6 17a2 2 0 1 0 .01 0M18 3a2 2 0 1 0 .01 0M8 19h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8",
  truck: "M3 6h11v10H3zM14 9h4l3 3v4h-7M7 17.5a1.8 1.8 0 1 0 .01 0M17 17.5a1.8 1.8 0 1 0 .01 0",
  star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z",
  crown: "m3 7 4 4 5-6 5 6 4-4-2 11H5z",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM9 12l2 2 4-4",
  doc: "M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h6",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
  globe: "M12 3a9 9 0 1 0 .01 0M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  mail: "M3 5h18v14H3zM3 7l9 6 9-6",
  mob: "M7 2h10v20H7zM11 18h2",
  moon: "M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  down: "m6 9 6 6 6-6",
};
const I = ({ d, size = 19 }: { d: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

function Switch({ on, onChange, label, locked }: { on: boolean; onChange?: (v: boolean) => void; label: string; locked?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={locked}
      title={locked ? "Nu se poate opri" : undefined}
      onClick={() => onChange?.(!on)}
      className={`${s.sw} ${on ? s.swOn : ""} ${locked ? s.swLock : ""}`}
    />
  );
}

function summary(key: CatKey, p: CatPref) {
  const parts = ["Site"];
  if (p.email) parts.push(lockedEmail(key) ? "E-mail (mereu)" : "E-mail");
  if (p.push) parts.push("Telefon");
  const ways = parts.length === 1 ? "Doar pe site" : parts.join(" · ");
  return p.freq ? `${p.freq === "imediat" ? "Imediat" : "O dată pe zi"} · ${ways}` : ways;
}

/** „Ce primesc și unde”: întâi nivelul, apoi, pe categorii, ce vine pe e-mail și pe telefon. Se salvează singur. */
export function Setari({ initial, email }: { initial: Prefs; email: string }) {
  const [p, setP] = useState(initial);
  const [state, setState] = useState<"" | "saving" | "saved" | "error">("");
  const [, start] = useTransition();
  const seq = useRef(0);

  const save = (next: Prefs) => {
    setP(next);
    setState("saving");
    const n = ++seq.current;
    start(async () => {
      try {
        const saved = await savePrefs(next);
        if (n === seq.current) {
          setP(saved);
          setState("saved");
        }
      } catch {
        if (n === seq.current) setState("error");
      }
    });
  };
  const pickLevel = (level: Level) => save({ ...p, level, cats: { ...PRESETS[level] } });
  const setCat = (key: CatKey, patch: Partial<CatPref>) => save({ ...p, level: "custom", cats: { ...p.cats, [key]: { ...p.cats[key], ...patch } } });

  return (
    <div className={s.pg}>
      <div className={s.head}>
        <div>
          <h2>Ce primesc și unde</h2>
          <p>Alege cât de des vrei să auzi de noi. Pe site găsești mereu toate notificările.</p>
        </div>
        <span className={`${s.status} ${state === "error" ? s.err : ""}`} aria-live="polite">
          {state === "saving" ? "Se salvează…" : state === "saved" ? "✓ Salvat" : state === "error" ? "Nu s-a salvat. Încearcă din nou." : ""}
        </span>
      </div>

      <div className={s.levels} role="radiogroup" aria-label="Nivel">
        {LEVELS.map((l) => (
          <button key={l.key} type="button" role="radio" aria-checked={p.level === l.key} onClick={() => pickLevel(l.key)} className={`${s.lv} ${p.level === l.key ? s.lvOn : ""}`}>
            <span className={s.rad} />
            <b>{l.title}</b>
            <span className={s.lvTxt}>{l.text}</span>
            <ul>
              {l.yes.map((t) => (
                <li key={t}>{t}</li>
              ))}
              {l.no.map((t) => (
                <li key={t} className={s.no}>
                  {t}
                </li>
              ))}
            </ul>
          </button>
        ))}
      </div>
      {p.level === "custom" && <p className={s.custom}>Ai potrivit setările de mână. Alege un nivel de mai sus ca să revii la unul dintre ele.</p>}

      <div className={s.where}>
        <div className={s.w}>
          <span className={s.wi}>
            <I d={P.globe} />
          </span>
          <span>
            <small>Pe site</small>
            <b>Mereu pornit</b>
          </span>
        </div>
        <div className={s.w}>
          <span className={s.wi}>
            <I d={P.mail} />
          </span>
          <span>
            <small>E-mail</small>
            <b>{email}</b>
          </span>
        </div>
        <div className={`${s.w} ${s.wOff}`}>
          <span className={s.wi}>
            <I d={P.mob} />
          </span>
          <span>
            <small>Pe telefon</small>
            <b>În curând</b>
          </span>
        </div>
      </div>
      <p className={s.note}>Trimiterea pe e-mail și pe telefon pornește în curând. Ce alegi acum rămâne salvat.</p>

      <div className={s.cats}>
        {SET_CATS.map((c) => {
          const cp = p.cats[c.key];
          const lock = lockedEmail(c.key);
          return (
            <details key={c.key} className={s.cat}>
              <summary>
                <span className={`${s.badge} ${s[c.tone]}`}>
                  <I d={P[c.icon]} />
                </span>
                <span className={s.ct}>
                  <b>{c.label}</b>
                  <small>{c.hint}</small>
                </span>
                <span className={s.st}>{summary(c.key, cp)}</span>
                <span className={s.chev}>
                  <I d={P.down} size={18} />
                </span>
              </summary>
              <div className={s.in}>
                <div className={s.r}>
                  <span>Pe site</span>
                  <span className={s.lockT}>
                    <I d={P.lock} size={13} /> mereu
                  </span>
                  <Switch on label={`${c.label} pe site`} locked />
                </div>
                <div className={s.r}>
                  <span>Pe e-mail</span>
                  {lock && (
                    <span className={s.lockT}>
                      <I d={P.lock} size={13} /> mereu
                    </span>
                  )}
                  <Switch on={cp.email} label={`${c.label} pe e-mail`} locked={lock} onChange={(v) => setCat(c.key, { email: v })} />
                </div>
                <div className={s.r}>
                  <span>Pe telefon</span>
                  <Switch on={cp.push} label={`${c.label} pe telefon`} onChange={(v) => setCat(c.key, { push: v })} />
                </div>
                {"freq" in c && (
                  <div className={s.r}>
                    <span>Cât de des</span>
                    <span className={s.seg} role="radiogroup" aria-label="Cât de des">
                      {(["imediat", "zilnic"] as const).map((f) => (
                        <button key={f} type="button" role="radio" aria-checked={cp.freq === f} className={cp.freq === f ? s.segOn : ""} onClick={() => setCat(c.key, { freq: f })}>
                          {f === "imediat" ? "Imediat" : `O dată pe zi, la ${p.digestAt}`}
                        </button>
                      ))}
                    </span>
                  </div>
                )}
              </div>
            </details>
          );
        })}
      </div>

      <div className={s.extra}>
        <div className={s.box}>
          <div className={s.row}>
            <I d={P.moon} />
            <b>Liniște noaptea</b>
            <Switch on={p.quiet} label="Liniște noaptea" onChange={(v) => save({ ...p, quiet: v })} />
          </div>
          <p>În intervalul ăsta nu primești nimic pe telefon. Le găsești dimineața pe site.</p>
          <div className={s.time}>
            de la
            <select value={p.quietFrom} disabled={!p.quiet} onChange={(e) => save({ ...p, quietFrom: e.target.value })} aria-label="De la">
              {HOURS.map((h) => (
                <option key={h}>{h}</option>
              ))}
            </select>
            până la
            <select value={p.quietTo} disabled={!p.quiet} onChange={(e) => save({ ...p, quietTo: e.target.value })} aria-label="Până la">
              {HOURS.map((h) => (
                <option key={h}>{h}</option>
              ))}
            </select>
          </div>
        </div>
        <div className={s.box}>
          <div className={s.row}>
            <I d={P.mail} />
            <b>Rezumat zilnic pe e-mail</b>
            <Switch on={p.digest} label="Rezumat zilnic pe e-mail" onChange={(v) => save({ ...p, digest: v })} />
          </div>
          <p>Mărfurile de pe rute și ce n-ai citit, într-un singur e-mail, nu fiecare pe rând.</p>
          <div className={s.time}>
            în fiecare zi la
            <select value={p.digestAt} disabled={!p.digest} onChange={(e) => save({ ...p, digestAt: e.target.value })} aria-label="Ora rezumatului">
              {HOURS.map((h) => (
                <option key={h}>{h}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}

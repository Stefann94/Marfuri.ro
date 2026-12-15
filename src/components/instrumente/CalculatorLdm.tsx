"use client";

import Link from "next/link";
import { useState } from "react";
import { Skew, Tail, btnCls } from "@/components/cereri/ui";
import s from "./CalculatorLdm.module.css";

type Kind = "eur" | "ind" | "custom";
const TYPES: Record<Kind, { name: string; size: string; per: number }> = {
  eur: { name: "EUR", size: "120 × 80 cm", per: 33 },
  ind: { name: "Industrial", size: "120 × 100 cm", per: 26 },
  custom: { name: "Altă mărime", size: "scrii tu", per: 0 },
};
const TIR = 13.6;
const fmt = (n: number) => n.toLocaleString("ro-RO", { maximumFractionDigits: 1, minimumFractionDigits: n % 1 ? 1 : 0 });
const num = (v: string) => Math.max(0, Number.parseFloat(v.replace(",", ".")) || 0);

function calc(kind: Kind, count: number, stack: boolean, l: number, w: number) {
  let ldm =
    kind === "custom"
      ? ((l / 100) * (w / 100) * count) / 2.4 / (stack ? 2 : 1)
      : Math.ceil(count / (stack ? 2 : 1) / (kind === "eur" ? 3 : 2)) * (kind === "eur" ? 1.2 : 1.0);
  ldm = Math.round(ldm * 10) / 10;
  const per = TYPES[kind].per * (stack ? 2 : 1);
  const truck = ldm <= 4.2 ? "o dubă de 3,5 t (dacă ține greutatea)" : ldm <= 6.2 ? "un camion de 7,5 t" : ldm <= 7.7 ? "un camion de 12 t" : ldm <= TIR ? "un TIR cu prelată (13,6 m)" : "două camioane";
  return { ldm, truck, rest: per ? Math.max(0, per - count) : null, pct: Math.min(100, Math.round((ldm / TIR) * 100)) };
}

/** Remorca văzută de sus: capul tractorului în stânga (fața), ușile în dreapta; paleții se pun de la față. */
function Trailer({ kind, count, stack, ldm }: { kind: Kind; count: number; stack: boolean; ldm: number }) {
  const W = 1000, X0 = 58, sc = (W - X0 - 4) / TIR, H = 2.45 * sc, y0 = 13;
  const pals: React.ReactNode[] = [];
  if (kind === "custom") {
    const len = Math.min(ldm, TIR) * sc;
    pals.push(<rect key="c" x={X0 + 3} y={y0 + 3} width={Math.max(0, len - 6)} height={H - 6} rx={3} fill="#C8201A" opacity={0.9} />);
  } else {
    const across = kind === "eur" ? 3 : 2, depth = (kind === "eur" ? 1.2 : 1.0) * sc, wid = (H - 6) / across;
    let left = count, x = X0 + 3;
    while (left > 0 && x + depth <= X0 + TIR * sc + 1) {
      for (let a = 0; a < across && left > 0; a++) {
        const two = stack && left >= 2, y = y0 + 3 + a * wid;
        pals.push(
          <g key={`${x}-${a}`}>
            <rect x={x} y={y} width={depth - 2} height={wid - 2} rx={3} fill={two ? "#A8180F" : "#C8201A"} stroke="#fff" strokeWidth={2} />
            {two && <text x={x + depth / 2} y={y + wid / 2 + 6} textAnchor="middle" fontSize={17} fontWeight={700} fill="#fff">×2</text>}
          </g>,
        );
        left -= two ? 2 : 1;
      }
      x += depth;
    }
  }
  return (
    <svg viewBox={`0 0 ${W} ${H + 26}`} className={s.trailer} role="img" aria-label={`Remorca de 13,6 m, ocupată ${fmt(Math.min(ldm, TIR))} m`}>
      <rect x={4} y={y0 + H * 0.12} width={46} height={H * 0.76} rx={8} fill="#2A2E35" />
      <rect x={X0} y={y0} width={TIR * sc} height={H} rx={6} fill="#fff" stroke="#2A2E35" strokeWidth={3} />
      {Array.from({ length: 13 }, (_, i) => (
        <line key={i} x1={X0 + (i + 1) * sc} y1={y0 + 4} x2={X0 + (i + 1) * sc} y2={y0 + H - 4} stroke="#ECECEE" strokeWidth={1} />
      ))}
      {pals}
    </svg>
  );
}

export function CalculatorLdm() {
  const [kind, setKind] = useState<Kind>("eur");
  const [count, setCount] = useState(12);
  const [countText, setCountText] = useState("12");
  const [stack, setStack] = useState(false);
  const [kg, setKg] = useState("");
  const [l, setL] = useState("120");
  const [w, setW] = useState("80");

  const setN = (n: number) => {
    const v = Math.max(1, Math.min(99, n));
    setCount(v);
    setCountText(String(v));
  };
  const r = calc(kind, count, stack, num(l), num(w));
  const total = num(kg) * count;
  const heavy = total > 24000;

  const q = new URLSearchParams();
  if (r.ldm > 0) q.set("lungime", String(Math.min(r.ldm, 40)));
  q.set("paleti", String(count));
  if (stack) q.set("stivuibil", "1");
  if (total > 0 && total <= 40000) q.set("tone", String(Math.round(total / 100) / 10));

  const facts: [string, string, boolean?][] = [
    ["Din remorcă", `${r.pct}% din 13,6 m`],
    r.rest != null
      ? ["Mai încap", r.rest ? `${r.rest} paleți ${TYPES[kind].name}` : "nimic, e plină"]
      : ["Suprafață", `${fmt((num(l) / 100) * (num(w) / 100) * count)} m²`],
    ["Greutate", total ? `${fmt(total / 1000)} t${heavy ? " · peste 24 t" : ""}` : "—", heavy],
    ["Îți trebuie", r.truck],
  ];

  return (
    <div className={s.grid}>
      <div className={`${s.soft} ${s.form}`}>
        <h2 className={s.h}>Marfa ta</h2>

        <p className={s.lab} id="ldm-tip">Paleții</p>
        <div className={s.seg} role="radiogroup" aria-labelledby="ldm-tip">
          {(Object.keys(TYPES) as Kind[]).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} className={kind === k ? s.on : ""} onClick={() => setKind(k)}>
              {TYPES[k].name}
              <small>{TYPES[k].size}</small>
            </button>
          ))}
        </div>

        {kind === "custom" && (
          <>
            <p className={s.lab}>Mărimea unui palet</p>
            <div className={s.row2}>
              <label className={s.box}>
                <input value={l} onChange={(e) => setL(e.target.value)} inputMode="numeric" aria-label="Lungimea unui palet, în cm" />
                <span>cm lung</span>
              </label>
              <label className={s.box}>
                <input value={w} onChange={(e) => setW(e.target.value)} inputMode="numeric" aria-label="Lățimea unui palet, în cm" />
                <span>cm lat</span>
              </label>
            </div>
          </>
        )}

        <label className={s.lab} htmlFor="ldm-n">Câți paleți</label>
        <div className={s.num}>
          <button type="button" aria-label="Un palet mai puțin" onClick={() => setN(count - 1)}>−</button>
          <input
            id="ldm-n"
            value={countText}
            inputMode="numeric"
            onChange={(e) => {
              setCountText(e.target.value);
              const n = Number.parseInt(e.target.value, 10);
              if (n > 0) setCount(Math.min(99, n));
            }}
            onBlur={() => setN(count)}
          />
          <span>paleți</span>
          <button type="button" aria-label="Un palet în plus" onClick={() => setN(count + 1)}>+</button>
        </div>

        <button type="button" role="switch" aria-checked={stack} className={`${s.tog} ${stack ? s.on : ""}`} onClick={() => setStack(!stack)}>
          <i />
          Se pot pune unul peste altul
        </button>

        <label className={s.lab} htmlFor="ldm-kg">
          Greutatea unui palet <em>(opțional)</em>
        </label>
        <label className={s.box}>
          <input id="ldm-kg" value={kg} onChange={(e) => setKg(e.target.value)} placeholder="ex. 450" inputMode="numeric" />
          <span>kg</span>
        </label>
      </div>

      <div className={`${s.soft} ${s.res}`} aria-live="polite">
        <p className={s.big}>
          <b>{fmt(r.ldm)}</b>
          <span>metri de podea (LDM)</span>
        </p>
        {r.ldm > TIR && <p className={`${s.say} ${s.over}`}>Nu încape într-o singură remorcă: rămân {fmt(Math.round((r.ldm - TIR) * 10) / 10)} m pentru al doilea camion.</p>}
        <p className={s.say}>
          {count} {kind === "custom" ? "paleți" : `paleți ${TYPES[kind].name}`}
          {stack ? ", câte doi unul peste altul," : ""} ocupă <b>{fmt(r.ldm)} m</b> din cei 13,6 m ai unei remorci.
        </p>
        <Trailer kind={kind} count={count} stack={stack} ldm={r.ldm} />
        <div className={s.scale}>
          <span>cap tractor · față</span>
          <span>13,6 m</span>
          <span>uși · spate</span>
        </div>
        <div className={s.facts}>
          {facts.map(([a, b, warn]) => (
            <div key={a} className={warn ? s.warn : ""}>
              <small>{a}</small>
              <b>{b}</b>
            </div>
          ))}
        </div>
        <div className={s.acts}>
          <Link href={`/publica/marfa?${q}`} className={`${btnCls("md")} has-tail`}>
            <Skew />
            Publică marfa cu aceste date
            <Tail />
          </Link>
          <span className={s.hint}>Completăm noi metrii, paleții și greutatea.</span>
        </div>
      </div>
    </div>
  );
}

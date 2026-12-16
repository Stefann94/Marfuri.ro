"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { News } from "@/lib/instrumente";
import s from "./Hub.module.css";

const fmt = (n: number, d = 1) => n.toLocaleString("ro-RO", { maximumFractionDigits: d, minimumFractionDigits: n % 1 ? Math.min(1, d) : 0 });
const read = (v: string) => Number.parseFloat(v.replace(/\./g, "").replace(",", ".")) || 0;

/**
 * Din meniul „Instrumente” ajungi la o bucată din pagină (/instrumente#ldm): coboară la ea și îi înroșește chenarul.
 * Restul paginii se estompează (blur) o secundă după ce ajungi la chenar, ca să sară în ochi.
 * Chenarul roșu revine la normal când alegi altă unealtă din meniu, dai clic în altă parte a paginii sau apeși Esc.
 * Apoi #… dispare din adresă, ca la refresh pagina să se deschidă iar sus (regula site-ului).
 */
export function JumpTo() {
  const path = usePathname();
  useEffect(() => {
    let timer = 0;
    const go = (id: string, smooth: boolean) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ behavior: smooth ? "smooth" : "instant", block: "start" });
      document.querySelectorAll(`.${s.on}`).forEach((x) => x !== el && x.classList.remove(s.on));
      el.classList.add(s.on);
      const page = el.closest(`.${s.page}`);
      page?.setAttribute("data-spot", "");
      // blurul ține o secundă din clipa în care ai ajuns (coborârea lină durează cam o jumătate de secundă)
      clearTimeout(timer);
      timer = window.setTimeout(() => page?.removeAttribute("data-spot"), smooth ? 1500 : 1000);
    };
    const clear = () => {
      document.querySelectorAll(`.${s.on}`).forEach((x) => x.classList.remove(s.on));
      document.querySelector(`.${s.page}[data-spot]`)?.removeAttribute("data-spot");
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && clear();
    document.addEventListener("keydown", esc);
    // clic în afara chenarului ales: chenarul revine la normal
    const off = (e: PointerEvent) => {
      const on = document.querySelector(`.${s.on}`);
      if (on && !on.contains(e.target as Node) && !(e.target as HTMLElement).closest?.('a[href^="/instrumente#"]')) clear();
    };
    document.addEventListener("pointerdown", off);
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (hash) {
      requestAnimationFrame(() => go(hash, false));
      window.history.replaceState(window.history.state, "", path);
    }
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a");
      const href = a?.getAttribute("href");
      if (!href?.startsWith("/instrumente#") || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const id = href.slice("/instrumente#".length);
      if (!document.getElementById(id)) return;
      // oprită înainte s-o vadă Next (Link nu mai navighează dacă clicul e deja „prevented”); meniul se închide oricum
      e.preventDefault();
      go(id, true);
    };
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerdown", off);
      document.removeEventListener("keydown", esc);
      clearTimeout(timer);
      clear();
    };
  }, [path]);
  return null;
}

/** Remorca mică, văzută de sus: capul în stânga, paleții EUR de la față, câte 3 pe lățime. */
function MiniTrailer({ n }: { n: number }) {
  const W = 600, X0 = 34, L = 13.6, sc = (W - X0 - 3) / L, H = 2.45 * sc, y0 = 6, d = 1.2 * sc, w = (H - 4) / 3;
  const pals: React.ReactNode[] = [];
  let x = X0 + 2, left = n;
  while (left > 0 && x + d <= X0 + L * sc + 1) {
    for (let a = 0; a < 3 && left > 0; a++, left--) pals.push(<rect key={`${x}-${a}`} x={x} y={y0 + 2 + a * w} width={d - 1.5} height={w - 1.5} rx={2} fill="#C8201A" />);
    x += d;
  }
  return (
    <svg viewBox={`0 0 ${W} ${H + 12}`} className={s.trail} aria-hidden>
      <rect x={2} y={y0 + H * 0.14} width={26} height={H * 0.72} rx={5} fill="#2A2E35" />
      <rect x={X0} y={y0} width={L * sc} height={H} rx={4} fill="#fff" stroke="#2A2E35" strokeWidth={2} />
      {pals}
    </svg>
  );
}

export function MiniLdm() {
  const [n, setN] = useState(12);
  const [text, setText] = useState("12");
  const set = (v: number) => {
    const x = Math.max(1, Math.min(66, v));
    setN(x);
    setText(String(x));
  };
  const ldm = Math.round(Math.ceil(n / 3) * 1.2 * 10) / 10;
  return (
    <div className={s.ldmBody}>
      <div>
        <div className={s.num}>
          <button type="button" aria-label="Un palet mai puțin" onClick={() => set(n - 1)}>−</button>
          <input
            value={text}
            inputMode="numeric"
            aria-label="Câți paleți EUR"
            onChange={(e) => {
              setText(e.target.value);
              const v = Number.parseInt(e.target.value, 10);
              if (v > 0) setN(Math.min(66, v));
            }}
            onBlur={() => set(n)}
          />
          <button type="button" aria-label="Un palet în plus" onClick={() => set(n + 1)}>+</button>
        </div>
        <p className={s.big} aria-live="polite">
          {fmt(ldm)}
          <small>LDM</small>
        </p>
      </div>
      <div>
        <MiniTrailer n={n} />
        <p className={s.p}>
          {n} paleți EUR{ldm > 13.6 ? " " : " · "}
          {ldm > 13.6 ? (
            <b className={s.ldmOver}>
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 3 2 20h20zM12 10v4M12 17h.01" />
              </svg>
              nu încap într-un TIR
            </b>
          ) : (
            `${Math.round((ldm / 13.6) * 100)}% din remorcă`
          )}
        </p>
      </div>
    </div>
  );
}

export function MiniCursa({ diesel }: { diesel: number }) {
  const [km, setKm] = useState("1640");
  const [eur, setEur] = useState("1,35");
  const [l, setL] = useState("31");
  const total = Math.round(read(km) * read(eur));
  const fuel = Math.round(((read(km) * read(l)) / 100) * diesel);
  return (
    <>
      <div className={s.three}>
        <label className={s.box}>
          <input value={km} onChange={(e) => setKm(e.target.value)} inputMode="numeric" aria-label="Distanța, în km" />
          <span>km</span>
        </label>
        <label className={s.box}>
          <input value={eur} onChange={(e) => setEur(e.target.value)} inputMode="decimal" aria-label="Prețul pe km, în euro" />
          <span>€/km</span>
        </label>
        <label className={s.box}>
          <input value={l} onChange={(e) => setL(e.target.value)} inputMode="decimal" aria-label="Consumul, litri la 100 km" />
          <span>l/100</span>
        </label>
      </div>
      <div className={s.cursaRes} aria-live="polite">
        <div>
          <span className={s.mini}>Prețul cursei</span>
          <p className={s.big}>{total.toLocaleString("ro-RO")} €</p>
        </div>
        <div>
          <span className={s.mini}>Motorina</span>
          <p className={s.mid}>{fuel.toLocaleString("ro-RO")} €</p>
        </div>
      </div>
    </>
  );
}

export function Convertor({ rate }: { rate: number }) {
  const [e, setE] = useState("1500");
  const [l, setL] = useState(() => (1500 * rate).toLocaleString("ro-RO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const money = (n: number) => n.toLocaleString("ro-RO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (
    <div className={s.conv}>
      <label className={s.box}>
        <input
          value={e}
          inputMode="decimal"
          aria-label="Suma în euro"
          onChange={(x) => {
            setE(x.target.value);
            setL(money(read(x.target.value) * rate));
          }}
        />
        <span>€</span>
      </label>
      <i>=</i>
      <label className={s.box}>
        <input
          value={l}
          inputMode="decimal"
          aria-label="Suma în lei"
          onChange={(x) => {
            setL(x.target.value);
            setE(money(read(x.target.value) / rate));
          }}
        />
        <span>lei</span>
      </label>
    </div>
  );
}

const CATS = ["Toate", "Legislație", "Drum", "Sfaturi", "Piață"] as const;

/** Coloana de știri, cu categorii. Prima știre din listă e cea mare. */
export function NewsColumn({ items }: { items: News[] }) {
  const [cat, setCat] = useState<(typeof CATS)[number]>("Toate");
  const list = cat === "Toate" ? items : items.filter((n) => n.cat === cat);
  const [lead, ...rest] = list;
  return (
    <>
      <div className={s.cats} role="tablist" aria-label="Categorii de știri">
        {CATS.map((c) => (
          <button key={c} type="button" role="tab" aria-selected={cat === c} className={cat === c ? s.on : ""} onClick={() => setCat(c)}>
            {c}
          </button>
        ))}
      </div>
      {lead && (
        <article className={s.lead}>
          <span className={s.leadImg}>
            <Image src={lead.img} alt="" fill sizes="340px" className="object-cover" />
          </span>
          <h3>{lead.title}</h3>
          <small>
            {lead.cat} · {lead.min} min
          </small>
        </article>
      )}
      {rest.slice(0, 5).map((n) => (
        <article key={n.title} className={s.news}>
          <span className={s.th}>
            <Image src={n.img} alt="" fill sizes="96px" className="object-cover" />
          </span>
          <span>
            <h3>{n.title}</h3>
            <small>
              {n.cat} · {n.min} min
            </small>
          </span>
        </article>
      ))}
    </>
  );
}

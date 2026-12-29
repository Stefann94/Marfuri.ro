"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight } from "@/components/icons";
import s from "./Aproape.module.css";

/** `empty`: ce arată fila când nu e nicio ofertă (pe PC, cardurile de început); fără el, textul „Nu e nicio…”. */
export type Fila = { key: "marfa" | "camioane"; label: string; all: string; href: string; count: number; cards: ReactNode; empty?: ReactNode };

/** Titlul cu file (Marfă / Camioane), săgețile și rândul de oferte care se derulează. */
export function Carusel({ head, tabs, first = 0 }: { head: ReactNode; tabs: Fila[]; first?: number }) {
  const [tab, setTab] = useState(first);
  // la schimbarea filei: linia roșie alunecă sub fila nouă, iar cardurile intră din partea ei
  const [dir, setDir] = useState<"" | "l" | "r">("");
  const bar = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const box = bar.current;
    if (!box) return;
    const put = () => {
      const b = box.children[tab] as HTMLElement | undefined;
      if (b) setLine({ x: b.offsetLeft, w: b.offsetWidth });
    };
    put();
    const ro = new ResizeObserver(put);
    ro.observe(box);
    return () => ro.disconnect();
  }, [tab]);
  const pick = (i: number) => {
    if (i === tab) return;
    setDir(i > tab ? "r" : "l");
    setTab(i);
  };
  const row = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ from: 1, to: 1, start: true, end: true });
  const t = tabs[tab] ?? tabs[0];

  /** cât e un pas (un card cu spațiul lui) și câte carduri încap */
  const step = () => {
    const el = row.current;
    const [a, b] = el ? ([...el.children] as HTMLElement[]) : [];
    if (!el || !a) return { px: 0, fit: 1 };
    const px = b ? b.offsetLeft - a.offsetLeft : el.clientWidth;
    return { px, fit: Math.max(1, Math.round(el.clientWidth / px)) };
  };
  const measure = useCallback(() => {
    const el = row.current;
    const { px, fit } = step();
    if (!el || !px) return;
    const n = el.children.length;
    const k = Math.min(Math.round(el.scrollLeft / px), Math.max(0, n - fit));
    setPos({ from: k + 1, to: Math.min(n, k + fit), start: el.scrollLeft < 4, end: el.scrollLeft > el.scrollWidth - el.clientWidth - 4 });
  }, []);

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    el.scrollLeft = 0;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tab, t.count, measure]);

  const go = (dir: 1 | -1) => {
    const { px, fit } = step();
    row.current?.scrollBy({ left: dir * px * fit, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const arrows = t.count > 0 && !(pos.start && pos.end);

  return (
    <>
      <div className={s.top}>
        {head}
        {(tabs.length > 1 || arrows) && (
          <div className={s.ctl}>
            {tabs.length > 1 && (
              <div ref={bar} className={`${s.tabs} ${line ? s.slide : ""}`} style={line ? ({ "--x": `${line.x}px`, "--w": line.w / 100 } as CSSProperties) : undefined}>
                {tabs.map((x, i) => (
                  <button key={x.key} type="button" aria-pressed={i === tab} onClick={() => pick(i)}>
                    {x.label}
                  </button>
                ))}
              </div>
            )}
            {arrows && (
              <div className={s.arrows}>
                <button type="button" aria-label="Înapoi" disabled={pos.start} onClick={() => go(-1)}>
                  <ArrowRight width={28} height={28} style={{ transform: "rotate(180deg)" }} />
                </button>
                <button type="button" aria-label="Înainte" disabled={pos.end} onClick={() => go(1)}>
                  <ArrowRight width={28} height={28} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {t.count > 0 ? (
        <div className={`${s.row} ${dir ? s[`in-${dir}`] : ""}`} ref={row} onScroll={measure} key={t.key}>
          {t.cards}
        </div>
      ) : t.empty ? (
        <div key={t.key}>{t.empty}</div>
      ) : (
        <p className={s.none}>{t.key === "marfa" ? "Nu e nicio marfă aici acum." : "Nu e niciun camion liber aici acum."}</p>
      )}
      {/* cu cardurile de început, „Vezi toate…” n-are rost: nu e nimic de văzut */}
      {!(t.count === 0 && t.empty) && (
        <div className={s.foot}>
          {t.count > 0 && (
            <span>
              {pos.from === pos.to ? pos.from : `${pos.from} – ${pos.to}`} din {t.count}
            </span>
          )}
          <Link href={t.href} className={s.all}>
            {t.all}
          </Link>
        </div>
      )}
    </>
  );
}

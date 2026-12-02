"use client";

import { useState, type ReactNode } from "react";
import { Sheet } from "./Sheet";
import { TIc, TOption } from "./ui";

type Side = "camion" | "marfa";

/** Cele două poze mari de pe prima pagină; la apăsare apar cele două opțiuni. Pozele vin gata făcute de pe server. */
export function ChoiceCards({ loads, trucks, camion, marfa }: { loads: string; trucks: string; camion: ReactNode; marfa: ReactNode }) {
  const [side, setSide] = useState<Side | null>(null);
  const close = () => setSide(null);
  const card = (k: Side, photo: ReactNode, title: string, sub: string) => (
    <button type="button" className={`t-choice t-choice-${k}`} aria-haspopup="dialog" onClick={() => setSide(k)}>
      {photo}
      <span className="t-choice-l">
        <span>
          <span className="t-choice-t">{title}</span>
          <span className="t-choice-s">{sub}</span>
        </span>
        <span className="t-choice-ar">
          <TIc n="next" size={30} w={2.6} />
        </span>
      </span>
    </button>
  );
  return (
    <>
      {card("camion", camion, "Am camion", "Caut marfă pentru el")}
      {card("marfa", marfa, "Am marfă", "Caut camion pentru ea")}
      <Sheet open={side !== null} title={side === "marfa" ? "Am marfă" : "Am camion"} onClose={close}>
        {side === "marfa" ? (
          <>
            <TOption href="/am-marfa" icon="truck" title="Vezi camioanele" text={`${trucks} caută marfă`} onClick={close} />
            <TOption href="/cauta-camion" icon="plus" title="Publică marfa" text="Transportatorii te sună" dark onClick={close} />
          </>
        ) : (
          <>
            <TOption href="/am-camion-liber" icon="box" title="Vezi marfa" text={`${loads} caută camion`} onClick={close} />
            <TOption href="/cauta-marfa" icon="plus" title="Anunță camionul liber" text="Firmele cu marfă te sună" dark onClick={close} />
          </>
        )}
      </Sheet>
    </>
  );
}

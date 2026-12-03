"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Ban, Check, Shield } from "@/components/icons";
import s from "./Sectiuni.module.css";

type Firma = { cui: string; name: string; city: string; vatPayer: boolean; active: boolean };
type State = { kind: "idle" } | { kind: "busy" } | { kind: "error"; text: string } | { kind: "ok"; firma: Firma; slug: string | null };

/** Verificarea unei firme după CUI, direct la ANAF (fără cont). */
export function VerificaFirma() {
  const [cui, setCui] = useState("");
  const [st, setSt] = useState<State>({ kind: "idle" });

  const check = async (e: FormEvent) => {
    e.preventDefault();
    const digits = cui.replace(/\D/g, "");
    if (!digits) return setSt({ kind: "error", text: "Scrie CUI-ul firmei, doar cifrele." });
    setSt({ kind: "busy" });
    try {
      const r = await fetch(`/api/anaf?cui=${digits}`);
      const j = await r.json();
      if (j.ok) setSt({ kind: "ok", firma: j.firma, slug: j.slug ?? null });
      else setSt({ kind: "error", text: r.status === 503 ? "ANAF nu răspunde acum. Încearcă peste un minut." : j.motiv });
    } catch {
      setSt({ kind: "error", text: "Nu merge internetul acum. Mai încearcă o dată." });
    }
  };

  return (
    <>
      <form action="/firme" onSubmit={check} className={s.check}>
        <label className={s.input}>
          <Shield width={25} height={25} />
          <span className="sr-only">CUI-ul firmei</span>
          <input name="q" value={cui} onChange={(e) => setCui(e.target.value)} placeholder="Scrie CUI-ul firmei" inputMode="numeric" autoComplete="off" maxLength={14} />
        </label>
        <button type="submit" disabled={st.kind === "busy"} className={s.btn}>
          {st.kind === "busy" ? "Caut la ANAF…" : "Verifică firma"}
        </button>
      </form>
      <div aria-live="polite">
        {st.kind === "error" && <p className={s.err}>{st.text}</p>}
        {st.kind === "ok" && (
          <div className={s.result} data-ok={st.firma.active}>
            <p className={s.state}>
              {st.firma.active ? <Check width={24} height={24} strokeWidth={3} /> : <Ban width={24} height={24} strokeWidth={2.4} />}
              {st.firma.active ? "Firmă activă la ANAF" : "Atenție: firma nu e activă la ANAF"}
            </p>
            <h3>{st.firma.name}</h3>
            <dl>
              <dt>CUI</dt>
              <dd>{st.firma.cui}</dd>
              <dt>Oraș</dt>
              <dd>{st.firma.city}</dd>
              <dt>TVA</dt>
              <dd>{st.firma.vatPayer ? "Plătitoare" : "Neplătitoare"}</dd>
              <dt>Pe Mărfuri.ro</dt>
              <dd>{st.slug ? <Link href={`/firme/${st.slug}`}>Are cont, vezi firma</Link> : "Nu are cont"}</dd>
            </dl>
          </div>
        )}
      </div>
    </>
  );
}

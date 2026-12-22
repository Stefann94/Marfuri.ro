"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import type { ContState } from "@/lib/cont-actions";
import { CI } from "./Ic";
import { IC } from "./meniu";
import s from "./Cont.module.css";

type Action = (prev: ContState, fd: FormData) => Promise<ContState>;

function Mesaj({ st }: { st: ContState }) {
  if (st.error)
    return (
      <p className={s.err} role="alert">
        <CI d={IC.atentie} size={16} />
        {st.error}
      </p>
    );
  if (st.ok)
    return (
      <p className={s.okMsg} role="status">
        <CI d={IC.bifa} size={16} />
        {st.ok}
      </p>
    );
  return null;
}

/** Casetă care arată datele; „Modifică” o face formular, iar după „Salvează” revine la date. */
export function CasetaEditabila({ title, view, action, children }: { icon?: string; title: string; view: ReactNode; action: Action; children: ReactNode }) {
  const [edit, setEdit] = useState(false);
  const [st, act, pending] = useActionState(action, {});
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (st.ok) setEdit(false);
  }, [st.at, st.ok]);
  useEffect(() => {
    if (edit) box.current?.querySelector<HTMLElement>("input:not([type=hidden]),select,textarea")?.focus();
  }, [edit]);
  return (
    <section ref={box} className={s.card}>
      <div className={s.cardH}>
        <h2>{title}</h2>
        {!edit && (
          <button type="button" className={`${s.btn} ${s.btnO} ${s.chR}`} onClick={() => setEdit(true)}>
            <CI d={IC.creion} size={16} />
            Modifică
          </button>
        )}
      </div>
      {edit ? (
        <form action={act} className={s.form}>
          {children}
          <div className={s.formFoot}>
            <Mesaj st={st} />
            <button type="button" className={`${s.btn} ${s.btnT}`} onClick={() => setEdit(false)}>
              Renunță
            </button>
            <button type="submit" className={`${s.btn} ${s.btnP}`} disabled={pending}>
              {pending ? "Se salvează…" : "Salvează"}
            </button>
          </div>
        </form>
      ) : (
        <>
          {view}
          {st.ok && (
            <div className={s.formFoot}>
              <Mesaj st={st} />
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** Formular mereu deschis (Setări): butonul jos, mesajul lângă el. */
export function FormSimplu({ action, submit, children, ghost, clear }: { action: Action; submit: string; children: ReactNode; ghost?: boolean; clear?: boolean }) {
  const [st, act, pending] = useActionState(action, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (st.ok && clear) form.current?.reset();
  }, [st.at, st.ok, clear]);
  return (
    <form ref={form} action={act} className={s.form}>
      {children}
      <div className={`${s.formFoot} ${s.formFootL}`}>
        <button type="submit" className={`${s.btn} ${ghost ? s.btnO : s.btnP}`} disabled={pending}>
          {pending ? "Se salvează…" : submit}
        </button>
        <Mesaj st={st} />
      </div>
    </form>
  );
}

/** Numărătoarea de sub descriere. */
export function Descriere({ defaultValue }: { defaultValue: string }) {
  const [n, setN] = useState(defaultValue.length);
  return (
    <>
      <textarea name="description" className={s.in} rows={4} maxLength={600} defaultValue={defaultValue} onChange={(e) => setN(e.target.value.length)} />
      <span className={s.cnt}>
        <span>Fără telefoane sau linkuri în descriere.</span>
        <span>{n} / 600</span>
      </span>
    </>
  );
}

/** Ajutor: căutarea filtrează întrebările pe loc. */
export function CautaAjutor({ children }: { children: ReactNode }) {
  const [q, setQ] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const [none, setNone] = useState(false);
  useEffect(() => {
    const words = q
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .split(/\s+/)
      .filter(Boolean);
    let shown = 0;
    list.current?.querySelectorAll<HTMLDetailsElement>("details").forEach((d) => {
      const t = (d.textContent ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      const ok = words.every((w) => t.includes(w));
      d.hidden = !ok;
      if (ok) shown++;
      if (words.length && ok) d.open = true;
    });
    setNone(words.length > 0 && shown === 0);
  }, [q]);
  return (
    <>
      <label className={s.srch}>
        <CI d={IC.cauta} size={20} />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Caută: „camion liber”, „parola”, „verificare ANAF”…" aria-label="Caută în întrebări" />
      </label>
      <div ref={list}>{children}</div>
      {none && <p className={s.none}>N-am găsit nimic pentru „{q}”. Sună-ne și te ajutăm.</p>}
    </>
  );
}

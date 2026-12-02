"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { login, type FormState } from "@/app/cont/actions";
import s from "./login.module.css";

const svg = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`group ${s.btn}`}>
      {/* strălucirea la hover, aceeași ca pe „Publică gratuit” din navbar */}
      <span aria-hidden className="absolute inset-0 -z-1 -skew-x-[10deg] overflow-hidden rounded-[6px]">
        <span className="absolute inset-y-0 -left-[70px] w-11 bg-gradient-to-r from-white/0 via-white/50 to-white/0 motion-safe:group-hover:animate-[mf-shine_1.1s_ease-in-out_infinite]" />
      </span>
      {pending ? "Se verifică…" : "Intră în cont"}
    </button>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState(login, {} as FormState);
  const [show, setShow] = useState(false);
  return (
    <form action={action} className={s.form}>
      <h1 className={s.title}>Intră în cont</h1>
      <p className={s.lead}>Cu e-mailul și parola firmei tale.</p>
      <input type="hidden" name="next" value={next} />
      <label className={s.label}>
        E-mail
        <span className={s.box}>
          <svg {...svg}>
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3.5 7 8.5 6 8.5-6" />
          </svg>
          <input name="email" type="email" required autoComplete="email" defaultValue={state.values?.email} placeholder="nume@firma.ro" className={s.input} />
        </span>
      </label>
      <label className={s.label}>
        Parola
        <span className={s.box}>
          <svg {...svg}>
            <rect x="5" y="11" width="14" height="9" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          <input name="parola" type={show ? "text" : "password"} required autoComplete="current-password" placeholder="Parola ta" className={`${s.input} ${s.password}`} />
          <button type="button" className={s.eye} aria-label={show ? "Ascunde parola" : "Arată parola"} onClick={() => setShow((v) => !v)}>
            {show ? "Ascunde" : "Arată"}
          </button>
        </span>
      </label>
      {state.error && (
        <p role="alert" className={s.error}>
          {state.error}
        </p>
      )}
      <Submit />
      <p className={s.or}>Nu ai cont?</p>
      <Link href={`/cont/inregistrare?next=${encodeURIComponent(next)}`} className={`${s.btn} ${s.light}`}>
        Fă cont nou, gratuit
      </Link>
    </form>
  );
}

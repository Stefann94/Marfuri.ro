import Link from "next/link";
import type { ReactNode } from "react";
import { Band } from "@/components/Band";
import { OPERATOR } from "@/lib/site";
import s from "./Legal.module.css";

export const PAGINI = [
  { href: "/termeni", label: "Termeni și condiții" },
  { href: "/confidentialitate", label: "Confidențialitate" },
  { href: "/cookies", label: "Cookies" },
] as const;

/** Data ultimei modificări a textelor: schimb-o când modifici ceva în ele. */
export const ACTUALIZAT = "22 decembrie 2026";

/** Un câmp din OPERATOR (lib/site.ts); necompletat, apare marcat cu galben. */
export function Op({ k, label }: { k: keyof typeof OPERATOR; label: string }) {
  const v = OPERATOR[k];
  return v ? <>{v}</> : <span className={s.lipsa}>[de completat: {label}]</span>;
}

/** E-mailul de contact, ca link (sau marcat, dacă lipsește). */
export function Email() {
  return OPERATOR.email ? <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a> : <Op k="email" label="e-mail de contact" />;
}

export { s as legal };

/** Cadrul comun: banda de sus, filele dintre cele trei pagini și foaia cu textul. */
export function LegalShell({ href, title, sub, children }: { href: (typeof PAGINI)[number]["href"]; title: string; sub: string; children: ReactNode }) {
  return (
    <>
      <Band wide crumbs={<>Acasă / {title}</>} title={title} sub={sub} />
      <div className={`container-page ${s.wrap}`}>
        <nav aria-label="Pagini legale" className={s.nav}>
          {PAGINI.map((p) => (
            <Link key={p.href} href={p.href} aria-current={p.href === href ? "page" : undefined}>
              {p.label}
            </Link>
          ))}
        </nav>
        <article className={s.sheet}>
          <p className={s.updated}>Ultima actualizare: {ACTUALIZAT}</p>
          {children}
        </article>
      </div>
    </>
  );
}

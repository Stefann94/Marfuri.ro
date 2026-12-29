"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ComponentProps } from "react";

/** Adresa de autentificare care ține minte pagina de acum (cu filtrele ei), ca omul să revină la ea după ce intră,
    inclusiv de pe prima pagină. Din meniul de telefon și din cont se ajunge în „Contul meu”. */
export function useAuthHref(to: "autentificare" | "inregistrare") {
  const path = usePathname();
  const query = useSearchParams();
  const base = `/cont/${to}`;
  // deja pe autentificare sau înregistrare: păstrăm pagina de la care a pornit
  if (path === "/cont/autentificare" || path === "/cont/inregistrare") {
    const next = query.get("next");
    return next ? `${base}?next=${encodeURIComponent(next)}` : base;
  }
  // după înregistrare de pe prima pagină rămâne „Contul meu” (firma nouă își completează datele)
  if (path === "/meniu" || path === "/cont" || path.startsWith("/cont/") || (path === "/" && to === "inregistrare")) return base;
  const q = query.toString();
  return `${base}?next=${encodeURIComponent(q ? `${path}?${q}` : path)}`;
}

export function AuthLink({ to, ...p }: { to: "autentificare" | "inregistrare" } & Omit<ComponentProps<typeof Link>, "href">) {
  return <Link href={useAuthHref(to)} {...p} />;
}

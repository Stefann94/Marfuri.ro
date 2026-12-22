import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { ContShell, ContTitlu } from "@/components/cont/ContShell";
import { GRUPE, type ContCheie } from "@/components/cont/meniu";
import s from "@/components/cont/Cont.module.css";

export const metadata: Metadata = { title: "Contul meu", robots: { index: false, follow: false } };

const SOON: Partial<Record<ContCheie, string>> = {
  flota: "Aici vei ține camioanele firmei: numerele, tipul și documentele, ca să le alegi repede când publici.",
  evaluari: "Aici vei vedea ce spun despre tine firmele cu care ai lucrat și vei putea evalua la rândul tău.",
  echipa: "Aici vei putea adăuga colegi (dispeceri, contabil) care lucrează în contul firmei.",
  abonament: "Aici vei vedea abonamentul și facturile. Deocamdată totul e gratuit.",
};

/** Opțiunile contului care nu au încă pagina lor: rămân în coloana contului, cu un mesaj „în curând”. */
export default async function ContInCurand({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const item = GRUPE.flatMap((g) => g.items).find((i) => i.soon && i.href === `/cont/${slug.join("/")}`);
  if (!item) notFound();
  const user = await requireUser(item.href);
  return (
    <ContShell user={user} on={item.key}>
      <ContTitlu title={item.label} />
      <section className={s.card}>
        <div className={s.soon}>
          <b>În curând</b>
          <p>{SOON[item.key]}</p>
          <Link href="/cont" className={`${s.btn} ${s.btnO}`}>
            Înapoi la panou
          </Link>
        </div>
      </section>
    </ContShell>
  );
}

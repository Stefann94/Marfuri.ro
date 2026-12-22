import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { ContShell, ContTelefon, ContTitlu } from "@/components/cont/ContShell";
import { Panou } from "@/components/cont/Panou";
import { DoarPC } from "@/components/DoarPC";

export const metadata: Metadata = { title: "Contul meu", robots: { index: false, follow: false } };

/** PC: „Panoul meu” cu coloana contului în stânga. Telefon: lista contului (Panoul meu are pagina lui, /cont/panou). */
export default async function AccountPage() {
  const user = await requireUser("/cont");
  return (
    <>
      <ContTelefon user={user} />
      <DoarPC>
      <div className="t-pc">
        <ContShell user={user} on="panou">
          <ContTitlu title="Panoul meu" sub="Ce ai publicat și ce ai acceptat." />
          <Panou user={user} />
        </ContShell>
      </div>
      </DoarPC>
    </>
  );
}

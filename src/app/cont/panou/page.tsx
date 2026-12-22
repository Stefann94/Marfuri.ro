import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { ContShell, ContTitlu } from "@/components/cont/ContShell";
import { Panou } from "@/components/cont/Panou";

export const metadata: Metadata = { title: "Panoul meu", robots: { index: false, follow: false } };

export default async function PanouPage() {
  const user = await requireUser("/cont/panou");
  return (
    <ContShell user={user} on="panou">
      <ContTitlu title="Panoul meu" sub="Ce ai publicat și ce ai acceptat." />
      <Panou user={user} />
    </ContShell>
  );
}

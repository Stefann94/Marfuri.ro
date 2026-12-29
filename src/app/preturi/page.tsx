import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";
import { DoarPC } from "@/components/DoarPC";
import { Planuri } from "@/components/planuri/Planuri";
import { getCurrentUser } from "@/lib/auth";
import { peTelefon } from "@/lib/telefon";

export const metadata: Metadata = {
  title: "Planuri și prețuri",
  description: "Planurile Mărfuri.ro: Gratuit, Pro și Firmă. Plată lunară sau anuală cu cardul, factură în e-Factura, renunți oricând.",
  alternates: { canonical: "/preturi" },
};

export default async function PricingPage() {
  // pe telefon rămâne deocamdată pagina de dinainte (versiunea de telefon se reface separat)
  if (await peTelefon()) return <ComingSoon title="Prețuri clare, în lei" text="Abonamentele apar aici în curând." />;
  const user = await getCurrentUser();
  return (
    <DoarPC>
      {/* pagină „scalată”, ca prima pagină; în plus se micșorează și după înălțimea ferestrei (data-scalat-inaltime) */}
      <div data-scalat data-scalare data-scalat-inaltime className="@container t-pc">
        <Planuri loggedIn={!!user} />
      </div>
    </DoarPC>
  );
}

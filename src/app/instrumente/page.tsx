import type { Metadata } from "next";
import { connection } from "next/server";
import { Hub } from "@/components/instrumente/Hub";
import { getBnr, getDiesel } from "@/lib/piata";
import { siteStats } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Instrumente pentru transport",
  description: "Calculator LDM, calculator de cursă, curs BNR și motorină, restricții de circulație, cozi la vamă, taxe de drum, timp de condus și știri din transport.",
  alternates: { canonical: "/instrumente" },
};

export default async function ToolsPage() {
  await connection();
  const [stats, bnr, diesel] = await Promise.all([siteStats().catch(() => null), getBnr(), getDiesel()]);
  return <Hub loads={stats?.loads ?? 0} trucks={stats?.trucks ?? 0} bnr={bnr} diesel={diesel} />;
}

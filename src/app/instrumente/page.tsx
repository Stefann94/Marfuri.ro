import type { Metadata } from "next";
import { connection } from "next/server";
import { Hub } from "@/components/instrumente/Hub";
import { siteStats } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Instrumente pentru transport",
  description: "Calculator LDM, calculator de cursă, curs BNR și motorină, restricții de circulație, cozi la vamă, taxe de drum, timp de condus și știri din transport.",
  alternates: { canonical: "/instrumente" },
};

export default async function ToolsPage() {
  await connection();
  const stats = await siteStats().catch(() => null);
  return <Hub loads={stats?.loads ?? 0} trucks={stats?.trucks ?? 0} />;
}

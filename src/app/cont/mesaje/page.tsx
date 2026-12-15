import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { Mesaje, type Filter } from "@/components/mesaje/Mesaje";

export const metadata: Metadata = { title: "Mesaje", robots: { index: false, follow: false } };

const FILTERS: Filter[] = ["toate", "necitite", "marfa", "camion"];
const pickFilter = (f: unknown): Filter => (FILTERS.includes(f as Filter) ? (f as Filter) : "toate");

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const user = await requireUser("/cont/mesaje");
  const { f } = await searchParams;
  return <Mesaje user={user} filter={pickFilter(f)} />;
}

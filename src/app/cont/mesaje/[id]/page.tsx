import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { Mesaje, type Filter } from "@/components/mesaje/Mesaje";

export const metadata: Metadata = { title: "Mesaje", robots: { index: false, follow: false } };

const FILTERS: Filter[] = ["toate", "necitite", "marfa", "camion"];

export default async function ConversationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ f?: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/cont/mesaje/${id}`);
  const { f } = await searchParams;
  const filter = FILTERS.includes(f as Filter) ? (f as Filter) : "toate";
  return <Mesaje user={user} convId={/^\d{1,9}$/.test(id) ? Number(id) : -1} filter={filter} />;
}

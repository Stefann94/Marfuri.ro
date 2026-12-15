import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { NOTIF_FILTERS, Notificari, type NotifFilter } from "@/components/mesaje/Notificari";

export const metadata: Metadata = { title: "Notificări", robots: { index: false, follow: false } };

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const user = await requireUser("/cont/notificari");
  const { f } = await searchParams;
  const filter = NOTIF_FILTERS.includes(f as NotifFilter) ? (f as NotifFilter) : "toate";
  return <Notificari user={user} filter={filter} />;
}

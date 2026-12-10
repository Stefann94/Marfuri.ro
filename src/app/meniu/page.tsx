import type { Metadata } from "next";
import { getCurrentUser, initials } from "@/lib/auth";
import { navInbox } from "@/lib/inbox";
import { siteStats } from "@/lib/queries";
import { MenuContent } from "@/components/phone/PhoneMenu";

export const metadata: Metadata = { title: "Meniu", robots: { index: false, follow: true } };

/** Meniul de pe telefon ca pagină (fără JavaScript); de obicei se deschide ca panou din dreapta, din antet. */
export default async function MenuPage() {
  const [user, stats] = await Promise.all([getCurrentUser(), siteStats().catch(() => null)]);
  const inbox = user ? await navInbox(user.company.id) : null;
  return (
    <div className="t-pg t-m-page mx-auto max-w-[620px]" data-fara-subsol>
      <h1 className="sr-only">Meniu</h1>
      <MenuContent
        user={
          user && inbox
            ? {
                company: user.company.name,
                initials: initials(user.company.name),
                verified: user.company.verified,
                messages: inbox.unreadMessages,
                notifications: inbox.notifications.filter((n) => n.unread).length,
              }
            : null
        }
        loads={stats?.loads}
        trucks={stats?.trucks}
      />
    </div>
  );
}

import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { listNotifications } from "@/lib/inbox";
import { getPrefs } from "@/lib/setari-notificari";
import { Menu } from "@/components/mesaje/Notificari";
import { Setari } from "@/components/mesaje/Setari";
import n from "@/components/mesaje/Notificari.module.css";
import s from "@/components/mesaje/Setari.module.css";

export const metadata: Metadata = { title: "Ce primesc și unde", robots: { index: false, follow: false } };

export default async function NotificationSettingsPage() {
  const user = await requireUser("/cont/notificari/setari");
  const [{ counts, totalUnread, totalAll }, prefs] = await Promise.all([listNotifications(user.company.id, "toate"), getPrefs(user.id)]);
  return (
    <div className={n.page}>
      <div className={`${n.wrap} ${n.wrapSet}`}>
        <div className={n.setMenu}>
          <Menu filter="setari" counts={counts} totalUnread={totalUnread} totalAll={totalAll} />
        </div>
        <div className={s.wrapFull}>
          <Setari initial={prefs} email={user.email} />
        </div>
      </div>
    </div>
  );
}

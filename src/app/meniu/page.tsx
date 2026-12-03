import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { navInbox } from "@/lib/inbox";
import { TIc, TOption } from "@/components/phone/ui";

export const metadata: Metadata = { title: "Meniu", robots: { index: false, follow: true } };

/** Meniul de pe telefon: tot site-ul, în câteva rânduri mari. */
export default async function MenuPage() {
  const user = await getCurrentUser();
  const inbox = user ? await navInbox(user.company.id) : null;
  const unreadNotif = inbox?.notifications.filter((n) => n.unread).length ?? 0;
  const dot = (n: number) => (n > 0 ? <span className="t-dot">{n}</span> : undefined);
  return (
    <div className="t-pg mx-auto max-w-[620px]" data-fara-subsol>
      <h1 className="sr-only">Meniu</h1>
      <TOption href="/am-camion-liber" icon="truck" title="Am camion" text="Vezi marfa care caută camion" />
      <TOption href="/am-marfa" icon="box" title="Am marfă" text="Vezi camioanele libere" />
      <TOption href="/firme" icon="shield" title="Firme verificate" text="Vezi cu cine lucrezi" dark />
      <TOption href="/instrumente" icon="calc" title="Instrumente" text="Calculatoare și restricții" dark />
      <TOption href="/preturi" icon="help" title="Prețuri" text="Abonamente, în lei" dark />
      {user && inbox ? (
        <>
          <TOption href="/cont" icon="user" title="Contul meu" text={user.company.name} dark />
          <TOption href="/cont/zona" icon="pin" title="Zona și rutele mele" text="Ce oferte vezi întâi" dark />
          <TOption href="/cont/alerte" icon="bell" title="Notificări" dark end={dot(unreadNotif)} />
          <TOption href="/cont/mesaje" icon="chat" title="Mesaje" dark end={dot(inbox.unreadMessages)} />
          <form action="/cont/iesire" method="post" className="mt-4">
            <button type="submit" className="t-more">
              <TIc n="out" size={24} />
              Ieși din cont
            </button>
          </form>
        </>
      ) : (
        <TOption href="/cont/autentificare" icon="user" title="Contul meu" text="Intră sau fă cont" dark />
      )}
    </div>
  );
}

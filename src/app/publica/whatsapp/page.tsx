import { Band } from "@/components/Band";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { CereriShell, NeedAccountCard } from "@/components/cereri/pages";
import { DoarPC } from "@/components/DoarPC";
import { ComingSoon } from "@/components/ComingSoon";
import { LipesteWhatsApp } from "@/components/cereri/LipesteWhatsApp";
import { peTelefon } from "@/lib/telefon";

export const metadata: Metadata = { title: "Lipește din WhatsApp", robots: { index: false, follow: false } };

export default async function LipesteWhatsAppPage() {
  // pe telefon rămâne deocamdată pagina de dinainte (versiunea de telefon se reface separat)
  if (await peTelefon())
    return <ComingSoon title="Publicarea vine în pasul următor" text="Formularul în 3 pași pentru marfă și camioane (și lipirea din WhatsApp) este următorul lucru pe care îl construim." />;
  const user = await getCurrentUser();
  return (
    <DoarPC>
      <div className="t-pc">
        <CereriShell band={<Band img="paleti" crumbs={<>Acasă / Lipește din WhatsApp</>} title="Lipește din WhatsApp" sub="Mesajul copiat dintr-un grup sau dintr-o conversație devine o cerere: formularul se completează singur." />}>
          {user ? <LipesteWhatsApp /> : <NeedAccountCard next="/publica/whatsapp" what="lipești un mesaj din WhatsApp" />}
        </CereriShell>
      </div>
    </DoarPC>
  );
}

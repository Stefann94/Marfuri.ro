import { Band } from "@/components/Band";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { CereriShell, NeedAccountCard, formData } from "@/components/cereri/pages";
import { PublishPhone } from "@/components/phone/pages";
import { PublishTruckForm } from "@/components/cereri/PublishForms";
import { listSavedTrucks } from "@/lib/camioane-salvate";
import { prefillFrom, queryOf, type SP } from "@/components/cereri/prefill";
import { DoarPC } from "@/components/DoarPC";
import { asistentPermis } from "@/lib/asistent/acces";

export const metadata: Metadata = {
  title: "Anunță camionul liber",
  description: "Anunți camionul liber o singură dată, iar firmele cu marfă te văd și te pot accepta. Doar firme cu CUI.",
  alternates: { canonical: "/publica/camion" },
};

export default async function AnuntaCamionPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const prefill = await prefillFrom(sp, true);
  const qs = queryOf(sp);
  return (
    <>
    <PublishPhone kind="camion" />
    <DoarPC>
    <div className="t-pc">
    <CereriShell band={<Band img="camionLiber" crumbs={<>Acasă / Anunță camion liber</>} title="Anunță camionul liber" sub="Spune unde e și când e liber. Firmele cu marfă te sună." />}>
      {user ? (
        <PublishTruckForm
          key={qs}
          voce={asistentPermis(user.email)}
          who={{ company: user.company.name, verified: user.company.verified, name: user.name, phone: user.phone }}
          saved={await listSavedTrucks(user.company.id)}
          {...(await formData())}
          prefill={prefill}
        />
      ) : (
        <NeedAccountCard next={qs ? `/publica/camion?${qs}` : "/publica/camion"} what="anunți camionul liber" />
      )}
    </CereriShell>
    </div>
    </DoarPC>
    </>
  );
}

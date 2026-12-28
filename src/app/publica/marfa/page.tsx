import { Band } from "@/components/Band";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { CereriShell, NeedAccountCard, formData } from "@/components/cereri/pages";
import { PublishPhone } from "@/components/phone/pages";
import { PublishLoadForm } from "@/components/cereri/PublishForms";
import { prefillFrom, queryOf, type SP } from "@/components/cereri/prefill";
import { DoarPC } from "@/components/DoarPC";
import { asistentPermis } from "@/lib/asistent/acces";

export const metadata: Metadata = {
  title: "Caută camion pentru marfa ta",
  description: "Completezi cererea o singură dată, iar transportatorii cu camion liber o văd și o pot accepta. Doar firme cu CUI.",
  alternates: { canonical: "/publica/marfa" },
};

export default async function CautaCamionPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const prefill = await prefillFrom(sp);
  const qs = queryOf(sp);
  return (
    <>
    <PublishPhone kind="marfa" />
    <DoarPC>
    <div className="t-pc">
    <CereriShell band={<Band img="paleti" crumbs={<>Acasă / Caută camion</>} title="Caută camion pentru marfa ta" sub="Completezi cererea o singură dată. Transportatorii o văd la „Am camion liber” și o pot accepta; tu primești datele firmei care a acceptat." />}>
      {user ? (
        <PublishLoadForm
          // se reface când se schimbă adresa (de ex. după completarea cu vocea), ca să ia valorile noi
          key={qs}
          who={{ company: user.company.name, verified: user.company.verified, name: user.name, phone: user.phone }}
          {...(await formData())}
          prefill={prefill}
          voce={asistentPermis(user.email)}
        />
      ) : (
        <NeedAccountCard next={qs ? `/publica/marfa?${qs}` : "/publica/marfa"} what="publici cererea" />
      )}
    </CereriShell>
    </div>
    </DoarPC>
    </>
  );
}

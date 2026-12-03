import { Band } from "@/components/Band";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, safeNext } from "@/lib/auth";
import { CereriShell } from "@/components/cereri/pages";
import { RegisterForm } from "@/components/cereri/AuthForms";

export const metadata: Metadata = { title: "Creează cont de firmă", robots: { index: false, follow: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getCurrentUser()) redirect(next);
  return (
    <CereriShell
      band={<Band img="camion" crumbs={<>Acasă / Creează cont</>} title="Creează cont de firmă" sub="Scrie CUI-ul firmei: numele vine automat de la ANAF, iar firma apare în bursă cu „Verificată ANAF”." />}
    >
      <div className="mx-auto max-w-[620px] py-10">
        <div className="overflow-hidden rounded-2xl border-t-[3px] border-brand-600 bg-white shadow-[0_20px_44px_-28px_rgb(20_22_26/0.5)]">
          <div className="px-6 pt-6 pb-7 sm:px-8">
            <RegisterForm next={next} />
          </div>
        </div>
      </div>
    </CereriShell>
  );
}

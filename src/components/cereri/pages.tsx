import Link from "next/link";
import type { ReactNode } from "react";
import { todayISO } from "@/lib/format";
import { getRef } from "@/lib/ref";
import { Skew, Tail, btnCls } from "./ui";

/** Fundalul și lățimea paginilor de cereri (ca în machete). */
export function CereriShell({ children, band }: { children: ReactNode; band?: ReactNode }) {
  return (
    <div data-fundal-cald className="bg-[#D9E3EF]">
      {band}
      <div className="px-(--margine)">{children}</div>
    </div>
  );
}

/** Pentru cine nu are cont: ce trebuie să facă înainte să publice. */
export function NeedAccountCard({ next, what }: { next: string; what: string }) {
  return (
    <div className="mx-auto my-8 max-w-[640px] overflow-hidden border-t-[3px] border-brand-600 bg-white shadow-[0_20px_44px_-28px_rgb(20_22_26/0.5)]">
      <div className="px-6 pt-6 pb-2 sm:px-8">
        <h2 className="font-logo text-[22px] font-normal tracking-normal">Intră în cont ca să {what}</h2>
        <p className="mt-2 text-[15.5px] text-[#16202B]">
          Publicăm doar cereri ale firmelor cu CUI, ca transportatorii și expeditorii să știe cu cine lucrează. Contul se face într-un minut, iar numele firmei vine automat de la ANAF.
        </p>
      </div>
      <ul className="flex flex-col gap-2 px-6 py-3 text-[14.5px] font-semibold text-[#16202B] sm:px-8">
        {["Firma ta apare cu „Verificată ANAF”", "Vezi în cont cine îți acceptă cererile"].map((t) => (
          <li key={t} className="flex items-center gap-2.5">
            <span className="flex size-5 items-center justify-center bg-brand-600 text-white">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            </span>
            {t}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3.5 border-t border-[#BFCDDD] px-6 py-5 sm:px-8">
        <Link href={`/cont/inregistrare?next=${encodeURIComponent(next)}`} className={`${btnCls("lg")} has-tail`}>
          <Skew />
          Creează cont de firmă
          <Tail />
        </Link>
        <Link href={`/cont/autentificare?next=${encodeURIComponent(next)}`} className={`${btnCls("lg", "light")} has-tail`}>
          <Skew tone="light" />
          Am deja cont
          <Tail light />
        </Link>
      </div>
    </div>
  );
}

/** Datele mici trimise formularelor (țări, tipuri de camion), din baza de date. */
export async function formData() {
  const ref = await getRef();
  return {
    countries: ref.countries.map((c) => ({ code: c.code, name: c.name })),
    vehicles: ref.vehicles.map((v) => ({ slug: v.slug, short: v.short })),
    today: todayISO(),
  };
}

"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

/**
 * „Lipește din WhatsApp”: omul lipește mesajul, iar site-ul își dă seama singur dacă e o marfă sau un camion liber
 * și deschide formularul potrivit, completat (cu rezumatul și câmpurile marcate, ca la „Scrie rezumatul”).
 * Nu publică nimic: pe formular omul verifică și apasă singur „Publică”.
 */
type Rezultat = { tip: "marfa" | "camion"; query: string; rezumat: string[]; campuri: string[]; lipsa: string[] };

/** aceeași cheie ca fereastra de pe formular (VoceFormular), care arată rezumatul și marchează câmpurile */
const CHEIE = "voce_formular";

export function LipesteWhatsApp() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [lucreaza, setLucreaza] = useState(false);
  const [eroare, setEroare] = useState("");
  const camp = useRef<HTMLTextAreaElement>(null);

  const trimite = async () => {
    const t = text.trim();
    if (!t || lucreaza) return;
    setLucreaza(true);
    setEroare("");
    try {
      // 1) mesaj trimis din site: datele exacte din linkul cererii, fără AI
      let r = await fetch("/api/whatsapp", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: t }) });
      let j = (await r.json().catch(() => null)) as (Rezultat & { ai?: boolean; eroare?: string }) | null;
      // 2) orice alt mesaj: AI-ul își dă seama dacă e marfă sau camion și completează formularul potrivit
      if (r.ok && j?.ai) {
        r = await fetch("/api/asistent/formular", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: t, tip: "auto" }) });
        j = (await r.json().catch(() => null)) as (Rezultat & { eroare?: string }) | null;
      }
      if (!r.ok || !j || j.eroare || !j.tip) throw new Error(j?.eroare || "Formularul nu a putut fi completat acum. Se poate încerca din nou.");
      try {
        sessionStorage.setItem(CHEIE, JSON.stringify({ query: j.query, rezumat: j.rezumat, campuri: j.campuri, lipsa: j.lipsa, sursa: "text", cand: Date.now() }));
      } catch {}
      router.push(`/publica/${j.tip === "camion" ? "camion" : "marfa"}?${j.query}`);
    } catch (e) {
      setEroare(e instanceof Error ? e.message : "Formularul nu a putut fi completat acum.");
      setLucreaza(false);
    }
  };

  return (
    <div className="mx-auto my-8 max-w-[760px] border border-[#E4E4E7] bg-white shadow-[0_1px_2px_rgb(16_18_22/0.04)]">
      <div className="border-b border-[#E4E4E7] px-6 py-[18px]">
        <h2 className="font-[family-name:var(--font-titlu)] text-[22px] leading-tight font-bold text-ink">Lipește mesajul din WhatsApp</h2>
        <p className="mt-1 text-[14px] text-[#6B717A]">Marfă sau camion liber: tipul se recunoaște automat, iar formularul potrivit se deschide completat.</p>
      </div>
      <div className="px-6 py-5">
        <label htmlFor="mesaj-whatsapp" className="mb-1.5 block text-[11.5px] font-extrabold tracking-[0.06em] text-[#4A4F57] uppercase">
          Mesajul
        </label>
        <textarea
          id="mesaj-whatsapp"
          ref={camp}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              void trimite();
            }
          }}
          rows={8}
          maxLength={2000}
          autoFocus
          placeholder={"De exemplu:\n🚚 Camion liber Arad → Germania, de mâine, prelată 24 t, 1,10 €/km\nsau\nCaut camion 12 t paleți Cluj – München, încărcare poimâine, 1.800 €"}
          className="block w-full resize-none overflow-y-auto rounded-[4px] border-[1.5px] border-[#D4D4D8] bg-white px-3.5 py-3 text-[15px] leading-normal text-ink outline-none focus:border-graphite"
        />
        {eroare && (
          <p role="alert" className="mt-3 rounded-[4px] border border-[#F3C7C3] bg-[#FFF8F7] px-3.5 py-2.5 text-[14px] font-semibold text-[#A3170F]">
            {eroare}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="min-w-[240px] flex-1 text-[13px] text-[#6B717A]">
            <b className="font-bold text-[#A3170F]">AI-ul completează automat tot formularul din mesaj.</b> Câmpurile se verifică înainte de publicare.
          </p>
          <button
            type="button"
            onClick={() => void trimite()}
            disabled={!text.trim() || lucreaza}
            className="flex h-[46px] cursor-pointer items-center justify-center rounded-[4px] bg-brand-600 px-6 text-[15px] font-bold text-white transition-colors hover:bg-[#A8180F] disabled:cursor-default disabled:bg-[#E4E4E7] disabled:text-[#8A9099]"
          >
            {lucreaza ? "Se completează…" : "Completează formularul"}
          </button>
        </div>
      </div>
    </div>
  );
}

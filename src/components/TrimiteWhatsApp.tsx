"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * „Trimite pe WhatsApp” (varianta C: alb, cu contur gri ca butoanele site-ului, iconița verde).
 * Deschide o fereastră cu mesajul așa cum ajunge pe WhatsApp: „Copiază textul” sau „Deschide WhatsApp”
 * (WhatsApp se deschide cu textul completat, iar omul alege grupul).
 */
export function TrimiteWhatsApp({ text, mare, scurt }: { text: string; /** pe toată lățimea, ca butoanele din caseta cererii */ mare?: boolean; /** doar „Trimite” (în rândurile din panou și pe carduri) */ scurt?: boolean }) {
  const [deschis, setDeschis] = useState(false);
  const [copiat, setCopiat] = useState(false);

  useEffect(() => {
    if (!deschis) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setDeschis(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [deschis]);

  const copiaza = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiat(true);
    } catch {}
  };

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setCopiat(false);
          setDeschis(true);
        }}
        className={`relative z-[1] inline-flex shrink-0 cursor-pointer items-center justify-center gap-[7px] rounded-[4px] bg-white font-bold whitespace-nowrap text-ink shadow-[inset_0_0_0_1.5px_#C9C9CE] transition hover:bg-[#FFF8F7] hover:shadow-[inset_0_0_0_1.5px_var(--color-brand-600)] ${
          mare ? "mt-2.5 h-[46px] w-full text-[15px]" : "h-[30px] px-[11px] text-[13px]"
        }`}
      >
        {ICON}
        {scurt ? "Trimite" : "Trimite pe WhatsApp"}
      </button>
      {deschis &&
        createPortal(
          <div className="fixed inset-0 z-[2147483000] flex items-center justify-center bg-[rgb(20_22_26/0.45)] p-4" onClick={(e) => e.target === e.currentTarget && setDeschis(false)}>
            <div role="dialog" aria-modal="true" aria-label="Trimite pe WhatsApp" className="w-[420px] max-w-full rounded-lg bg-white p-5 text-ink shadow-[0_20px_50px_-10px_rgb(0_0_0/0.4)]">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-[family-name:var(--font-titlu)] text-[18px] leading-tight font-bold">Așa ajunge pe WhatsApp</h3>
                <button type="button" onClick={() => setDeschis(false)} aria-label="Închide" className="-mt-1 -mr-1 grid size-8 cursor-pointer place-items-center rounded-[4px] text-[#6B717A] hover:bg-[#F4F4F5]">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>
              <p className="mt-1 mb-3 text-[13px] text-[#6B717A]">Grupul sau persoana se aleg în WhatsApp. Cine lipește mesajul pe site primește formularul completat.</p>
              <div className="mb-3.5 rounded-lg bg-[#E7FBE0] px-3 py-2.5 text-[14px] leading-[1.45] whitespace-pre-wrap shadow-[inset_0_0_0_1px_#C9EEBC]">{bold(text)}</div>
              <div className="flex gap-2">
                <button type="button" onClick={copiaza} className="h-10 flex-1 cursor-pointer rounded-[4px] bg-white text-[14px] font-bold shadow-[inset_0_0_0_1.5px_#C9C9CE] hover:shadow-[inset_0_0_0_1.5px_#2A2E35]">
                  {copiat ? "Copiat ✓" : "Copiază textul"}
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(text)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setDeschis(false)}
                  className="flex h-10 flex-1 items-center justify-center rounded-[4px] bg-[#1DA851] text-[14px] font-bold text-white hover:bg-[#178F44]"
                >
                  Deschide WhatsApp
                </a>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

/** *text* devine îngroșat, ca în WhatsApp. */
function bold(t: string) {
  return t.split(/(\*[^*\n]+\*)/g).map((p, i) => (p.startsWith("*") && p.endsWith("*") && p.length > 2 ? <b key={i}>{p.slice(1, -1)}</b> : p));
}

const ICON = (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden className="shrink-0 text-[#1DA851]">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z" />
  </svg>
);

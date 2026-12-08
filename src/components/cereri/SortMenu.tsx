"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

/** „Ordine: …” de deasupra listei. Merge și fără JavaScript (<details>);
    cu JavaScript se închide la clic în afara ei, la Esc și după ce alegi. */
export function SortMenu({ current, items }: { current: string; items: { href: string; label: string; on: boolean }[] }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = () => ref.current?.removeAttribute("open");
    const onDown = (e: PointerEvent) => {
      if (ref.current?.open && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && ref.current?.open) {
        close();
        ref.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <details ref={ref} className="group relative">
      <summary className="flex h-[38px] cursor-pointer list-none items-center gap-1.5 rounded-[8px] border border-[#D4D4D8] bg-white px-3 text-sm font-semibold select-none hover:border-[#A1A1AA] [&::-webkit-details-marker]:hidden">
        <span className="font-medium text-[#6B717A]">Ordine:</span> {current}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="transition-transform group-open:rotate-180">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <div className="absolute right-0 z-20 mt-1.5 min-w-full overflow-hidden rounded-[8px] border border-[#E4E4E7] bg-white py-1 shadow-[0_14px_30px_-16px_rgb(16_18_22/0.45)]">
        {items.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            onClick={() => ref.current?.removeAttribute("open")}
            className={`block px-3.5 py-2 text-sm whitespace-nowrap hover:bg-[#F4F4F5] ${s.on ? "font-bold text-ink" : "font-medium text-[#3A404A]"}`}
          >
            {s.label}
          </Link>
        ))}
      </div>
    </details>
  );
}

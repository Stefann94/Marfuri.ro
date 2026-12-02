"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { TIc } from "./ui";

/** Foaia care urcă de jos, cu butonul „Închide” la vedere. */
export function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);
  if (!open) return null;
  return (
    <dialog ref={ref} className="t-sheet t-tel" aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && e.clientY < ref.current.getBoundingClientRect().top && onClose()}>
      <div className="t-sheet-h">
        <h2 className="t-h2">{title}</h2>
        <button type="button" className="t-x" onClick={onClose}>
          <TIc n="x" size={24} w={2.6} />
          Închide
        </button>
      </div>
      {children}
    </dialog>
  );
}

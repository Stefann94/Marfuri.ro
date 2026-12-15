"use client";

import { useEffect, useRef, useState } from "react";
import { VehicleIcon } from "@/components/VehicleIcon";
import { MAX, type Photos } from "./useUpload";
import { WinFoot, WinHead } from "./Win";
import s from "./PozeFereastra.module.css";

const hasFiles = (e: DragEvent) => !!e.dataTransfer && [...e.dataTransfer.types].includes("Files");

/**
 * Fereastra „Adaugă poze” de pe PC: tragi pozele în ea, le alegi din calculator sau le lipești (Ctrl+V).
 * Se deschide și singură când tragi o poză peste pagină, ca browserul să nu plece la fișier.
 */
export function PozeFereastra({ photos, kind, open, setOpen }: { photos: Photos; kind: "camion" | "marfa"; open: boolean; setOpen: (o: boolean) => void }) {
  const { list, busy, add, remove, retry } = photos;
  const ref = useRef<HTMLDialogElement>(null);
  const [over, setOver] = useState(false);
  const [say, setSay] = useState("");
  const left = MAX - list.length;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const take = (files: FileList | null) => {
    const all = [...(files ?? [])];
    if (!all.length) return;
    const ok = all.filter((f) => f.type.startsWith("image/")).length;
    setSay(
      !ok
        ? "Aici merg doar poze (JPG, PNG sau WebP)."
        : left <= 0
          ? `Ai deja ${MAX} poze. Scoate una ca să pui alta.`
          : ok > left
            ? `Încap ${MAX} poze. Am luat ${left === 1 ? "doar prima" : `primele ${left}`}.`
            : ok < all.length
              ? "Am luat doar pozele. Celelalte fișiere nu merg aici."
              : "",
    );
    add(files);
  };

  // ascultătorii stau pe fereastra browserului o singură dată și citesc mereu starea de acum
  const live = useRef({ take, open, setOpen });
  useEffect(() => {
    live.current = { take, open, setOpen };
  });
  useEffect(() => {
    let byDrag = false; // deschisă de poza trasă: dacă omul se răzgândește, se închide la loc
    const pc = matchMedia("(min-width: 768px)");
    const enter = (e: DragEvent) => {
      if (!pc.matches || !hasFiles(e)) return;
      e.preventDefault();
      setOver(true);
      if (!live.current.open) {
        byDrag = true;
        live.current.setOpen(true);
      }
    };
    const move = (e: DragEvent) => {
      if (pc.matches && hasFiles(e)) e.preventDefault();
    };
    const leave = (e: DragEvent) => {
      if (e.relatedTarget || !hasFiles(e)) return;
      setOver(false);
      if (byDrag) live.current.setOpen(false);
      byDrag = false;
    };
    const drop = (e: DragEvent) => {
      if (!pc.matches || !hasFiles(e)) return;
      e.preventDefault();
      byDrag = false;
      setOver(false);
      live.current.take(e.dataTransfer!.files);
    };
    const paste = (e: ClipboardEvent) => {
      if (!live.current.open || !e.clipboardData?.files.length) return;
      e.preventDefault();
      live.current.take(e.clipboardData.files);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragover", move);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    window.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragover", move);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
      window.removeEventListener("paste", paste);
    };
  }, []);

  const close = () => {
    setOpen(false);
    setSay("");
  };
  const full = left <= 0;
  const up = list.filter((p) => !p.id && !p.error).length;
  return (
    <dialog ref={ref} onClose={close} onClick={(e) => e.target === ref.current && close()} aria-label={kind === "camion" ? "Poze cu camionul" : "Poze cu marfa"} className={s.win}>
      <WinHead title={kind === "camion" ? "Poze cu camionul" : "Poze cu marfa"} onClose={close} />
      <div className={s.body}>
        <label className={`${s.zone} ${over && !full ? s.over : ""} ${full ? s.full : ""}`}>
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={full}
            className="sr-only"
            onChange={(e) => {
              take(e.target.files);
              e.target.value = "";
            }}
          />
          <svg aria-hidden className={s.edge}>
            <rect width="100%" height="100%" />
          </svg>
          <span aria-hidden className={s.stack}>
            <span />
            <span />
            <span>
              {kind === "camion" ? (
                <VehicleIcon slug="prelata" width={66} height={41} strokeWidth={1.3} />
              ) : (
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8" />
                </svg>
              )}
            </span>
          </span>
          <span className={s.title}>{full ? "Ai pus toate pozele" : over ? "Dă-i drumul aici" : "Trage pozele aici"}</span>
          <span className={s.or}>{full ? `Scoate una dintre cele ${MAX} ca să pui alta.` : "sau lipește-le cu Ctrl+V"}</span>
          {!full && <span className={s.pick}>Alege din calculator</span>}
        </label>
        {say && (
          <p role="alert" className={s.say}>
            {say}
          </p>
        )}
        <div className={s.slots}>
          {list.map((p, i) => (
            <div key={p.key} className={`${s.slot} ${s.shot}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- poză locală (blob:), nu trece prin optimizare */}
              <img src={p.url} alt={`Poza ${i + 1}`} />
              {p.error ? (
                <button type="button" onClick={() => retry(p)} title={p.error} className={s.bad}>
                  Încearcă din nou
                </button>
              ) : !p.id ? (
                <span role="status" aria-label="Se încarcă" className={s.wait} />
              ) : (
                i === 0 && <span className={s.main}>Principală</span>
              )}
              <button type="button" onClick={() => remove(p)} aria-label={`Scoate poza ${i + 1}`} className={s.x}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
          ))}
          {Array.from({ length: Math.max(0, left) }, (_, i) => (
            <span key={i} aria-hidden className={`${s.slot} ${s.none}`}>
              {list.length + i + 1}
            </span>
          ))}
        </div>
      </div>
      <WinFoot onDone={close}>{busy ? (up === 1 ? "Se încarcă o poză…" : `Se încarcă ${up} poze…`) : list.length ? `${list.length} din ${MAX} poze` : `Până la ${MAX} poze`}</WinFoot>
    </dialog>
  );
}

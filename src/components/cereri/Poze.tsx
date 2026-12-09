"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const MAX = 6;

const CAM = "M4 8h3l2-3h6l2 3h3v11H4zM12 9.5a3.5 3.5 0 1 0 .01 0";

export function CameraIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
      <path d={CAM} />
    </svg>
  );
}

/** „4 poze” sub tipul camionului, în listă. */
export function PhotoCount({ n, className = "mt-1" }: { n: number; className?: string }) {
  if (!n) return null;
  return (
    <span className={`${className} inline-flex h-[22px] items-center gap-[5px] bg-[#F1F1F3] px-[7px] text-[12px] font-extrabold text-graphite`}>
      <CameraIcon />
      {n} {n === 1 ? "poză" : "poze"}
    </span>
  );
}

/** Miniaturile din fereastra „Accepți acest camion?”: primele 3 și „+N”; click = poza mărită. */
export function PhotoStrip({ photos, label }: { photos: string[]; label: string }) {
  const [at, setAt] = useState<number | null>(null);
  if (!photos.length) return null;
  const more = photos.length - 3;
  const tile = "relative h-[57px] w-[76px] shrink-0 overflow-hidden";
  return (
    <>
      <div className="mt-3 flex gap-1.5">
        {photos.slice(0, 3).map((p, i) => (
          <button key={p + i} type="button" onClick={() => setAt(i)} aria-label={`Vezi poza ${i + 1} din ${photos.length}`} className={`${tile} cursor-zoom-in shadow-[0_0_0_1px_rgb(0_0_0/0.06)] transition hover:brightness-110`}>
            <Image src={p} alt="" fill sizes="76px" className="object-cover" />
          </button>
        ))}
        {more > 0 && (
          <button type="button" onClick={() => setAt(3)} aria-label={`Încă ${more} ${more === 1 ? "poză" : "poze"}`} className={`${tile} grid place-items-center bg-[#EEEEF0] text-[14px] font-extrabold text-graphite transition-colors hover:bg-[#E4E4E7]`}>
            +{more}
          </button>
        )}
      </div>
      {at !== null && <Lightbox photos={photos} at={at} setAt={setAt} label={label} />}
    </>
  );
}

/** Poza mărită, peste tot ecranul: săgeți (și tastele ← →), toate pozele jos, Esc închide. */
function Lightbox({ photos, at, setAt, label }: { photos: string[]; at: number; setAt: (i: number | null) => void; label: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const n = photos.length;
  const go = (d: number) => setAt((at + d + n) % n);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const nav = "grid size-12 shrink-0 place-items-center bg-white/10 text-white transition-colors hover:bg-white/20";
  return (
    <dialog
      ref={ref}
      // „close” urcă prin React până la fereastra de dedesubt și ar închide-o și pe ea
      onClose={(e) => {
        e.stopPropagation();
        setAt(null);
      }}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
      aria-label={`Pozele camionului, ${label}`}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-[rgb(10_11_13/0.94)] p-0 text-white backdrop:bg-transparent"
    >
      <div className="flex h-full flex-col px-3 pt-3 pb-4 sm:px-6">
        <div className="flex items-center gap-4 text-[14.5px]">
          <span className="mr-auto min-w-0 truncate text-[#C9CDD2]">{label}</span>
          <span className="font-bold tabular-nums">
            {at + 1} / {n}
          </span>
          <button type="button" onClick={() => setAt(null)} aria-label="Închide" className="grid size-10 place-items-center transition-colors hover:bg-white/10">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center gap-3 py-3 sm:gap-5">
          {n > 1 && (
            <button type="button" onClick={() => go(-1)} aria-label="Poza dinainte" className={nav}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m15 5-7 7 7 7" />
              </svg>
            </button>
          )}
          <div className="relative h-full min-w-0 flex-1">
            <Image key={photos[at]} src={photos[at]} alt={`Poza ${at + 1} din ${n}`} fill sizes="(max-width: 768px) 100vw, 80vw" className="object-contain" />
          </div>
          {n > 1 && (
            <button type="button" onClick={() => go(1)} aria-label="Poza următoare" className={nav}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m9 5 7 7-7 7" />
              </svg>
            </button>
          )}
        </div>
        {n > 1 && (
          <div className="flex justify-center gap-1.5 overflow-x-auto">
            {photos.map((p, i) => (
              <button
                key={p + i}
                type="button"
                onClick={() => setAt(i)}
                aria-label={`Poza ${i + 1}`}
                aria-current={i === at}
                className={`relative h-[54px] w-[72px] shrink-0 overflow-hidden transition-opacity ${i === at ? "shadow-[0_0_0_2px_#fff]" : "opacity-55 hover:opacity-90"}`}
              >
                <Image src={p} alt="" fill sizes="72px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </dialog>
  );
}

/** „Poze cu camionul” din /publica/camion. DOAR INTERFAȚA: pozele se văd aici, dar nu se trimit încă la server. */
export function PhotoPicker({ onCount }: { onCount?: (n: number) => void }) {
  const [list, setList] = useState<{ url: string; key: string }[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const update = (next: { url: string; key: string }[]) => {
    setList(next);
    onCount?.(next.length);
  };
  const add = (files: FileList | null) => {
    if (!files) return;
    const fresh = [...files]
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, MAX - list.length)
      .map((f) => ({ url: URL.createObjectURL(f), key: `${f.name}-${f.size}-${f.lastModified}` }));
    update([...list, ...fresh]);
    if (input.current) input.current.value = "";
  };
  const remove = (i: number) => {
    URL.revokeObjectURL(list[i].url);
    update(list.filter((_, j) => j !== i));
  };
  const tile = "relative h-[99px] w-[132px] shrink-0";
  return (
    <div className="flex flex-wrap items-start gap-2 md:pt-0.5">
      {list.map((p, i) => (
        <span key={p.key} className={`${tile} overflow-hidden`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- poză locală (blob:), nu trece prin optimizare */}
          <img src={p.url} alt={`Poza ${i + 1}`} className="size-full object-cover" />
          {i === 0 && <span className="absolute bottom-0 left-0 bg-[rgb(16_18_22/0.78)] px-1.5 py-0.5 text-[11px] font-extrabold text-white">Poza principală</span>}
          <button type="button" onClick={() => remove(i)} aria-label={`Scoate poza ${i + 1}`} className="absolute top-1 right-1 grid size-6 place-items-center bg-[rgb(16_18_22/0.72)] text-white transition-colors hover:bg-brand-600">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </span>
      ))}
      {list.length < MAX && (
        <label className={`${tile} flex cursor-pointer flex-col items-center justify-center gap-0.5 border-[1.5px] border-dashed border-[#B4B4BB] bg-white px-2 text-center text-graphite transition-colors hover:border-graphite has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-brand-500`}>
          <input ref={input} type="file" accept="image/*" multiple onChange={(e) => add(e.target.files)} className="sr-only" />
          <CameraIcon size={20} />
          <b className="mt-1 text-[13.5px] font-extrabold">{list.length ? "Mai adaugă" : "Adaugă poze"}</b>
          <small className="text-[11.5px] leading-[1.2] font-semibold text-[#6B717A]">din telefon sau calculator</small>
        </label>
      )}
      {list.length === 0 && (
        <p className="ml-2 self-center text-[13px] leading-[1.5] font-medium text-[#6B717A]">
          Opțional. Până la {MAX} poze, rămân la camionul din cont.
          <br />O poză din lateral și una cu remorca deschisă ajută cel mai mult.
        </p>
      )}
    </div>
  );
}

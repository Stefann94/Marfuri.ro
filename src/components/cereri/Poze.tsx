"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { PozeFereastra } from "./PozeFereastra";
import { MAX, type Photos } from "./useUpload";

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

/** Pozele de pe pagina unui anunț. PC: prima umple caseta, celelalte stau mici peste ea; telefon: se trag cu degetul. Click = poza mărită. */
export function PhotoGallery({ photos, label, phone }: { photos: string[]; label: string; phone?: boolean }) {
  const [at, setAt] = useState<number | null>(null);
  const n = photos.length;
  if (!n) return null;
  const box = at !== null && <Lightbox photos={photos} at={at} setAt={setAt} label={label} />;
  if (phone)
    return (
      <>
        <div className="t-poze" role="group" aria-label={`Poze, ${label}`}>
          {photos.map((p, i) => (
            <button key={p + i} type="button" onClick={() => setAt(i)} aria-label={`Mărește poza ${i + 1} din ${n}`}>
              <Image src={p} alt="" fill sizes="90vw" className="object-cover" loading={i ? "lazy" : "eager"} />
              {n > 1 && (
                <span>
                  {i + 1} / {n}
                </span>
              )}
            </button>
          ))}
        </div>
        {box}
      </>
    );
  // prima poză umple caseta părintelui (relative); celelalte, mici, peste ea
  const small = photos.slice(1, 4);
  return (
    <>
      <button type="button" onClick={() => setAt(0)} aria-label={`Mărește poza 1 din ${n}`} className="group absolute inset-0 cursor-zoom-in overflow-hidden focus-visible:-outline-offset-4">
        <Image src={photos[0]} alt="" fill loading="eager" sizes="(max-width: 1099px) 40vw, 400px" className="object-cover transition duration-200 group-hover:brightness-110" />
      </button>
      {n > 1 && (
        <div className="absolute bottom-2.5 left-2.5 flex gap-1.5">
          {small.map((p, i) => (
            <button
              key={p + i}
              type="button"
              onClick={() => setAt(i + 1)}
              aria-label={i === 2 && n > 4 ? `Vezi toate cele ${n} poze` : `Mărește poza ${i + 2} din ${n}`}
              className="relative h-[56px] w-[76px] cursor-zoom-in overflow-hidden shadow-[0_0_0_2px_#fff] transition hover:brightness-110"
            >
              <Image src={p} alt="" fill sizes="76px" className="object-cover" />
              {i === 2 && n > 4 && <span className="absolute inset-0 grid place-items-center bg-[rgb(16_18_22/0.6)] text-[17px] font-extrabold text-white">+{n - 4}</span>}
            </button>
          ))}
        </div>
      )}
      {box}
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
      aria-label={`Poze, ${label}`}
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

/** „Poze cu camionul” / „Poze cu marfa” din formularele de publicare. Pozele se urcă pe loc; formularul trimite doar id-urile lor. */
export function PhotoPicker({ photos, kind }: { photos: Photos; kind: "camion" | "marfa" }) {
  const { list, ids, busy, failed, remove, retry } = photos;
  const [open, setOpen] = useState(false);
  const block = useRef<HTMLInputElement>(null);
  // cât se urcă o poză sau una nu s-a salvat, formularul nu pleacă (mesajul îl arată browserul)
  const wait = busy ? "Așteaptă să se încarce pozele." : failed ? "O poză nu s-a încărcat. Încearcă din nou sau scoate-o." : "";
  useEffect(() => block.current?.setCustomValidity(wait), [wait]);
  const tile = "relative h-[99px] w-[132px] shrink-0";
  const veil = "absolute inset-0 grid place-items-center bg-[rgb(16_18_22/0.62)] px-2 text-center text-[12px] leading-[1.3] font-bold text-white";
  return (
    <div className="relative flex flex-wrap items-start gap-2 md:pt-0.5">
      {ids.map((id) => (
        <input key={id} type="hidden" name="poze" value={id} />
      ))}
      <input ref={block} type="text" tabIndex={-1} aria-hidden className="pointer-events-none absolute bottom-0 left-0 h-px w-[132px] opacity-0" />
      {list.map((p, i) => (
        <span key={p.key} className={`${tile} overflow-hidden bg-[#EEEEF0]`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- poză locală (blob:), nu trece prin optimizare */}
          <img src={p.url} alt={`Poza ${i + 1}`} className="size-full object-cover" />
          {p.error ? (
            <button type="button" onClick={() => retry(p)} className={veil}>
              <span>
                {p.error}.<u className="block">Încearcă din nou</u>
              </span>
            </button>
          ) : !p.id ? (
            <span className={veil}>Se încarcă…</span>
          ) : (
            i === 0 && <span className="absolute bottom-0 left-0 bg-[rgb(16_18_22/0.78)] px-1.5 py-0.5 text-[11px] font-extrabold text-white">Poza principală</span>
          )}
          <button type="button" onClick={() => remove(p)} aria-label={`Scoate poza ${i + 1}`} className="absolute top-1 right-1 grid size-6 place-items-center bg-[rgb(16_18_22/0.72)] text-white transition-colors hover:bg-brand-600">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </span>
      ))}
      {list.length < MAX && (
        <button type="button" onClick={() => setOpen(true)} className={`${tile} flex flex-col items-center justify-center gap-0.5 border-[1.5px] border-dashed border-[#B4B4BB] bg-white px-2 text-center text-graphite transition-colors hover:border-brand-600 hover:text-brand-600`}>
          <CameraIcon size={20} />
          <b className="mt-1 text-[13.5px] font-extrabold">{list.length ? "Mai adaugă" : "Adaugă poze"}</b>
          <small className="text-[11.5px] leading-[1.2] font-semibold text-[#6B717A]">trage-le sau alege-le</small>
        </button>
      )}
      {list.length === 0 && (
        <p className="ml-2 self-center text-[13px] leading-[1.5] font-medium text-[#6B717A]">
          Opțional. Până la {MAX} poze{kind === "camion" && ", rămân la camionul din cont"}.
          <br />
          {kind === "camion" ? "O poză din lateral și una cu remorca deschisă ajută cel mai mult." : "O poză cu toată marfa și una de aproape ajută cel mai mult."}
        </p>
      )}
      <PozeFereastra photos={photos} kind={kind} open={open} setOpen={setOpen} />
    </div>
  );
}

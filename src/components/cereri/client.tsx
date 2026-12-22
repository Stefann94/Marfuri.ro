"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { acceptLoad, acceptTruck, type AcceptState } from "@/lib/cereri-actions";
import { WinHead, WinRow } from "./Win";
import { Check, Field, Ico, ICONS, Skew, Tail, btnCls, inputBox, inputCls } from "./ui";
import { logoProba } from "@/components/home/LogouriProba";

export type CountryOpt = { code: string; name: string };

export function SubmitButton({ children, size = "lg", full = true }: { children: ReactNode; size?: "sm" | "md" | "lg"; full?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${btnCls(size)} ${full ? "w-full" : ""}`}>
      <Skew />
      {pending ? "Se trimite…" : children}
    </button>
  );
}

export function ErrorBox({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-start gap-2.5 border border-[#F3C4C0] bg-[#FDF2F1] px-4 py-3 text-[14.5px] font-semibold text-[#9F1A12]">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden className="mt-0.5 shrink-0">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7.5v5.5M12 16.5h.01" />
      </svg>
      {children}
    </p>
  );
}

/* ------------------------------------------------------------ fereastra de confirmare */

function Modal({ open, onClose, title, bare, children }: { open: boolean; onClose: () => void; title: string; bare?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={title}
      className="m-auto w-[calc(100%-32px)] max-w-[520px] overflow-hidden border-0 border-t-[3px] border-brand-600 bg-white p-0 text-left text-ink shadow-[0_0_0_1px_rgb(16_18_22/0.08),0_40px_80px_-30px_rgb(0_0_0/0.6)] backdrop:bg-[rgb(20_22_26/0.55)]"
    >
      {/* bare: titlul e în fereastră (sub bifă), antetul păstrează doar „×” */}
      <WinHead title={bare ? "" : title} onClose={onClose} />
      <div className="pt-1">{children}</div>
    </dialog>
  );
}

function Summary({ children }: { children: ReactNode }) {
  return <div className=" border border-[#BFCDDD] bg-[#EDF2F8] px-4 py-3.5 text-[14.5px] font-semibold">{children}</div>;
}

/** Logoul firmei (deocamdată cel de probă), 64 px, ieșit peste colțul din dreapta-sus al cartonașului; fără logo, inițialele pe grafit. */
function FirmLogo({ name }: { name: string }) {
  const logo = logoProba(name);
  const box =
    "absolute -top-[22px] right-[18px] flex size-16 items-center justify-center overflow-hidden shadow-[0_0_0_4px_#fff,0_0_0_5px_#BFCDDD,0_14px_24px_-16px_rgb(16_18_22/0.55)]";
  if (logo) {
    return (
      <span className={`${box} bg-white [&_svg]:size-full`} aria-hidden>
        {logo}
      </span>
    );
  }
  const ini = name
    .split(/\s+/)
    .filter((w) => /^[\p{L}\d]/u.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span className={`${box} bg-gradient-to-b from-[#3A3F47] to-[#0A2038] text-[19px] font-extrabold text-white`} aria-hidden>
      {ini}
    </span>
  );
}

export type Route = { from: string; to: string };

/** După acceptare: bifa roșie mare, titlul și ruta; dedesubt cartonașul firmei (logo, „Verificată ANAF”, apel). */
function Done({ state, onClose, what, title, route, note = "Firma a fost anunțată în contul ei. Găsești datele oricând în „Contul meu”." }: { state: AcceptState; onClose: () => void; what: string; title: string; route?: Route; note?: ReactNode }) {
  const c = state.contact;
  return (
    <div className="flex flex-col px-6 pb-6">
      <div className="flex flex-col items-center text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-gradient-to-b from-[#DC2A21] to-[#B8190F] text-white shadow-[0_0_0_8px_#FDECEB,0_12px_22px_-10px_rgb(184_25_15/0.6)]">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        </span>
        <h3 className="mt-5 font-[family-name:var(--font-titlu)] text-[24px] leading-[1.15] font-bold text-ink">{title}</h3>
        <p className="sr-only">Ai acceptat {what}.</p>
        {route && (
          <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[16px] font-bold text-ink">
            <span>{route.from}</span>
            <span aria-hidden className="relative h-[1.5px] w-[26px] bg-[#C4C4CA] after:absolute after:-top-[3px] after:-right-px after:size-[7px] after:rounded-full after:bg-brand-600" />
            <span className="sr-only">spre</span>
            <span>{route.to}</span>
          </p>
        )}
      </div>
      {c && (
        <div className="relative mt-[30px] bg-gradient-to-b from-white to-[#EDF2F8] px-[18px] pt-[18px] pb-4 shadow-[0_0_0_1px_#BFCDDD]">
          <FirmLogo name={c.company} />
          <span className="block text-[12px] font-extrabold tracking-[0.06em] text-[#6B717A] uppercase">Sună acum</span>
          <span className="mt-1 block pr-[84px] font-[family-name:var(--font-titlu)] text-[22px] leading-[1.2] font-bold text-ink">{c.company}</span>
          <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            {c.verified ? (
              <span className="inline-flex h-6 items-center gap-[5px] bg-[#E8F5EC] px-[9px] text-[12.5px] font-extrabold whitespace-nowrap text-[#157F3B]">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
                Verificată ANAF
              </span>
            ) : (
              <span className="inline-flex h-6 items-center bg-[#F1F1F3] px-[9px] text-[12.5px] font-extrabold whitespace-nowrap text-[#6B717A]">Neverificată încă</span>
            )}
            {c.name && <span className="text-[13.5px] font-semibold text-[#6B717A]">{c.name}</span>}
          </span>
          {c.phone && (
            <a
              href={`tel:${c.phone.replace(/\s/g, "")}`}
              className="group relative isolate mt-4 flex min-h-[52px] items-center justify-center gap-2.5 px-4 py-2 text-center text-[17px] font-extrabold text-white sm:text-[18px]"
            >
              <span
                aria-hidden
                className="btn-bg absolute inset-0 -z-10 rounded-[4px] bg-brand-600 transition-colors group-hover:bg-[#A8180F]"
              />
              <Ico d={ICONS.phone} size={20} />
              <span>
                Sună acum<span className="max-[420px]:hidden"> ·</span> <span className="whitespace-nowrap max-[420px]:block">{c.phone}</span>
              </span>
            </a>
          )}
        </div>
      )}
      {typeof note === "string" ? <p className="mt-3.5 text-[13.5px] font-medium text-[#6B717A]">{note}</p> : note}
      <div className="mt-3.5 flex justify-end gap-3">
        <Link href="/cont" className={`${btnCls("md", "light")} has-tail`}>
          <Skew tone="light" />
          Contul meu
          <Tail light />
        </Link>
        <button type="button" onClick={onClose} className={btnCls("md")}>
          <Skew />
          Gata
        </button>
      </div>
    </div>
  );
}

/** Ce urmează după cererea de rezervare (camionul nu e al tău până nu confirmă transportatorul). */
function NextSteps() {
  const steps = [
    "Transportatorul primește cererea ta pe e-mail și în contul lui.",
    "Te poate suna ca să stabiliți detaliile.",
    "Când confirmă, vezi asta în „Contul meu” și primești un e-mail.",
  ];
  return (
    <div className="mt-[18px]">
      <span className="block text-[12px] font-extrabold tracking-[0.06em] text-[#6B717A] uppercase">Ce urmează</span>
      <ol className="mt-2 flex flex-col gap-1.5">
        {steps.map((t, i) => (
          <li key={i} className="flex items-baseline gap-2.5 text-[14px] leading-[1.45] font-medium text-[#16202B]">
            <span className="flex size-5 shrink-0 translate-y-[3px] items-center justify-center rounded-full bg-[#F1F1F3] text-[11.5px] font-extrabold text-ink">{i + 1}</span>
            <span>{t}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function NeedAccount({ next, onClose }: { next: string; onClose: () => void }) {
  return (
    <div className="flex flex-col gap-4 px-6 pt-2 pb-6">
      <p className="text-[15px] text-[#16202B]">Ca să accepți ai nevoie de un cont de firmă (cu CUI). Durează un minut, iar numele firmei vine automat de la ANAF.</p>
      {/* toate pe un rând: „Nu acum” în stânga, intrarea și contul nou în dreapta */}
      <div className="flex items-center gap-2.5">
        <button type="button" onClick={onClose} className={`${btnCls("sm", "light")} mr-auto`}>
          <Skew tone="light" />
          Nu acum
        </button>
        <Link href={`/cont/autentificare?next=${encodeURIComponent(next)}`} className={`${btnCls("sm", "dark")} has-tail`}>
          <Skew tone="dark" />
          Intră în cont
          <Tail />
        </Link>
        <Link href={`/cont/inregistrare?next=${encodeURIComponent(next)}`} className={`${btnCls("sm")} has-tail`}>
          <Skew />
          Creează cont
          <Tail />
        </Link>
      </div>
    </div>
  );
}

/** Închide fereastra; pe pagina anunțului, după acceptare, caseta se reîncarcă și arată telefonul firmei. */
function useClose(setOpen: (o: boolean) => void, refresh: boolean) {
  const router = useRouter();
  return () => {
    setOpen(false);
    if (refresh) router.refresh();
  };
}

/** „Acceptă cursa” (lista Am camion liber). */
export function AcceptLoad({ id, summary, route, hasPrice, loggedIn, next, wide }: { wide?: boolean; id: number; summary: ReactNode; route?: Route; hasPrice: boolean; loggedIn: boolean; next: string }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(acceptLoad.bind(null, id), {} as AcceptState);
  const close = useClose(setOpen, !!wide && !!state.ok);
  if (state.ok && !open) return <AcceptedPill />;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={wide ? `${btnCls("lg")} w-full` : btnCls("sm")}>
        <Skew />
        Acceptă cursa
      </button>
      {open && <Modal open={open} onClose={close} title={state.ok ? "Ai acceptat cursa!" : "Accepți această cursă?"} bare={!!state.ok}>
        {!loggedIn || state.login ? (
          <NeedAccount next={next} onClose={close} />
        ) : state.ok ? (
          <Done state={state} what="cursa" title="Ai acceptat cursa!" route={route} note="Firma a primit datele tale. Sună-i ca să stabiliți detaliile." onClose={close} />
        ) : (
          <form action={action} className="flex flex-col gap-3.5 px-6 pt-2 pb-6">
            <Summary>{summary}</Summary>
            <Field label="Cu ce camion faci cursa" htmlFor={`cam-${id}`}>
              <div className={inputBox}>
                <input id={`cam-${id}`} name="camion" required placeholder="ex. Prelată 24 t - CJ 12 ABC" className={inputCls} />
              </div>
            </Field>
            {!hasPrice && (
              <Field label="Prețul tău pentru cursă" optional htmlFor={`pr-${id}`}>
                <div className={inputBox}>
                  <input id={`pr-${id}`} name="pret" inputMode="numeric" placeholder="ex. 850" className={inputCls} />
                  <span className="text-sm font-bold text-[#6B717A]">€</span>
                </div>
              </Field>
            )}
            <Check name="disponibil" label="Camionul e disponibil la data încărcării" defaultChecked />
            {hasPrice && <Check name="accept_pret" label="Accept prețul afișat" defaultChecked />}
            <p className="text-[13.5px] leading-[1.45] font-medium text-[#6B717A]">
              Firma care a publicat cererea primește numele firmei tale, telefonul și camionul. Cererea trece în „acceptată” și dispare din listă pentru ceilalți.
            </p>
            <ErrorBox>{state.error}</ErrorBox>
            <div className="flex justify-end gap-3.5 pt-1">
              <button type="button" onClick={() => setOpen(false)} className={btnCls("md", "light")}>
                <Skew tone="light" />
                Anulează
              </button>
              <SubmitButton size="md" full={false}>
                Confirmă acceptarea
              </SubmitButton>
            </div>
          </form>
        )}
      </Modal>}
    </>
  );
}

/** „Acceptă camionul” (lista Am marfă de transportat). */
export function AcceptTruck({
  id,
  summary,
  route,
  loggedIn,
  next,
  myLoads,
  wide,
}: {
  /** butonul mare, pe toată lățimea casetei (pagina anunțului) */
  wide?: boolean;
  id: number;
  summary: ReactNode;
  route?: Route;
  loggedIn: boolean;
  next: string;
  myLoads: { id: number; label: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(myLoads[0] ? String(myLoads[0].id) : "nou");
  const [state, action] = useActionState(acceptTruck.bind(null, id), {} as AcceptState);
  const close = useClose(setOpen, !!wide && !!state.ok);
  if (state.ok && !open) return <AcceptedPill label="Cerere trimisă" />;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={wide ? `${btnCls("lg")} w-full` : btnCls("sm")}>
        <Skew />
        Acceptă camionul
      </button>
      {open && <Modal open={open} onClose={close} title={state.ok ? "Cererea de rezervare a fost trimisă" : "Accepți acest camion?"} bare={!!state.ok}>
        {!loggedIn || state.login ? (
          <NeedAccount next={next} onClose={close} />
        ) : state.ok ? (
          <Done state={state} what="camionul" title="Cererea de rezervare a fost trimisă" route={route} note={<NextSteps />} onClose={close} />
        ) : (
          <form action={action} className="flex flex-col gap-3.5 px-6 pt-2 pb-6">
            <Summary>{summary}</Summary>
            <input type="hidden" name="marfa_id" value={choice} />
            {myLoads.length > 0 && (
              <Field label="Pentru ce marfă">
                <div role="listbox" aria-label="Pentru ce marfă" className="pp-scroll max-h-[190px] overflow-y-auto border-[1.5px] border-[#D4D4D8] py-1">
                  {[...myLoads.map((l) => ({ v: String(l.id), t: l.label })), { v: "nou", t: "+ Adaugă o marfă nouă" }].map((o) => (
                    <WinRow key={o.v} on={choice === o.v} onPick={() => setChoice(o.v)}>
                      {o.t}
                    </WinRow>
                  ))}
                </div>
              </Field>
            )}
            {choice === "nou" && (
              <Field label="Marfa ta" htmlFor={`md-${id}`}>
                <textarea
                  id={`md-${id}`}
                  name="marfa"
                  required
                  rows={3}
                  placeholder="ex. Cluj-Napoca → Stuttgart, 28 nov., 12 t paleți"
                  className="w-full resize-y border-[1.5px] border-[#D4D4D8] px-3.5 py-3 text-[15px] outline-none focus:border-graphite"
                />
              </Field>
            )}
            <Field label="Preț propus" optional htmlFor={`pp-${id}`}>
              <div className={inputBox}>
                <input id={`pp-${id}`} name="pret" inputMode="numeric" placeholder="ex. 1.250" className={inputCls} />
                <span className="text-sm font-bold text-[#6B717A]">€</span>
              </div>
            </Field>
            <p className="text-[13.5px] leading-[1.45] font-medium text-[#6B717A]">
              Transportatorul primește cererea ta: numele firmei, telefonul și detaliile mărfii. Camionul e rezervat pentru tine abia după ce confirmă el.
            </p>
            <ErrorBox>{state.error}</ErrorBox>
            <div className="flex justify-end gap-3.5 pt-1">
              <button type="button" onClick={() => setOpen(false)} className={btnCls("md", "light")}>
                <Skew tone="light" />
                Anulează
              </button>
              <SubmitButton size="md" full={false}>
                Trimite cererea
              </SubmitButton>
            </div>
          </form>
        )}
      </Modal>}
    </>
  );
}

function AcceptedPill({ label = "Acceptată de tine" }: { label?: string }) {
  return (
    <span className="inline-flex h-[30px] items-center gap-1.5 bg-[#E6F4EA] px-3 text-[13px] font-bold text-[#157F3B]">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
      {label}
    </span>
  );
}

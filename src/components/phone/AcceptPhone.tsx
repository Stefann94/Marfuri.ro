"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { acceptLoad, acceptTruck, type AcceptState } from "@/lib/cereri-actions";
import { Sheet } from "./Sheet";
import { TIc } from "./ui";

function Confirm() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="t-b mt-5" disabled={pending}>
      <TIc n="check" size={28} w={2.8} />
      {pending ? "Se trimite…" : "Confirmă"}
    </button>
  );
}

/** Bara de jos a unei oferte: prețul, „Accept…”, apoi foaia cu cele câteva câmpuri și butonul de sunat. */
export function AcceptPhone({
  kind,
  id,
  price,
  guest,
  myLoads = [],
}: {
  kind: "marfa" | "camion";
  id: number;
  price?: string | null;
  guest: boolean;
  /** cererile mele deschise (cine e logat și acceptă un camion alege una) */
  myLoads?: { id: number; label: string }[];
}) {
  const load = kind === "marfa";
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(myLoads[0] ? String(myLoads[0].id) : "nou");
  const [state, action] = useActionState((load ? acceptLoad : acceptTruck).bind(null, id), {} as AcceptState);
  const label = load ? "Accept cursa" : "Accept camionul";
  const c = state.contact;

  if (state.ok)
    return (
      <>
        <div className="t-bar">
          <p className="t-ok mb-2.5">
            <TIc n="check" size={24} w={3} />
            Ai acceptat
          </p>
          {c?.phone ? (
            <a className="t-b t-b-g" href={`tel:${c.phone.replace(/\s/g, "")}`}>
              <TIc n="phone" />
              Sună: {c.phone}
            </a>
          ) : (
            <Link className="t-b t-b-w" href="/">
              Înapoi la început
            </Link>
          )}
        </div>
        <Sheet open={open} title="" onClose={() => setOpen(false)}>
          <div className="t-done !pt-0">
            <div className="t-done-c">
              <TIc n="check" size={56} w={3} />
            </div>
            <h2 className="t-h1">Ai acceptat!</h2>
            <p>
              {c?.phone ? "Sună acum și stabiliți cursa." : "Firma a fost anunțată în contul ei."}
              {c && (
                <b className="mt-2 block">
                  {c.company}
                  {c.name ? `, ${c.name}` : ""}
                </b>
              )}
            </p>
            {c?.phone && (
              <a className="t-b t-b-g" href={`tel:${c.phone.replace(/\s/g, "")}`}>
                <TIc n="phone" />
                Sună: {c.phone}
              </a>
            )}
            <Link className="t-b t-b-w" href="/">
              Înapoi la început
            </Link>
          </div>
        </Sheet>
      </>
    );

  return (
    <>
      <div className="t-bar">
        {price && (
          <p className="t-bar-p">
            {price} <small>preț oferit</small>
          </p>
        )}
        <button type="button" className="t-b" onClick={() => setOpen(true)}>
          <TIc n="check" size={28} w={2.8} />
          {label}
        </button>
      </div>
      <Sheet open={open} title={label} onClose={() => setOpen(false)}>
        <form action={action}>
          {guest && (
            <>
              <label className="t-f">
                Numele tău
                <input className="t-in" name="contact_nume" required placeholder="ex. Ion Popescu" autoComplete="name" />
              </label>
              <label className="t-f">
                Telefonul tău
                <input className="t-in" name="contact_tel" type="tel" inputMode="tel" required placeholder="07XX XXX XXX" autoComplete="tel" />
              </label>
            </>
          )}
          {load ? (
            <label className="t-f">
              Ce camion ai
              <input className="t-in" name="camion" required maxLength={160} placeholder="ex. Prelată 24 tone" />
            </label>
          ) : (
            <>
              {myLoads.length > 0 && (
                <label className="t-f">
                  Pentru ce marfă
                  <select className="t-in" name="marfa_id" value={choice} onChange={(e) => setChoice(e.target.value)}>
                    {myLoads.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.label}
                      </option>
                    ))}
                    <option value="nou">Altă marfă</option>
                  </select>
                </label>
              )}
              {choice === "nou" && (
                <label className="t-f">
                  Ce marfă ai
                  <input className="t-in" name="marfa" required maxLength={300} placeholder="ex. 10 paleți, 5 tone" />
                </label>
              )}
            </>
          )}
          {load && !price && (
            <label className="t-f">
              Prețul tău <small className="font-medium">(dacă vrei)</small>
              <input className="t-in" name="pret" inputMode="numeric" placeholder="ex. 850 €" />
            </label>
          )}
          {load && (
            <>
              <input type="hidden" name="disponibil" value="1" />
              <p className="mt-3.5">Confirmând, spui că ai camionul liber în ziua aceea.</p>
            </>
          )}
          {state.error && (
            <p role="alert" className="t-err">
              {state.error}
            </p>
          )}
          <Confirm />
        </form>
      </Sheet>
    </>
  );
}

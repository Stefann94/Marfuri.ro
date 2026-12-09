"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { publishLoad, publishTruck, type PublishState } from "@/lib/cereri-actions";
import { ErrorBox, SubmitButton, type CountryOpt } from "./client";
import { DateField } from "./DateField";
import { SelectField, TimeField, TruckField, WeightField } from "./PickFields";
import { PlaceField } from "./PlaceField";
import { PhotoCount, PhotoPicker } from "./Poze";
import { winPanel } from "./Win";
import type { Place } from "@/components/home/PlacePicker";
import { VehicleIcon } from "@/components/VehicleIcon";
import { ROAD, haversineKm } from "@/lib/geo";
import { fmtInt } from "@/lib/format";
import type { SavedTruck } from "@/lib/camioane-salvate";
import { Check, Chip, Field, FormSection, Ico, ICONS, inputBox, inputCls, ReqCard, RouteLine, MetaItem, Shield } from "./ui";

type Who = { company: string; verified: boolean; name: string; phone: string };
type Common = { who: Who; countries: CountryOpt[]; today: string; vehicles: { slug: string; short: string }[] };

const dShort = new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "short", timeZone: "UTC" });
const fmtD = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? dShort.format(new Date(`${iso}T00:00:00Z`)) : "—");

function Input({ name, label, optional, unit, icon, ...rest }: { name: string; label: string; optional?: boolean; unit?: string; icon?: keyof typeof ICONS } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field label={label} optional={optional} htmlFor={`f-${name}`}>
      <div className={inputBox}>
        {icon && <Ico d={ICONS[icon]} size={18} className="text-[#6B717A]" />}
        <input id={`f-${name}`} name={name} className={inputCls} {...rest} />
        {unit && <span className="text-sm font-bold text-[#6B717A]">{unit}</span>}
      </div>
    </Field>
  );
}

function Side({ who, preview, button, note, after }: { who: Who; preview: ReactNode; button: ReactNode; note: string; after?: string[] }) {
  return (
    <aside className="flex flex-col gap-4 lg:sticky lg:top-[165px] xl:top-[112px]">
      <div>
        <div className="mb-2 ml-0.5 text-[11.5px] font-extrabold tracking-[0.07em] text-[#6B717A] uppercase">Publici ca</div>
        <div className="flex items-center gap-3 border border-[#E4E4E7] bg-white px-4 py-3.5">
          <span className="flex size-[42px] shrink-0 items-center justify-center bg-graphite font-logo text-base text-white">
            {who.company.slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0">
            <b className="block truncate text-[15px] font-bold">{who.company}</b>
            {who.verified ? (
              <span className="inline-flex h-[22px] items-center gap-1 bg-[#E6F4EA] px-2 text-xs font-bold text-[#157F3B]">
                <Shield />
                Verificată ANAF
              </span>
            ) : (
              <span className="text-xs font-semibold text-[#6B717A]">Neverificată încă la ANAF</span>
            )}
          </span>
        </div>
      </div>
      <div>
        <div className="mb-2 ml-0.5 text-[11.5px] font-extrabold tracking-[0.07em] text-[#6B717A] uppercase">Așa apare în listă</div>
        {preview}
      </div>
      {button}
      <p className="mx-1.5 text-center text-[13px] leading-[1.45] font-medium text-[#6B717A]">{note}</p>
      {after && (
        <div className=" border border-[#E4E4E7] bg-white px-[18px] py-4">
          <div className="mb-2.5 text-[11.5px] font-extrabold tracking-[0.07em] text-[#6B717A] uppercase">După ce publici</div>
          <ol className="flex flex-col gap-2.5">
            {after.map((t, i) => (
              <li key={i} className="flex gap-2.5 text-sm leading-[1.4] font-medium text-[#3A404A]">
                <span className="flex size-[22px] shrink-0 items-center justify-center border border-[#E4E4E7] bg-[#FAFAFA] font-logo text-xs text-graphite">{i + 1}</span>
                {t}
              </li>
            ))}
          </ol>
        </div>
      )}
    </aside>
  );
}

/** Citește formularul la fiecare modificare, pentru previzualizare. */
function useLive(initial: Record<string, string>) {
  const ref = useRef<HTMLFormElement>(null);
  const [v, setV] = useState(initial);
  const read = () => {
    if (!ref.current) return;
    const fd = new FormData(ref.current);
    const o: Record<string, string> = {};
    for (const [k, val] of fd.entries()) o[k] = o[k] ? `${o[k]},${val}` : String(val);
    setV(o);
  };
  return { ref, v, read };
}

/* ------------------------------------------------------------ Caută camion */

export function PublishLoadForm({ who, countries, today, vehicles }: Common) {
  const [state, action] = useActionState(publishLoad, {} as PublishState);
  const { ref, v, read } = useLive({ din_oras: "", spre_oras: "", data: today, tone: "", vehicul: "prelata", pret_mod: "pret", pret: "" });
  const short = (slug: string) => vehicles.find((x) => x.slug === slug)?.short ?? slug;
  const veh = (v.vehicul ?? "").split(",").filter(Boolean).map(short).join(", ") || "—";
  const askOffers = v.pret_mod === "oferte";

  return (
    <form ref={ref} action={action} onChange={read} onInput={read} className="grid grid-cols-1 items-start gap-7 pt-[26px] pb-[70px] lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className=" border border-[#E4E4E7] bg-white">
        <FormSection n={1} title="Traseu" hint="De unde se încarcă marfa și unde trebuie să ajungă.">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <PlaceField label="De unde" cityName="din_oras" countryName="din_tara" countries={countries} required placeholder="Orașul de încărcare" />
            <PlaceField label="Până unde" cityName="spre_oras" countryName="spre_tara" countries={countries} required placeholder="Orașul de descărcare" />
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input name="adresa_inc" label="Adresa de încărcare" optional icon="pin" placeholder="Strada, nr., zona industrială" />
            <Input name="adresa_desc" label="Adresa de descărcare" optional icon="pin" placeholder="Strada, nr." />
          </div>
        </FormSection>

        <FormSection n={2} title="Când" hint="Data la care marfa e gata de încărcare.">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <DateField name="data" label="Data încărcării" today={today} defaultValue={today} required />
            <TimeField name="ora" label="Interval orar" optional />
            <DateField name="descarcare" label="Descărcare până la" optional today={today} placeholder="Alege ziua" clearLabel="Nu contează" />
          </div>
          <div className="mt-3.5 flex flex-wrap gap-x-[22px] gap-y-3">
            <Check name="flexibil" label="Data e flexibilă (± 1 zi)" defaultChecked />
          </div>
        </FormSection>

        <FormSection n={3} title="Marfa" hint="Cu cât e mai clar, cu atât primești mai repede un camion potrivit.">
          <div className="grid grid-cols-2 items-end gap-3 md:grid-cols-[2fr_1fr_1fr_1fr]">
            <div className="col-span-2 md:col-span-1">
              <Input name="marfa" label="Ce transporți" required placeholder="ex. Paleți cu piese auto" icon="box" />
            </div>
            <WeightField name="tone" label="Greutate" required />
            <Input name="lungime" label="Lungime ocupată" optional inputMode="decimal" placeholder="6,8" unit="m" />
            <Input name="paleti" label="Paleți" optional inputMode="numeric" placeholder="14" unit="buc." />
          </div>
          <div className="mt-3.5 flex flex-wrap gap-x-[22px] gap-y-3">
            <Check name="stivuibil" label="Marfa se poate stivui" />
            <Check name="adr" label="Marfă periculoasă (ADR)" />
            <Check name="temp" label="Temperatură controlată" />
          </div>
        </FormSection>

        <FormSection n={4} title="Camionul de care ai nevoie" hint="Poți alege mai multe tipuri.">
          <div className="max-w-[420px]">
            <TruckField label="Tipul camionului" name="vehicul" vehicles={vehicles} multi defaultValue={["prelata"]} />
          </div>
          <div className="mt-3.5 text-[11.5px] font-extrabold tracking-[0.06em] text-[#4A4F57] uppercase">Încărcare</div>
          <div className="mt-1.5 flex flex-wrap gap-2">
            <Chip name="incarcare" value="prin spate" label="Prin spate" defaultChecked />
            <Chip name="incarcare" value="lateral" label="Lateral" />
            <Chip name="incarcare" value="de sus" label="De sus" />
          </div>
        </FormSection>

        <FormSection n={5} title="Preț" hint="Un preț clar aduce acceptări mai rapide.">
          <div className="inline-flex border border-[#E4E4E7] bg-[#FAFAFA] p-1">
            {[
              ["pret", "Ofer un preț"],
              ["oferte", "Aștept oferte"],
            ].map(([val, label]) => (
              <label key={val} className="cursor-pointer">
                <input type="radio" name="pret_mod" value={val} defaultChecked={val === "pret"} className="peer sr-only" />
                <span className="flex h-[38px] items-center px-4 text-sm font-bold text-[#6B717A] peer-checked:bg-white peer-checked:text-ink peer-checked:shadow-[0_1px_3px_rgb(0_0_0/0.12)] peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500">
                  {label}
                </span>
              </label>
            ))}
          </div>
          {!askOffers && (
            <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Input name="pret" label="Preț" icon="euro" inputMode="numeric" placeholder="1.250" unit="€" />
              <SelectField name="plata" label="Plata la" icon="card" defaultValue="30 de zile" options={["La descărcare", "15 zile", "30 de zile", "45 de zile", "60 de zile"].map((x) => ({ value: x, label: x }))} />
              <SelectField name="factura" label="Factură" icon="doc" options={["Cu TVA", "Fără TVA"].map((x) => ({ value: x, label: x }))} />
            </div>
          )}
        </FormSection>

        <FormSection n={6} title="Detalii și contact">
          <Field label="Alte detalii" optional htmlFor="f-detalii">
            <textarea
              id="f-detalii"
              name="detalii"
              rows={3}
              placeholder="Rampă de încărcare, documente, cerințe speciale…"
              className="min-h-24 w-full resize-y border-[1.5px] border-[#D4D4D8] px-3.5 py-3 text-[15px] leading-normal outline-none focus:border-graphite"
            />
          </Field>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input name="contact_nume" label="Persoana de contact" icon="user" defaultValue={who.name} />
            <Input name="contact_tel" label="Telefon" icon="phone" defaultValue={who.phone} inputMode="tel" />
          </div>
        </FormSection>
      </div>

      <Side
        who={who}
        preview={
          <ReqCard
            compact
            route={<RouteLine from={v.din_oras || "De unde"} fromCc={v.din_tara ?? "RO"} to={v.spre_oras || "Până unde"} toCc={v.spre_tara ?? "DE"} />}
            meta={
              <>
                <MetaItem icon="cal">Încărcare {fmtD(v.data ?? "")}</MetaItem>
                <MetaItem icon="box">{v.tone ? `${v.tone} t` : "— t"}</MetaItem>
                <MetaItem icon="truck">Camion: {veh}</MetaItem>
              </>
            }
            company={who.company}
            verified={who.verified}
            when="chiar acum"
            right={askOffers || !v.pret ? <div className="text-[14.5px] font-bold text-[#6B717A]">Așteaptă oferte</div> : <div className="font-logo text-[22px]">{v.pret} €</div>}
          />
        }
        button={
          <div className="flex flex-col gap-3">
            <ErrorBox>{state.error}</ErrorBox>
            <SubmitButton>
              <Ico d="m5 12.5 4.5 4.5L19 7.5" size={19} />
              Publică cererea
            </SubmitButton>
          </div>
        }
        note="Apare imediat la „Am camion liber”. O poți închide oricând din contul tău."
        after={[
          "Transportatorii cu camion potrivit o văd în listă.",
          "Unul dintre ei o acceptă: cererea trece în „acceptată” și dispare din listă.",
          "Vezi în contul tău firma care a acceptat, cu telefonul și camionul.",
        ]}
      />
    </form>
  );
}

/* ------------------------------------------------------------ Anunță camionul liber */

/** Tipurile arătate ca plăcuțe; restul sunt la „Alt tip”. */
const COMMON_TRUCKS = ["prelata", "mega", "frigorific", "box", "platforma", "duba"];

const lab = "text-[11.5px] font-extrabold tracking-[0.07em] text-[#3A404A] uppercase";
const Star = () => <span className="text-brand-600"> *</span>;

/** Un rând al foii: întrebarea în stânga, răspunsul în dreapta. */
function Row({ label, sub, req, children }: { label: string; sub: string; req?: boolean; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-2 border-b border-[#EFEFF1] px-4 py-3.5 last:border-b-0 sm:px-6 md:grid-cols-[180px_minmax(0,1fr)] md:gap-5">
      <div className="md:pt-2.5">
        <b className="block text-[14.5px] font-bold text-ink">
          {label}
          {req && <Star />}
        </b>
        <small className="text-[12.5px] font-semibold text-[#6B717A]">{sub}</small>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Group({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 px-4 pt-4 pb-1 text-[11.5px] font-extrabold tracking-[0.08em] text-[#6B717A] uppercase after:h-px after:flex-1 after:bg-[#E4E4E7] sm:px-6">
      {title}
    </div>
  );
}

/** Câmp simplu, fără etichetă deasupra (o are rândul), cu iconiță și unitate. */
function Box({ icon, unit, className = "", ...rest }: { icon?: keyof typeof ICONS; unit?: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`${inputBox} ${className}`}>
      {icon && <Ico d={ICONS[icon]} size={18} className="text-[#6B717A]" />}
      <input className={inputCls} {...rest} />
      {unit && <span className="text-sm font-bold whitespace-nowrap text-[#6B717A]">{unit}</span>}
    </label>
  );
}

const tileCls = (on: boolean) =>
  `relative flex min-w-0 flex-col items-center justify-start gap-1 border-[1.5px] px-1 pt-2.5 pb-2 text-center transition-colors ${
    on ? "border-brand-600 bg-[#FFF8F7] shadow-[inset_0_0_0_1px_#C8201A]" : "border-[#D4D4D8] bg-white hover:border-[#A1A1AA]"
  }`;
const TileCheck = () => (
  <span className="absolute top-1.5 right-1.5 flex size-[14px] items-center justify-center rounded-full bg-brand-600 text-white">
    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  </span>
);

/** Tipul camionului: plăcuțe pentru cele des folosite, „Alt tip” deschide restul. */
function TruckTiles({ name, vehicles, value: sel, onChange: setSel }: { name: string; vehicles: { slug: string; short: string }[]; value: string; onChange: (slug: string) => void }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const common = COMMON_TRUCKS.map((s) => vehicles.find((v) => v.slug === s)).filter((v) => !!v);
  const rest = vehicles.filter((v) => !COMMON_TRUCKS.includes(v.slug));
  const other = rest.find((v) => v.slug === sel);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrap} className="relative grid grid-cols-4 gap-[7px] sm:grid-cols-7">
      <input type="hidden" name={name} value={sel} />
      {common.map((v) => (
        <button key={v.slug} type="button" aria-pressed={sel === v.slug} onClick={() => setSel(v.slug)} className={tileCls(sel === v.slug)}>
          <VehicleIcon slug={v.slug} width={30} height={19} strokeWidth={1.5} className={sel === v.slug ? "text-brand-600" : "text-[#6B717A]"} />
          <b className="max-w-full text-[12.5px] leading-tight font-bold text-ink">{v.short}</b>
          {sel === v.slug && <TileCheck />}
        </button>
      ))}
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(!open)}
        className={`${tileCls(!!other)} justify-center ${other ? "" : "border-dashed"}`}
      >
        {other ? (
          <>
            <VehicleIcon slug={other.slug} width={30} height={19} strokeWidth={1.5} className="text-brand-600" />
            <b className="max-w-full text-[12.5px] leading-tight font-bold text-ink">{other.short}</b>
            <TileCheck />
          </>
        ) : (
          <>
            <b className="text-[13px] font-bold text-[#3A404A]">Alt tip ▾</b>
            <small className="text-[11px] font-semibold text-[#6B717A]">încă {rest.length}</small>
          </>
        )}
      </button>
      {open && (
        <div role="dialog" aria-label="Alt tip de camion" className={`absolute top-full right-0 z-20 mt-2 w-[min(100%,380px)] animate-[dd-drop_.16s_ease-out] ${winPanel}`}>
          <div className="grid grid-cols-2 gap-2 p-3">
            {rest.map((v) => (
              <button
                key={v.slug}
                type="button"
                aria-pressed={sel === v.slug}
                onClick={() => {
                  setSel(v.slug);
                  setOpen(false);
                }}
                className={`flex items-center gap-2.5 border-[1.5px] px-2.5 py-2 text-left text-[14px] font-bold transition-colors ${
                  sel === v.slug ? "border-brand-600 bg-[#FBECEB]" : "border-[#D4D4D8] bg-white hover:border-ink"
                }`}
              >
                <VehicleIcon slug={v.slug} width={30} height={19} strokeWidth={1.5} className="shrink-0 text-[#6B717A]" />
                {v.short}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Datele camionului din formular (cele care se pot păstra în cont). */
type Spec = { vehicul: string; capacitate: string; lungime: string; volum: string; nr: string; echipament: string[] };
const EQUIPMENT = [
  ["lift / oblon", "Lift / oblon"],
  ["ADR", "ADR"],
  ["prelată culisantă", "Prelată culisantă"],
  ["șofer cu experiență internațională", "Șofer cu experiență internațională"],
];
const numTxt = (n: number | null) => (n == null ? "" : String(n).replace(".", ","));
const specOf = (t: SavedTruck): Spec => ({
  vehicul: t.vehicle,
  capacitate: numTxt(t.capacityT),
  lungime: numTxt(t.ldm),
  volum: numTxt(t.volumeM3),
  nr: t.plate ?? "",
  echipament: t.equipment,
});
const emptySpec = (vehicul: string): Spec => ({ vehicul, capacitate: "", lungime: "", volum: "", nr: "", echipament: [] });

/** Camioanele păstrate în cont: un clic și formularul se completează. */
function SavedPicker({ saved, pick, short, onPick, onNew }: { saved: SavedTruck[]; pick: number | null; short: (slug: string) => string; onPick: (t: SavedTruck) => void; onNew: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 px-4 pt-3 pb-1.5 sm:px-6">
      <span className="mr-1 text-[13px] font-bold text-[#3A404A]">Camioanele tale</span>
      {saved.map((t) => {
        const on = pick === t.id;
        const info = [short(t.vehicle), t.capacityT != null ? `${numTxt(t.capacityT)} t` : null, t.plate].filter(Boolean).join(" · ");
        return (
          <button
            key={t.id}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(t)}
            className={`grid grid-cols-[auto_auto] items-center gap-x-[9px] border-[1.5px] py-[7px] pr-3 pl-2.5 text-left transition-colors ${
              on ? "border-brand-600 bg-[#FFF8F7] shadow-[inset_0_0_0_1px_#C8201A]" : "border-[#D4D4D8] bg-white hover:border-[#A1A1AA]"
            }`}
          >
            <VehicleIcon slug={t.vehicle} width={26} height={18} strokeWidth={1.5} className={`row-span-2 ${on ? "text-brand-600" : "text-[#6B717A]"}`} />
            <b className="text-[13.5px] leading-tight font-bold text-ink">{t.name}</b>
            <small className="text-[11.5px] leading-tight font-semibold text-[#6B717A]">{info}</small>
          </button>
        );
      })}
      <button
        type="button"
        aria-pressed={pick === null}
        onClick={onNew}
        className={`flex h-[46px] items-center border-[1.5px] border-dashed px-3 text-[13.5px] font-bold transition-colors ${
          pick === null ? "border-graphite text-ink" : "border-[#D4D4D8] text-[#3A404A] hover:border-[#A1A1AA]"
        }`}
      >
        + Camion nou
      </button>
    </div>
  );
}

export function PublishTruckForm({ who, countries, today, vehicles, saved = [] }: Common & { saved?: SavedTruck[] }) {
  const [state, action] = useActionState(publishTruck, {} as PublishState);
  // primul camion din cont (cel folosit ultima dată) e ales din start
  const [pick, setPick] = useState<number | null>(saved[0]?.id ?? null);
  const [spec, setSpec] = useState<Spec>(saved[0] ? specOf(saved[0]) : emptySpec("prelata"));
  const [keep, setKeep] = useState(true);
  const [nume, setNume] = useState(saved[0]?.name ?? "");
  const { ref, v, read } = useLive({ din_oras: "", liber_de: today, dest_mod: "tara", spre_tara: "RO", vehicul: spec.vehicul, capacitate: spec.capacitate });
  const anywhere = v.dest_mod === "oriunde";
  const short = (slug: string) => vehicles.find((x) => x.slug === slug)?.short ?? slug;
  const set = (k: keyof Spec) => (e: React.ChangeEvent<HTMLInputElement>) => setSpec({ ...spec, [k]: e.target.value });
  const choose = (t: SavedTruck) => {
    setPick(t.id);
    setSpec(specOf(t));
    setNume(t.name);
  };
  const fresh = (vehicul: string) => {
    setPick(null);
    setSpec(emptySpec(vehicul));
    setNume("");
  };
  // tip ales: dacă firma are deja un camion de tipul ăsta, îl completăm cu datele lui
  const pickType = (slug: string) => {
    if (slug === spec.vehicul) return;
    const t = saved.find((x) => x.vehicle === slug);
    if (t) choose(t);
    else if (pick !== null) fresh(slug);
    else setSpec({ ...spec, vehicul: slug });
  };
  const [nPoze, setNPoze] = useState(0);
  const suggested = `${short(spec.vehicul)} ${spec.nr || `${spec.capacitate || "—"} t`}`;
  // previzualizarea citește formularul la „input”
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.dispatchEvent(new Event("input", { bubbles: true }));
  }, [spec, ref]);
  const [from, setFrom] = useState<Place>({ text: "" });
  const [to, setTo] = useState<Place>({ text: "" });
  // distanța aproximativă, doar între două orașe alese din listă
  const km =
    !anywhere && from.lat != null && from.lng != null && to.lat != null && to.lng != null && !to.whole
      ? Math.round((haversineKm(from.lat, from.lng, to.lat, to.lng) * ROAD) / 10) * 10
      : null;

  return (
    <form ref={ref} action={action} onChange={read} onInput={read} className="grid grid-cols-1 items-start gap-6 pt-[26px] pb-[70px] lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="border border-[#E4E4E7] bg-white shadow-[0_1px_2px_rgb(16_18_22/0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#E4E4E7] px-4 py-[18px] sm:px-6">
          <h2 className="font-[family-name:var(--font-titlu)] text-[22px] leading-tight font-bold text-ink">Camionul tău liber</h2>
          <span className="text-[13px] font-semibold text-[#6B717A]">
            <span className="text-brand-600">*</span> obligatoriu, restul opțional
          </span>
        </div>

        {/* traseul, mare, și data */}
        <div className="border-b border-[#E4E4E7] bg-gradient-to-b from-white to-[#FAFAFA] px-4 py-5 sm:px-6">
          <div className="grid items-center gap-4 md:grid-cols-[minmax(0,1fr)_150px_minmax(0,1fr)]">
            <div className="min-w-0">
              <div className={`mb-1.5 ${lab}`}>
                Pleacă din
                <Star />
              </div>
              <PlaceField big bare label="Pleacă din" cityName="din_oras" countryName="din_tara" countries={countries} required placeholder="Unde e camionul" onPlace={setFrom} />
              <div className="mt-2 flex min-h-[30px] items-center gap-1.5 text-[13px] font-semibold text-[#6B717A]">
                <label htmlFor="f-distanta">rază</label>
                <input
                  id="f-distanta"
                  name="distanta"
                  inputMode="numeric"
                  placeholder="100"
                  aria-label="Cât poate merge până la încărcare, în km (opțional)"
                  className="w-[46px] border-b-[1.5px] border-dashed border-[#A1A1AA] bg-transparent text-center font-bold text-ink outline-none placeholder:font-semibold placeholder:text-[#8A9099] focus:border-solid focus:border-graphite"
                />
                <span>km</span>
              </div>
            </div>

            <div className="hidden flex-col items-center gap-2.5 pb-[30px] md:flex" aria-hidden>
              {km != null ? (
                <span className="border border-[#E4E4E7] bg-white px-2.5 py-0.5 text-[12.5px] font-extrabold whitespace-nowrap text-[#3A404A]">≈ {fmtInt(km)} km</span>
              ) : (
                <span className="h-6" />
              )}
              <span className="relative block h-[1.5px] w-full bg-[#D4D4D8]">
                <span className="absolute -top-[3px] left-0 size-[7px] rounded-full bg-[#A1A1AA]" />
                <span className="absolute -top-[3px] right-0 size-[7px] rounded-full bg-brand-600" />
              </span>
            </div>

            <div className="min-w-0 md:text-right">
              <div className={`mb-1.5 ${lab}`}>
                Merge spre
                <Star />
              </div>
              {anywhere ? (
                <div className="flex h-14 items-center border-[1.5px] border-dashed border-[#D4D4D8] bg-white px-3.5 font-[family-name:var(--font-titlu)] text-[24px] font-bold text-ink md:justify-end">
                  Oriunde
                </div>
              ) : (
                <PlaceField
                  big
                  flip
                  bare
                  label="Merge spre"
                  cityName="spre_oras"
                  countryName="spre_tara"
                  countries={countries}
                  allowWhole
                  defaultPlace={{ text: countries.find((c) => c.code === "RO")?.name ?? "România", country: "RO", whole: true }}
                  placeholder="Țara sau orașul"
                  onPlace={setTo}
                />
              )}
              <div className="mt-2 flex min-h-[30px] items-center md:justify-end">
                <div className="inline-flex border border-[#E4E4E7] bg-[#FAFAFA] p-[3px]">
                  {[
                    ["tara", "Țară / oraș"],
                    ["oriunde", "Oriunde"],
                  ].map(([val, label]) => (
                    <label key={val} className="cursor-pointer">
                      <input type="radio" name="dest_mod" value={val} defaultChecked={val === "tara"} className="peer sr-only" />
                      <span className="flex h-[26px] items-center px-2.5 text-[12.5px] font-bold text-[#6B717A] peer-checked:bg-white peer-checked:text-ink peer-checked:shadow-[0_1px_3px_rgb(0_0_0/0.12)] peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500">
                        {label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5 border-t border-dashed border-[#E1E1E4] pt-4 sm:grid-cols-[70px_minmax(0,1fr)_auto_minmax(0,1fr)]">
            <span className={`col-span-3 sm:col-span-1 ${lab}`}>
              E liber
              <Star />
            </span>
            <DateField bare name="liber_de" label="Liber de la" today={today} defaultValue={today} required />
            <span className="text-sm font-bold text-[#6B717A]">până la</span>
            <DateField bare name="liber_pana" label="Liber până la" optional today={today} placeholder="nu contează" clearLabel="Nu contează" />
          </div>
        </div>

        <Group title="Camionul" />
        {saved.length > 0 && <SavedPicker saved={saved} pick={pick} short={short} onPick={choose} onNew={() => fresh(spec.vehicul)} />}
        <Row label="Tipul camionului" sub="alege unul" req>
          <TruckTiles name="vehicul" vehicles={vehicles} value={spec.vehicul} onChange={pickType} />
        </Row>
        <Row label="Cât duce" sub="capacitate și mărime" req>
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
            <Box name="capacitate" value={spec.capacitate} onChange={set("capacitate")} required inputMode="decimal" placeholder="Capacitate" unit="t" aria-label="Capacitate, în tone" />
            <Box name="lungime" value={spec.lungime} onChange={set("lungime")} inputMode="decimal" placeholder="Lungime" unit="m" aria-label="Lungime, în metri (opțional)" />
            <Box name="volum" value={spec.volum} onChange={set("volum")} inputMode="decimal" placeholder="Volum" unit="m³" aria-label="Volum, în metri cubi (opțional)" />
            <Box name="nr" value={spec.nr} onChange={set("nr")} placeholder="Nr. înmatr." aria-label="Număr de înmatriculare (opțional)" />
          </div>
        </Row>
        <Row label="Are și" sub="bifează ce se potrivește">
          <div className="flex flex-wrap gap-2 md:pt-1">
            {EQUIPMENT.map(([val, label]) => (
              <Chip
                key={val}
                name="echipament"
                value={val}
                label={label}
                checked={spec.echipament.includes(val)}
                onChange={(on) => setSpec({ ...spec, echipament: on ? [...spec.echipament, val] : spec.echipament.filter((x) => x !== val) })}
              />
            ))}
          </div>
        </Row>

        <Row label="Poze cu camionul" sub={nPoze ? `${nPoze} din 6 · rămân în cont` : "opțional"}>
          <PhotoPicker onCount={setNPoze} />
        </Row>

        <Group title="Preț și contact" />
        <Row label="Preț dorit" sub="gol = primești oferte">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5">
            <Box icon="euro" name="pret_km" inputMode="decimal" placeholder="1,10" unit="€/km" aria-label="Preț dorit pe km (opțional)" />
            <span className="text-sm font-bold text-[#6B717A]">sau</span>
            <Box icon="euro" name="pret_cursa" inputMode="numeric" placeholder="1.400" unit="€ pe cursă" aria-label="Preț dorit pe cursă (opțional)" />
          </div>
        </Row>
        <Row label="Cine răspunde" sub="la telefon" req>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Box icon="user" name="contact_nume" defaultValue={who.name} placeholder="Șofer sau dispecer" aria-label="Șofer sau dispecer" />
            <Box icon="phone" name="contact_tel" defaultValue={who.phone} inputMode="tel" placeholder="Telefon" aria-label="Telefon" />
          </div>
        </Row>
        <Row label="Alte detalii" sub="restricții, documente">
          <textarea
            id="f-detalii"
            name="detalii"
            rows={2}
            aria-label="Alte detalii (opțional)"
            placeholder="Restricții, documente, preferințe…"
            className="min-h-16 w-full resize-y border-[1.5px] border-[#D4D4D8] px-3.5 py-3 text-[15px] leading-normal outline-none focus:border-graphite"
          />
        </Row>
      </div>

      <Side
        who={who}
        preview={
          <ReqCard
            compact
            route={
              <RouteLine
                from={v.din_oras || "Unde e camionul"}
                fromCc={v.din_tara ?? "RO"}
                to={v.spre_oras || countries.find((c) => c.code === v.spre_tara)?.name || "Destinație"}
                toCc={v.spre_tara ?? "RO"}
                anyDest={anywhere}
              />
            }
            meta={
              <>
                <MetaItem icon="cal">Liber {fmtD(v.liber_de ?? "")}{v.liber_pana ? ` – ${fmtD(v.liber_pana)}` : ""}</MetaItem>
                <MetaItem icon="truck">{short(v.vehicul ?? "")}</MetaItem>
                <MetaItem icon="weight">{v.capacitate ? `${v.capacitate} t` : "— t"}</MetaItem>
                <PhotoCount n={nPoze} className="" />
              </>
            }
            company={who.company}
            verified={who.verified}
            when="chiar acum"
            right={<div className="text-[14.5px] font-bold text-[#6B717A]">Caută marfă</div>}
          />
        }
        button={
          <div className="flex flex-col gap-3">
            <div className=" border border-[#E4E4E7] bg-white px-4 py-3.5">
              <label className="flex cursor-pointer items-start gap-2.5 select-none">
                <input type="checkbox" name="salveaza" value="1" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="peer sr-only" />
                <span className="mt-px flex size-5 shrink-0 items-center justify-center border-[1.5px] border-[#B4B4BB] bg-white text-transparent peer-checked:border-brand-600 peer-checked:bg-brand-600 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                </span>
                <span>
                  <b className="block text-[14.5px] font-bold text-ink">Păstrează camionul în cont</b>
                  <small className="text-[12.5px] font-semibold text-[#6B717A]">îl alegi data viitoare dintr-un clic</small>
                </span>
              </label>
              {keep && (
                <Box
                  name="nume_camion"
                  value={nume}
                  onChange={(e) => setNume(e.target.value)}
                  maxLength={60}
                  placeholder={suggested}
                  unit="numele lui"
                  aria-label="Numele camionului în cont"
                  className="mt-2.5"
                />
              )}
            </div>
            <ErrorBox>{state.error}</ErrorBox>
            <SubmitButton>
              <Ico d="m5 12.5 4.5 4.5L19 7.5" size={19} />
              Anunță camionul liber
            </SubmitButton>
          </div>
        }
        note="Apare imediat la Camioane. Dispare singur după data până la care e liber."
      />
    </form>
  );
}

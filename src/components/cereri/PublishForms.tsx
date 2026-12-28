"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { publishLoad, publishTruck, type PublishState } from "@/lib/cereri-actions";
import { ErrorBox, SubmitButton, type CountryOpt } from "./client";
import { DateRangeFields } from "./DateField";
import { TextButon, VoceButon, VoceFormular } from "@/components/asistent/VoceFormular";
import { SelectField } from "./PickFields";
import { PlaceField } from "./PlaceField";
import { PhotoCount, PhotoPicker } from "./Poze";
import { usePhotos } from "./useUpload";
import { WinVeil, winPanel } from "./Win";
import type { Place } from "@/components/home/PlacePicker";
import { VehicleIcon } from "@/components/VehicleIcon";
import { ROAD, haversineKm } from "@/lib/geo";
import { fmtDate, fmtInt } from "@/lib/format";
import type { SavedTruck } from "@/lib/camioane-salvate";
import { Check, Chip, Ico, ICONS, inputBox, inputCls, ReqCard, RouteLine, MetaItem, Shield } from "./ui";

type Who = { company: string; verified: boolean; name: string; phone: string };
type Common = { who: Who; countries: CountryOpt[]; today: string; vehicles: { slug: string; short: string }[] };

const fmtD = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? fmtDate(iso) : "—");

function Side({ who, preview, button, note, after }: { who: Who; preview: ReactNode; button: ReactNode; note: string; after?: string[] }) {
  return (
    <aside className="flex flex-col gap-4 lg:sticky lg:top-[165px] xl:top-[158px]">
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

/** Datele cu care vine completat formularul (din căutarea fără rezultate de pe /camioane sau /marfuri). */
export type FormPrefill = {
  from?: Place;
  to?: Place;
  date?: string;
  tons?: string;
  vehicle?: string;
  ldm?: string;
  pallets?: string;
  stack?: boolean;
  /* și din completarea cu vocea: marfa, prețul, plata, alte detalii, ADR, temperatură */
  goods?: string;
  price?: string;
  payment?: string;
  notes?: string;
  adr?: boolean;
  temp?: boolean;
  /* la camionul liber: până când e liber, raza, „oriunde”, volumul, numărul, dotările, prețurile */
  until?: string;
  radius?: string;
  anywhere?: boolean;
  volume?: string;
  plate?: string;
  equipment?: string[];
  priceKm?: string;
  priceTrip?: string;
};

export function PublishLoadForm({ who, countries, today, vehicles, prefill, voce }: Common & { prefill?: FormPrefill; voce?: boolean }) {
  const [state, action] = useActionState(publishLoad, {} as PublishState);
  const { ref, v, read } = useLive({ din_oras: "", spre_oras: "", data: today, tone: "", vehicul: "prelata", pret_mod: "pret", pret: "" });
  const short = (slug: string) => vehicles.find((x) => x.slug === slug)?.short ?? slug;
  const veh = (v.vehicul ?? "").split(",").filter(Boolean).map(short).join(", ") || "—";
  const askOffers = v.pret_mod === "oferte";
  const [types, setTypes] = useState<string[]>([prefill?.vehicle ?? "prelata"]);
  const [ora, setOra] = useState({ a: "", b: "" });
  const poze = usePhotos();
  const nPoze = poze.list.length;
  const [from, setFrom] = useState<Place>(prefill?.from ?? { text: "" });
  const [to, setTo] = useState<Place>(prefill?.to ?? { text: "" });
  // formularul vine completat: previzualizarea citește din prima valorile lui
  useEffect(() => {
    if (prefill) read();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const km =
    from.lat != null && from.lng != null && to.lat != null && to.lng != null && !to.whole
      ? Math.round((haversineKm(from.lat, from.lng, to.lat, to.lng) * ROAD) / 10) * 10
      : null;
  // previzualizarea citește formularul la „input”; plăcuțele schimbă doar starea
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.dispatchEvent(new Event("input", { bubbles: true }));
  }, [types, ref]);

  return (
    <form ref={ref} action={action} onChange={read} onInput={read} data-publica className="grid grid-cols-1 items-start gap-6 pt-[26px] pb-[70px] lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="border border-[#E4E4E7] bg-white shadow-[0_1px_2px_rgb(16_18_22/0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#E4E4E7] px-4 py-[18px] sm:px-6">
          <h2 className="font-[family-name:var(--font-titlu)] text-[22px] leading-tight font-bold text-ink">Marfa ta</h2>
          {voce && (
            <span className="ml-auto flex flex-wrap items-center gap-2">
              <TextButon />
              <VoceButon />
            </span>
          )}
          <span className="text-[13px] font-semibold text-[#6B717A]">
            <span className="text-brand-600">*</span> obligatoriu, restul opțional
          </span>
        </div>
        {/* completarea cu vocea (doar pentru conturile cu asistentul pornit) */}
        {voce && <VoceFormular />}

        {/* traseul, mare, și datele */}
        <div className="border-b border-[#E4E4E7] bg-gradient-to-b from-white to-[#FAFAFA] px-4 py-5 sm:px-6">
          <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_150px_minmax(0,1fr)]">
            <div className="min-w-0">
              <div className={`mb-1.5 ${lab}`}>
                De unde
                <Star />
              </div>
              <PlaceField big bare label="De unde" cityName="din_oras" countryName="din_tara" countries={countries} required placeholder="Orașul de încărcare" defaultPlace={prefill?.from} onPlace={setFrom} />
              <ExactAddress name="adresa_inc" label="Adresa de încărcare" placeholder="Strada, nr., zona industrială" />
            </div>

            <div className="hidden flex-col items-center gap-2.5 pt-[22px] md:flex" aria-hidden>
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
                Până unde
                <Star />
              </div>
              <PlaceField big flip bare label="Până unde" cityName="spre_oras" countryName="spre_tara" countries={countries} required placeholder="Orașul de descărcare" defaultPlace={prefill?.to} onPlace={setTo} />
              <ExactAddress right name="adresa_desc" label="Adresa de descărcare" placeholder="Strada, nr." />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5 border-t border-dashed border-[#E1E1E4] pt-4 sm:grid-cols-[96px_minmax(0,1fr)_auto_minmax(0,1fr)]">
            <span className={`col-span-3 sm:col-span-1 ${lab}`}>
              Se încarcă
              <Star />
            </span>
            <DateRangeFields
              startName="data"
              endName="descarcare"
              startLabel="Data încărcării"
              endLabel="Descărcare până la"
              today={today}
              defaultStart={prefill?.date}
              between={<span className="text-sm font-bold text-[#6B717A]">descarcă până la</span>}
            />
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-6 gap-y-2 sm:pl-[106px]">
            <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[#6B717A]">
              între
              <HourBox value={ora.a} onChange={(a) => setOra({ ...ora, a })} label="Se încarcă de la ora (opțional)" />
              și
              <HourBox value={ora.b} onChange={(b) => setOra({ ...ora, b })} label="Se încarcă până la ora (opțional)" />
              {(/^\d\d:\d\d$/.test(ora.a) || /^\d\d:\d\d$/.test(ora.b)) && <input type="hidden" name="ora" value={ora.a && ora.b ? `${ora.a} – ${ora.b}` : ora.a ? `de la ${ora.a}` : `până la ${ora.b}`} />}
            </span>
            <Check name="flexibil" label="± 1 zi" defaultChecked />
          </div>
        </div>

        <Group title="Marfa" />
        <Row label="Ce transporți" sub="pe scurt" req>
          <Box name="marfa" required icon="box" placeholder="ex. Paleți cu piese auto" aria-label="Ce transporți" maxLength={160} defaultValue={prefill?.goods} />
        </Row>
        <Row label="Cât e" sub="greutate și mărime" req>
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
            <Box name="tone" required inputMode="decimal" placeholder="Greutate" unit="t" aria-label="Greutate, în tone" defaultValue={prefill?.tons} />
            <Box name="lungime" inputMode="decimal" placeholder="Lungime" unit="m" aria-label="Lungime ocupată, în metri (opțional)" defaultValue={prefill?.ldm} />
            <Box name="paleti" inputMode="numeric" placeholder="Paleți" unit="buc." aria-label="Număr de paleți (opțional)" defaultValue={prefill?.pallets} />
            <Box name="volum" inputMode="decimal" placeholder="Volum" unit="m³" aria-label="Volum, în metri cubi (opțional)" />
          </div>
        </Row>
        <Row label="Are nevoie de" sub="bifează ce se potrivește">
          <div className="flex flex-wrap gap-2 md:pt-1">
            <Chip name="stivuibil" value="1" label="Se poate stivui" defaultChecked={prefill?.stack} />
            <Chip name="adr" value="1" label="Marfă periculoasă (ADR)" defaultChecked={prefill?.adr} />
            <Chip name="temp" value="1" label="Temperatură controlată" defaultChecked={prefill?.temp} />
          </div>
        </Row>
        <Row label="Poze cu marfa" sub={nPoze ? `${nPoze} din 6` : "opțional"}>
          <PhotoPicker kind="marfa" photos={poze} />
        </Row>

        <Group title="Camionul" />
        <Row label="Tipul camionului" sub="poți alege mai multe" req>
          <TruckTiles multi name="vehicul" vehicles={vehicles} value={types} onChange={setTypes} />
        </Row>
        <Row label="Încărcare" sub="cum se pune marfa">
          <div className="flex flex-wrap gap-2 md:pt-1">
            <Chip name="incarcare" value="prin spate" label="Prin spate" defaultChecked />
            <Chip name="incarcare" value="lateral" label="Lateral" />
            <Chip name="incarcare" value="de sus" label="De sus" />
          </div>
        </Row>

        <Group title="Preț și contact" />
        <Row label="Preț" sub="un preț clar aduce acceptări mai rapide">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex border border-[#E4E4E7] bg-[#FAFAFA] p-1">
              {[
                ["pret", "Ofer un preț"],
                ["oferte", "Aștept oferte"],
              ].map(([val, label]) => (
                <label key={val} className="cursor-pointer">
                  <input type="radio" name="pret_mod" value={val} defaultChecked={val === "pret"} className="peer sr-only" />
                  <span className="flex h-[40px] items-center px-4 text-sm font-bold text-[#6B717A] peer-checked:bg-white peer-checked:text-ink peer-checked:shadow-[0_1px_3px_rgb(0_0_0/0.12)] peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500">
                    {label}
                  </span>
                </label>
              ))}
            </div>
            {!askOffers && <Box name="pret" icon="euro" inputMode="numeric" placeholder="1.250" unit="€ pe cursă" aria-label="Prețul oferit, în euro" className="min-w-[200px] flex-1" defaultValue={prefill?.price} />}
          </div>
        </Row>
        {!askOffers && (
          <Row label="Plata" sub="termen și factură">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <SelectField bare name="plata" label="Plata la" icon="card" defaultValue={prefill?.payment ?? "30 de zile"} options={["La descărcare", "15 zile", "30 de zile", "45 de zile", "60 de zile"].map((x) => ({ value: x, label: x === "La descărcare" ? x : `La ${x}` }))} />
              <SelectField bare name="factura" label="Factură" icon="doc" defaultValue="Cu TVA" options={["Cu TVA", "Fără TVA"].map((x) => ({ value: x, label: x === "Cu TVA" ? "Factură cu TVA" : "Factură fără TVA" }))} />
            </div>
          </Row>
        )}
        <Row label="Cine răspunde" sub="la telefon" req>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Box name="contact_nume" icon="user" defaultValue={who.name} placeholder="Persoana de contact" aria-label="Persoana de contact" />
            <Box name="contact_tel" icon="phone" defaultValue={who.phone} inputMode="tel" required placeholder="Telefon" aria-label="Telefon" />
          </div>
        </Row>
        <Row label="Alte detalii" sub="rampă, documente">
          <textarea
            id="f-detalii"
            name="detalii"
            rows={2}
            defaultValue={prefill?.notes}
            aria-label="Alte detalii (opțional)"
            placeholder="Rampă de încărcare, documente, cerințe speciale…"
            className="min-h-16 w-full resize-y border-[1.5px] border-[#D4D4D8] px-3.5 py-3 text-[15px] leading-normal outline-none focus:border-graphite"
          />
        </Row>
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
                <PhotoCount n={nPoze} className="" />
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
            {/* butonul pe trei sferturi din coloană, pe mijloc: destul de mare, dar vârfurile oblice nu ies din coloană */}
            <div className="mx-auto w-3/4">
              <SubmitButton>
                <Ico d="m5 12.5 4.5 4.5L19 7.5" size={19} />
                Publică cererea
              </SubmitButton>
            </div>
          </div>
        }
        note="Apare imediat la „Mărfuri”. O poți închide oricând din contul tău."
        after={[
          "Transportatorii cu camion potrivit o văd în listă.",
          "Unul dintre ei o acceptă: cererea trece în „acceptată” și dispare din listă.",
          "Vezi în contul tău firma care a acceptat, cu telefonul și camionul.",
        ]}
      />
    </form>
  );
}

/** Ora scrisă direct, mereu pe 24 de ore („8” → „08:00”, „1430” → „14:30”). */
/**
 * Ora în format 24h, cu „:” fix între ore și minute. Două cifre la oră (sau o cifră de la 3 în sus, care devine „08”)
 * mută cursorul singur la minute; Backspace sau ← la începutul minutelor te întoarce la oră. Intrând într-o bucată, cifrele se selectează, ca să le scrii peste. La ieșire, „14” devine „14:00”.
 * Spre formular trimite „HH:MM” doar când e completă; altfel bucata scrisă (sau gol).
 */
function HourBox({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const [h, setH] = useState(value.slice(0, 2).replace(/\D/g, ""));
  const [m, setM] = useState(value.slice(3, 5).replace(/\D/g, ""));
  const hRef = useRef<HTMLInputElement>(null);
  const mRef = useRef<HTMLInputElement>(null);
  const emit = (hh: string, mm: string) => onChange(hh.length === 2 && mm.length === 2 ? `${hh}:${mm}` : hh || mm ? `${hh}:${mm}` : "");

  const typeH = (raw: string) => {
    let d = raw.replace(/\D/g, "").slice(0, 2);
    if (d.length === 1 && Number(d) > 2) d = `0${d}`;
    if (d.length === 2 && Number(d) > 23) d = "23";
    setH(d);
    emit(d, m);
    if (d.length === 2) mRef.current?.focus();
  };
  const typeM = (raw: string) => {
    let d = raw.replace(/\D/g, "").slice(0, 2);
    if (d.length === 1 && Number(d) > 5) d = `0${d}`;
    setM(d);
    emit(h, d);
  };
  // la ieșirea din câmp completăm ce lipsește: „8” → „08:00”, „14:3” → „14:30”
  const finish = (e: React.FocusEvent<HTMLSpanElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    if (!h && !m) return;
    const hh = (h || "00").padStart(2, "0");
    const mm = m.length === 1 ? `${m}0` : m || "00";
    setH(hh);
    setM(mm);
    emit(hh, mm);
  };
  const part = "w-[2ch] bg-transparent text-center text-[13px] font-bold text-ink outline-none placeholder:font-semibold placeholder:text-[#8A9099]";

  return (
    <span
      role="group"
      aria-label={label}
      onBlur={finish}
      onClick={(e) => e.target === e.currentTarget && (h.length === 2 ? mRef : hRef).current?.focus()}
      className="inline-flex h-7 cursor-text items-center border-[1.5px] border-[#D4D4D8] bg-white px-2 transition-colors focus-within:border-graphite hover:border-[#A1A1AA]"
    >
      <input
        ref={hRef}
        value={h}
        onChange={(e) => typeH(e.target.value)}
        onKeyDown={(e) => {
          if ((e.key === ":" || e.key === "ArrowRight") && h) {
            e.preventDefault();
            if (h.length === 1) typeH(`0${h}`);
            mRef.current?.focus();
          }
        }}
        onFocus={(e) => e.currentTarget.select()}
        inputMode="numeric"
        placeholder="--"
        aria-label={`${label}: ora`}
        className={part}
      />
      <span aria-hidden className="px-px text-[13px] font-bold text-[#6B717A]">
        :
      </span>
      <input
        ref={mRef}
        value={m}
        onChange={(e) => typeM(e.target.value)}
        onKeyDown={(e) => {
          const atStart = e.currentTarget.selectionStart === 0 && e.currentTarget.selectionEnd === 0;
          if ((e.key === "Backspace" || e.key === "ArrowLeft") && atStart) {
            e.preventDefault();
            hRef.current?.focus();
          }
        }}
        onFocus={(e) => e.currentTarget.select()}
        inputMode="numeric"
        placeholder="--"
        aria-label={`${label}: minutele`}
        className={part}
      />
    </span>
  );
}

/** „+ adresa exactă”: câmpul apare doar dacă e nevoie de el. */
function ExactAddress({ name, label, placeholder, right }: { name: string; label: string; placeholder: string; right?: boolean }) {
  const [open, setOpen] = useState(false);
  if (open) return <Box name={name} icon="pin" placeholder={placeholder} aria-label={`${label} (opțional)`} maxLength={160} autoFocus className="mt-2" />;
  return (
    <div className={`mt-2 flex min-h-[30px] items-center ${right ? "md:justify-end" : ""}`}>
      <button type="button" onClick={() => setOpen(true)} className="border-b-[1.5px] border-dashed border-[#A1A1AA] text-[13px] font-bold text-[#3A404A] transition-colors hover:border-graphite hover:text-ink">
        + adresa exactă
      </button>
    </div>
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
    <div className="grid grid-cols-1 gap-2 border-b border-[#E4E4E7] px-4 py-3.5 last:border-b-0 sm:px-6 md:grid-cols-[180px_minmax(0,1fr)] md:gap-5">
      <div className="md:pt-2.5">
        <b className="block text-[15px] font-bold text-[#14161A]">
          {label}
          {req && <Star />}
        </b>
        <small className="text-[12.5px] font-semibold text-[#6B717A]">{sub}</small>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Titlul unei secțiuni (Marfa, Camionul, Preț și contact): bandă gri cu o linie roșie în stânga (varianta A, aleasă de user). */
function Group({ title }: { title: string }) {
  return (
    <div className="mt-2 flex items-center bg-[#F4F4F5] px-4 py-[11px] text-[12.5px] font-extrabold tracking-[0.08em] text-[#1B1E23] uppercase shadow-[inset_3px_0_0_#C8201A,inset_0_1px_0_#E4E4E7,inset_0_-1px_0_#E4E4E7] sm:px-6">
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

type TilesProps = { name: string; vehicles: { slug: string; short: string }[] } & (
  | { multi?: false; value: string; onChange: (slug: string) => void }
  | { multi: true; value: string[]; onChange: (slugs: string[]) => void }
);

/** Tipul camionului: plăcuțe pentru cele des folosite, „Alt tip” deschide restul. Cu `multi` se pot alege mai multe (cel puțin unul). */
function TruckTiles(props: TilesProps) {
  const { name, vehicles } = props;
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const list = props.multi ? props.value : [props.value];
  const isOn = (slug: string) => list.includes(slug);
  const choose = (slug: string) => {
    if (!props.multi) return props.onChange(slug);
    const next = isOn(slug) ? list.filter((x) => x !== slug) : [...list, slug];
    if (next.length) props.onChange(next);
  };
  const common = COMMON_TRUCKS.map((s) => vehicles.find((v) => v.slug === s)).filter((v) => !!v);
  const rest = vehicles.filter((v) => !COMMON_TRUCKS.includes(v.slug));
  const others = rest.filter((v) => isOn(v.slug));
  const other = others[0];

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
    <div ref={wrap} className={`relative grid grid-cols-4 gap-[7px] sm:grid-cols-7 ${open ? "z-30" : ""}`}>
      {open && <WinVeil onClose={() => setOpen(false)} />}
      {list.map((slug) => (
        <input key={slug} type="hidden" name={name} value={slug} />
      ))}
      {common.map((v) => (
        <button key={v.slug} type="button" aria-pressed={isOn(v.slug)} onClick={() => choose(v.slug)} className={tileCls(isOn(v.slug))}>
          <VehicleIcon slug={v.slug} width={30} height={19} strokeWidth={1.5} className={isOn(v.slug) ? "text-brand-600" : "text-[#6B717A]"} />
          <b className="max-w-full text-[12.5px] leading-tight font-bold text-ink">{v.short}</b>
          {isOn(v.slug) && <TileCheck />}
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
            <b className="max-w-full text-[12.5px] leading-tight font-bold text-ink">
              {other.short}
              {others.length > 1 && ` +${others.length - 1}`}
            </b>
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
                aria-pressed={isOn(v.slug)}
                onClick={() => {
                  choose(v.slug);
                  if (!props.multi) setOpen(false);
                }}
                className={`flex items-center gap-2.5 border-[1.5px] px-2.5 py-2 text-left text-[14px] font-bold transition-colors ${
                  isOn(v.slug) ? "border-brand-600 bg-[#FBECEB]" : "border-[#D4D4D8] bg-white hover:border-ink"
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

export function PublishTruckForm({ who, countries, today, vehicles, saved = [], prefill, voce }: Common & { saved?: SavedTruck[]; prefill?: FormPrefill; voce?: boolean }) {
  const [state, action] = useActionState(publishTruck, {} as PublishState);
  // primul camion din cont (cel folosit ultima dată) e ales din start;
  // venit din căutare: cu tone, un camion nou cu tonele (și tipul) căutate; doar cu tip, camionul din cont de tipul ăsta, dacă există
  // completat cu vocea sau din rezumat, cu datele camionului: un camion nou cu datele spuse
  const spus = !!(prefill?.ldm || prefill?.volume || prefill?.plate || prefill?.equipment);
  const start = prefill?.tons || spus ? undefined : prefill?.vehicle ? saved.find((x) => x.vehicle === prefill.vehicle) : saved[0];
  const [pick, setPick] = useState<number | null>(start?.id ?? null);
  const [spec, setSpec] = useState<Spec>(
    start
      ? specOf(start)
      : { ...emptySpec(prefill?.vehicle ?? "prelata"), capacitate: prefill?.tons ?? "", lungime: prefill?.ldm ?? "", volum: prefill?.volume ?? "", nr: prefill?.plate ?? "", echipament: prefill?.equipment ?? [] },
  );
  const [keep, setKeep] = useState(true);
  const [nume, setNume] = useState(start?.name ?? "");
  const poze = usePhotos(start?.photoIds);
  const { ref, v, read } = useLive({ din_oras: "", liber_de: today, dest_mod: prefill?.anywhere ? "oriunde" : "tara", spre_tara: "RO", vehicul: spec.vehicul, capacitate: spec.capacitate });
  const anywhere = v.dest_mod === "oriunde";
  const short = (slug: string) => vehicles.find((x) => x.slug === slug)?.short ?? slug;
  const set = (k: keyof Spec) => (e: React.ChangeEvent<HTMLInputElement>) => setSpec({ ...spec, [k]: e.target.value });
  const choose = (t: SavedTruck) => {
    setPick(t.id);
    setSpec(specOf(t));
    setNume(t.name);
    poze.reset(t.photoIds);
  };
  const fresh = (vehicul: string) => {
    setPick(null);
    setSpec(emptySpec(vehicul));
    setNume("");
    poze.reset([]);
  };
  // tip ales: dacă firma are deja un camion de tipul ăsta, îl completăm cu datele lui
  const pickType = (slug: string) => {
    if (slug === spec.vehicul) return;
    const t = saved.find((x) => x.vehicle === slug);
    if (t) choose(t);
    else if (pick !== null) fresh(slug);
    else setSpec({ ...spec, vehicul: slug });
  };
  const nPoze = poze.list.length;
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
  const [from, setFrom] = useState<Place>(prefill?.from ?? { text: "" });
  const [to, setTo] = useState<Place>(prefill?.to ?? { text: "" });
  // formularul vine completat: previzualizarea citește din prima valorile lui
  useEffect(() => {
    if (prefill) read();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // distanța aproximativă, doar între două orașe alese din listă
  const km =
    !anywhere && from.lat != null && from.lng != null && to.lat != null && to.lng != null && !to.whole
      ? Math.round((haversineKm(from.lat, from.lng, to.lat, to.lng) * ROAD) / 10) * 10
      : null;

  return (
    <form ref={ref} action={action} onChange={read} onInput={read} data-publica className="grid grid-cols-1 items-start gap-6 pt-[26px] pb-[70px] lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="border border-[#E4E4E7] bg-white shadow-[0_1px_2px_rgb(16_18_22/0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#E4E4E7] px-4 py-[18px] sm:px-6">
          <h2 className="font-[family-name:var(--font-titlu)] text-[22px] leading-tight font-bold text-ink">Camionul tău liber</h2>
          {voce && (
            <span className="ml-auto flex flex-wrap items-center gap-2">
              <TextButon />
              <VoceButon />
            </span>
          )}
          <span className="text-[13px] font-semibold text-[#6B717A]">
            <span className="text-brand-600">*</span> obligatoriu, restul opțional
          </span>
        </div>
        {/* completarea cu vocea sau din rezumat (doar pentru conturile cu asistentul pornit) */}
        {voce && <VoceFormular tip="camion" />}

        {/* traseul, mare, și data */}
        <div className="border-b border-[#E4E4E7] bg-gradient-to-b from-white to-[#FAFAFA] px-4 py-5 sm:px-6">
          <div className="grid items-center gap-4 md:grid-cols-[minmax(0,1fr)_150px_minmax(0,1fr)]">
            <div className="min-w-0">
              <div className={`mb-1.5 ${lab}`}>
                Pleacă din
                <Star />
              </div>
              <PlaceField big bare label="Pleacă din" cityName="din_oras" countryName="din_tara" countries={countries} required placeholder="Unde e camionul" defaultPlace={prefill?.from} onPlace={setFrom} />
              <div className="mt-2 flex min-h-[30px] items-center gap-1.5 text-[13px] font-semibold text-[#6B717A]">
                <label htmlFor="f-distanta">rază</label>
                <input
                  id="f-distanta"
                  name="distanta"
                  defaultValue={prefill?.radius}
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
                  defaultPlace={prefill?.to ?? { text: countries.find((c) => c.code === "RO")?.name ?? "România", country: "RO", whole: true }}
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
                      <input type="radio" name="dest_mod" value={val} defaultChecked={val === (prefill?.anywhere ? "oriunde" : "tara")} className="peer sr-only" />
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
            <DateRangeFields
              startName="liber_de"
              endName="liber_pana"
              startLabel="Liber de la"
              endLabel="Liber până la"
              tabs={["Liber de la", "până la"]}
              today={today}
              defaultStart={prefill?.date}
              defaultEnd={prefill?.until}
              between={<span className="text-sm font-bold text-[#6B717A]">până la</span>}
            />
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

        <Row label="Poze cu camionul" sub={nPoze ? keep ? `${nPoze} din 6 · rămân în cont` : `${nPoze} din 6` : "opțional"}>
          <PhotoPicker kind="camion" photos={poze} />
        </Row>

        <Group title="Preț și contact" />
        <Row label="Preț dorit" sub="gol = primești oferte">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5">
            <Box icon="euro" name="pret_km" inputMode="decimal" placeholder="1,10" unit="€/km" aria-label="Preț dorit pe km (opțional)" defaultValue={prefill?.priceKm} />
            <span className="text-sm font-bold text-[#6B717A]">sau</span>
            <Box icon="euro" name="pret_cursa" inputMode="numeric" placeholder="1.400" unit="€ pe cursă" aria-label="Preț dorit pe cursă (opțional)" defaultValue={prefill?.priceTrip} />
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
            defaultValue={prefill?.notes}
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
            {/* la fel ca „Publică cererea”: pe trei sferturi din coloană, pe mijloc */}
            <div className="mx-auto w-3/4">
              <SubmitButton>
                <Ico d="m5 12.5 4.5 4.5L19 7.5" size={19} />
                Publică camionul
              </SubmitButton>
            </div>
          </div>
        }
        note="Apare imediat la Camioane. Dispare singur după data până la care e liber."
      />
    </form>
  );
}

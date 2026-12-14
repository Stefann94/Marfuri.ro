"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { publishLoad, publishTruck, type PublishState } from "@/lib/cereri-actions";
import { VehicleIcon } from "@/components/VehicleIcon";
import { usePhotos } from "@/components/cereri/useUpload";
import { CityField } from "./CityField";
import { PozePas } from "./PozePas";
import type { City } from "./CityPick";
import { TIc, cap, dayOf, tonsOf } from "./ui";

type Vehicle = { slug: string; short: string; common: boolean };
type Props = {
  kind: "camion" | "marfa";
  today: string;
  vehicles: Vehicle[];
  countries: { code: string; name: string }[];
  /** orașe mari, propuse direct sub câmp */
  quick: City[];
  /** țările propuse ca destinație */
  popular: string[];
  who: { name: string; phone: string };
};
type Dest = { mode: "oriunde" } | { mode: "tara"; code: string } | { mode: "oras"; city?: City };
type Ans = {
  from?: City;
  to?: City;
  dest?: Dest;
  date?: string;
  otherDate?: boolean;
  vehicle?: string;
  moreVehicles?: boolean;
  goods?: string;
  otherGoods?: boolean;
  tons?: string;
  otherTons?: boolean;
  offers?: boolean;
  price?: string;
  name: string;
  phone: string;
};
type Step = { key: string; title: string; hint?: string; label: string; body: ReactNode; ok: boolean; value: string };

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const numOf = (s?: string) => Number.parseFloat((s ?? "").replace(/\./g, "").replace(",", ".")) || 0;
const GOODS = ["Paleți", "Cutii sau saci", "Utilaje", "Alimente"];
const TONS_TRUCK = ["1,5", "3,5", "7,5", "12", "24"];
const TONS_LOAD = ["1,5", "3,5", "7,5", "12", "24"];

function Pick({ on, onClick, children, v }: { on: boolean; onClick: () => void; children: ReactNode; v?: boolean }) {
  return (
    <button type="button" className={`t-pick ${v ? "t-pick-v" : ""}`} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}

function Send({ children }: { children: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="t-b" disabled={pending}>
      {pending ? "Se trimite…" : children}
    </button>
  );
}

/** Publicarea pe telefon: câte o întrebare pe ecran, la final verifici și poți schimba orice. */
export function Wizard({ kind, today, vehicles, countries, quick, popular, who }: Props) {
  const router = useRouter();
  const truck = kind === "camion";
  const [state, action] = useActionState(truck ? publishTruck : publishLoad, {} as PublishState);
  const [a, setA] = useState<Ans>({ name: who.name, phone: who.phone });
  const photos = usePhotos();
  const [i, setI] = useState(0);
  const [editing, setEditing] = useState(false);
  const set = (p: Partial<Ans>) => setA((o) => ({ ...o, ...p }));
  const countryName = (code: string) => countries.find((c) => c.code === code)?.name ?? code;
  const veh = (slug?: string) => vehicles.find((v) => v.slug === slug)?.short ?? "";

  // fiecare pas e o intrare în istoric, ca butonul „înapoi” al telefonului să meargă la pasul dinainte
  useEffect(() => {
    const onPop = () => {
      const m = /^#pas-(\d+)$/.exec(window.location.hash);
      setI(m ? Number(m[1]) - 1 : 0);
      setEditing(false);
      window.scrollTo(0, 0);
    };
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const go = (n: number) => {
    window.history.pushState(null, "", `#pas-${n + 1}`);
    setI(n);
    window.scrollTo(0, 0);
  };
  // după o eroare de la server rămânem pe pagina de verificare, cu mesajul la vedere
  useEffect(() => {
    if (state.error) window.scrollTo(0, 0);
  }, [state]);

  const cityStep = (key: "from" | "to", title: string, hint: string, label: string): Step => ({
    key,
    title,
    hint,
    label,
    ok: !!a[key],
    value: a[key] ? a[key].name : "",
    body: <CityField key={key} value={a[key]} onPick={(c) => set({ [key]: c })} quick={quick} countries={countries} label={title} />,
  });

  const days: [string, string][] = [
    ["Azi", today],
    ["Mâine", addDays(today, 1)],
  ];
  const dateStep = (title: string, label: string): Step => ({
    key: "date",
    title,
    label,
    ok: !!a.date && a.date >= today,
    value: a.date ? cap(days.find(([, d]) => d === a.date && !a.otherDate)?.[0] ?? dayOf(a.date)) : "",
    body: (
      <div className="t-ch">
        {days.map(([t, d]) => (
          <Pick key={t} on={a.date === d && !a.otherDate} onClick={() => set({ date: d, otherDate: false })}>
            <span>
              {t}
              <small>{dayOf(d)}</small>
            </span>
          </Pick>
        ))}
        <Pick on={!!a.otherDate} onClick={() => set({ otherDate: true, date: a.otherDate ? a.date : undefined })}>
          Altă zi
        </Pick>
        {a.otherDate && <input type="date" className="t-in" min={today} value={a.date ?? ""} onChange={(e) => set({ date: e.target.value || undefined })} aria-label="Alege ziua" />}
      </div>
    ),
  });

  const common = vehicles.filter((v) => v.common);
  const rest = vehicles.filter((v) => !v.common);
  const showRest = a.moreVehicles || rest.some((v) => v.slug === a.vehicle);
  const vehTiles = (list: Vehicle[]) => (
    <div className="t-ch t-ch-2">
      {list.map((v) => (
        <Pick key={v.slug} v on={a.vehicle === v.slug} onClick={() => set({ vehicle: v.slug })}>
          <VehicleIcon slug={v.slug} width={62} height={39} strokeWidth={1.3} />
          {v.short}
        </Pick>
      ))}
    </div>
  );
  const vehStep = (title: string, label: string): Step => ({
    key: "vehicle",
    title,
    label,
    ok: !!a.vehicle,
    value: a.vehicle === "orice" ? "Nu știu" : veh(a.vehicle),
    body: (
      <>
        {vehTiles(common)}
        {showRest ? (
          vehTiles(rest)
        ) : (
          <div className="t-ch">
            <Pick on={false} onClick={() => set({ moreVehicles: true })}>
              Alt tip de camion
            </Pick>
          </div>
        )}
        {!truck && (
          <div className="t-ch">
            <Pick on={a.vehicle === "orice"} onClick={() => set({ vehicle: "orice" })}>
              Nu știu
            </Pick>
          </div>
        )}
      </>
    ),
  });

  const tons = numOf(a.tons);
  const tonsStep = (title: string, label: string, list: string[]): Step => ({
    key: "tons",
    title,
    label,
    ok: tons > 0 && tons <= 40,
    value: tons > 0 ? tonsOf(tons) : "",
    body: (
      <div className="t-ch">
        {list.map((t) => (
          <Pick key={t} on={a.tons === t && !a.otherTons} onClick={() => set({ tons: t, otherTons: false })}>
            {truck ? tonsOf(numOf(t)) : `Până la ${tonsOf(numOf(t))}`}
          </Pick>
        ))}
        <Pick on={!!a.otherTons} onClick={() => set({ otherTons: true, tons: a.otherTons ? a.tons : "" })}>
          Altă greutate
        </Pick>
        {a.otherTons && <input className="t-in" inputMode="decimal" value={a.tons ?? ""} onChange={(e) => set({ tons: e.target.value })} placeholder="Câte tone? (cel mult 40)" aria-label="Câte tone" />}
      </div>
    ),
  });

  const phoneOk = a.phone.replace(/\D/g, "").length >= 9;
  const contact: Step = {
    key: "contact",
    title: "Cum te sunăm?",
    hint: "Numărul îl vede doar cine te acceptă.",
    label: "Telefon",
    ok: a.name.trim().length > 1 && phoneOk,
    value: a.phone,
    body: (
      <div className="mt-[18px]">
        <label className="t-f">
          Numele tău
          <input className="t-in" value={a.name} onChange={(e) => set({ name: e.target.value })} placeholder="ex. Ion Popescu" autoComplete="name" />
        </label>
        <label className="t-f">
          Telefon
          <input className="t-in" type="tel" inputMode="tel" value={a.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="07XX XXX XXX" autoComplete="tel" />
        </label>
      </div>
    ),
  };

  const dest = a.dest;
  const destStep: Step = {
    key: "dest",
    title: "Unde vrei să mergi?",
    label: "Spre",
    ok: !!dest && (dest.mode !== "oras" || !!dest.city),
    value: !dest ? "" : dest.mode === "oriunde" ? "Oriunde" : dest.mode === "tara" ? countryName(dest.code) : (dest.city?.name ?? ""),
    body: (
      <>
        <div className="t-ch t-ch-2">
          <Pick on={dest?.mode === "oriunde"} onClick={() => set({ dest: { mode: "oriunde" } })}>
            Oriunde
          </Pick>
          {["RO", ...popular].map((c) => (
            <Pick key={c} on={dest?.mode === "tara" && dest.code === c} onClick={() => set({ dest: { mode: "tara", code: c } })}>
              {c === "RO" ? `Doar în ${countryName(c)}` : countryName(c)}
            </Pick>
          ))}
        </div>
        <div className="t-ch">
          <Pick on={dest?.mode === "oras"} onClick={() => set({ dest: { mode: "oras", city: dest?.mode === "oras" ? dest.city : undefined } })}>
            Alt oraș
          </Pick>
        </div>
        {dest?.mode === "oras" && <CityField value={dest.city} onPick={(c) => set({ dest: { mode: "oras", city: c } })} quick={[]} countries={countries} label="Alege orașul" reveal />}
      </>
    ),
  };

  const goodsStep: Step = {
    key: "goods",
    title: "Ce marfă ai?",
    label: "Marfă",
    ok: !!a.goods?.trim(),
    value: a.goods ?? "",
    body: (
      <div className="t-ch">
        {GOODS.map((g) => (
          <Pick key={g} on={a.goods === g && !a.otherGoods} onClick={() => set({ goods: g, otherGoods: false })}>
            {g}
          </Pick>
        ))}
        <Pick on={!!a.otherGoods} onClick={() => set({ otherGoods: true, goods: a.otherGoods ? a.goods : "" })}>
          Altceva
        </Pick>
        {a.otherGoods && <input className="t-in" value={a.goods ?? ""} onChange={(e) => set({ goods: e.target.value })} maxLength={160} placeholder="ex. Cherestea" aria-label="Ce marfă" />}
      </div>
    ),
  };

  const priceStep: Step = {
    key: "price",
    title: "Cât plătești?",
    label: "Preț",
    ok: a.offers === true || (a.offers === false && numOf(a.price) > 0),
    value: a.offers ? "Aștept oferte" : numOf(a.price) > 0 ? `${a.price} €` : "",
    body: (
      <div className="t-ch">
        <Pick on={a.offers === true} onClick={() => set({ offers: true })}>
          Aștept oferte
        </Pick>
        <Pick on={a.offers === false} onClick={() => set({ offers: false })}>
          Spun eu prețul
        </Pick>
        {a.offers === false && <input className="t-in" inputMode="numeric" value={a.price ?? ""} onChange={(e) => set({ price: e.target.value })} placeholder="Câți euro? ex. 850" aria-label="Prețul în euro" />}
      </div>
    ),
  };

  const nPhotos = photos.list.length;
  const photoStep: Step = {
    key: "photos",
    title: truck ? "Ai poze cu camionul?" : "Ai poze cu marfa?",
    hint: truck ? "Nu e obligatoriu. Ajută una din lateral și una cu remorca deschisă." : "Nu e obligatoriu. Ajută una cu toată marfa și una de aproape.",
    label: "Poze",
    ok: !photos.busy && !photos.failed,
    value: nPhotos ? `${nPhotos} ${nPhotos === 1 ? "poză" : "poze"}` : "Fără poze",
    body: <PozePas photos={photos} />,
  };

  const steps: Step[] = truck
    ? [cityStep("from", "Unde e camionul?", "Orașul unde e acum", "Unde e"), dateStep("Când e liber?", "Liber"), destStep, vehStep("Ce camion ai?", "Camion"), tonsStep("Câte tone duce?", "Tone", TONS_TRUCK), photoStep, contact]
    : [
        cityStep("from", "De unde luăm marfa?", "Orașul de încărcare", "Din"),
        cityStep("to", "Unde o ducem?", "Orașul de descărcare", "Până la"),
        dateStep("Când se încarcă?", "Când"),
        goodsStep,
        tonsStep("Cât cântărește?", "Greutate", TONS_LOAD),
        photoStep,
        vehStep("Ce camion îți trebuie?", "Camion"),
        priceStep,
        contact,
      ];

  // nu se poate ajunge la un pas fără răspunsurile dinainte (de exemplu după reîncărcarea paginii)
  const firstMissing = steps.findIndex((s) => !s.ok);
  const max = firstMissing === -1 ? steps.length : firstMissing;
  const cur = Math.min(i, max);
  const review = cur >= steps.length;
  const step = review ? null : steps[cur];
  const back = () => (i > 0 || window.history.length > 1 ? router.back() : router.push("/"));

  const hidden: [string, string][] = [
    ["telefon", "1"],
    ["din_oras", a.from?.name ?? ""],
    ["din_tara", a.from?.country ?? ""],
    ["contact_nume", a.name.trim()],
    ["contact_tel", a.phone.trim()],
    ...photos.ids.map((id): [string, string] => ["poze", id]),
    ...(a.vehicle && a.vehicle !== "orice" ? ([["vehicul", a.vehicle]] as [string, string][]) : []),
    ...(truck
      ? ([
          ["liber_de", a.date ?? ""],
          ["dest_mod", dest?.mode === "oriunde" ? "oriunde" : "tara"],
          ["spre_tara", dest?.mode === "tara" ? dest.code : dest?.mode === "oras" ? (dest.city?.country ?? "") : ""],
          ["spre_oras", dest?.mode === "oras" ? (dest.city?.name ?? "") : ""],
          ["capacitate", a.tons ?? ""],
        ] as [string, string][])
      : ([
          ["spre_oras", a.to?.name ?? ""],
          ["spre_tara", a.to?.country ?? ""],
          ["data", a.date ?? ""],
          ["marfa", a.goods?.trim() ?? ""],
          ["tone", a.tons ?? ""],
          ["pret_mod", a.offers ? "oferte" : "pret"],
          ["pret", a.offers ? "" : (a.price ?? "")],
        ] as [string, string][])),
  ];

  return (
    <div className="t-tel" data-fara-subsol data-bara-jos>
      <div className="t-sub">
        <button type="button" onClick={back}>
          <TIc n="back" size={20} w={2.5} />
          Înapoi
        </button>
        <span>{review ? "Verifică" : `Pasul ${cur + 1} din ${steps.length}`}</span>
      </div>

      {step ? (
        <>
          <div className="t-prog" aria-hidden>
            {steps.map((s, j) => (
              <i key={s.key} className={j <= cur ? "t-on" : undefined} />
            ))}
          </div>
          <div className="t-pg">
            <h1 className="t-h1">{step.title}</h1>
            {step.hint && <p className="t-lead">{step.hint}</p>}
            {step.body}
          </div>
          <div className="t-bar">
            <button
              type="button"
              className="t-b"
              disabled={!step.ok}
              onClick={() => {
                go(editing ? steps.length : cur + 1);
                setEditing(false);
              }}
            >
              {step.key === "photos" && photos.busy ? "Se încarcă…" : editing ? "Gata" : step.key === "photos" && !nPhotos ? "Continuă fără poze" : "Mai departe"}
              <TIc n={editing ? "check" : "next"} size={20} w={2.6} />
            </button>
          </div>
        </>
      ) : (
        <form action={action}>
          {hidden.map(([k, v]) => (
            <input key={k + v} type="hidden" name={k} value={v} />
          ))}
          <div className="t-pg">
            <h1 className="t-h1">E bine așa?</h1>
            {state.error && (
              <p role="alert" className="t-err">
                {state.error}
              </p>
            )}
            <div className="t-box">
              {steps.map((s, j) => (
                <div key={s.key} className="t-row t-row-e">
                  <span>{s.label}</span>
                  <button
                    type="button"
                    aria-label={`${s.label}: ${s.value}. Schimbă`}
                    onClick={() => {
                      go(j);
                      setEditing(true);
                    }}
                  >
                    <b>{s.value}</b>
                    <u>Schimbă</u>
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="t-bar">
            <Send>
              <TIc n="check" size={20} w={2.8} />
              Publică
            </Send>
          </div>
        </form>
      )}
    </div>
  );
}

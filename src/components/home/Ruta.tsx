import s from "./Aproape.module.css";

/** „Cluj-Napoca → Viena AT”: codul țării apare doar în afara României.
    Săgeata stă lipită de orașul de plecare: dacă ruta nu încape pe un rând, rândul al doilea începe cu destinația, nu cu „→”. */
export function Ruta({ from, fromCountry, to, toCountry }: { from: string; fromCountry: string | null; to: string; toCountry: string | null }) {
  const cc = (c: string | null) => c && c !== "RO" && <span className={s.cc}>{c}</span>;
  return (
    <span className={s.route}>
      <span>
        {from}
        {cc(fromCountry)}
        <i>→</i>
      </span>{" "}
      <span>
        {to}
        {cc(toCountry)}
      </span>
    </span>
  );
}

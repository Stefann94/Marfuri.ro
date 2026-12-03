import s from "./Aproape.module.css";

/** „Cluj-Napoca → Viena AT”: codul țării apare doar în afara României. */
export function Ruta({ from, fromCountry, to, toCountry }: { from: string; fromCountry: string | null; to: string; toCountry: string | null }) {
  const cc = (c: string | null) => c && c !== "RO" && <span className={s.cc}>{c}</span>;
  return (
    <span className={s.route}>
      <span>
        {from}
        {cc(fromCountry)}
      </span>{" "}
      <span>
        <i>→</i>
        {to}
        {cc(toCountry)}
      </span>
    </span>
  );
}

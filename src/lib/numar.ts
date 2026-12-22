/**
 * Un număr scris românește (1.234,50), exact ca `toLocaleString("ro-RO")`, dar fără să pornească formatorul browserului:
 * pe un telefon, prima lui folosire costă ~90 ms chiar când se deschide pagina.
 */
export function nrRo(n: number, min = 0, max = min): string {
  const a = Math.abs(n);
  // numere uriașe sau foarte mici: le scrie browserul
  if (!(a < 1e12) || (a > 0 && a < 1e-6)) return n.toLocaleString("ro-RO", { minimumFractionDigits: min, maximumFractionDigits: max });
  let [i, f = ""] = String(a).split(".");
  if (f.length > max) {
    const t = String(Number(i + f.slice(0, max)) + (f[max] >= "5" ? 1 : 0)).padStart(max + 1, "0");
    i = t.slice(0, t.length - max);
    f = t.slice(t.length - max);
    while (f.length > min && f.endsWith("0")) f = f.slice(0, -1);
  }
  f = f.padEnd(min, "0");
  return (n < 0 || Object.is(n, -0) ? "-" : "") + i.replace(/\B(?=(\d{3})+$)/g, ".") + (f && `,${f}`);
}

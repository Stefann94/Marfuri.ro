// După `next build`: fiecare fișier JavaScript primește pe primul rând un comentariu prin care Chrome îl pregătește întreg
// pe alt fir, cât se descarcă. Altfel îl pregătea pe firul principal, la pornire, și ținea telefonul blocat ~200 ms.
// Celelalte browsere văd un simplu comentariu; codul rămâne același.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const DIR = ".next/static/chunks/";
const MARK = "//# allFunctionsCalledOnLoad\n";
let n = 0;
for (const f of readdirSync(DIR, { recursive: true })) {
  if (!f.endsWith(".js")) continue;
  const code = readFileSync(DIR + f, "utf8");
  if (code.startsWith(MARK)) continue;
  writeFileSync(DIR + f, MARK + code);
  n++;
}
if (!n) throw new Error("js-rapid: niciun fișier în " + DIR);
console.log(`js-rapid: ${n} fișiere`);

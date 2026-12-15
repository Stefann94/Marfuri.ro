import { inflateRawSync } from "node:zlib";

/**
 * Date reale pentru pagina „Instrumente”:
 * - cursul BNR (curs.bnr.ro, ultimele 10 zile), citit din oră în oră;
 * - prețul motorinei pe țări din Buletinul petrolier săptămânal al Comisiei Europene (prețuri cu taxe, în euro),
 *   citit la 6 ore (buletinul apare o dată pe săptămână).
 * Dacă o sursă nu răspunde, funcția întoarce null și pagina arată că datele lipsesc.
 */

export type Bnr = { date: string; eur: number; change: number; usd: number; gbp: number };

export async function getBnr(): Promise<Bnr | null> {
  try {
    const res = await fetch("https://curs.bnr.ro/nbrfxrates10days.xml", { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const xml = await res.text();
    const cubes = [...xml.matchAll(/<Cube date="([\d-]+)">([\s\S]*?)<\/Cube>/g)].map(([, date, body]) => {
      const rate = (c: string) => {
        const m = body.match(new RegExp(`<Rate currency="${c}"(?: multiplier="(\\d+)")?>([\\d.]+)</Rate>`));
        return m ? Number(m[2]) / Number(m[1] ?? 1) : NaN;
      };
      return { date, eur: rate("EUR"), usd: rate("USD"), gbp: rate("GBP") };
    });
    cubes.sort((a, b) => b.date.localeCompare(a.date));
    const [now, prev] = cubes;
    if (!now || !Number.isFinite(now.eur)) return null;
    return { ...now, change: prev && Number.isFinite(prev.eur) ? now.eur - prev.eur : 0 };
  } catch {
    return null;
  }
}

/** țările arătate, în ordinea din pagină */
const COUNTRIES: [string, string][] = [
  ["RO", "Romania"],
  ["HU", "Hungary"],
  ["AT", "Austria"],
  ["DE", "Germany"],
];

export type Diesel = { date: string; prices: { code: string; eur: number }[] };

const WOB_PAGE = "https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en";

export async function getDiesel(): Promise<Diesel | null> {
  try {
    // linkul fișierului se schimbă; îl luăm din pagina buletinului
    const page = await fetch(WOB_PAGE, { next: { revalidate: 21600 } });
    if (!page.ok) return null;
    const html = await page.text();
    const href = html.match(/href="([^"]+)"[^>]*data-untranslated-label="Prices with taxes latest prices/)?.[1];
    if (!href) return null;
    const file = await fetch(new URL(href.replaceAll("&amp;", "&"), WOB_PAGE), { next: { revalidate: 21600 } });
    if (!file.ok) return null;
    const rows = readSheet(Buffer.from(await file.arrayBuffer()));
    // rândul 2, coloana A: data buletinului (număr de zi Excel)
    const serial = Number(rows.get(2)?.get("A"));
    if (!Number.isFinite(serial)) return null;
    const date = new Date(Math.round((serial - 25569) * 86400000)).toISOString().slice(0, 10);
    const byName = new Map<string, number>();
    for (const cells of rows.values()) {
      const name = cells.get("A");
      const diesel = Number(cells.get("C")); // motorina, euro la 1000 l
      if (name && Number.isFinite(diesel) && diesel > 0) byName.set(name.trim(), diesel / 1000);
    }
    const prices = COUNTRIES.flatMap(([code, name]) => (byName.has(name) ? [{ code, eur: byName.get(name)! }] : []));
    return prices.length ? { date, prices } : null;
  } catch {
    return null;
  }
}

/** Citește prima foaie dintr-un .xlsx: rând → (coloană → text). */
function readSheet(zip: Buffer) {
  const files = unzip(zip);
  const shared = [...(files.get("xl/sharedStrings.xml") ?? "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map(([, si]) =>
    decode([...si.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join("")),
  );
  const sheet = files.get("xl/worksheets/sheet1.xml") ?? "";
  const rows = new Map<number, Map<string, string>>();
  for (const [, attrs, inner] of sheet.matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const ref = attrs.match(/r="([A-Z]+)(\d+)"/);
    if (!ref || !inner) continue;
    const v = inner.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? inner.match(/<t[^>]*>([\s\S]*?)<\/t>/)?.[1];
    if (v == null) continue;
    const val = /t="s"/.test(attrs) ? (shared[Number(v)] ?? "") : decode(v);
    const row = Number(ref[2]);
    if (!rows.has(row)) rows.set(row, new Map());
    rows.get(row)!.set(ref[1], val);
  }
  return rows;
}

const decode = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/** Dezarhivare minimă (doar fișierele de care avem nevoie, metodele „stocat” și „deflate”). */
function unzip(buf: Buffer) {
  const out = new Map<string, string>();
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) return out;
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    p += 46 + nameLen + extraLen + commentLen;
    if (name !== "xl/sharedStrings.xml" && name !== "xl/worksheets/sheet1.xml") continue;
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    out.set(name, (method === 8 ? inflateRawSync(data) : data).toString("utf8"));
  }
  return out;
}

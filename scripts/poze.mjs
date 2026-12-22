// Pregătește pozele site-ului în toate mărimile, o singură dată, la construire (nu la cererea vizitatorului).
// Scrie public/poze/<cale>-<lățime>.<amprentă>.webp (și .avif la bannere) și lista lor, src/lib/poze-gata.json.
// Ce e deja făcut nu se reface.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join } from "node:path";
import sharp from "sharp";

/** aceleași trepte ca în next.config.ts: 16 px e scos, iar peste 2560 nu se vede diferența */
const WIDTHS = [32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1366, 1440, 1600, 1920, 2048, 2560];
/** pozele pe toată lățimea ecranului: mai clare, și în AVIF (cam jumătate din greutate) */
const BANNERS = /^brand\/(banner-|hero-|intra-in-cont|banda-firme|tel-autostrada)/;
/** nefolosite în site */
const SKIP = /^brand\/(marfuri-tir|banner-camioane-1)/;
/** schimbă numărul dacă schimbi calitatea, ca pozele să se refacă */
const VERSION = 1;

const OUT = "public/poze";
const list = {};
const jobs = [];
const keep = new Set();

for (const root of ["brand", "proba"])
  for (const f of readdirSync(join("public", root), { recursive: true })) {
    const file = `${root}/${String(f).replaceAll("\\", "/")}`;
    if (!/\.(webp|jpe?g|png)$/.test(file) || SKIP.test(file)) continue;
    const key = file.replace(/\.\w+$/, "");
    const data = readFileSync(join("public", file));
    const hash = createHash("sha1").update(`${VERSION}:`).update(data).digest("hex").slice(0, 8);
    const { width } = await sharp(data).metadata();
    const banner = BANNERS.test(key);
    // treptele mai mici decât poza, plus poza la mărimea ei
    const widths = WIDTHS.filter((w) => w < width && (!banner || w >= 128));
    if (width <= 2560) widths.push(width);
    list[key] = { h: hash, w: widths, ...(banner && { avif: true }) };
    for (const w of widths)
      for (const ext of banner ? ["webp", "avif"] : ["webp"]) {
        const out = `${OUT}/${key}-${w}.${hash}.${ext}`;
        keep.add(out);
        if (existsSync(out)) continue;
        jobs.push(async () => {
          mkdirSync(dirname(out), { recursive: true });
          const img = sharp(data).resize({ width: w, withoutEnlargement: true });
          const quality = banner ? 82 : w <= 128 ? 88 : 75;
          // întâi cu alt nume: dacă se oprește la mijloc, nu rămâne o poză ruptă
          await (ext === "avif" ? img.avif({ quality: 60, effort: 4 }) : img.webp({ quality, effort: 5 })).toFile(`${out}.tmp`);
          renameSync(`${out}.tmp`, out);
        });
      }
  }

const n = jobs.length;
await Promise.all(Array.from({ length: Math.max(1, availableParallelism() >> 1) }, async () => { for (let j; (j = jobs.pop()); ) await j(); }));

// variantele pozelor schimbate sau scoase
if (existsSync(OUT))
  for (const f of readdirSync(OUT, { recursive: true, withFileTypes: true })) {
    const p = `${f.parentPath}/${f.name}`.replaceAll("\\", "/");
    if (f.isFile() && !keep.has(p)) rmSync(p);
  }

const json = `${JSON.stringify(list, null, 1)}\n`;
const LIST = "src/lib/poze-gata.json";
if (!existsSync(LIST) || readFileSync(LIST, "utf8") !== json) writeFileSync(LIST, json);
console.log(`Poze: ${keep.size} variante, ${n} făcute acum.`);

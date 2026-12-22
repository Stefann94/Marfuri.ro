import { eq } from "drizzle-orm";
import { db } from "@/db";
import { photos } from "@/db/schema";
import { PHOTO_ID } from "@/lib/poze";

/** Lățimile în care micșorăm pozele; orice altă cerere primește treapta următoare. */
const STEPS = [128, 256, 640, 1080, 1600];
/** Ultimele poze micșorate, ca să nu le refacem la fiecare vizitator (~40 KB bucata). */
const ready = new Map<string, Uint8Array<ArrayBuffer>>();
const MAX_READY = 400;

const send = (body: Uint8Array<ArrayBuffer>, type: string) =>
  new Response(body, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" } });

/** O poză din baza de date, la lățimea ?w=. Conținutul unui id nu se schimbă niciodată, deci se poate păstra oricât în cache. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!PHOTO_ID.test(id)) return new Response(null, { status: 404 });
  const asked = Number(new URL(req.url).searchParams.get("w"));
  const w = asked > 0 ? (STEPS.find((s) => s >= asked) ?? STEPS[STEPS.length - 1]) : 0;
  const key = `${id}-${w}`;
  const hit = ready.get(key);
  if (hit) return send(hit, "image/webp");

  const [row] = await db.select({ data: photos.data }).from(photos).where(eq(photos.id, id)).limit(1);
  if (!row) return new Response(null, { status: 404 });
  const original = new Uint8Array(row.data);
  if (!w) return send(original, "image/jpeg");
  try {
    // încărcat abia aici: dacă nu pornește pe server, trimitem poza așa cum e
    const { default: sharp } = await import("sharp");
    const small = new Uint8Array(await sharp(original).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer());
    if (ready.size >= MAX_READY) ready.delete(ready.keys().next().value!);
    ready.set(key, small);
    return send(small, "image/webp");
  } catch (e) {
    console.error("micșorare poză", (e as Error).name);
    return send(original, "image/jpeg");
  }
}

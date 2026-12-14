import { and, count, eq, gt, lt } from "drizzle-orm";
import { db } from "@/db";
import { photos } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Poza vine gata micșorată din browser (~300 KB); peste atât nu o primim. */
const MAX_BYTES = 2_000_000;
const MAX_PER_DAY = 120;
const DAY = 86_400_000;

const no = (motiv: string, status: number) => Response.json({ ok: false, motiv }, { status });

/** Salvează o poză (corpul cererii = fișierul JPEG) și întoarce id-ul ei. Se leagă de anunț abia la publicare. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return no("Intră din nou în cont, apoi adaugă poza.", 401);
  if (Number(req.headers.get("content-length")) > MAX_BYTES) return no("Poza e prea mare.", 413);
  try {
    const data = Buffer.from(await req.arrayBuffer());
    if (data.length > MAX_BYTES) return no("Poza e prea mare.", 413);
    // după primii octeți, nu după ce spune browserul
    if (data.length < 100 || data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff) return no("Fișierul nu e o poză.", 415);

    const mine = eq(photos.companyId, user.company.id);
    // pozele alese, dar nepublicate în două zile, se șterg
    await db.delete(photos).where(and(eq(photos.used, false), lt(photos.createdAt, new Date(Date.now() - 2 * DAY))));
    const [{ n }] = await db.select({ n: count() }).from(photos).where(and(mine, gt(photos.createdAt, new Date(Date.now() - DAY))));
    if (n >= MAX_PER_DAY) return no("Ai adăugat prea multe poze azi. Încearcă mâine.", 429);

    const [row] = await db.insert(photos).values({ companyId: user.company.id, data }).returning({ id: photos.id });
    return Response.json({ ok: true, id: row.id });
  } catch (e) {
    console.error("poze", (e as Error).name);
    return no("Poza nu s-a salvat. Încearcă din nou.", 500);
  }
}

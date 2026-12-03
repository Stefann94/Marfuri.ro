import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { companies } from "@/db/schema";
import { cleanCui, lookupAnaf, validCui } from "@/lib/anaf";

export const dynamic = "force-dynamic";

/** Firma după CUI, de la ANAF: pentru înregistrare și pentru „Verifică firma” de pe prima pagină. */
export async function GET(req: Request) {
  const cui = cleanCui(new URL(req.url).searchParams.get("cui") ?? "");
  if (!validCui(cui)) return Response.json({ ok: false, motiv: "CUI-ul nu pare corect. Verifică cifrele." }, { status: 400 });
  try {
    const firma = await lookupAnaf(cui);
    if (!firma) return Response.json({ ok: false, motiv: "Nu am găsit acest CUI la ANAF." }, { status: 404 });
    // are cont la noi? (doar pentru afișare: dacă baza de date nu răspunde, rămâne „nu are”)
    const [cont] = await db
      .select({ slug: companies.slug })
      .from(companies)
      .where(inArray(companies.vatCode, [cui, `RO${cui}`]))
      .limit(1)
      .catch(() => []);
    return Response.json({ ok: true, firma, slug: cont?.slug ?? null });
  } catch {
    return Response.json({ ok: false, motiv: "ANAF nu răspunde acum. Poți scrie numele firmei de mână." }, { status: 503 });
  }
}

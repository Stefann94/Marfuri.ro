import { eq } from "drizzle-orm";
import { db } from "@/db";
import { photos } from "@/db/schema";
import { PHOTO_ID } from "@/lib/poze";

/** O poză din baza de date. Conținutul unui id nu se schimbă niciodată, deci se poate păstra oricât în cache. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!PHOTO_ID.test(id)) return new Response(null, { status: 404 });
  const [row] = await db.select({ data: photos.data }).from(photos).where(eq(photos.id, id)).limit(1);
  if (!row) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(row.data), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" },
  });
}

import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { photos } from "@/db/schema";
import { pozeProba, pozeProbaMarfa } from "./pozeProba";

export const MAX_PHOTOS = 6;
export const PHOTO_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const photoUrl = (id: string) => `/api/poze/${id}`;

type Ad = { id: number; createdBy: number | null; photoIds: string[] };
/** Pozele unui anunț. Anunțurile de test (fără cont în spate) primesc poze de probă; cele publicate de o firmă, doar pozele ei. */
const photosOf = (ad: Ad, proba: (id: number) => string[]) => (ad.photoIds.length || ad.createdBy != null ? ad.photoIds.map(photoUrl) : proba(ad.id));
export const truckPhotos = (ad: Ad) => photosOf(ad, pozeProba);
export const loadPhotos = (ad: Ad) => photosOf(ad, pozeProbaMarfa);

/** Pozele trimise din formular, în ordinea lor: doar ale firmei, marcate ca folosite (nu se mai șterg). null = una dintre ele nu mai există. */
export async function claimPhotos(fd: FormData, companyId: number): Promise<string[] | null> {
  const ids = [...new Set(fd.getAll("poze").map(String))].slice(0, MAX_PHOTOS);
  if (!ids.length) return [];
  if (!ids.every((id) => PHOTO_ID.test(id))) return null;
  const rows = await db
    .update(photos)
    .set({ used: true })
    .where(and(inArray(photos.id, ids), eq(photos.companyId, companyId)))
    .returning({ id: photos.id });
  return rows.length === ids.length ? ids : null;
}

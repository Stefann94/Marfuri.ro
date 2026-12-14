import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { savedTrucks } from "@/db/schema";

/** Un camion păstrat în cont, gata de pus în formular. */
export type SavedTruck = {
  id: number;
  name: string;
  vehicle: string;
  capacityT: number | null;
  ldm: number | null;
  volumeM3: number | null;
  plate: string | null;
  equipment: string[];
  photoIds: string[];
};

/** Camioanele firmei, cel folosit cel mai recent primul. */
export async function listSavedTrucks(companyId: number): Promise<SavedTruck[]> {
  const rows = await db
    .select()
    .from(savedTrucks)
    .where(eq(savedTrucks.companyId, companyId))
    .orderBy(desc(savedTrucks.updatedAt), desc(savedTrucks.id))
    .limit(20);
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    vehicle: r.vehicle,
    capacityT: r.capacityT,
    ldm: r.ldm,
    volumeM3: r.volumeM3,
    plate: r.plate,
    photoIds: r.photoIds,
    equipment: r.equipment ? r.equipment.split("|").filter(Boolean) : [],
  }));
}

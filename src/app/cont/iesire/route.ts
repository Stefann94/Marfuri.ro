import { destroySession } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Ieșire din cont (linkul „Ieși din cont” din meniu). Trimite doar calea, fără domeniu: pe hosting, aplicația
 * vede adresa ei internă (0.0.0.0:3000), iar browserul trebuie să rămână pe domeniul site-ului.
 */
export async function GET() {
  await destroySession();
  return new Response(null, { status: 303, headers: { Location: "/" } });
}

export const POST = GET;

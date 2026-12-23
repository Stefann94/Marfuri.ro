import { getCurrentUser, safeNext } from "@/lib/auth";
import { markNotificationsRead } from "@/lib/inbox";

export const dynamic = "force-dynamic";

/**
 * „Marchează tot ca citit” din meniul de notificări: întoarce pe pagina de unde a venit.
 * Din pagina de unde vine se ia doar calea (safeNext o păstrează în site), iar răspunsul trimite doar calea, fără domeniu:
 * pe hosting, aplicația vede adresa ei internă (0.0.0.0:3000), nu domeniul site-ului.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (user) await markNotificationsRead(user.company.id);
  let next = "/";
  try {
    const back = new URL(req.headers.get("referer") ?? "/", "http://site");
    next = safeNext(back.pathname + back.search, "/");
  } catch {}
  return new Response(null, { status: 303, headers: { Location: next } });
}

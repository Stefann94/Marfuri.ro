/**
 * Cine poate folosi asistentul (butonul și ruta /api/asistent țin cont amândouă de asta).
 * Fără cheia Anthropic: nimeni. Cu ASISTENT_PENTRU_TOTI=1: toată lumea.
 * Altfel doar conturile din ASISTENT_CONTURI: e-mailurile lor, despărțite prin virgulă (perioada de test).
 */
export function asistentPermis(email?: string | null): boolean {
  if (!process.env.ANTHROPIC_API_KEY) return false;
  if (process.env.ASISTENT_PENTRU_TOTI === "1") return true;
  if (!email) return false;
  const conturi = (process.env.ASISTENT_CONTURI ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return conturi.includes(email.trim().toLowerCase());
}

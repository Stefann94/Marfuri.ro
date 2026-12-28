import Anthropic from "@anthropic-ai/sdk";
import { jsonSchemaOutputFormat } from "@anthropic-ai/sdk/helpers/json-schema";
import { getCurrentUser } from "@/lib/auth";
import { asistentPermis } from "@/lib/asistent/acces";
import { PLATI, SCHEMA_FORMULAR, instructiuniFormular, type CampuriFormular } from "@/lib/asistent/formular";
import { parametri } from "@/lib/asistent/unelte";
import { fmtNum } from "@/lib/format";
import { getRef } from "@/lib/ref";

const NU_E_TRANSPORT = "Nu putem ajuta cu acest aspect. Formularul se completează doar cu detaliile unui transport de marfă: de unde, până unde, când, ce marfă și câte tone.";
const NECLAR = "Cererea nu a fost înțeleasă. Exemplu: „12 tone de paleți de la Cluj la München, poimâine”.";

export const dynamic = "force-dynamic";

/**
 * Completarea formularului de marfă cu vocea: primește ce a spus omul (și, la o corectare, ce era deja completat)
 * și răspunde cu parametrii formularului (aceiași ca la /publica/marfa?…), ce a completat și ce mai lipsește.
 * Nu publică nimic: formularul se deschide completat, iar omul verifică și apasă singur „Publică cererea”.
 */
const MODEL = "claude-sonnet-5-5";
const PE_ZI = { cont: 60, total: 1500 };
const folosit = new Map<string, number>();
let ziua = "";
let total = 0;
function consuma(cheie: string) {
  const azi = new Date().toISOString().slice(0, 10);
  if (azi !== ziua) {
    ziua = azi;
    total = 0;
    folosit.clear();
  }
  const n = folosit.get(cheie) ?? 0;
  if (n >= PE_ZI.cont || total >= PE_ZI.total) return false;
  folosit.set(cheie, n + 1);
  total++;
  return true;
}

let client: Anthropic | null = null;
const fmtData = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("ro-RO", { weekday: "short", day: "numeric", month: "short" });

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ eroare: "Asistentul nu e pornit încă." }, { status: 503 });
  const user = await getCurrentUser().catch(() => null);
  if (!user || !asistentPermis(user.email)) return Response.json({ eroare: "Asistentul nu e disponibil încă." }, { status: 403 });

  const body = (await req.json().catch(() => null)) as { text?: unknown; actual?: unknown } | null;
  const spus = typeof body?.text === "string" ? body.text.replace(/\s+/g, " ").trim().slice(0, 800) : "";
  if (!spus) return Response.json({ eroare: "Spune ce vrei să publici." }, { status: 400 });
  // la „Corectează cu vocea”: ce e deja în formular (parametrii din adresă), ca modelul să schimbe doar ce spune acum
  const actual = typeof body?.actual === "string" ? body.actual.slice(0, 1500) : "";
  if (!consuma(`u${user.id}`)) return Response.json({ eroare: "Ai ajuns la limita de azi. Completează formularul de mână sau revino mâine." }, { status: 429 });

  const ref = await getRef();
  client ??= new Anthropic();
  const azi = new Date().toLocaleDateString("ro-RO", { weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "Europe/Bucharest" });
  const isoAzi = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Bucharest" });

  let c: CampuriFormular | null = null;
  try {
    const r = await client.messages.parse(
      {
        model: MODEL,
        max_tokens: 1500,
        // o împărțire în câmpuri: fără gândire înainte, ca să răspundă repede
        thinking: { type: "between_tools" },
        output_config: { effort: "low", format: jsonSchemaOutputFormat(SCHEMA_FORMULAR) },
        system: [{ type: "text", text: instructiuniFormular(ref), cache_control: { type: "ephemeral" } }],
        messages: [
          {
            role: "user",
            content: `Azi este ${azi} (${isoAzi}).${actual ? `\nCompletat deja (parametrii formularului): ${actual}` : ""}\nOmul a spus: „${spus}”`,
          },
        ],
      },
      { signal: req.signal },
    );
    if (r.stop_reason !== "refusal") c = r.parsed_output as CampuriFormular | null;
  } catch (err) {
    if (req.signal.aborted) return new Response(null, { status: 499 });
    console.error("formular:", err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
    return Response.json({ eroare: "Nu am putut completa formularul acum. Încearcă din nou." }, { status: 502 });
  }
  // mesajele de eroare sunt fixe, scrise aici: modelul alege doar motivul
  if (!c) return Response.json({ eroare: NECLAR }, { status: 422 });
  if (c.neinteles && !c.de_la_oras && !c.pana_la_oras && !c.marfa && !c.tone)
    return Response.json({ eroare: c.neinteles === "nu_e_transport" ? NU_E_TRANSPORT : NECLAR }, { status: 422 });

  // aceiași parametri ca formularul: ruta, data, tonele, camionul (la fel ca la asistent), plus restul
  const q = parametri(ref, { de_la_tara: c.de_la_tara, de_la_oras: c.de_la_oras, pana_la_tara: c.pana_la_tara, pana_la_oras: c.pana_la_oras, data: c.data, tone: c.tone, tip_camion: c.tip_camion });
  if (c.lungime && c.lungime > 0 && c.lungime <= 40) q.set("lungime", String(Math.round(c.lungime * 10) / 10));
  if (c.paleti && c.paleti > 0 && c.paleti <= 200) q.set("paleti", String(Math.round(c.paleti)));
  if (c.stivuibil) q.set("stivuibil", "1");
  if (c.marfa) q.set("marfa", c.marfa.trim().slice(0, 160));
  if (c.pret && c.pret > 0 && c.pret < 1_000_000) q.set("pret", String(Math.round(c.pret)));
  if (c.plata && (PLATI as readonly string[]).includes(c.plata)) q.set("plata", c.plata);
  if (c.detalii) q.set("detalii", c.detalii.trim().slice(0, 600));
  if (c.adr) q.set("adr", "1");
  if (c.temperatura) q.set("temp", "1");

  // ce s-a completat (pentru rezumat și pentru câmpurile marcate cu verde) și ce mai lipsește din cele obligatorii
  const veh = q.get("vehicul") ? ref.vehicleShort(q.get("vehicul")!) : "";
  const unde = (oras: string | null, tara: string | null) => oras || (tara ? ref.countryName(tara) : "");
  const rezumat = [
    q.get("oras_din") || q.get("din") || q.get("oras_spre") || q.get("spre") ? `${unde(q.get("oras_din"), q.get("din")) || "?"} → ${unde(q.get("oras_spre"), q.get("spre")) || "?"}` : "",
    q.get("data") ? `încărcare ${fmtData(q.get("data")!)}` : "",
    q.get("marfa") ?? "",
    q.get("tone") ? `${q.get("tone")!.replace(".", ",")} t` : "",
    q.get("lungime") ? `${q.get("lungime")!.replace(".", ",")} m` : "",
    q.get("paleti") ? `${q.get("paleti")} paleți` : "",
    veh,
    q.get("pret") ? `${fmtNum(Number(q.get("pret")))} €` : "",
    q.get("plata") ? `plata ${q.get("plata") === "La descărcare" ? "la descărcare" : `la ${q.get("plata")}`}` : "",
    q.get("adr") ? "ADR" : "",
    q.get("temp") ? "temperatură controlată" : "",
    q.get("stivuibil") ? "stivuibil" : "",
    q.get("detalii") ? "alte detalii" : "",
  ].filter(Boolean);
  const campuri = ["din_oras", "spre_oras", "data", "marfa", "tone", "lungime", "paleti", "vehicul", "pret", "plata", "detalii", "adr", "temp", "stivuibil"].filter((k) =>
    k === "din_oras" ? q.has("oras_din") || q.has("din") : k === "spre_oras" ? q.has("oras_spre") || q.has("spre") : k === "vehicul" ? q.has("vehicul") : q.has(k),
  );
  const lipsa = [
    !q.has("oras_din") && !q.has("din") ? "de unde" : "",
    !q.has("oras_spre") && !q.has("spre") ? "până unde" : "",
    !q.has("marfa") ? "ce transporți" : "",
    !q.has("tone") ? "greutatea" : "",
  ].filter(Boolean);

  return Response.json({ query: q.toString(), rezumat, campuri, lipsa });
}

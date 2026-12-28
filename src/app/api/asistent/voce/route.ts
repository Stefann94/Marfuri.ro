import { getCurrentUser } from "@/lib/auth";
import { asistentPermis } from "@/lib/asistent/acces";
// prescurtările (t, €/km, m³, °C, Str., nr., coduri de țară…) devin cuvinte, ca vocea să le citească firesc
import { deCitit } from "@/lib/asistent/pronuntie";

export const dynamic = "force-dynamic";

/**
 * Vocea asistentului: textul răspunsului, citit de o voce Azure (Microsoft) în română, trimis ca MP3.
 * Cheia stă doar pe server (AZURE_SPEECH_KEY, AZURE_SPEECH_REGION; vocea: AZURE_SPEECH_VOICE, implicit Emil).
 * Fără cheie, sau peste limită, răspunde cu eroare, iar fereastra citește cu vocea din browser.
 */
const VOCE_IMPLICITA = "ro-RO-EmilNeural";
const MAX_TEXT = 1500; // caractere pe răspuns

/** Caractere pe zi: în planul gratuit Azure (F0) intră 500.000 pe lună, adică ~16.000 pe zi. */
const PE_ZI = { cont: 6000, total: 15000 };
const folosit = new Map<string, number>();
let ziua = "";
let total = 0;
function consuma(cheie: string, n: number) {
  const azi = new Date().toISOString().slice(0, 10);
  if (azi !== ziua) {
    ziua = azi;
    total = 0;
    folosit.clear();
  }
  const deja = folosit.get(cheie) ?? 0;
  if (deja + n > PE_ZI.cont || total + n > PE_ZI.total) return false;
  folosit.set(cheie, deja + n);
  total += n;
  return true;
}

const xml = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** O propoziție, cerută direct de player (GET ?t=…): sunetul începe să se audă din primele bucăți care vin de la Azure. */
export async function GET(req: Request) {
  return sintetizeaza(req, new URL(req.url).searchParams.get("t"));
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { text?: unknown } | null;
  return sintetizeaza(req, body?.text);
}

async function sintetizeaza(req: Request, brut: unknown) {
  const cheie = process.env.AZURE_SPEECH_KEY;
  const regiune = process.env.AZURE_SPEECH_REGION;
  if (!cheie || !regiune) return Response.json({ eroare: "Vocea nu e pornită." }, { status: 503 });

  const user = await getCurrentUser().catch(() => null);
  if (!asistentPermis(user?.email)) return Response.json({ eroare: "Asistentul nu e disponibil încă." }, { status: 403 });

  const text = typeof brut === "string" ? brut.replace(/\s+/g, " ").trim().slice(0, MAX_TEXT) : "";
  if (!text) return Response.json({ eroare: "Nu e nimic de citit." }, { status: 400 });

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "necunoscut";
  if (!consuma(user ? `u${user.id}` : `ip${ip}`, text.length)) return Response.json({ eroare: "Limita vocii pe azi." }, { status: 429 });

  const voce = process.env.AZURE_SPEECH_VOICE || VOCE_IMPLICITA;
  const ssml = `<speak version="1.0" xml:lang="ro-RO"><voice name="${xml(voce)}">${xml(deCitit(text))}</voice></speak>`;
  const r = await fetch(`https://${regiune}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": cheie,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
      "User-Agent": "cargobursa-asistent",
    },
    body: ssml,
    signal: req.signal,
  }).catch(() => null);
  if (!r?.ok || !r.body) {
    console.error("voce azure:", r ? `${r.status} ${await r.text().catch(() => "")}`.slice(0, 300) : "fără răspuns");
    return Response.json({ eroare: "Vocea nu merge acum." }, { status: 502 });
  }
  return new Response(r.body, { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
}

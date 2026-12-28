import { getCurrentUser } from "@/lib/auth";
import { asistentPermis } from "@/lib/asistent/acces";

export const dynamic = "force-dynamic";

/**
 * Vocea omului în text, cu Azure (pentru browserele fără recunoaștere vocală: Brave, Firefox…).
 * Primește înregistrarea ca WAV (16 kHz, mono, 16 biți), făcută în browser, și răspunde { text }.
 * Aceleași chei ca vocea asistentului (AZURE_SPEECH_KEY, AZURE_SPEECH_REGION) și aceeași regulă de acces.
 */
const MAX_OCTETI = 44 + 16000 * 2 * 35; // ~35 s de vorbire
/** Secunde pe zi: planul gratuit Azure (F0) are 5 ore de recunoaștere pe lună, adică ~10 minute pe zi. */
const PE_ZI = { cont: 300, total: 600 };
const folosit = new Map<string, number>();
let ziua = "";
let total = 0;
function consuma(cheie: string, sec: number) {
  const azi = new Date().toISOString().slice(0, 10);
  if (azi !== ziua) {
    ziua = azi;
    total = 0;
    folosit.clear();
  }
  const deja = folosit.get(cheie) ?? 0;
  if (deja + sec > PE_ZI.cont || total + sec > PE_ZI.total) return false;
  folosit.set(cheie, deja + sec);
  total += sec;
  return true;
}

export async function POST(req: Request) {
  const cheie = process.env.AZURE_SPEECH_KEY;
  const regiune = process.env.AZURE_SPEECH_REGION;
  if (!cheie || !regiune) return Response.json({ eroare: "Recunoașterea vocii nu e pornită." }, { status: 503 });

  const user = await getCurrentUser().catch(() => null);
  if (!asistentPermis(user?.email)) return Response.json({ eroare: "Asistentul nu e disponibil încă." }, { status: 403 });

  const sunet = await req.arrayBuffer().catch(() => null);
  if (!sunet || sunet.byteLength < 44 + 3200) return Response.json({ eroare: "Înregistrarea e prea scurtă." }, { status: 400 });
  if (sunet.byteLength > MAX_OCTETI) return Response.json({ eroare: "Înregistrarea e prea lungă." }, { status: 413 });
  // doar WAV: „RIFF” … „WAVE”
  const cap = new Uint8Array(sunet, 0, 12);
  if (String.fromCharCode(...cap.slice(0, 4)) !== "RIFF" || String.fromCharCode(...cap.slice(8, 12)) !== "WAVE") return Response.json({ eroare: "Format necunoscut." }, { status: 415 });

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "necunoscut";
  const secunde = Math.ceil((sunet.byteLength - 44) / 32000);
  if (!consuma(user ? `u${user.id}` : `ip${ip}`, secunde)) return Response.json({ eroare: "Limita de azi pentru voce." }, { status: 429 });

  const r = await fetch(`https://${regiune}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=ro-RO&format=simple`, {
    method: "POST",
    headers: { "Ocp-Apim-Subscription-Key": cheie, "Content-Type": "audio/wav; codecs=audio/pcm; samplerate=16000", Accept: "application/json" },
    body: sunet,
    signal: req.signal,
  }).catch(() => null);
  const j = (await r?.json().catch(() => null)) as { RecognitionStatus?: string; DisplayText?: string } | null;
  if (!r?.ok || !j) {
    console.error("auz azure:", r ? r.status : "fără răspuns");
    return Response.json({ eroare: "Recunoașterea vocii nu merge acum." }, { status: 502 });
  }
  // Success = a înțeles; NoMatch / InitialSilenceTimeout = n-a auzit vorbire
  return Response.json({ text: j.RecognitionStatus === "Success" ? (j.DisplayText ?? "").trim() : "" });
}

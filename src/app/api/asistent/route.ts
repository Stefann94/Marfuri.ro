import Anthropic from "@anthropic-ai/sdk";
import { INSTRUCTIUNI } from "@/lib/asistent/instructiuni";
import { ruleaza, unelte, type Fisa } from "@/lib/asistent/unelte";
import { getCurrentUser } from "@/lib/auth";
import { getRef } from "@/lib/ref";
import { asistentPermis } from "@/lib/asistent/acces";

export const dynamic = "force-dynamic";

/** Modelul și cât de mult se gândește: la chat, „low” e destul și răspunde repede. */
const MODEL = "claude-sonnet-5-5";
const MAX_PASI = 6; // de câte ori poate folosi unelte într-un singur răspuns

/** Limite, ca să nu poată fi folosit abuziv (se resetează la miezul nopții sau când repornește aplicația). */
const PE_ZI = { vizitator: 30, cont: 120, total: 3000 };
const folosit = new Map<string, number>();
let ziua = "";
let total = 0;
function consuma(cheie: string, limita: number) {
  const azi = new Date().toISOString().slice(0, 10);
  if (azi !== ziua) {
    ziua = azi;
    total = 0;
    folosit.clear();
  }
  const n = folosit.get(cheie) ?? 0;
  if (n >= limita || total >= PE_ZI.total) return false;
  folosit.set(cheie, n + 1);
  total++;
  return true;
}

type MesajUI = { rol: "user" | "asistent"; text: string };

/** Ce trimite serverul spre fereastra de chat: câte un obiect JSON pe rând. */
type Eveniment =
  | { t: "text"; v: string }
  | { t: "caut"; v: string }
  | { t: "fise"; v: Fisa[] }
  | { t: "link"; v: { text: string; href: string } }
  | { t: "gata" }
  | { t: "eroare"; v: string }
  /** doar în dezvoltare: consumul fiecărui pas, ca să măsurăm costul (fereastra îl ignoră) */
  | { t: "consum"; v: { model: string; intrare: number; cacheCitit: number; cacheScris: number; iesire: number } };

const CE_FACE: Record<string, string> = {
  cauta_marfuri: "Caut mărfuri…",
  cauta_camioane: "Caut camioane libere…",
  verifica_firma: "Verific firma la ANAF…",
  link_publicare: "Pregătesc formularul…",
};

let client: Anthropic | null = null;

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ eroare: "Asistentul nu e pornit încă." }, { status: 503 });

  const body = (await req.json().catch(() => null)) as { mesaje?: MesajUI[] } | null;
  // doar textul conversației, ultimele 16 mesaje, fiecare scurtat; trebuie să înceapă și să se termine cu omul
  const mesaje = (Array.isArray(body?.mesaje) ? body.mesaje : [])
    .filter((m) => (m?.rol === "user" || m?.rol === "asistent") && typeof m.text === "string" && m.text.trim())
    .slice(-16)
    .map((m) => ({ role: m.rol === "user" ? ("user" as const) : ("assistant" as const), content: m.text.trim().slice(0, 2000) }));
  while (mesaje.length && mesaje[0].role !== "user") mesaje.shift();
  if (!mesaje.length || mesaje.at(-1)!.role !== "user") return Response.json({ eroare: "Scrie o întrebare." }, { status: 400 });

  const user = await getCurrentUser().catch(() => null);
  // în perioada de test răspunde doar conturilor de test (ca butonul); restul nu consumă credit
  if (!asistentPermis(user?.email)) return Response.json({ eroare: "Asistentul nu e disponibil încă." }, { status: 403 });
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "necunoscut";
  if (!consuma(user ? `u${user.id}` : `ip${ip}`, user ? PE_ZI.cont : PE_ZI.vizitator))
    return Response.json({ eroare: "Ai ajuns la limita de mesaje pentru azi. Revino mâine sau caută direct în site." }, { status: 429 });

  client ??= new Anthropic();
  const ref = await getRef();
  const tools = unelte(ref);
  const azi = new Date().toLocaleDateString("ro-RO", { weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "Europe/Bucharest" });
  const isoAzi = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Bucharest" });

  // istoricul doar crește în timpul răspunsului (se adaugă pașii cu unelte), deci partea fixă rămâne în cache
  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [
    ...mesaje,
    {
      role: "system",
      content: `Azi este ${azi} (${isoAzi}). ${user ? `Omul e logat, cu firma „${user.company.name}”.` : "Omul nu e logat."}`,
    },
  ];

  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      const trimite = (e: Eveniment) => ctrl.enqueue(enc.encode(JSON.stringify(e) + "\n"));
      try {
        for (let pas = 0; pas < MAX_PASI; pas++) {
          const s = client!.beta.messages.stream(
            {
              model: MODEL,
              max_tokens: 64000,
              output_config: { effort: "low" },
              betas: ["server-side-fallback-2026-07-01"],
              fallbacks: "default",
              cache_control: { type: "ephemeral" },
              system: [{ type: "text", text: INSTRUCTIUNI, cache_control: { type: "ephemeral" } }],
              tools,
              messages,
            },
            { signal: req.signal },
          );
          s.on("text", (d) => trimite({ t: "text", v: d }));
          const msg = await s.finalMessage();
          if (process.env.NODE_ENV === "development") {
            const u = msg.usage;
            trimite({ t: "consum", v: { model: msg.model, intrare: u.input_tokens, cacheCitit: u.cache_read_input_tokens ?? 0, cacheScris: u.cache_creation_input_tokens ?? 0, iesire: u.output_tokens } });
          }

          if (msg.stop_reason === "refusal") {
            trimite({ t: "text", v: "\n\nNu pot ajuta cu asta. Te pot ajuta cu mărfuri, camioane, firme sau cu folosirea site-ului." });
            break;
          }
          const apeluri = msg.content.filter((b): b is Anthropic.Beta.Messages.BetaToolUseBlock => b.type === "tool_use");
          if (!apeluri.length) break;
          // un apel tăiat la limita de lungime nu se rulează
          if (msg.stop_reason === "max_tokens") break;

          messages.push({ role: "assistant", content: msg.content });
          const rezultate: Anthropic.Beta.Messages.BetaToolResultBlockParam[] = [];
          for (const a of apeluri) {
            trimite({ t: "caut", v: CE_FACE[a.name] ?? "Caut…" });
            try {
              const r = await ruleaza(a.name, a.input);
              if (r.fise?.length) trimite({ t: "fise", v: r.fise });
              if (r.link) trimite({ t: "link", v: r.link });
              for (const l of r.linkuri ?? []) trimite({ t: "link", v: l });
              rezultate.push({ type: "tool_result", tool_use_id: a.id, content: r.pentruModel });
            } catch {
              rezultate.push({ type: "tool_result", tool_use_id: a.id, content: "Căutarea nu a mers acum (eroare în site).", is_error: true });
            }
          }
          messages.push({ role: "user", content: rezultate });
        }
        trimite({ t: "gata" });
      } catch (err) {
        if (!req.signal.aborted) {
          console.error("asistent:", err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
          trimite({
            t: "eroare",
            v: err instanceof Anthropic.RateLimitError ? "Asistentul e foarte căutat acum. Încearcă în câteva secunde." : "Asistentul nu poate răspunde acum. Încearcă din nou puțin mai târziu.",
          });
        }
      } finally {
        ctrl.close();
      }
    },
  });

  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}

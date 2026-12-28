import Anthropic from "@anthropic-ai/sdk";
import { jsonSchemaOutputFormat } from "@anthropic-ai/sdk/helpers/json-schema";
import { getCurrentUser } from "@/lib/auth";
import { asistentPermis } from "@/lib/asistent/acces";
import { ACTIUNI, PAGINI, SCHEMA, instructiuniNavigare, type Decizie } from "@/lib/asistent/navigare";
import { parametri, ruleaza } from "@/lib/asistent/unelte";
import { getRef, type Ref } from "@/lib/ref";

export const dynamic = "force-dynamic";

/**
 * Navigarea cu AI: primește ce a spus omul la microfon și răspunde unde îl duce.
 * - { tip: "du", href, mesaj } – merge direct acolo (lista cu rezultate, formularul completat, o pagină);
 * - { tip: "intreaba", ce, titlu, ruta, mesaj, da } – n-a găsit nimic: întreabă dacă îl ajută cu publicarea (Da / Nu / Continuă);
 * - { tip: "neclar", mesaj } – n-a înțeles; omul poate spune din nou sau continua în chat.
 */
const MODEL = "claude-sonnet-5-5";
const PE_ZI = { cont: 150, total: 3000 };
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

/** „5 mărfuri”, „20 de mărfuri”, „o marfă” */
const cate = (n: number, unu: string, multe: string) => (n === 1 ? `o ${unu}` : `${n}${n % 100 >= 20 || n % 100 === 0 ? " de" : ""} ${multe}`);
const cateM = (n: number, unu: string, multe: string) => (n === 1 ? `un ${unu}` : `${n}${n % 100 >= 20 || n % 100 === 0 ? " de" : ""} ${multe}`);

/** „de la Cluj-Napoca spre Olanda”, „din România spre Germania”, „spre Italia” sau gol */
function ruta(ref: Ref, q: URLSearchParams) {
  const od = q.get("oras_din");
  const a = od ? `de la ${od}` : q.get("din") ? `din ${ref.countryName(q.get("din"))}` : "";
  const b = q.get("oras_spre") || (q.get("spre") ? ref.countryName(q.get("spre")) : "");
  return [a, b ? `spre ${b}` : ""].filter(Boolean).join(" ");
}

/** „Cluj-Napoca → Olanda”, „România → Germania”, „oriunde → Italia” (pentru fereastră) */
function rutaScurt(ref: Ref, q: URLSearchParams) {
  const a = q.get("oras_din") || (q.get("din") ? ref.countryName(q.get("din")) : "");
  const b = q.get("oras_spre") || (q.get("spre") ? ref.countryName(q.get("spre")) : "");
  return a || b ? `${a || "oriunde"} → ${b || "oriunde"}` : "";
}

export async function POST(req: Request) {
  try {
    return await navigheaza(req);
  } catch (err) {
    console.error("navigare:", err);
    // pe localhost arătăm și cauza, ca să se poată repara
    return Response.json({ eroare: process.env.NODE_ENV === "development" ? String(err) : "Asistentul nu poate răspunde acum. Încearcă din nou." }, { status: 500 });
  }
}

async function navigheaza(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ eroare: "Asistentul nu e pornit încă." }, { status: 503 });
  const user = await getCurrentUser().catch(() => null);
  if (!asistentPermis(user?.email)) return Response.json({ eroare: "Asistentul nu e disponibil încă." }, { status: 403 });

  const body = (await req.json().catch(() => null)) as { text?: unknown } | null;
  const spus = typeof body?.text === "string" ? body.text.replace(/\s+/g, " ").trim().slice(0, 500) : "";
  if (!spus) return Response.json({ eroare: "Spune unde vrei să mergi." }, { status: 400 });
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "necunoscut";
  if (!consuma(user ? `u${user.id}` : `ip${ip}`)) return Response.json({ eroare: "Ai ajuns la limita de azi. Revino mâine." }, { status: 429 });

  const ref = await getRef();
  client ??= new Anthropic();
  const azi = new Date().toLocaleDateString("ro-RO", { weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "Europe/Bucharest" });
  const isoAzi = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Bucharest" });

  let d: Decizie | null = null;
  try {
    const r = await client.messages.parse(
      {
        model: MODEL,
        max_tokens: 1024,
        // o alegere simplă: fără gândire înainte, ca să răspundă repede
        thinking: { type: "between_tools" },
        output_config: { effort: "low", format: jsonSchemaOutputFormat(SCHEMA) },
        system: [{ type: "text", text: instructiuniNavigare(ref), cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: `Azi este ${azi} (${isoAzi}). Omul a spus: „${spus}”` }],
      },
      { signal: req.signal },
    );
    if (r.stop_reason !== "refusal") d = r.parsed_output as Decizie | null;
  } catch (err) {
    if (req.signal.aborted) return new Response(null, { status: 499 });
    console.error("navigare:", err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
    return Response.json({ eroare: "Asistentul nu poate răspunde acum. Încearcă din nou." }, { status: 502 });
  }

  // toate textele de aici sunt fixe, scrise în cod: modelul alege doar acțiunea și filtrele
  const neclar = (mesaj?: string) => Response.json({ tip: "neclar", mesaj: mesaj || "Nu am înțeles exact unde vrei să mergi. Spune din nou, de exemplu „mărfuri de la Cluj spre Olanda”." });
  if (!d || !ACTIUNI.includes(d.actiune)) return neclar();
  const filtre = { de_la_tara: d.de_la_tara, de_la_oras: d.de_la_oras, pana_la_tara: d.pana_la_tara, pana_la_oras: d.pana_la_oras, data: d.data, tone: d.tone, tip_camion: d.tip_camion };

  switch (d.actiune) {
    case "marfuri":
    case "camioane": {
      const marfa = d.actiune === "marfuri";
      const r = await ruleaza(marfa ? "cauta_marfuri" : "cauta_camioane", filtre);
      const n = Number((JSON.parse(r.pentruModel) as { total?: number }).total ?? 0);
      const q = parametri(ref, filtre);
      const unde = ruta(ref, q);
      const lista = `${marfa ? "/marfuri" : "/camioane"}${q.size ? `?${q}` : ""}`;
      if (n > 0)
        return Response.json({ tip: "du", href: lista, mesaj: `Am găsit ${marfa ? cate(n, "marfă", "mărfuri") : cateM(n, "camion liber", "camioane libere")}${unde ? ` ${unde}` : ""}.` });
      // nimic pe ruta asta: îl ajutăm să publice ce i-ar aduce oferte (camionul liber, respectiv marfa)
      const pub = await ruleaza("link_publicare", { tip: marfa ? "camion" : "marfa", ...filtre });
      return Response.json({
        tip: "intreaba",
        ce: marfa ? "marfuri" : "camioane",
        titlu: marfa ? "Nu am găsit mărfuri" : "Nu am găsit camioane libere",
        ruta: rutaScurt(ref, q),
        // pentru vocea care citește întrebarea (fereastra arată ruta separat)
        titluVoce: marfa ? `Nu am găsit mărfuri${unde ? ` ${unde}` : ""}` : `Nu am găsit camioane libere${unde ? ` ${unde}` : ""}`,
        mesaj: marfa
          ? "Cererea ta nu poate fi îndeplinită acum. Vrei să te ajut să anunți un camion liber pe ruta asta, ca firmele cu marfă să te găsească?"
          : "Cererea ta nu poate fi îndeplinită acum. Vrei să te ajut să publici marfa pe ruta asta, ca transportatorii să te găsească?",
        da: { text: marfa ? "Da, anunță camionul" : "Da, publică marfa", href: pub.link?.href ?? (marfa ? "/publica/camion" : "/publica/marfa") },
      });
    }
    case "publica_marfa":
    case "publica_camion": {
      const pub = await ruleaza("link_publicare", { tip: d.actiune === "publica_camion" ? "camion" : "marfa", ...filtre });
      return Response.json({ tip: "du", href: pub.link?.href, mesaj: "Am completat formularul cu ce ai spus. Verifică datele și apasă „Publică”." });
    }
    case "firma": {
      if (!d.cui) return Response.json({ tip: "du", href: "/firme", mesaj: "Îți arăt firmele. Scrie CUI-ul firmei ca s-o verifici." });
      const r = await ruleaza("verifica_firma", { cui: d.cui });
      const f = r.fise?.[0];
      if (!f) return neclar(r.pentruModel.startsWith("{") ? undefined : r.pentruModel);
      return Response.json({ tip: "du", href: f.href, mesaj: `Îți arăt firma ${f.titlu}.` });
    }
    case "pagina": {
      const p = d.pagina ? PAGINI[d.pagina] : undefined;
      if (!p) return neclar();
      return Response.json({ tip: "du", href: p.href, mesaj: `Te duc la ${p.nume}.` });
    }
    case "altceva":
      return Response.json({
        tip: "neclar",
        titlu: "Nu putem ajuta cu asta",
        mesaj: "Nu putem ajuta cu acest aspect. Navigarea duce doar la paginile site-ului: mărfuri, camioane libere, firme sau publicarea unei curse.",
      });
    default:
      return neclar();
  }
}

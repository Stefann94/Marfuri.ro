import Anthropic from "@anthropic-ai/sdk";
import { jsonSchemaOutputFormat } from "@anthropic-ai/sdk/helpers/json-schema";
import { getCurrentUser } from "@/lib/auth";
import { asistentPermis } from "@/lib/asistent/acces";
import { ECHIPAMENT, PLATI, SCHEMA_CAMION, SCHEMA_FORMULAR, instructiuniCamion, instructiuniFormular, type CampuriCamion, type CampuriFormular } from "@/lib/asistent/formular";
import { parametri } from "@/lib/asistent/unelte";
import { fmtNum } from "@/lib/format";
import { getRef } from "@/lib/ref";

const NU_E_TRANSPORT = "Nu putem ajuta cu acest aspect. Formularul se completează doar cu detaliile unui transport de marfă: de unde, până unde, când, ce marfă și câte tone.";
const NECLAR = "Cererea nu a fost înțeleasă. Exemplu: „12 tone de paleți de la Cluj la München, poimâine”.";
const NU_E_WHATSAPP = "Nu putem ajuta cu acest aspect. Aici se lipesc doar mesaje despre o marfă de transportat sau despre un camion liber.";
/** „Lipește din WhatsApp”: ce fel de cerere e mesajul (fix, ca să rămână în cache). */
const SCHEMA_FEL = { type: "object", additionalProperties: false, required: ["fel"], properties: { fel: { type: "string", enum: ["marfa", "camion", "altceva"] } } } as const;
const INSTRUCTIUNI_FEL = `Primești un mesaj lipit dintr-un grup de WhatsApp al firmelor de transport. Spui ce fel de anunț e:
- „marfa” – cineva are o marfă de transportat și caută camion (ex. „caut camion 12 t Cluj–München”, „am 2 paleți de dus la Iași”, „marfă de la… la…”);
- „camion” – cineva are un camion liber și caută marfă (ex. „camion liber la Arad de mâine”, „disponibil prelată 24 t spre Germania”, „caut marfă pentru retur”);
- „altceva” – orice altceva (o întrebare, o glumă, alt subiect).
Mesajul poate avea greșeli, prescurtări sau iconițe; gândește-te ce vrea omul care l-a scris.`;
const NU_E_CAMION = "Nu putem ajuta cu acest aspect. Formularul se completează doar cu detaliile camionului liber: unde e, încotro merge, de când e liber, ce camion și câte tone duce.";
const NECLAR_CAMION = "Anunțul nu a fost înțeles. Exemplu: „Prelată de 24 de tone liberă la Arad de mâine, merge spre Germania”.";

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
/**
 * O dată AAAA-LL-ZZ doar dacă e între azi și peste 6 luni. Modelul mai greșește anul (ex. 2016 în loc de 2026):
 * păstrăm ziua și luna și luăm prima dată de după `dupa` (azi sau „liber de la”).
 */
function dataBuna(x: string | null, azi: string, dupa = azi) {
  if (!x || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return null;
  const an = Number(dupa.slice(0, 4));
  const zi = x.slice(4);
  x = `${an}${zi}` >= dupa ? `${an}${zi}` : `${an + 1}${zi}`;
  if (Number.isNaN(new Date(`${x}T12:00:00Z`).getTime()) || x < azi) return null;
  const max = new Date(`${azi}T12:00:00Z`);
  max.setUTCDate(max.getUTCDate() + 183);
  return x <= max.toISOString().slice(0, 10) ? x : null;
}
const fmtData = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("ro-RO", { weekday: "short", day: "numeric", month: "short" });

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ eroare: "Asistentul nu e pornit încă." }, { status: 503 });
  const user = await getCurrentUser().catch(() => null);
  if (!user || !asistentPermis(user.email)) return Response.json({ eroare: "Asistentul nu e disponibil încă." }, { status: 403 });

  const body = (await req.json().catch(() => null)) as { text?: unknown; actual?: unknown; tip?: unknown } | null;
  // formularul de pe care vine: marfa (implicit), camionul liber sau „auto” (Lipește din WhatsApp: își dă seama singur)
  const auto = body?.tip === "auto";
  let camion = body?.tip === "camion";
  const spus = typeof body?.text === "string" ? body.text.replace(/\s+/g, " ").trim().slice(0, auto ? 1500 : 800) : "";
  if (!spus) return Response.json({ eroare: "Spune ce vrei să publici." }, { status: 400 });
  // la „Corectează cu vocea”: ce e deja în formular (parametrii din adresă), ca modelul să schimbe doar ce spune acum
  const actual = typeof body?.actual === "string" ? body.actual.slice(0, 1500) : "";
  if (!consuma(`u${user.id}`)) return Response.json({ eroare: "Ai ajuns la limita de azi. Completează formularul de mână sau revino mâine." }, { status: 429 });

  const ref = await getRef();
  client ??= new Anthropic();
  const azi = new Date().toLocaleDateString("ro-RO", { weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "Europe/Bucharest" });
  const isoAzi = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Bucharest" });

  // mesaj lipit din WhatsApp: întâi ce fel de cerere e (marfă sau camion liber), apoi formularul potrivit
  if (auto) {
    let fel: string | null = null;
    try {
      const r = await client.messages.parse(
        {
          model: MODEL,
          max_tokens: 200,
          thinking: { type: "between_tools" },
          output_config: { effort: "low", format: jsonSchemaOutputFormat(SCHEMA_FEL) },
          system: [{ type: "text", text: INSTRUCTIUNI_FEL, cache_control: { type: "ephemeral" } }],
          messages: [{ role: "user", content: `Mesajul: „${spus}”` }],
        },
        { signal: req.signal },
      );
      if (r.stop_reason !== "refusal") fel = (r.parsed_output as { fel: string } | null)?.fel ?? null;
    } catch (err) {
      if (req.signal.aborted) return new Response(null, { status: 499 });
      console.error("formular (fel):", err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
      return Response.json({ eroare: "Nu am putut completa formularul acum. Încearcă din nou." }, { status: 502 });
    }
    if (fel !== "marfa" && fel !== "camion") return Response.json({ eroare: NU_E_WHATSAPP }, { status: 422 });
    camion = fel === "camion";
  }

  let c: CampuriFormular | null = null;
  let k: CampuriCamion | null = null;
  try {
    const r = await client.messages.parse(
      {
        model: MODEL,
        // gândește înainte să împartă textul în câmpuri (gândirea intră tot în max_tokens)
        max_tokens: 8000,
        output_config: { effort: "medium", format: jsonSchemaOutputFormat(camion ? SCHEMA_CAMION : SCHEMA_FORMULAR) },
        system: [{ type: "text", text: camion ? instructiuniCamion(ref) : instructiuniFormular(ref), cache_control: { type: "ephemeral" } }],
        messages: [
          {
            role: "user",
            content: `Azi este ${azi} (${isoAzi}).${actual ? `\nCompletat deja (parametrii formularului): ${actual}` : ""}\nOmul a spus: „${spus}”`,
          },
        ],
      },
      { signal: req.signal },
    );
    if (r.stop_reason !== "refusal" && r.stop_reason !== "max_tokens") {
      if (camion) k = r.parsed_output as CampuriCamion | null;
      else c = r.parsed_output as CampuriFormular | null;
    }
  } catch (err) {
    if (req.signal.aborted) return new Response(null, { status: 499 });
    console.error("formular:", err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
    return Response.json({ eroare: "Nu am putut completa formularul acum. Încearcă din nou." }, { status: 502 });
  }
  if (camion) return camionLiber(k, ref, isoAzi);

  // mesajele de eroare sunt fixe, scrise aici: modelul alege doar motivul
  if (!c) return Response.json({ eroare: NECLAR }, { status: 422 });
  if (c.neinteles && !c.de_la_oras && !c.pana_la_oras && !c.marfa && !c.tone)
    return Response.json({ eroare: c.neinteles === "nu_e_transport" ? NU_E_TRANSPORT : NECLAR }, { status: 422 });

  // aceiași parametri ca formularul: ruta, data, tonele, camionul (la fel ca la asistent), plus restul
  const q = parametri(ref, { de_la_tara: c.de_la_tara, de_la_oras: c.de_la_oras, pana_la_tara: c.pana_la_tara, pana_la_oras: c.pana_la_oras, data: dataBuna(c.data, isoAzi), tone: c.tone, tip_camion: c.tip_camion });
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

  return Response.json({ tip: "marfa", query: q.toString(), rezumat, campuri, lipsa });
}

/** Formularul de camion liber: parametrii lui (ca la /publica/camion?…), ce s-a completat și ce mai lipsește. */
function camionLiber(k: CampuriCamion | null, ref: Awaited<ReturnType<typeof getRef>>, azi: string) {
  if (!k) return Response.json({ eroare: NECLAR_CAMION }, { status: 422 });
  if (k.neinteles && !k.de_la_oras && !k.de_la_tara && !k.tip_camion && !k.capacitate)
    return Response.json({ eroare: k.neinteles === "nu_e_transport" ? NU_E_CAMION : NECLAR_CAMION }, { status: 422 });

  // ruta, data, tonele și tipul: aceiași parametri ca la marfă (data = „liber de la”, tone = capacitatea)
  const q = parametri(ref, {
    de_la_tara: k.de_la_tara,
    de_la_oras: k.de_la_oras,
    pana_la_tara: k.oriunde ? null : k.pana_la_tara,
    pana_la_oras: k.oriunde ? null : k.pana_la_oras,
    data: dataBuna(k.liber_de, azi),
    tone: k.capacitate,
    tip_camion: k.tip_camion,
  });
  const pana = dataBuna(k.liber_pana, azi, q.get("data") ?? azi);
  if (pana && pana >= (q.get("data") ?? azi)) q.set("liber_pana", pana);
  if (k.raza_km && k.raza_km > 0 && k.raza_km <= 2000) q.set("distanta", String(Math.round(k.raza_km)));
  if (k.oriunde) q.set("oriunde", "1");
  if (k.lungime && k.lungime > 0 && k.lungime <= 40) q.set("lungime", String(Math.round(k.lungime * 10) / 10));
  if (k.volum && k.volum > 0 && k.volum <= 200) q.set("volum", String(Math.round(k.volum)));
  if (k.nr_inmatriculare) q.set("nr", k.nr_inmatriculare.toUpperCase().replace(/\s+/g, " ").trim().slice(0, 15));
  const dotari = k.echipament.filter((x) => (ECHIPAMENT as readonly string[]).includes(x));
  if (dotari.length) q.set("echipament", [...new Set(dotari)].join("|"));
  if (k.pret_km && k.pret_km > 0 && k.pret_km < 20) q.set("pret_km", String(Math.round(k.pret_km * 100) / 100));
  if (k.pret_cursa && k.pret_cursa > 0 && k.pret_cursa < 1_000_000) q.set("pret_cursa", String(Math.round(k.pret_cursa)));
  if (k.detalii) q.set("detalii", k.detalii.trim().slice(0, 600));

  const unde = (oras: string | null, tara: string | null) => oras || (tara ? ref.countryName(tara) : "");
  const din = unde(q.get("oras_din"), q.get("din"));
  const spre = q.get("oriunde") ? "oriunde" : unde(q.get("oras_spre"), q.get("spre"));
  const rezumat = [
    din || spre ? `${din || "?"} → ${spre || "?"}` : "",
    q.get("distanta") ? `rază ${q.get("distanta")} km` : "",
    q.get("data") ? `liber de ${fmtData(q.get("data")!)}${q.get("liber_pana") ? ` până ${fmtData(q.get("liber_pana")!)}` : ""}` : "",
    q.get("vehicul") ? ref.vehicleShort(q.get("vehicul")!) : "",
    // tonele, doar dacă nu sunt deja în numele camionului („Dubă 3,5 t”)
    q.get("tone") && !(q.get("vehicul") && ref.vehicleShort(q.get("vehicul")!).includes(`${q.get("tone")!.replace(".", ",")} t`)) ? `${q.get("tone")!.replace(".", ",")} t` : "",
    q.get("lungime") ? `${q.get("lungime")!.replace(".", ",")} m` : "",
    q.get("volum") ? `${q.get("volum")} m³` : "",
    q.get("nr") ?? "",
    ...dotari,
    q.get("pret_km") ? `${q.get("pret_km")!.replace(".", ",")} €/km` : "",
    q.get("pret_cursa") ? `${fmtNum(Number(q.get("pret_cursa")))} € pe cursă` : "",
    q.get("detalii") ? "alte detalii" : "",
  ].filter(Boolean);
  const campuri = ["din_oras", "spre_oras", "distanta", "liber_de", "vehicul", "capacitate", "lungime", "volum", "nr", "echipament", "pret_km", "pret_cursa", "detalii"].filter((n) =>
    n === "din_oras" ? q.has("oras_din") || q.has("din")
    : n === "spre_oras" ? q.has("oras_spre") || q.has("spre") || q.has("oriunde")
    : n === "liber_de" ? q.has("data")
    : n === "capacitate" ? q.has("tone")
    : q.has(n),
  );
  const lipsa = [
    !q.has("oras_din") && !q.has("din") ? "unde e camionul" : "",
    !q.has("tone") ? "câte tone duce" : "",
  ].filter(Boolean);
  return Response.json({ tip: "camion", query: q.toString(), rezumat, campuri, lipsa });
}

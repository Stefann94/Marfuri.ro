import { getCurrentUser } from "@/lib/auth";
import { asistentPermis } from "@/lib/asistent/acces";
import { getLoad, getTruck } from "@/lib/queries";
import { getRef } from "@/lib/ref";
import { fmtDate, fmtInt, fmtNum } from "@/lib/format";
import { cerereDinText } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

/**
 * „Lipește din WhatsApp”: un mesaj trimis din site („Trimite pe WhatsApp”) are linkul cererii; din el luăm datele exacte,
 * fără AI, și răspundem cu parametrii formularului potrivit (marfă sau camion). Fără link: { ai: true } dacă contul are
 * asistentul, iar fereastra trimite textul la /api/asistent/formular, care își dă seama singur ce fel de cerere e.
 * Nu publică nimic: formularul se deschide completat, iar omul verifică și apasă singur „Publică”.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return Response.json({ eroare: "Intră în cont ca să folosești lipirea din WhatsApp." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.slice(0, 2000) : "";
  if (!text.trim()) return Response.json({ eroare: "Lipește mai întâi mesajul din WhatsApp." }, { status: 400 });

  const c = cerereDinText(text);
  if (!c) {
    if (asistentPermis(user.email)) return Response.json({ ai: true });
    return Response.json(
      { eroare: "Mesajul nu are un link de pe site. Deocamdată se completează automat doar mesajele trimise din site cu „Trimite pe WhatsApp”." },
      { status: 422 },
    );
  }

  const ref = await getRef();
  const azi = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Bucharest" });
  const q = new URLSearchParams();
  const rezumat: string[] = [];
  const campuri: string[] = ["din_oras", "spre_oras"];

  if (c.tip === "marfa") {
    const row = await getLoad(c.id);
    if (!row) return Response.json({ eroare: "Cererea din link nu mai există pe site." }, { status: 404 });
    const l = row.load;
    q.set("din", l.fromCountry);
    q.set("oras_din", l.fromCity);
    q.set("spre", l.toCountry);
    q.set("oras_spre", l.toCity);
    rezumat.push(`${l.fromCity} → ${l.toCity}`);
    // data veche nu se păstrează: formularul pornește de la azi
    if (l.loadDate >= azi) {
      q.set("data", l.loadDate);
      campuri.push("data");
      rezumat.push(`încărcare ${fmtDate(l.loadDate)}`);
    }
    if (l.goods) (q.set("marfa", l.goods), campuri.push("marfa"), rezumat.push(l.goods));
    if (l.weightT != null) (q.set("tone", String(l.weightT)), campuri.push("tone"), rezumat.push(`${fmtNum(l.weightT)} t`));
    if (l.ldm != null) (q.set("lungime", String(l.ldm)), campuri.push("lungime"), rezumat.push(`${fmtNum(l.ldm)} m`));
    q.set("vehicul", l.vehicle);
    campuri.push("vehicul");
    rezumat.push(ref.vehicleShort(l.vehicle));
    if (l.price) (q.set("pret", String(l.price)), campuri.push("pret"), rezumat.push(`${fmtInt(l.price)} €`));
    if (l.notes) (q.set("detalii", l.notes.slice(0, 600)), campuri.push("detalii"), rezumat.push("alte detalii"));
  } else {
    const row = await getTruck(c.id);
    if (!row) return Response.json({ eroare: "Camionul din link nu mai există pe site." }, { status: 404 });
    const t = row.truck;
    q.set("din", t.fromCountry);
    q.set("oras_din", t.fromCity);
    if (t.toCountry) q.set("spre", t.toCountry);
    if (t.toCity) q.set("oras_spre", t.toCity);
    if (!t.toCountry) q.set("oriunde", "1");
    rezumat.push(`${t.fromCity} → ${t.toCity ?? (t.toCountry ? ref.countryName(t.toCountry) : "oriunde")}`);
    if (t.availableFrom >= azi) {
      q.set("data", t.availableFrom);
      campuri.push("liber_de");
      if (t.availableTo && t.availableTo > t.availableFrom) q.set("liber_pana", t.availableTo);
      rezumat.push(`liber de ${fmtDate(t.availableFrom)}${q.get("liber_pana") ? ` până ${fmtDate(t.availableTo!)}` : ""}`);
    }
    q.set("vehicul", t.vehicle);
    campuri.push("vehicul");
    rezumat.push(ref.vehicleShort(t.vehicle));
    if (t.capacityT != null) (q.set("tone", String(t.capacityT)), campuri.push("capacitate"), rezumat.push(`${fmtNum(t.capacityT)} t`));
    if (t.ldm != null) (q.set("lungime", String(t.ldm)), campuri.push("lungime"), rezumat.push(`${fmtNum(t.ldm)} m`));
    if (t.notes) (q.set("detalii", t.notes.slice(0, 600)), campuri.push("detalii"), rezumat.push("alte detalii"));
  }
  return Response.json({ tip: c.tip, query: q.toString(), rezumat, campuri, lipsa: [] });
}

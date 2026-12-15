/*
 * Mesaje și notificări DE PROBĂ pentru contul de test, ca să se vadă paginile „Mesaje” și „Notificări”.
 * Rulează DOAR pe baza locală (refuză orice altă adresă). Șterge întâi conversațiile și notificările contului de test.
 *
 *   node --env-file-if-exists=.env.local scripts/proba-mesaje.ts [email]
 */
import postgres from "postgres";

const url = new URL(process.env.DATABASE_URL ?? "postgres://x@nowhere/x");
if (!["127.0.0.1", "localhost"].includes(url.hostname)) {
  console.error("✗ Scriptul pune date de probă doar în baza locală.");
  process.exit(1);
}
const sql = postgres(url.toString(), { max: 1, prepare: false });
const email = process.argv[2] ?? "firma@marfuri.ro";
const ago = (min: number) => new Date(Date.now() - min * 60_000);

await sql.begin(async (tx) => {
  const [me] = await tx`select company_id as id from users where email = ${email}`;
  if (!me) throw new Error(`Nu există utilizatorul ${email}`);
  const T = me.id as number;

  await tx`delete from messages where from_company_id = ${T} or to_company_id = ${T}`;
  await tx`delete from conversations where owner_company_id = ${T} or other_company_id = ${T}`;
  await tx`delete from notifications where company_id = ${T}`;

  const others = await tx`select id, name from companies where id <> ${T} order by verified_at nulls last, id limit 6`;
  const otherLoads = await tx`select id, company_id, from_city, to_city, from_country, to_country from loads where status = 'active' and company_id <> ${T} order by id limit 6`;
  const otherTrucks = await tx`select id, company_id, from_city from trucks where status = 'active' and company_id <> ${T} order by id limit 3`;
  const myLoads = await tx`select id, from_city, to_city from loads where company_id = ${T} and status = 'active' order by id desc limit 2`;

  type Line = [from: "eu" | "ei", min: number, body: string, extra?: { kind?: string; amount?: number; offer_status?: string; read?: boolean }];
  async function conv(ad: { load?: number; truck?: number }, owner: number, other: number, lines: Line[]) {
    const last = Math.min(...lines.map((l) => l[1]));
    const [c] = await tx`insert into conversations ${tx({
      load_id: ad.load ?? null,
      truck_id: ad.truck ?? null,
      owner_company_id: owner,
      other_company_id: other,
      created_at: ago(Math.max(...lines.map((l) => l[1]))),
      last_at: ago(last),
    })} returning id`;
    const them = owner === T ? other : owner;
    for (const [who, min, body, x] of lines) {
      const fromMe = who === "eu";
      await tx`insert into messages ${tx({
        conversation_id: c.id,
        from_company_id: fromMe ? T : them,
        to_company_id: fromMe ? them : T,
        kind: x?.kind ?? "text",
        body,
        amount: x?.amount ?? null,
        currency: x?.amount ? "EUR" : null,
        offer_status: x?.offer_status ?? null,
        created_at: ago(min),
        read_at: x?.read === false ? null : ago(min - 1),
      })}`;
    }
    return c.id as number;
  }

  let n = 0;
  // 1. pe o marfă a mea: o firmă întreabă și trimite o ofertă (aștept să răspund)
  if (myLoads[0] && others[0]) {
    await conv({ load: myLoads[0].id }, T, others[0].id, [
      ["ei", 95, "Bună ziua, avem o prelată liberă chiar în zonă de mâine seară. Marfa se poate stivui?"],
      ["eu", 80, "Nu, sunt paleți EUR care nu se pun unul peste altul. Descărcare cu rampă."],
      ["ei", 22, "Putem încărca dimineață, la 8:00. Plata la 30 de zile.", { kind: "offer", amount: 1850, offer_status: "pending", read: false }],
      ["ei", 21, "Șoferul are experiență pe ruta asta.", { read: false }],
    ]);
    n++;
  }
  // 2. pe marfa altei firme: am întrebat și am trimis o ofertă
  if (otherLoads[0]) {
    await conv({ load: otherLoads[0].id }, otherLoads[0].company_id, T, [
      ["eu", 300, "Bună ziua! Mai e disponibilă marfa? Am camion liber în zonă."],
      ["ei", 260, "Da, încă e. Ce preț ați cere?"],
      ["eu", 250, "Cu încărcare a doua zi dimineață.", { kind: "offer", amount: 1420, offer_status: "pending" }],
      ["ei", 64, "Mă uit și revin până diseară.", { read: false }],
    ]);
    n++;
  }
  // 3. pe un camion liber al altei firme
  if (otherTrucks[0]) {
    await conv({ truck: otherTrucks[0].id }, otherTrucks[0].company_id, T, [
      ["eu", 60 * 26, "Mai e liber camionul vineri?"],
      ["ei", 60 * 25, "Da, de vineri dimineață. Ce marfă aveți?"],
      ["eu", 60 * 24, "12 paleți, 9 t, descărcare în Viena."],
    ]);
    n++;
  }
  // 4. o cursă deja stabilită
  if (otherLoads[1]) {
    await conv({ load: otherLoads[1].id }, otherLoads[1].company_id, T, [
      ["eu", 60 * 72, "Vă pot face cursa joi.", { kind: "offer", amount: 980, offer_status: "accepted" }],
      ["ei", 60 * 71, "Firma a acceptat oferta de 980 €.", { kind: "system" }],
      ["ei", 60 * 70, "Vă trimit adresa exactă pe e-mail."],
      ["eu", 60 * 69, "Mulțumesc, trimit CMR-ul după încărcare."],
    ]);
    n++;
  }
  // 5. o întrebare scurtă, fără răspuns încă
  if (otherLoads[2]) {
    await conv({ load: otherLoads[2].id }, otherLoads[2].company_id, T, [["eu", 60 * 30, "Se poate încărca și luni dimineață?"]]);
    n++;
  }

  // o rută cu mărfuri de azi încolo, ca lista din notificare să nu fie goală
  const [r3] = await tx`select from_city, to_city, from_country, to_country from loads where status = 'active' and load_date >= current_date and company_id <> ${T} group by 1, 2, 3, 4 order by count(*) desc limit 1`;
  const route = r3 ? `${r3.from_city} → ${r3.to_city}` : "București → München";
  // „Vezi mărfurile” duce la lista filtrată pe rută (aceeași adresă ca pe prima pagină, la „Rutele tale”)
  const routeHref = r3 ? `/marfuri?${new URLSearchParams({ din: r3.from_country, spre: r3.to_country, oras_din: r3.from_city, oras_spre: r3.to_city, raza: "1" })}` : "/marfuri";
  const notes: Record<string, unknown>[] = [
    { kind: "pay", title: "Plata abonamentului n-a trecut", body: "Cardul a fost refuzat de bancă. Mai încercăm pe 18 decembrie.\nDacă nici atunci nu trece, abonamentul se oprește pe 20 decembrie.", href: "/cont", action: "Schimbă cardul", urgent: true, created_at: ago(40) },
    { kind: "plan", title: "Abonamentul Profesional expiră în 5 zile", body: "Pe 20 decembrie revii la contul gratuit: 3 anunțuri active și fără alerte pe rute.\nReînnoiește ca să păstrezi tot ce ai acum.", href: "/cont", action: "Reînnoiește", href2: "/cont", action2: "Vezi facturile", created_at: ago(38) },
    { kind: "load", title: `3 mărfuri noi pe ruta ta ${route}`, body: "Strânse într-o singură notificare. Cea mai bună: 24 t, încărcare vineri.", href: routeHref, action: "Vezi mărfurile", created_at: ago(70) },
    { kind: "offer", title: "Ofertă nouă: 1.850 €", body: "O firmă ți-a trimis o ofertă pentru marfa ta. Răspunde din mesaje.", href: "/cont/mesaje", action: "Deschide mesajele", created_at: ago(22) },
    { kind: "security", title: "Cineva a intrat în cont de pe un telefon nou", body: "Android, Cluj-Napoca, azi dimineață.\nDacă n-ai fost tu, schimbă parola acum.", href: "/cont", action: "Nu am fost eu", created_at: ago(60 * 5) },
    { kind: "pay", title: "Factura MRF-2026-0412 e gata", body: "149 lei · abonament Profesional, decembrie.", href: "/cont", action: "Descarcă PDF", created_at: ago(60 * 22), read_at: ago(60 * 20) },
    { kind: "verify", title: "Firma ta e verificată la ANAF", body: "Bifa verde apare acum lângă numele firmei, în toate anunțurile tale.", href: "/cont", action: "Vezi fișa firmei", created_at: ago(60 * 27), read_at: ago(60 * 26) },
    { kind: "doc", title: "Licența de transport expiră pe 29 decembrie", body: "Fără ea pierzi bifa „Verificat” de lângă numele firmei.", href: "/cont", action: "Încarcă licența nouă", created_at: ago(60 * 30) },
    { kind: "ad", title: "Anunțul tău expiră mâine", body: "A fost văzut de 86 de ori, 3 firme ți-au scris.", href: "/cont", action: "Prelungește 7 zile", href2: "/cont", action2: "Închide anunțul", created_at: ago(60 * 50), read_at: ago(60 * 49) },
    { kind: "rating", title: "O firmă te-a evaluat cu 5 ★", body: "„Plată la timp, comunicare foarte bună.”", created_at: ago(60 * 75), read_at: ago(60 * 70) },
    { kind: "news", title: "Nou: calculatorul LDM completează singur anunțul", body: "Pui paleții, iar lungimea și tonajul intră direct în formularul de marfă.", href: "/instrumente/calculator-ldm", action: "Încearcă-l", created_at: ago(60 * 96), read_at: ago(60 * 90) },
    { kind: "works", title: "Duminică, 21 dec., 02:00–03:00: site-ul se oprește o oră", body: "Facem lucrări la server. Anunțurile tale nu se pierd.", created_at: ago(60 * 100), read_at: ago(60 * 99) },
  ];
  for (const r of notes) await tx`insert into notifications ${tx({ company_id: T, read_at: null, ...r })}`;
  console.log(`✓ ${n} conversații și ${notes.length} notificări de probă pentru ${email} (doar local)`);
});
await sql.end();

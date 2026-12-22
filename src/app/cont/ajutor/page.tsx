import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { faqs } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { SITE } from "@/lib/site";
import { CI, ContCaseta, ContShell, ContTitlu } from "@/components/cont/ContShell";
import { CautaAjutor } from "@/components/cont/Formulare";
import { IC } from "@/components/cont/meniu";
import s from "@/components/cont/Cont.module.css";

export const metadata: Metadata = { title: "Ajutor", robots: { index: false, follow: false } };

/* întrebările despre cont, scrise aici (cele generale vin din baza de date, ca pe prima pagină) */
const CONT: [string, string][] = [
  ["Cum public o marfă sau un camion liber?", "Apasă „Publică” sus, alege „Caută camion” dacă ai marfă sau „Caută marfă” dacă ai camion liber, apoi completează ruta, data și ce încarci. Anunțul apare imediat pe listă, iar firmele interesate îți scriu în „Mesaje”."],
  ["Cum închid un anunț?", "În „Panoul meu”, la anunț, apasă „Închide”. Nu mai apare pe listă, dar conversațiile rămân."],
  ["Cum primesc mărfuri pe rutele mele?", "În „Zona și rutele mele” alege orașul tău și rutele pe care le faci des. Le folosim pentru prima pagină și pentru notificări."],
  ["Cum trimit un preț și ce se întâmplă când accept o ofertă?", "În conversație apasă „Trimite un preț”. Firma îl poate accepta, refuza sau poate trimite o contraofertă. După acceptare, amândouă firmele văd datele de contact în „Panoul meu”."],
  ["Cum schimb datele firmei?", "În „Firma mea” apasă „Modifică” la caseta pe care vrei s-o schimbi. Numele, CUI-ul și Nr. Reg. Com. vin de la ANAF și nu se pot schimba de mână."],
  ["Am uitat parola", "Sună-ne și te ajutăm să intri în cont. Dacă știi parola de acum, o poți schimba din „Setări”."],
];

export default async function AjutorPage() {
  const user = await requireUser("/cont/ajutor");
  const general = await db.select({ q: faqs.question, a: faqs.answer }).from(faqs).orderBy(asc(faqs.page), asc(faqs.sort));
  const Item = ({ q, a }: { q: string; a: string }) => (
    <details className={s.faq}>
      <summary>
        {q}
        <CI d={IC.sageata} size={18} />
      </summary>
      <p>{a}</p>
    </details>
  );
  return (
    <ContShell user={user} on="ajutor">
      <ContTitlu title="Ajutor" sub="Răspunsuri scurte la ce ne întreabă firmele cel mai des." />
      <CautaAjutor>
        <ContCaseta icon={IC.panou} title="Contul și anunțurile tale">
          {CONT.map(([q, a]) => (
            <Item key={q} q={q} a={a} />
          ))}
        </ContCaseta>
        {general.length > 0 && (
          <ContCaseta icon={IC.ajutor} title="Despre Mărfuri.ro">
            {general.map((f) => (
              <Item key={f.q} q={f.q} a={f.a} />
            ))}
          </ContCaseta>
        )}
      </CautaAjutor>
      <ContCaseta icon={IC.telefon} title="N-ai găsit răspunsul?">
        <div className={s.contact}>
          {SITE.phone && (
            <div>
              <small>Sună-ne</small>
              <a href={`tel:${SITE.phone.replace(/\s/g, "")}`}>
                <b>{SITE.phone}</b>
              </a>
              <p>luni–vineri, în timpul programului</p>
            </div>
          )}
          <div>
            <small>Ghiduri</small>
            <Link href="/ghiduri">
              <b>Ghiduri de transport</b>
            </Link>
            <p>CMR, cabotaj, documente</p>
          </div>
        </div>
      </ContCaseta>
    </ContShell>
  );
}

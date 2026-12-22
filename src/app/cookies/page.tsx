import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { Email, LegalShell, legal as s } from "@/components/legal/Legal";

export const metadata: Metadata = {
  title: "Politica de cookies",
  description: `Ce cookie-uri folosește ${SITE.name}: doar cele necesare pentru cont și pentru orașul ales, fără statistici și fără reclame.`,
  alternates: { canonical: "/cookies" },
};

export default function CookiesPage() {
  return (
    <LegalShell href="/cookies" title="Politica de cookies" sub="Folosim doar cookie-urile fără de care site-ul n-ar merge.">
      <h2>1. Ce sunt cookie-urile</h2>
      <p>
        Cookie-urile sunt fișiere mici pe care site-ul le pune în browserul tău, ca să țină minte ceva de la o pagină la alta: de exemplu, că ești în cont.
      </p>

      <h2>2. Ce cookie-uri folosim</h2>
      <p>
        {SITE.name} folosește <b>doar cookie-uri necesare</b>. Nu folosim cookie-uri de statistici, de reclame sau de la alte firme (rețele sociale, Google Analytics și altele).
      </p>
      <table className={s.table}>
        <thead>
          <tr>
            <th>Nume</th>
            <th>La ce folosește</th>
            <th>Cât ține</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>mf_sesiune</code>
            </td>
            <td>Te ține în cont după ce intri. Fără el ar trebui să scrii parola la fiecare pagină.</td>
            <td>30 de zile sau până ieși din cont</td>
          </tr>
          <tr>
            <td>
              <code>mf_oras</code>
            </td>
            <td>Ține minte orașul ales pe prima pagină, ca să-ți arătăm ofertele din apropiere. Se pune doar când alegi tu un oraș.</td>
            <td>180 de zile</td>
          </tr>
        </tbody>
      </table>
      <p>
        În plus, la mesaje, browserul ține minte pentru câteva clipe (în memoria filei, nu într-un cookie) din ce listă ai deschis o conversație, ca butonul „Înapoi” să te ducă
        în locul potrivit. Se șterge singur când închizi fila.
      </p>

      <h2>3. De ce nu îți cerem acordul</h2>
      <p>
        Legea (art. 4 alin. 5 din Legea 506/2004 și Directiva 2002/58/CE) nu cere acordul pentru cookie-urile strict necesare unui serviciu pe care l-ai cerut tu, cum sunt
        intrarea în cont și orașul ales. Dacă vom adăuga vreodată alte cookie-uri, îți vom cere acordul înainte.
      </p>

      <h2>4. Cum le ștergi sau le blochezi</h2>
      <p>
        Le poți șterge sau bloca din setările browserului (de obicei la „Confidențialitate” sau „Date de navigare”). Dacă blochezi <code>mf_sesiune</code>, nu vei putea rămâne
        în cont. Dacă ștergi <code>mf_oras</code>, prima pagină îți cere din nou orașul.
      </p>

      <h2>5. Întrebări</h2>
      <p>
        Scrie-ne la <Email />. Despre restul datelor pe care le folosim afli în <Link href="/confidentialitate">Politica de confidențialitate</Link>.
      </p>
    </LegalShell>
  );
}

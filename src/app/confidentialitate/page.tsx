import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { Email, LegalShell, Op, legal as s } from "@/components/legal/Legal";

export const metadata: Metadata = {
  title: "Politica de confidențialitate",
  description: `Ce date personale folosește ${SITE.name}, de ce, cât timp le păstrăm și ce drepturi ai.`,
  alternates: { canonical: "/confidentialitate" },
};

export default function ConfidentialitatePage() {
  return (
    <LegalShell href="/confidentialitate" title="Politica de confidențialitate" sub="Ce date folosim, de ce și ce drepturi ai.">
      <h2>1. Cine răspunde de datele tale</h2>
      <p>
        Operatorul datelor este <Op k="firma" label="denumirea firmei" />, CUI <Op k="cui" label="CUI" />, cu sediul în <Op k="sediu" label="sediul social" />. Pentru orice
        întrebare despre datele tale ne scrii la <Email />.
      </p>

      <h2>2. Ce date folosim</h2>
      <h3>Contul</h3>
      <ul>
        <li>numele tău, adresa de e-mail și telefonul;</li>
        <li>parola, păstrată doar criptat (nici noi nu o putem citi);</li>
        <li>datele firmei: CUI, denumire, Nr. Reg. Com., starea la ANAF, telefonul, e-mailul și site-ul firmei, dacă le scrii.</li>
      </ul>
      <h3>Ce publici și ce scrii</h3>
      <ul>
        <li>anunțurile de marfă și de camion liber, cu pozele lor;</li>
        <li>mesajele și ofertele de preț trimise altor firme;</li>
        <li>orașul și rutele tale, dacă le alegi, și setările notificărilor.</li>
      </ul>
      <h3>Date tehnice</h3>
      <ul>
        <li>
          adresa IP, doar când cineva greșește parola la intrarea în cont, ca să oprim încercările repetate (după 5 greșeli, intrarea de la acea adresă se oprește 24 de ore);
        </li>
        <li>cookie-ul care te ține în cont și cel cu orașul ales (detalii în <Link href="/cookies">Politica de cookies</Link>).</li>
      </ul>
      <p>Nu folosim programe de statistici sau de reclame și nu vindem datele nimănui.</p>

      <h2>3. De ce le folosim și pe ce temei</h2>
      <table className={s.table}>
        <thead>
          <tr>
            <th>Pentru ce</th>
            <th>Temeiul legal (GDPR)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Contul, publicarea anunțurilor, mesajele, ofertele și acceptarea curselor</td>
            <td>executarea contractului cu tine: termenii site-ului (art. 6 alin. 1 lit. b)</td>
          </tr>
          <tr>
            <td>Verificarea firmei la ANAF, siguranța conturilor, oprirea fraudelor și a încercărilor de spargere a parolelor</td>
            <td>interesul nostru legitim și al celorlalte firme de a lucra cu firme reale, în siguranță (art. 6 alin. 1 lit. f)</td>
          </tr>
          <tr>
            <td>Facturile și evidența contabilă, când vor exista abonamente plătite</td>
            <td>obligație legală (art. 6 alin. 1 lit. c)</td>
          </tr>
          <tr>
            <td>Răspunsul la întrebările și reclamațiile tale</td>
            <td>executarea contractului sau interesul legitim de a-ți răspunde (art. 6 alin. 1 lit. b și f)</td>
          </tr>
        </tbody>
      </table>

      <h2>4. Cine vede datele tale</h2>
      <ul>
        <li>
          <b>Oricine vizitează site-ul</b> vede anunțurile tale și pagina firmei: denumirea, CUI-ul, Nr. Reg. Com., orașul, dacă e verificată și datele de contact ale
          firmei pe care le completezi în „Firma mea” (telefon, e-mail, site).
        </li>
        <li>
          <b>Firma care acceptă un anunț de-al tău</b> (sau al cărei anunț îl accepți) vede numele și telefonul persoanei de contact de la acel anunț. Firmele cu care vorbești
          în „Mesaje” văd ce le scrii.
        </li>
        <li>
          <b>Furnizorii noștri</b> care țin site-ul și baza de date: <Op k="gazduire" label="furnizorul de găzduire și țara" />. Ei lucrează doar după instrucțiunile noastre și
          sunt obligați să păstreze datele în siguranță.
        </li>
        <li>
          <b>ANAF</b>: trimitem doar CUI-ul firmei, ca să aflăm denumirea și starea ei. Nu trimitem date despre tine.
        </li>
        <li>
          <b>Autoritățile</b>, doar când legea ne obligă.
        </li>
      </ul>
      <p>
        Dacă un furnizor ar ține datele în afara Spațiului Economic European, o facem doar cu garanțiile cerute de GDPR (de exemplu, clauzele contractuale standard ale Comisiei
        Europene).
      </p>

      <h2>5. Cât timp le păstrăm</h2>
      <ul>
        <li>datele contului și ale firmei: cât timp ai cont; după ce îl închizi, le ștergem în cel mult 30 de zile, cu excepția celor de mai jos;</li>
        <li>anunțurile și mesajele: cât timp există contul, ca să poți vedea istoricul curselor;</li>
        <li>adresa IP de la parolele greșite: cel mult 2 zile;</li>
        <li>pozele încărcate, dar nefolosite într-un anunț: cel mult 2 zile;</li>
        <li>sesiunea în cont: 30 de zile, sau până ieși din cont;</li>
        <li>facturile și documentele contabile: cât cere legea (de regulă 5 ani, după caz 10 ani).</li>
      </ul>

      <h2>6. Drepturile tale</h2>
      <p>Ai dreptul:</p>
      <ul>
        <li>să afli ce date avem despre tine și să primești o copie;</li>
        <li>să le corectezi (multe le poți schimba singur, din „Contul meu”);</li>
        <li>să ceri ștergerea lor sau închiderea contului;</li>
        <li>să ceri să le folosim doar în parte (restricționare);</li>
        <li>să le primești într-un format pe care îl poți da altcuiva (portabilitate);</li>
        <li>să te opui folosirii lor pe temeiul interesului legitim.</li>
      </ul>
      <p>
        Pentru oricare dintre ele scrie-ne la <Email />. Îți răspundem în cel mult o lună. Poți face și plângere la Autoritatea Națională de Supraveghere a Prelucrării Datelor cu
        Caracter Personal (B-dul G-ral Gheorghe Magheru 28-30, București,{" "}
        <a href="https://www.dataprotection.ro" target="_blank" rel="noopener noreferrer">
          www.dataprotection.ro
        </a>
        ).
      </p>

      <h2>7. Cum le protejăm</h2>
      <p>
        Site-ul merge doar pe conexiune criptată (HTTPS), parolele sunt păstrate criptat, iar accesul la baza de date îl au doar oamenii care lucrează la site. Încercările
        repetate de a ghici o parolă sunt oprite automat.
      </p>

      <h2>8. Copiii</h2>
      <p>Site-ul e făcut pentru firme. Nu e destinat persoanelor sub 18 ani și nu adunăm intenționat date despre ele.</p>

      <h2>9. Schimbări</h2>
      <p>Dacă schimbăm această politică, actualizăm data de sus. La schimbări importante te anunțăm pe site sau pe e-mail.</p>
    </LegalShell>
  );
}

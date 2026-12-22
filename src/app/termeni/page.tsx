import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { Email, LegalShell, Op } from "@/components/legal/Legal";

export const metadata: Metadata = {
  title: "Termeni și condiții",
  description: `Regulile de folosire ale ${SITE.name}: contul de firmă, anunțurile, acceptarea ofertelor și răspunderea.`,
  alternates: { canonical: "/termeni" },
};

export default function TermeniPage() {
  return (
    <LegalShell href="/termeni" title="Termeni și condiții" sub={`Regulile după care folosești ${SITE.name}.`}>
      <h2>1. Cine suntem</h2>
      <p>
        {SITE.name} este o bursă de transport marfă administrată de <Op k="firma" label="denumirea firmei" />, CUI <Op k="cui" label="CUI" />, Nr. Reg. Com.{" "}
        <Op k="regCom" label="Nr. Reg. Com." />, cu sediul în <Op k="sediu" label="sediul social" /> (numită mai jos „noi”). Ne poți scrie la <Email />.
      </p>
      <p>Folosind site-ul sau făcându-ți cont, ești de acord cu acești termeni. Dacă nu ești de acord, te rugăm să nu folosești site-ul.</p>

      <h2>2. Ce face platforma</h2>
      <p>
        {SITE.name} pune în legătură firmele care au marfă de transportat cu firmele care au camioane libere. Firmele publică anunțuri (mărfuri și camioane libere), își scriu
        prin mesaje, își trimit oferte de preț și acceptă curse.
      </p>
      <p>
        <b>Nu suntem parte în contractul de transport.</b> Contractul se încheie direct între cele două firme, care răspund pentru executarea lui: încărcare, transport, documente
        (CMR, licențe, asigurări), plată. Nu transportăm marfă, nu intermediem plăți și nu garantăm că o cursă va fi făcută.
      </p>

      <h2>3. Contul de firmă</h2>
      <ul>
        <li>Contul se face pentru o firmă, cu CUI-ul ei. Denumirea firmei o luăm de la ANAF, iar firmele active acolo primesc semnul „Verificată ANAF”.</li>
        <li>Semnul „Verificată ANAF” arată doar că firma există și e activă la ANAF. Nu este o garanție privind seriozitatea sau capacitatea ei de a face transportul.</li>
        <li>Datele pe care le scrii (nume, telefon, e-mail) trebuie să fie reale și ale tale sau ale firmei pe care o reprezinți.</li>
        <li>Răspunzi pentru tot ce se face din contul tău. Păstrează parola doar pentru tine și spune-ne imediat dacă crezi că a aflat-o altcineva.</li>
      </ul>

      <h2>4. Anunțurile</h2>
      <p>Când publici o marfă sau un camion liber:</p>
      <ul>
        <li>anunțul trebuie să fie real, actual și corect (rută, date, greutate, tip de camion, preț);</li>
        <li>ai dreptul să faci transportul sau să dai marfa la transport și ai documentele cerute de lege pentru asta (de exemplu, licența de transport);</li>
        <li>pozele trebuie să fie ale tale sau să ai dreptul să le folosești;</li>
        <li>închizi anunțul când nu mai e valabil.</li>
      </ul>
      <p>Nu ai voie să publici anunțuri false sau duplicate, mărfuri interzise de lege, date de contact ale altor persoane fără acordul lor sau conținut jignitor ori înșelător.</p>

      <h2>5. Mesaje, oferte de preț și acceptarea unei curse</h2>
      <ul>
        <li>Mesajele și ofertele de preț sunt între firme. Le folosești doar pentru cursa despre care e vorba în conversație.</li>
        <li>
          Când o ofertă e acceptată, anunțul se închide pentru celelalte firme, iar cele două firme își văd datele de contact. Din acel moment, înțelegerea dintre ele e treaba
          lor.
        </li>
        <li>Nu trimite prin mesaje date de card, parole sau alte informații pe care nu le-ai da unei firme necunoscute.</li>
      </ul>

      <h2>6. Prețul folosirii</h2>
      <p>
        Accesul la platformă se va face pe bază de abonament. Prețurile și condițiile de plată vor fi afișate pe pagina <Link href="/preturi">Prețuri</Link> înainte să fie
        cerute. Nu îți vom cere bani fără să știi dinainte cât și pentru ce.
      </p>

      <h2>7. Ce poate face un anunț sau un cont greșit</h2>
      <p>
        Putem ascunde sau șterge anunțuri și putem suspenda ori închide conturi care încalcă acești termeni, legea sau care par a fi folosite pentru fraudă. Când se poate, îți
        spunem de ce.
      </p>

      <h2>8. Răspunderea noastră</h2>
      <ul>
        <li>Ne străduim ca site-ul să meargă fără întreruperi, dar nu putem garanta asta (de exemplu, la lucrări sau probleme la furnizorii noștri).</li>
        <li>
          Nu răspundem pentru anunțurile, mesajele și datele scrise de firme, nici pentru felul în care acestea își respectă înțelegerile. Verifică firma cu care lucrezi
          înainte de cursă.
        </li>
        <li>Instrumentele de pe site (calculatoare, curs, prețul motorinei, restricții) sunt orientative. Verifică informația la sursa oficială înainte să iei o decizie.</li>
      </ul>

      <h2>9. Drepturile asupra site-ului</h2>
      <p>
        Numele {SITE.name}, logoul, textele, designul și codul site-ului ne aparțin. Nu ai voie să copiezi automat anunțurile sau datele firmelor (de exemplu, cu programe
        care descarcă site-ul) și nici să le folosești în alte baze de date.
      </p>

      <h2>10. Datele personale</h2>
      <p>
        Cum folosim datele tale scriem în <Link href="/confidentialitate">Politica de confidențialitate</Link>, iar despre cookie-uri, în{" "}
        <Link href="/cookies">Politica de cookies</Link>.
      </p>

      <h2>11. Schimbări ale termenilor</h2>
      <p>Putem schimba acești termeni. Data ultimei schimbări e scrisă sus. La schimbări importante te anunțăm pe site sau pe e-mail înainte să intre în vigoare.</p>

      <h2>12. Legea aplicabilă și reclamații</h2>
      <p>
        Acești termeni sunt guvernați de legea română. Pentru orice nemulțumire scrie-ne la <Email /> și îți răspundem în cel mult 30 de zile. Dacă nu ajungem la o înțelegere,
        neînțelegerea se rezolvă de instanțele competente de la sediul nostru.
      </p>
      <p>
        Consumatorii se pot adresa și Autorității Naționale pentru Protecția Consumatorilor, inclusiv pentru soluționarea alternativă a litigiilor:{" "}
        <a href="https://anpc.ro/ce-este-sal/" target="_blank" rel="noopener noreferrer">
          anpc.ro/ce-este-sal
        </a>
        .
      </p>
    </LegalShell>
  );
}

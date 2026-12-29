import Image, { type StaticImageData } from "next/image";
import { JsonLd } from "@/components/ui";
import { Phone, Truck } from "@/components/icons";
import { getCurrentUser } from "@/lib/auth";
import { listCountries } from "@/lib/places";
import { SITE } from "@/lib/site";
import ajutorImg from "../../../public/brand/acasa-ajutor.webp";
import camioaneImg from "../../../public/brand/acasa-camioane.webp";
import contImg from "../../../public/brand/acasa-cont.webp";
import depozitImg from "../../../public/brand/acasa-depozit.webp";
import incredereImg from "../../../public/brand/acasa-incredere.webp";
import soferImg from "../../../public/brand/acasa-sofer.webp";
import { Aproape } from "./Aproape";
import { CalculatorCursa } from "./CalculatorCursa";
import { ContulTau } from "./ContulTau";
import { VerificaFirma } from "./VerificaFirma";
import s from "./Sectiuni.module.css";

function Photo({ src, sizes, className = "" }: { src: StaticImageData; sizes: string; className?: string }) {
  return (
    <div className={`${s.photo} ${className}`}>
      <Image src={src} alt="" fill sizes={sizes} placeholder="blur" />
    </div>
  );
}

const STEPS: { photo: StaticImageData; title: string; text: string }[] = [
  { photo: contImg, title: "Faci cont", text: "Scrii CUI-ul, iar numele firmei vine singur de la ANAF." },
  { photo: depozitImg, title: "Cauți sau publici", text: "Filtrezi după oraș, dată și greutate. Sau publici oferta ta." },
  { photo: soferImg, title: "Accepți și suni", text: "Vezi telefonul firmei, iar oferta dispare pentru ceilalți." },
];

const FAQ = [
  { q: "Cât costă?", a: "Accesul se face pe bază de abonament. Prețurile apar în curând." },
  { q: "Cum verificați firmele?", a: "La înscriere verificăm CUI-ul la ANAF: firma trebuie să existe și să fie activă. Firmele verificate au un semn pe fiecare ofertă." },
  { q: "Pot trimite și o marfă mică?", a: "Da. Scrii greutatea, iar transportatorii cu loc liber pe ruta ta te pot suna." },
  { q: "În ce țări pot căuta?", a: "În România și în cea mai mare parte a Europei: Germania, Italia, Franța, Ungaria, Austria și altele." },
];

/** Tot ce e sub hero: ofertele din apropiere, contul (pentru cine e în cont), apoi un mozaic de casete: verificarea firmei, calculatorul, pașii, ajutor și întrebări. */
export async function Sectiuni() {
  const [countries, user] = await Promise.all([listCountries(), getCurrentUser()]);
  return (
    <div className={s.all} data-bucati data-fundal-cald data-lipit-subsol data-margine data-scalat data-scalare>
      <Aproape />
      {user && <ContulTau user={user} />}

      <section className={`${s.tile} ${s.red} ${s.after}`}>
        <h2>Verifică firma</h2>
        <p className={s.sub}>Scrii CUI-ul și vezi pe loc dacă e activă la ANAF. Nu ai nevoie de cont.</p>
        <VerificaFirma />
      </section>

      <section className={`${s.pic} ${s.trust} ${s.after}`}>
        <Photo src={incredereImg} sizes="(max-width: 767px) 125vw, min(860px, 56vw)" />
        <h3>Semnul „Verificată ANAF”</h3>
        <p>Îl primesc firmele cu CUI activ.</p>
      </section>

      <section className={`${s.tile} ${s.calculator}`}>
        <h2>Cât te costă cursa?</h2>
        <p className={s.sub}>Alege orașele și scrie cât consumă camionul.</p>
        <CalculatorCursa countries={countries} />
      </section>

      <section className={`${s.pic} ${s.direct}`}>
        <Photo src={camioaneImg} sizes="(max-width: 767px) 220vw, 960px" className={s.trucks} />
        <h3>Vorbești direct</h3>
        <p>După ce accepți oferta, vezi telefonul firmei.</p>
      </section>

      <section className={`${s.tile} ${s.dark}`}>
        <i aria-hidden>
          <Truck width={31} height={31} />
        </i>
        <div>
          <h3>Camioane și oferte</h3>
          <p>Vezi câte camioane are o firmă, ce oferte are acum și de când e pe site.</p>
        </div>
      </section>

      <h2 id="cum" className={s.title}>Cum găsești marfă sau camion</h2>
      <ol className={s.steps}>
        {STEPS.map(({ photo, title, text }, i) => (
          <li key={title} className={s.pic}>
            <Photo src={photo} sizes="(max-width: 767px) 160px, 580px" className={photo === soferImg ? s.driver : ""} />
            <i aria-hidden>{i + 1}</i>
            <div className={s.stepText}>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className={`${s.pic} ${s.help}`}>
        <Photo src={ajutorImg} sizes="(max-width: 767px) 140vw, min(620px, 41vw)" className={s.desk} />
        <h2>{SITE.phone ? "Ajutor la telefon" : "Întrebări frecvente"}</h2>
        {SITE.phone ? (
          <>
            <p>Te ajutăm să-ți faci cont sau să publici.</p>
            <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className={s.number}>
              <Phone width={32} height={32} />
              {SITE.phone}
            </a>
          </>
        ) : (
          <p>Apasă pe o întrebare ca să vezi răspunsul.</p>
        )}
      </section>

      <section id="intrebari" className={`${s.tile} ${s.faq}`}>
        <h2>Întrebări</h2>
        {FAQ.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          }}
        />
      </section>
    </div>
  );
}

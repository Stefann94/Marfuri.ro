import Image, { type StaticImageData } from "next/image";
import { JsonLd } from "@/components/ui";
import { Bolt, Phone } from "@/components/icons";
import { listCountries } from "@/lib/places";
import { SITE } from "@/lib/site";
import ajutorImg from "../../../public/brand/acasa-ajutor.webp";
import camioaneImg from "../../../public/brand/acasa-camioane.webp";
import contImg from "../../../public/brand/acasa-cont.webp";
import depozitImg from "../../../public/brand/acasa-depozit.webp";
import incredereImg from "../../../public/brand/acasa-incredere.webp";
import soferImg from "../../../public/brand/acasa-sofer.webp";
import { CalculatorCursa } from "./CalculatorCursa";
import { VerificaFirma } from "./VerificaFirma";
import s from "./Sectiuni.module.css";

function Photo({ src, sizes, className = "" }: { src: StaticImageData; sizes: string; className?: string }) {
  return (
    <div className={`${s.photo} ${className}`}>
      <Image src={src} alt="" fill sizes={sizes} placeholder="blur" />
    </div>
  );
}

// ajutorul la telefon se promite doar când există un număr
const HELP = SITE.phone
  ? { Icon: Phone, title: "Te ajută un om", text: "Dacă te încurci, suni și te ajutăm pas cu pas." }
  : { Icon: Bolt, title: "Ușor de folosit", text: "Butoane mari și cuvinte simple, și pe telefon." };

const STEPS: { photo: StaticImageData; title: string; text: string }[] = [
  { photo: contImg, title: "Faci cont", text: "Scrii CUI-ul, iar numele firmei vine singur de la ANAF." },
  { photo: depozitImg, title: "Cauți sau publici", text: "Alegi dintre oferte sau o pui pe a ta." },
  { photo: soferImg, title: "Vă sunați și pleci la drum", text: "Accepți oferta, vorbiți la telefon și stabiliți cursa." },
];

const FAQ = [
  { q: "Cât costă?", a: "Accesul se face pe bază de abonament. Prețurile apar în curând." },
  { q: "Cum știu că firma e serioasă?", a: "La înscriere verificăm CUI-ul la ANAF: firma trebuie să existe și să fie activă. Firmele verificate au un semn pe fiecare ofertă." },
  { q: "Pot trimite și o marfă mică?", a: "Da. Scrii greutatea, iar transportatorii cu loc liber pe ruta ta te pot suna." },
  { q: "În ce țări pot căuta?", a: "În România și în cea mai mare parte a Europei: Germania, Italia, Franța, Ungaria, Austria și altele." },
];

/** Tot ce e sub hero, ca un mozaic de casete, pe PC și pe telefon: calculator, de ce noi, verificarea firmei, cum funcționează, ajutor și întrebări. */
export async function Sectiuni() {
  const countries = await listCountries();
  return (
    <div className={s.all} data-fundal-cald data-lipit-subsol>
      <section className={`${s.tile} ${s.calculator}`}>
        <h2>Cât te costă cursa?</h2>
        <p className={s.sub}>Vezi pe loc câți kilometri sunt și cât dai pe motorină.</p>
        <CalculatorCursa countries={countries} />
      </section>

      <section className={`${s.pic} ${s.direct}`}>
        <Photo src={camioaneImg} sizes="(max-width: 767px) 230vw, 960px" className={s.trucks} />
        <h3>Vorbești direct</h3>
        <p>Fără comision la cursă. Suni și vă înțelegeți.</p>
      </section>

      <section className={`${s.tile} ${s.dark}`}>
        <i aria-hidden>
          <HELP.Icon width={31} height={31} />
        </i>
        <h3>{HELP.title}</h3>
        <p>{HELP.text}</p>
      </section>

      <section className={`${s.tile} ${s.red}`}>
        <h2>Verifică firma înainte să pleci la drum</h2>
        <p className={s.sub}>Scrii CUI-ul și vezi pe loc dacă e activă la ANAF. Nu ai nevoie de cont.</p>
        <VerificaFirma />
      </section>

      <section className={`${s.pic} ${s.trust}`}>
        <Photo src={incredereImg} sizes="(max-width: 767px) 150vw, 780px" />
        <h3>Firme verificate</h3>
        <p>Verificăm CUI-ul la ANAF. Știi cu cine lucrezi.</p>
      </section>

      <h2 className={s.title}>Cum funcționează</h2>
      <ol className={s.steps}>
        {STEPS.map(({ photo, title, text }, i) => (
          <li key={title} className={s.pic}>
            <Photo src={photo} sizes="(max-width: 767px) 110vw, 560px" />
            <i aria-hidden>{i + 1}</i>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>

      <section className={`${s.pic} ${s.help}`}>
        <Photo src={ajutorImg} sizes="(max-width: 767px) 150vw, 600px" className={s.desk} />
        <h2>Ai nevoie de ajutor?</h2>
        {SITE.phone ? (
          <>
            <p>Sună-ne și te ajutăm pas cu pas.</p>
            <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className={s.number}>
              <Phone width={34} height={34} />
              {SITE.phone}
            </a>
          </>
        ) : (
          <p>Aici găsești răspunsurile la cele mai dese întrebări.</p>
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

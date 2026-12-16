import { getImageProps, type StaticImageData } from "next/image";
import Link from "next/link";
import { ArrowDown, Box, Plus, Truck } from "@/components/icons";
import camionImg from "../../../public/brand/hero-camion.webp";
import marfaImg from "../../../public/brand/hero-marfa.webp";
import s from "./HeroAlege.module.css";

const EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/** Poza se descarcă doar pe PC și tabletă; telefonul are hero-ul lui (HomePhone). */
function Photo({ src }: { src: StaticImageData }) {
  const { props } = getImageProps({ src, alt: "", sizes: "125vw", quality: 75 });
  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={props.srcSet} sizes={props.sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={EMPTY} alt="" width={props.width} height={props.height} decoding="async" fetchPriority="high" className={s.photo} />
    </picture>
  );
}

const HALVES = [
  {
    cls: s.camion,
    img: camionImg,
    title: "Am camion",
    sub: "Găsește marfă sau lasă clienții să te găsească",
    see: { href: "/marfuri", label: "Vezi mărfuri", Icon: Box },
    publish: { href: "/publica/camion", label: "Anunță camionul liber" },
  },
  {
    cls: s.marfa,
    img: marfaImg,
    title: "Am marfă",
    sub: "Găsește un camion sau lasă transportatorii să te găsească",
    see: { href: "/camioane", label: "Vezi camioanele", Icon: Truck },
    publish: { href: "/publica/marfa", label: "Publică marfa" },
  },
];

/** La panta 1:4, o bandă de w px pe orizontală are grosimea w × 4/√17; așa marginile cad fix pe pixeli. */
const PERP = 4 / Math.sqrt(17);
/** Linia de pe mijloc: culoare, lățime pe orizontală (px), deplasare față de centru (px). */
const BAR: [string, number, number][] = [["#fff", 6, 0]];

/** Hero-ul primei pagini: alegi „Am camion” sau „Am marfă”. */
export function HeroAlege() {
  return (
    <section data-banda aria-labelledby="hero-titlu" className={s.hero}>
      <h1 id="hero-titlu" className="sr-only">Găsește marfă pentru camionul tău sau camion pentru marfa ta</h1>
      {HALVES.map(({ cls, img, title, sub, see, publish }) => (
        <div key={title} className={`${s.half} ${cls}`}>
          <Photo src={img} />
          <div aria-hidden className={s.shade} />
          <div className={s.in}>
            <h2 className={s.title}>{title}</h2>
            <p className={s.sub}>{sub}</p>
            <div className={s.acts}>
              <Link href={see.href} className={`${s.btn} ${s.red}`}>
                <see.Icon width={26} height={26} strokeWidth={2.2} />
                {see.label}
              </Link>
              <Link href={publish.href} className={`${s.btn} ${s.line}`}>
                <Plus width={19} height={19} strokeWidth={2.4} />
                {publish.label}
              </Link>
            </div>
          </div>
        </div>
      ))}
      {/* Linia dintre jumătăți: vectorială, ca marginile înclinate să fie netede */}
      <svg aria-hidden className={s.bar}>
        {BAR.map(([color, width, dx]) => (
          <line key={dx} x1="105%" y1="-5%" x2="-5%" y2="105%" stroke={color} strokeWidth={width * PERP} transform={`translate(${dx})`} />
        ))}
      </svg>
      {/* Pe PC hero-ul umple ecranul; semnul că pagina continuă dedesubt */}
      <a href="#aproape" className={s.jos}>
        <span className={s.josText}>Oferte mai jos</span>
        <span aria-hidden className={s.josIc}>
          <ArrowDown width={22} height={22} strokeWidth={2.4} />
        </span>
      </a>
    </section>
  );
}

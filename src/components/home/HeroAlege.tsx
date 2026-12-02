import Image from "next/image";
import Link from "next/link";
import { Box, Plus, Truck } from "@/components/icons";
import camionImg from "../../../public/brand/hero-camion.webp";
import marfaImg from "../../../public/brand/hero-marfa.webp";
import s from "./HeroAlege.module.css";

const HALVES = [
  {
    cls: s.camion,
    img: camionImg,
    title: "Am camion",
    sub: "Caut marfă pentru el",
    see: { href: "/am-camion-liber", label: "Vezi marfa", Icon: Box },
    publish: { href: "/cauta-marfa", label: "Anunță camionul liber" },
  },
  {
    cls: s.marfa,
    img: marfaImg,
    title: "Am marfă",
    sub: "Caut camion pentru ea",
    see: { href: "/am-marfa", label: "Vezi camioanele", Icon: Truck },
    publish: { href: "/cauta-camion", label: "Publică marfa" },
  },
];

/** La panta 1:4, o bandă de w px pe orizontală are grosimea w × 4/√17; așa marginile cad fix pe pixeli. */
const PERP = 4 / Math.sqrt(17);
/** Dunga de pe mijloc: culoare, lățime pe orizontală (px), deplasare față de centru (px). */
const BAR: [string, number, number][] = [
  ["#fff", 32, 0],
  ["var(--color-brand-600)", 14, -5],
  ["var(--color-graphite)", 6, 9],
];

/** Hero-ul primei pagini: alegi „Am camion” sau „Am marfă”. */
export function HeroAlege() {
  return (
    <section aria-labelledby="hero-titlu" className={s.hero}>
      <h1 id="hero-titlu" className="sr-only">Găsește marfă pentru camionul tău sau camion pentru marfa ta</h1>
      {HALVES.map(({ cls, img, title, sub, see, publish }) => (
        <div key={title} className={`${s.half} ${cls}`}>
          <Image src={img} alt="" priority placeholder="blur" sizes="(min-width: 1024px) 110vw, 150vw" className={s.photo} />
          <div aria-hidden className={s.shade} />
          <div className={s.in}>
            <h2 className={s.title}>{title}</h2>
            <p className={s.sub}>{sub}</p>
            <div className={s.acts}>
              <Link href={see.href} className={`group ${s.btn} ${s.red}`}>
                {/* strălucirea la hover, aceeași ca pe „Publică gratuit” din navbar */}
                <span aria-hidden className="absolute inset-0 -z-1 -skew-x-[10deg] overflow-hidden rounded-[6px]">
                  <span className="absolute inset-y-0 -left-[70px] w-11 bg-gradient-to-r from-white/0 via-white/50 to-white/0 motion-safe:group-hover:animate-[mf-shine_1.1s_ease-in-out_infinite]" />
                </span>
                <see.Icon width={26} height={26} strokeWidth={2.2} />
                {see.label}
              </Link>
              <Link href={publish.href} className={`${s.btn} ${s.line}`}>
                <Plus width={26} height={26} strokeWidth={2.2} />
                {publish.label}
              </Link>
            </div>
          </div>
        </div>
      ))}
      {/* Dunga dintre jumătăți: linii vectoriale, ca marginile înclinate să fie netede */}
      <svg aria-hidden className={s.bar}>
        {BAR.map(([color, width, dx]) => (
          <line key={dx} x1="105%" y1="-5%" x2="-5%" y2="105%" stroke={color} strokeWidth={width * PERP} transform={`translate(${dx})`} />
        ))}
      </svg>
    </section>
  );
}

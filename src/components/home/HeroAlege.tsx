import Link from "next/link";
import { ArrowDown, Box, Plus, Truck } from "@/components/icons";
import { PozaMare } from "@/components/PozaMare";
import camionImg from "../../../public/brand/hero-camion.webp";
import marfaImg from "../../../public/brand/hero-marfa.webp";
import s from "./HeroAlege.module.css";

/*
 * Cât de lată apare fiecare poză pe ecran (`sizes`), ca browserul să ia varianta potrivită, nu una de 2–4 ori mai mare.
 * De la 800 px jumătățile stau alăturate (pragul de 1024 px e pe pagina micșorată cu --z); înălțimea hero-ului ≈ ecranul − 320 px.
 * Camionul (2600×1103) umple înălțimea: lățimea = înălțimea × 2,36. Marfa (2528×1696) e 125% din jumătate,
 * sau înălțimea × 1,5 pe ecranele înalte. Formulele dau puțin mai mult decât trebuie, niciodată mai puțin.
 */
const HALVES = [
  {
    cls: s.camion,
    img: camionImg,
    sizes: "(min-width: 800px) max(960px, min(calc((100vh - 320px) * 2.36), 106vw)), 100vw",
    title: "Am camion",
    sub: "Găsește marfă sau lasă clienții să te găsească",
    see: { href: "/marfuri", label: "Vezi mărfuri", Icon: Box },
    publish: { href: "/publica/camion", label: "Anunță camionul liber" },
  },
  {
    cls: s.marfa,
    img: marfaImg,
    sizes: "(min-width: 800px) max(min(64vw, 1040px), calc((100vh - 320px) * 1.5)), 125vw",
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

/**
 * Cele două poze apar deodată, nu una după alta: până sunt descărcate și pregătite amândouă, rămân ascunse
 * (se vede fundalul închis de sub ele, ca până acum). Scriptul rulează cât se citește pagina; dacă ceva nu merge, le arată după 2,5 s.
 * Atributul stă pe <html> (are suppressHydrationWarning), ca React să nu-l vadă ca diferență.
 */
const DEODATA = `(function(){var h=document.documentElement,s=document.getElementById('hero-alege');if(!s||!matchMedia('(min-width:768px)').matches)return;
var a=[].slice.call(s.querySelectorAll('img')),n=0,gata=false;if(a.every(function(i){return i.complete}))return;
h.setAttribute('data-hero-astept','');
function arata(){if(gata)return;gata=true;h.removeAttribute('data-hero-astept')}
function una(){if(++n<a.length)return;Promise.all(a.map(function(i){return i.decode?i.decode().catch(function(){}):0})).then(arata,arata)}
a.forEach(function(i){if(i.complete)una();else{i.addEventListener('load',una,{once:true});i.addEventListener('error',una,{once:true})}});
setTimeout(arata,2500)})()`;

/** Hero-ul primei pagini: alegi „Am camion” sau „Am marfă”. */
export function HeroAlege() {
  return (
    <>
    <section id="hero-alege" data-banda aria-labelledby="hero-titlu" className={s.hero}>
      <h1 id="hero-titlu" className="sr-only">Găsește marfă pentru camionul tău sau camion pentru marfa ta</h1>
      {HALVES.map(({ cls, img, sizes, title, sub, see, publish }) => (
        <div key={title} className={`${s.half} ${cls}`}>
          {/* doar pe PC și tabletă; telefonul are hero-ul lui (HomePhone) */}
          <PozaMare src={img} sizes={sizes} media="(min-width: 768px)" className={s.photo} />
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
    <script dangerouslySetInnerHTML={{ __html: DEODATA }} />
    </>
  );
}

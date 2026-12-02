import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getCurrentUser, safeNext } from "@/lib/auth";
import { Check } from "@/components/icons";
import { LoginForm } from "./LoginForm";
import s from "./login.module.css";
import photo from "../../../../public/brand/intra-in-cont.webp";

export const metadata: Metadata = { title: "Intră în cont", robots: { index: false, follow: false } };

/* Dunga dintre poză și formular, ca în hero: culoare, lățime pe orizontală, deplasare (px); panta e 1:4. */
const BAR: [string, number, number][] = [
  ["#fff", 32, 0],
  ["var(--color-brand-600)", 14, -5],
  ["var(--color-graphite)", 6, 9],
];
const PERP = 4 / Math.sqrt(17);

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getCurrentUser()) redirect(next);
  return (
    <div className={s.page} data-fundal-cald data-lipit-subsol>
      <div className={s.photo}>
        <Image src={photo} alt="" priority placeholder="blur" sizes="(min-width: 1024px) 130vw, 110vw" className={s.img} />
        <div aria-hidden className={s.shade} />
        <p aria-hidden className={s.phoneTitle}>Intră în cont</p>
        <div className={s.text}>
          <h2>Marfă și camioane, într-un singur loc</h2>
          <ul>
            {["Publici gratuit marfă sau camion", "Vezi cine îți acceptă cererea", "Vezi ce firme sunt verificate"].map((t) => (
              <li key={t}>
                <i>
                  <Check width={19} height={19} strokeWidth={3} />
                </i>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <svg aria-hidden className={s.bar}>
        {BAR.map(([color, width, dx]) => (
          <line key={dx} x1="105%" y1="-5%" x2="-5%" y2="105%" stroke={color} strokeWidth={width * PERP} transform={`translate(${dx})`} />
        ))}
      </svg>
      <div className={s.side}>
        <LoginForm next={next} />
      </div>
    </div>
  );
}

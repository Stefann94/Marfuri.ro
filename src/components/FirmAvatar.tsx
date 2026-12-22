import Image from "next/image";
import { firmPhoto } from "@/lib/pozeFirme";

/**
 * Poza rotundă a unei firme: mereu un cerc perfect (nu se lungește în rânduri înalte),
 * încărcată la mărimea ecranului (și pe ecranele clare, 2× și 3×), cu un inel fin ca să nu se piardă pe fundal.
 */
export function FirmAvatar({ name, size, ring, className = "" }: { name: string; size: number; ring?: "white" | "soft"; className?: string }) {
  return (
    <span
      className={`relative block shrink-0 self-start overflow-hidden rounded-full bg-[#BFCDDD] ${ring === "white" ? "shadow-[0_0_0_3px_#fff]" : "shadow-[inset_0_0_0_1px_rgb(16_18_22/0.08)]"} ${className}`}
      style={{ width: size, height: size }}
    >
      <Image src={firmPhoto(name)} alt="" fill sizes={`${size}px`} quality={90} className="object-cover" />
    </span>
  );
}

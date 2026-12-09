import type { Metadata } from "next";
import Link from "next/link";
import { TIc } from "@/components/phone/ui";

export const metadata: Metadata = { title: "Publicat", robots: { index: false, follow: false } };

/** După publicarea de pe telefon. */
export default async function PublishedPage({ searchParams }: { searchParams: Promise<{ tip?: string; id?: string }> }) {
  const { tip, id } = await searchParams;
  const truck = tip === "camion";
  const n = Number(id);
  return (
    <div className="t-pg t-done mx-auto max-w-[520px]" data-fara-subsol>
      <div className="t-done-c">
        <TIc n="check" size={56} w={3} />
      </div>
      <h1 className="t-h1">E publicat!</h1>
      <p>Te sună cine e interesat.</p>
      {Number.isSafeInteger(n) && n > 0 && (
        <Link className="t-b" href={truck ? `/camioane/${n}` : `/marfuri/${n}`}>
          Vezi ce ai publicat
        </Link>
      )}
      <Link className="t-b t-b-w" href="/">
        Înapoi la început
      </Link>
    </div>
  );
}

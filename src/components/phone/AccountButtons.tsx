import Link from "next/link";

/** „Intră în cont” / „Fă cont nou”; după aceea revii unde erai. */
export function AccountButtons({ next }: { next: string }) {
  const q = `?next=${encodeURIComponent(next)}`;
  return (
    <>
      <Link className="t-b" href={`/cont/autentificare${q}`}>
        Intră în cont
      </Link>
      <Link className="t-b t-b-w mt-3.5" href={`/cont/inregistrare${q}`}>
        Fă cont nou
      </Link>
    </>
  );
}

import { Band } from "@/components/Band";
import type { Metadata } from "next";
import Link from "next/link";
import { filtersToQuery, hasFilters, parseFilters, searchTrucks, PAGE_SIZE } from "@/lib/queries";
import { describeFilters } from "@/lib/describe";
import { getRef } from "@/lib/ref";
import { fmtInt } from "@/lib/format";
import { SearchForm } from "@/components/SearchForm";
import { listCountries } from "@/lib/places";
import { ListPhone } from "@/components/phone/pages";
import { TruckList } from "@/components/Listings";
import { Breadcrumbs, Pagination } from "@/components/ui";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const ref = await getRef();
  const f = parseFilters(await searchParams, ref);
  const desc = describeFilters(f, ref);
  return {
    title: desc ? `Camioane libere ${desc}` : "Camioane libere – transportatori disponibili azi",
    description: "Camioane libere și transportatori disponibili în România și Europa. Găsește rapid un camion pentru marfa ta, după rută, dată și tipul vehiculului.",
    alternates: { canonical: "/camioane" },
    robots: hasFilters(f) || f.page > 1 ? { index: false, follow: true } : undefined,
  };
}

export default async function TrucksPage({ searchParams }: Props) {
  const ref = await getRef();
  const f = parseFilters(await searchParams, ref);
  const { items, total } = await searchTrucks(f);
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const desc = describeFilters(f, ref);

  return (
    <>
    <ListPhone kind="camion" items={items.map((t) => ({ ...t, verified: t.companyVerified }))} action="/camioane" f={f} total={total} pages={totalPages} href={(p) => `/camioane${filtersToQuery(f, p)}`} />
    <div className="t-pc">
    <Band
      img="camion"
      wide
      crumbs={
      <Breadcrumbs items={[{ name: "Camioane libere", href: "/camioane" }]} />
      }
      title={<>Camioane libere {desc}</>}
      sub={<>{fmtInt(total)} camioane disponibile{f.page > 1 && ` · pagina ${f.page}`}</>}
    >
      <Link href="/cont/inregistrare" className="btn btn-primary">+ Anunță camion liber</Link>
    </Band>
    <div className="container-page pt-2">
      <div className="card mt-6 p-4 sm:p-5">
        <SearchForm defaults={f} mode="trucks" countries={await listCountries()} />
      </div>
      <div className="mt-6">
        <TruckList items={items} empty={<>Încearcă alte filtre sau <Link className="text-brand-700 underline" href="/cont/inregistrare">publică oferta ta de marfă</Link> și lasă transportatorii să te găsească.</>} />
      </div>
      <Pagination page={f.page} totalPages={totalPages} href={(p) => `/camioane${filtersToQuery(f, p)}`} />
    </div>
    </div>
    </>
  );
}

import { Band } from "@/components/Band";
import type { Metadata } from "next";
import Link from "next/link";
import { filtersToQuery, hasFilters, parseFilters, searchLoads, PAGE_SIZE } from "@/lib/queries";
import { describeFilters } from "@/lib/describe";
import { getRef } from "@/lib/ref";
import { fmtInt } from "@/lib/format";
import { SearchForm } from "@/components/SearchForm";
import { listCountries } from "@/lib/places";
import { ListPhone } from "@/components/phone/pages";
import { LoadList } from "@/components/Listings";
import { Breadcrumbs, Pagination } from "@/components/ui";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const ref = await getRef();
  const f = parseFilters(await searchParams, ref);
  const desc = describeFilters(f, ref);
  // Paginile cu filtre arbitrare nu se indexează; paginile de rută (/transport-marfa/...) sunt cele canonice pentru SEO.
  return {
    title: desc ? `Marfă de transportat ${desc}` : "Marfă de transportat – oferte de transport actuale",
    description: "Oferte actuale de marfă de transportat în România și Europa, de la firme verificate. Filtrează după rută, dată și tipul vehiculului.",
    alternates: { canonical: "/marfa" },
    robots: hasFilters(f) || f.page > 1 ? { index: false, follow: true } : undefined,
  };
}

export default async function LoadsPage({ searchParams }: Props) {
  const ref = await getRef();
  const f = parseFilters(await searchParams, ref);
  const { items, total } = await searchLoads(f);
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const desc = describeFilters(f, ref);

  return (
    <>
    <ListPhone kind="marfa" items={items} action="/marfa" f={f} total={total} pages={totalPages} href={(p) => `/marfa${filtersToQuery(f, p)}`} />
    <div className="t-pc">
    <Band
      img="marfa"
      wide
      crumbs={
      <Breadcrumbs items={[{ name: "Marfă de transportat", href: "/marfa" }]} />
      }
      title={<>Marfă de transportat {desc}</>}
      sub={<>{fmtInt(total)} oferte active{f.page > 1 && ` · pagina ${f.page}`}</>}
    >
      <Link href="/cont/inregistrare" className="btn btn-primary">+ Publică marfă</Link>
    </Band>
    <div className="container-page pt-2">
      <div className="card mt-6 p-4 sm:p-5">
        <SearchForm defaults={f} mode="loads" countries={await listCountries()} />
      </div>
      {f.from && f.to && !f.fromCity && !f.toCity && (
        <p className="mt-4 text-sm text-slate-600">
          Vezi și pagina rutei:{" "}
          <Link className="font-medium text-brand-700 hover:underline" href={ref.routePath(f.from, f.to)}>
            prețuri medii și statistici pentru această rută
          </Link>
        </p>
      )}
      <div className="mt-6">
        <LoadList items={items} empty={<>Încearcă să lărgești filtrele sau <Link className="text-brand-700 underline" href="/camioane">caută printre camioanele libere</Link>.</>} />
      </div>
      <Pagination page={f.page} totalPages={totalPages} href={(p) => `/marfa${filtersToQuery(f, p)}`} />
    </div>
    </div>
    </>
  );
}

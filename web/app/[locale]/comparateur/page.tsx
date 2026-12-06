import type { Metadata } from "next";
import { Comparator, type CompareData } from "@/components/comparator";
import { PageTitle } from "@/components/page-title";
import { getActivity, getCompanies } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { CMF_BASES, companiesAt, currentQuarter } from "@/lib/series";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return { title: getDict((await params).locale).compare.title };
}

export default async function ComparePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const activity = getActivity();
  const names = new Map(getCompanies().map((c) => [c.id, c.nom]));
  const ids = Object.keys(activity.societes).map(Number).sort((a, b) => a - b);
  const values: CompareData["values"] = {};
  for (const b of CMF_BASES) {
    for (const id of ids) {
      const pts = activity.societes[String(id)]?.indicateurs[`${b}.total`];
      if (pts) (values[b] ??= {})[id] = pts.map(([p, v]) => [p, v]);
    }
  }
  const q = currentQuarter(activity);
  const defaults = (q ? companiesAt(activity, "primes_emises.total", `${q}-cumul`) : []).slice(0, 3).map((c) => c.id);
  const data: CompareData = {
    companies: ids.map((id) => ({ id, nom: names.get(id) ?? String(id) })),
    bases: CMF_BASES.filter((b) => values[b]),
    values,
    defaults,
  };
  return (
    <>
      <PageTitle title={d.compare.title} intro={d.compare.intro} />
      <Comparator locale={locale} data={data} />
    </>
  );
}

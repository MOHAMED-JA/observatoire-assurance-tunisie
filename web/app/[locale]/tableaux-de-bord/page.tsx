import type { Metadata } from "next";
import { PinsSection } from "@/components/pins-section";
import { sectionMeta } from "@/lib/seo";
import { Dashboards, type DashData } from "@/components/dashboards";
import { PageTitle } from "@/components/page-title";
import { getActivity, getAnalysis, getCompanies, getPublications } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getPlusDict } from "@/lib/i18n-plus";
import { HEALTH_COMPONENTS, sectorHealth } from "@/lib/health";

const Q_CODES = ["primes_emises.total", "sinistres_regles.total", "charges_sinistres.total", "produits_placements.total", "primes_cedees.total"];
// critères de la notation : ratios calculés depuis les états financiers (analyse.json), poids par défaut
const CRITERES: { code: string; higherIsBetter: boolean; poids: number }[] = [
  { code: "roe", higherIsBetter: true, poids: 3 },
  { code: "combine", higherIsBetter: false, poids: 3 },
  { code: "tms", higherIsBetter: true, poids: 2 },
  { code: "couverture", higherIsBetter: true, poids: 1 },
  { code: "marge", higherIsBetter: true, poids: 1 },
  { code: "croissance", higherIsBetter: true, poids: 1 },
];

function dashData(): DashData {
  const act = getActivity();
  const an = getAnalysis();
  const trimestres: DashData["trimestres"] = {};
  for (const [cid, s] of Object.entries(act.societes)) {
    const inds: Record<string, (typeof s.indicateurs)[string]> = {};
    for (const code of Q_CODES) {
      const pts = (s.indicateurs[code] ?? []).filter((p) => /^\d{4}-T[1-4]$/.test(p[0]));
      if (pts.length) inds[code] = pts;
    }
    if (Object.keys(inds).length) trimestres[cid] = inds;
  }
  const ratios: DashData["ratios"] = {};
  for (const s of an.societes) {
    for (const e of s.exercices) {
      const r: Record<string, number | null> = {};
      let any = false;
      for (const c of CRITERES) {
        const v = e.ratios[c.code];
        r[c.code] = v == null ? null : Number(v);
        if (v != null) any = true;
      }
      if (any) (ratios[String(e.annee)] ??= {})[String(s.company_id)] = r;
    }
  }
  const meta = new Map(an.ratios.map((r) => [r.code, r]));
  return {
    semestres: getPublications().etats_financiers.filter((x) => x.nature === "intermediaire" && x.periode === "30/06" && Object.keys(x.chiffres).length)
      .map((x) => ({ company_id: x.company_id, annee: x.annee, url: x.url, chiffres: x.chiffres, date_publication: x.date_publication })),
    semestresNonLus: getPublications().etats_financiers
      .filter((x) => x.nature === "intermediaire" && x.periode === "30/06" && !Object.keys(x.chiffres).length && x.statut !== "non_repris")
      .map((x) => ({ company_id: x.company_id, annee: x.annee, url: x.url, date_publication: x.date_publication })),
    trimestres,
    documents: act.documents.map((x) => x.url),
    indicateurs: Q_CODES.filter((c) => act.indicateurs[c]).map((c) => ({
      code: c, fr: act.indicateurs[c]!.libelle_fr.replace(/ – Total$/, ""), ar: act.indicateurs[c]!.libelle_ar.replace(/ – المجموع$/, ""),
    })),
    ratios,
    sante: sectorHealth(an.marche),
    santeRatios: HEALTH_COMPONENTS.filter((c) => meta.has(c.code)).map((c) => ({ ...c, fr: meta.get(c.code)!.fr, ar: meta.get(c.code)!.ar, cibleTexte: meta.get(c.code)!.cible ?? "" })),
    criteres: CRITERES.filter((c) => meta.has(c.code)).map((c) => ({ ...c, fr: meta.get(c.code)!.fr, ar: meta.get(c.code)!.ar })),
  };
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "dashboards", getPlusDict(locale).dash.title);
}

export default async function DashboardsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getPlusDict(locale).dash;
  const companies = getCompanies().map((c) => ({ id: c.id, nom: c.nom }));
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <Dashboards locale={locale} data={dashData()} companies={companies} pins={<PinsSection locale={locale} />} />
    </>
  );
}

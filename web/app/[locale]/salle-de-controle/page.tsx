import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { ControlRoom } from "@/components/control-room";
import { PageTitle } from "@/components/page-title";
import { getChanges, getCompanies, getMarket, getMeta, getNews, getRates } from "@/lib/data";
import { recentRevisions, rateChange, tickerItems, type CrKpi } from "@/lib/control-room";
import { toNumber, type Locale } from "@/lib/format";
import { getPlusDict } from "@/lib/i18n-plus";
import { getSalleDict } from "@/lib/i18n-salle";
import { rateLabel, trLabel } from "@/lib/data-labels";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "control", getSalleDict(locale).title);
}

/** Indicateurs de l'écran : marché (CGA), secteur (FTUSA), taux et change (BCT, INS). Seules les valeurs publiées. */
function kpis(): CrKpi[] {
  const out: CrKpi[] = [];
  const market = getMarket();
  for (const [key, digits] of [["primes_nettes_marche.total", 1], ["indemnisations_marche.total", 1]] as const) {
    const s = market.series[key];
    const pts = (s?.serie ?? []).filter((p) => toNumber(p.valeur) !== null).sort((a, b) => a.periode.localeCompare(b.periode));
    const last = pts.at(-1), prev = pts.at(-2);
    if (s && last) out.push({ id: key.split(".")[0]!, label: { fr: `${s.libelle_fr} ${last.periode}`, ar: `${s.libelle_ar} ${last.periode}`, en: `${trLabel({ fr: s.libelle_fr, ar: s.libelle_ar }, "en")} ${last.periode}` }, value: toNumber(last.valeur)!,
      unit: s.unite, digits, date: last.periode, url: last.url_document, sourceId: last.source_id, prev: prev ? toNumber(prev.valeur) : null });
  }
  const sec = market.secteur;
  const pen = sec?.penetration.filter((p) => toNumber(p.valeur) !== null).sort((a, b) => a.annee - b.annee) ?? [];
  const pl = pen.at(-1);
  if (pl) out.push({ id: "penetration", label: { fr: `Pénétration de l'assurance ${pl.annee} (primes / PIB)`, ar: `نسبة نفاذ التأمين ${pl.annee} (الأقساط / الناتج)`, en: `Insurance penetration ${pl.annee} (premiums / GDP)` },
    value: toNumber(pl.valeur)!, unit: "%", digits: 2, date: String(pl.annee), url: pl.url, sourceId: sec!.source_id, prev: pen.at(-2) ? toNumber(pen.at(-2)!.valeur) : null });
  const conc = market.concentration.annees.at(-1), cprev = market.concentration.annees.at(-2);
  if (conc && toNumber(conc.hhi) !== null) out.push({ id: "hhi", label: { fr: `Concentration du marché ${conc.annee} (HHI, calculé)`, ar: `تركّز السوق ${conc.annee} (HHI، محسوب)`, en: `Market concentration ${conc.annee} (HHI, calculated)` },
    value: toNumber(conc.hhi)!, unit: "", digits: 0, date: String(conc.annee), url: market.concentration.url_document ?? "", sourceId: market.concentration.source_id, prev: cprev ? toNumber(cprev.hhi) : null });
  const rates = getRates();
  for (const [code, digits] of [["TAUX_DIRECTEUR", 2], ["TMM", 2], ["IPC_GLISSEMENT", 1], ["FX_EUR", 4], ["FX_USD", 4], ["TM_JOUR", 2]] as const) {
    const r = rates[code];
    const v = r?.derniere ? toNumber(r.derniere.valeur) : null;
    if (!r?.derniere || v === null) continue;
    const prev = [...r.serie].filter((p) => p.date < r.derniere!.date).sort((a, b) => b.date.localeCompare(a.date))[0];
    out.push({ id: code.toLowerCase(), label: { fr: r.libelle_fr, ar: r.libelle_ar, en: rateLabel(code, r, "en") }, value: v, unit: r.unite, digits, date: r.derniere.date,
      url: r.derniere.url_document, sourceId: r.derniere.source_id, prev: prev ? toNumber(prev.valeur) : null });
  }
  return out;
}

export default async function ControlRoomPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getSalleDict(locale);
  const changes = getChanges();
  const names = Object.fromEntries(getCompanies().map((c) => [c.id, c.nom]));
  const types = { fr: getPlusDict("fr").updates.type, ar: getPlusDict("ar").updates.type, en: getPlusDict("en").updates.type };
  const rates = getRates();
  // les cours quotidiens bougent chaque jour : seuls les taux mensuels ou décidés par la BCT donnent une alerte
  const rc = Object.values(rates).filter((r) => r.frequence !== "quotidienne").map((r) => rateChange(r)).filter((x) => x !== null);
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <ControlRoom locale={locale} kpis={kpis()} ticks={tickerItems(changes, getNews(), names, types)} rateChanges={rc}
        revisions={recentRevisions(changes)} lastCollect={getMeta().derniere_collecte_reussie ?? null} />
    </>
  );
}

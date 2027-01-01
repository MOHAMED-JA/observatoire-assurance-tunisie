"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Fragment, useEffect, useMemo, useState } from "react";
import { PrintButton } from "./print-button";
import { MODES, peerSet, yearsOf, type Benchmark, type Entite, type Mode } from "@/lib/benchmark";
import { entiteMarche, exportDict, rapportDe } from "@/lib/benchmark-export";
import { appliquer, DEFAUT, lireChoix } from "@/lib/benchmark-formules";
import type { SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { PATHS, localeHref } from "@/lib/nav";
import type { Bloc, Rapport } from "@/lib/rapport";
import { svgGraphique, TEINTES } from "@/lib/rapport-graphiques";
import { getRapportDict } from "@/lib/rapport-textes";
import { colonnes } from "@/lib/rapport-word";
import { cn } from "@/lib/utils";

/** Rapport demandé par l'adresse : e (compagnie, absent = toutes), y (exercice), m (comparaison), p (concurrents), f (formules). */
function lire(data: Benchmark, q: URLSearchParams) {
  const b = appliquer(data, q.get("f") ? lireChoix(q.get("f")!) : DEFAUT), last = Math.max(...b.annees);
  const e = b.entites.find((x) => x.id === q.get("e")) ?? null;
  const ys = e ? yearsOf(b, e) : b.annees, y = Number(q.get("y"));
  const mode = MODES.includes(q.get("m") as Mode) ? (q.get("m") as Mode) : "marche";
  return { b, e, year: ys.includes(y) ? y : Math.max(...ys, e ? 0 : last), mode, pairs: (q.get("p") ?? "").split(",").filter(Boolean) };
}

function Blocs({ r, marque, rtl }: { r: Rapport; marque: string; rtl: boolean }) {
  return r.blocs.map((z: Bloc, k) => {
    switch (z.g) {
      case "h1": return <h2 key={k} id={z.id} className="rap-h1">{z.x}</h2>;
      case "h2": return <h3 key={k} className="rap-h2">{z.x}</h3>;
      case "p": return <p key={k}>{z.x}</p>;
      case "note": return <p key={k} className="rap-note">{z.x}</p>;
      case "puce": return <p key={k} className="rap-puce"><span aria-hidden className={z.ton ? `rap-${z.ton}` : undefined}>{z.ton === "bon" ? "▲" : z.ton === "mauvais" ? "▼" : "•"}</span><span>{z.x}</span></p>;
      case "lien": return <p key={k} className="rap-note break-all"><a href={z.url} dir="ltr">{z.x}</a></p>;
      case "graphique": return <figure key={k} className="rap-fig"><figcaption>{z.titre}</figcaption><div dangerouslySetInnerHTML={{ __html: svgGraphique(z.graph, z.titre, { ...TEINTES, marque }, rtl) }} /></figure>;
      default: {
        const larg = colonnes(z);
        return (
          <Fragment key={k}>
            {z.titre && <p className="rap-legende">{z.titre}</p>}
            <table className={cn("rap-table", z.texte && "rap-texte", z.tete.length > 8 && "rap-serre")}>
              <colgroup>{larg.map((w, j) => <col key={j} style={{ width: `${w * 100}%` }} />)}</colgroup>
              <thead><tr>{z.tete.map((h, j) => <th key={j} scope="col">{h}</th>)}</tr></thead>
              <tbody>{z.lignes.map((l, i) => (
                <tr key={i} data-fort={l.fort || undefined}>{l.c.map((c, j) => {
                  const ton = l.tons?.[j];
                  return j ? <td key={j} className={ton ? `rap-f-${ton}` : undefined}>{c}</td> : <th key={j} scope="row">{c}</th>;
                })}</tr>
              ))}</tbody>
            </table>
          </Fragment>
        );
      }
    }
  });
}

/** Rapport d'analyse du benchmark mis en page pour l'impression (PDF). */
export function RapportFeuille({ locale, data, site }: { locale: SiteLocale; data: Benchmark; site: string }) {
  const t = getRapportDict(locale), d = getDict(locale), x = exportDict(locale);
  const [q, setQ] = useState<URLSearchParams | null>(null);
  useEffect(() => { setQ(new URLSearchParams(window.location.search)); }, []);
  const vue = useMemo(() => {
    if (!q) return null;
    const v = lire(data, q), focus: Entite = v.e ?? entiteMarche(locale);
    const r = rapportDe({ b: v.b, focus, year: v.year, mode: v.mode, peerOf: (y) => (v.e ? peerSet(v.b, v.e, v.mode, y, v.pairs) : []), locale, site: `${site}/${locale}/benchmark/` });
    return { r, focus };
  }, [q, data, locale, site]);
  useEffect(() => { if (vue) document.title = `${vue.r.titre} – ${vue.r.sousTitre}`; }, [vue]);
  return (
    <>
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3">
        <Link href={`${localeHref(locale, PATHS.benchmark)}${q?.toString() ? `?${q}` : ""}`} className="inline-flex items-center gap-1 text-sm text-accent hover:underline"><ArrowLeft size={14} className="rtl:rotate-180" aria-hidden />{t.ui.retour}</Link>
        <PrintButton label={t.ui.imprimer} />
        <p className="w-full text-xs text-ink-2">{t.ui.noteImpression}</p>
      </div>
      {vue && (
        <div className="rapport-wrap overflow-x-auto pb-2" tabIndex={0} role="region" aria-label={`${vue.r.titre} – ${vue.r.sousTitre}`}>
          <article className="rapport mx-auto" style={{ "--marque": vue.focus.couleur.clair } as React.CSSProperties} data-testid="rapport">
            <div className="rap-couverture">
              <p className="rap-surtitre">{d.site}</p>
              <h1>{vue.r.titre}</h1>
              <p className="rap-sous">{vue.r.sousTitre}</p>
              <p className="rap-sous">{vue.r.mention}</p>
              <p className="rap-avert">{vue.r.avertissement}</p>
              <nav aria-label={x.summary}>
                <p className="rap-h2">{x.summary}</p>
                <ol>{vue.r.blocs.map((z) => (z.g === "h1" ? <li key={z.x}><a href={`#${z.id}`}>{z.x}</a></li> : null))}</ol>
              </nav>
            </div>
            <Blocs r={vue.r} marque={vue.focus.couleur.clair} rtl={locale === "ar"} />
          </article>
        </div>
      )}
    </>
  );
}

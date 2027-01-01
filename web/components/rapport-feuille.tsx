"use client";

import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "@fontsource/ibm-plex-sans/latin-700.css";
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
import { charteDe, svgCouverture, type Charte } from "@/lib/rapport-charte";
import { svgGraphique, TEINTES } from "@/lib/rapport-graphiques";
import { getRapportDict } from "@/lib/rapport-textes";
import { colonnes } from "@/lib/rapport-word";
import { cn } from "@/lib/utils";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const POLICE = "'IBM Plex Sans', 'IBM Plex Sans Arabic', Arial, sans-serif";

/** Rapport demandé par l'adresse : e (compagnie, absent = toutes), y (exercice), m (comparaison), p (concurrents), f (formules). */
function lire(data: Benchmark, q: URLSearchParams) {
  const b = appliquer(data, q.get("f") ? lireChoix(q.get("f")!) : DEFAUT), last = Math.max(...b.annees);
  const e = b.entites.find((x) => x.id === q.get("e")) ?? null;
  const ys = e ? yearsOf(b, e) : b.annees, y = Number(q.get("y"));
  const mode = MODES.includes(q.get("m") as Mode) ? (q.get("m") as Mode) : "marche";
  return { b, e, year: ys.includes(y) ? y : Math.max(...ys, e ? 0 : last), mode, pairs: (q.get("p") ?? "").split(",").filter(Boolean) };
}

function Blocs({ r, marque, rtl }: { r: Rapport; marque: string; rtl: boolean }) {
  const rang = new Map(r.blocs.filter((z) => z.g === "h1").map((z, i) => [z, i + 1]));
  return r.blocs.map((z: Bloc, k) => {
    switch (z.g) {
      case "h1": return <h2 key={k} id={z.id} className="rap-h1"><span aria-hidden className="rap-num">{rang.get(z)}</span>{z.x}</h2>;
      case "h2": return <h3 key={k} className="rap-h2">{z.x}</h3>;
      case "p": return <p key={k}>{z.x}</p>;
      case "note": return <p key={k} className="rap-note">{z.x}</p>;
      case "puce": return <p key={k} className="rap-puce"><span aria-hidden className={`rap-signe rap-${z.ton ?? "neutre"}`}>{z.ton === "bon" ? "▲" : z.ton === "mauvais" ? "▼" : ""}</span><span>{z.x}</span></p>;
      case "lien": return <p key={k} className="rap-note break-all"><a href={z.url} dir="ltr">{z.x}</a></p>;
      case "graphique": return <figure key={k} className="rap-fig"><figcaption>{z.titre}</figcaption><div dangerouslySetInnerHTML={{ __html: svgGraphique(z.graph, z.titre, { ...TEINTES, marque }, rtl, POLICE) }} /></figure>;
      default: {
        const larg = colonnes(z);
        return (
          <Fragment key={k}>
            {z.titre && <p className="rap-legende">{z.titre}</p>}
            <table className={cn("rap-table", z.lignes.length <= 14 && "rap-court", z.texte && "rap-texte", z.tete.length > 8 && "rap-serre")}>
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

/** En-tête et pied de chaque page imprimée : titre, logo, site et numéro (boîtes de marge CSS). */
function margesPage(r: Rapport, c: Charte, logo: string, site: string, rtl: boolean): string {
  const s = (x: string) => JSON.stringify(x).replace(/</g, "\\3c "), g = rtl ? "right" : "left", d = rtl ? "left" : "right";
  const txt = `font: 7.5pt ${POLICE}; color: #4a5878; vertical-align: middle; white-space: nowrap;`;
  return `@page rapport { size: A4; margin: 24mm 15mm 17mm;
    @top-${g} { content: ${s(`${r.titre}  |  ${r.sousTitre}`)}; ${txt} text-align: ${g}; border-bottom: 0.35mm solid ${c.fond}; margin-bottom: 6mm; margin-top: 7mm; }
    @top-${d} { content: ""; width: 42mm; margin-top: 7mm; margin-bottom: 6mm; border-bottom: 0.35mm solid ${c.accent}; background: url(${s(logo)}) ${d} center / contain no-repeat content-box; padding-bottom: 2mm; }
    @bottom-${g} { content: ${s(site)}; ${txt} text-align: ${g}; }
    @bottom-${d} { content: counter(page) " / " counter(pages); ${txt} text-align: ${d}; font-weight: 600; color: ${c.fond}; } }`;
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
    return { r, focus, c: charteDe(focus), logo: `${BASE}/${focus.logo ?? "favicon.svg"}` };
  }, [q, data, locale, site]);
  // logo de l'en-tête imprimé : intégré à la page, sinon le navigateur imprime avant de l'avoir chargé
  const [entete, setEntete] = useState("");
  const source = vue?.logo;
  useEffect(() => {
    if (!source) return;
    let actif = true;
    fetch(source).then((r) => r.blob()).then((b) => new Promise<string>((ok, ko) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.onerror = ko; f.readAsDataURL(b); }))
      .catch(() => source).then((u) => { if (actif) setEntete(u); });
    return () => { actif = false; };
  }, [source]);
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
          <style dangerouslySetInnerHTML={{ __html: margesPage(vue.r, vue.c, entete || vue.logo, d.site, locale === "ar") }} />
          <article className="rapport mx-auto" style={{ "--marque": vue.c.fond, "--accent-m": vue.c.accent, "--moyen": vue.c.moyen, "--doux": vue.c.doux } as React.CSSProperties} data-testid="rapport" data-logo={entete ? "pret" : undefined}>
            <div className="rap-couverture">
              <div className="rap-dessin" dangerouslySetInnerHTML={{ __html: svgCouverture(vue.r.couverture, vue.c, locale === "ar", POLICE) }} />
              {/* eslint-disable-next-line @next/next/no-img-element -- image de la taille du logo d'origine, imprimée */}
              <img className="rap-logo" src={vue.logo} alt={vue.focus.logo ? vue.focus.nom : d.site} />
              <p className="rap-surtitre">{d.site}</p>
              <div className="rap-titre">
                <h1 style={{ fontSize: vue.r.titre.length > 30 ? "25pt" : vue.r.titre.length > 18 ? "33pt" : "44pt" }}>{vue.r.titre}</h1>
                <p className="rap-sous">{vue.r.sousTitre}</p>
                <p className="rap-sous">{vue.r.mention}</p>
              </div>
              <dl className="rap-chiffres">{vue.r.couverture.chiffres.map((z) => <div key={z.nom}><dt>{z.nom}</dt><dd>{z.valeur}</dd></div>)}</dl>
              <p className="rap-statut">{vue.r.couverture.statut}</p>
            </div>
            <div className="rap-sommaire">
              <nav aria-label={x.summary}>
                <p className="rap-h1">{x.summary}</p>
                <ol>{vue.r.blocs.filter((z): z is Extract<Bloc, { g: "h1" | "h2" }> => z.g === "h1").map((z, i) => <li key={z.x}><span aria-hidden>{i + 1}</span><a href={`#${z.id}`}>{z.x}</a></li>)}</ol>
              </nav>
              <div className="rap-apropos">
                <p className="rap-h2">{t.couv.titre}</p>
                <p>{vue.r.avertissement}</p><p>{vue.r.couverture.statut}</p><p>{vue.r.couverture.legende}</p>
              </div>
            </div>
            <Blocs r={vue.r} marque={vue.c.fond} rtl={locale === "ar"} />
          </article>
        </div>
      )}
    </>
  );
}

"use client";

import { ExternalLink } from "lucide-react";
import { CopyBlock } from "./copy-block";
import { Modal } from "./ui/modal";
import { pageUrl } from "@/lib/analysis";
import { label, valueOf, type Benchmark, type Entite, type Indicateur } from "@/lib/benchmark";
import { fmtInd } from "@/lib/benchmark-format";
import { preuve, PREUVE_TXT, type LignePreuve, type Preuve } from "@/lib/benchmark-preuve";
import { FORMULES_TXT } from "@/lib/benchmark-formules";
import { colon, fmtNumber, type SiteLocale } from "@/lib/format";
import { getBenchDict } from "@/lib/i18n-benchmark";
import { fill } from "@/lib/i18n-plus";

/** « (1 200 + 300) ÷ 4 500 » ; écrit de gauche à droite dans les trois langues. */
export function ecrireCalcul(p: Preuve, montant: (n: number) => string): string | null {
  if (p.haut === null) return null;
  const cote = (c: "haut" | "bas") => {
    const l = p.lignes.filter((x) => x.cote === c);
    const s = l.map((x, i) => {
      const s = x.signe * x.montant!, v = montant(Math.abs(s));
      return i === 0 ? (s < 0 ? `−${v}` : v) : `${s < 0 ? "−" : "+"} ${v}`;
    }).join(" ");
    return l.length > 1 ? `(${s})` : s;
  };
  const n = p.lignes.some((x) => x.cote === "bas");
  if (!n) return cote("haut");
  return p.bas === null ? null : `${cote("haut")} ÷ ${p.coef === 1 ? cote("bas") : `[${cote("bas")} ÷ ${montant(1 / p.coef)}]`}`;
}

export function BenchmarkPreuve({ b, e, ind, year, locale, onClose }: { b: Benchmark; e: Entite; ind: Indicateur; year: number; locale: SiteLocale; onClose: () => void }) {
  const t = PREUVE_TXT[locale], tb = getBenchDict(locale);
  const p = preuve(b, e, ind, year, locale);
  const nb = (n: number) => fmtNumber(n, locale, 0) ?? "";
  const val = (l: LignePreuve) => (l.montant === null ? t.missing : `${nb(l.montant)}${l.unite === "dt" ? ` ${t.dt}` : ""}`);
  const nom = label(ind, locale), resultat = fmtInd(ind, valueOf(e, ind.code, year), locale) ?? t.missing, calcul = ecrireCalcul(p, nb);
  const source = (l: LignePreuve) => l.sources.map((s) => pageUrl(s.url, s.page));
  const texte = [`${nom} — ${e.nom} ${year}${colon(locale)} ${resultat}`, ...(calcul ? [`${t.formula}${colon(locale)} ${calcul}`] : []),
    ...p.lignes.map((l) => `• ${l.signe < 0 ? "− " : ""}${l.nom}${l.annee !== year ? ` (${fill(t.previous, { y: l.annee })})` : ""}${colon(locale)} ${val(l)}${source(l).length ? `\n  ${source(l).join("\n  ")}` : ""}`)].join("\n");
  const Cote = ({ c, titre }: { c: "haut" | "bas"; titre: string }) => {
    const l = p.lignes.filter((x) => x.cote === c);
    if (!l.length) return null;
    return (
      <section className="mt-4">
        <h3 className="text-sm font-semibold text-accent">{titre}</h3>
        <ul className="mt-1 divide-y divide-line">
          {l.map((x) => (
            <li key={x.code} className="py-2" data-testid="preuve-ligne">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span className="min-w-0 flex-1 basis-48 text-sm">{x.signe < 0 && "− "}{x.nom}{x.annee !== year && <span className="text-ink-2"> ({fill(t.previous, { y: x.annee })})</span>}</span>
                <span className="tabular whitespace-nowrap font-semibold">{val(x)}</span>
              </div>
              <div className="flex flex-wrap gap-x-3 text-xs">
                {x.sources.map((s) => (
                  <a key={`${s.url}#${s.page}`} href={pageUrl(s.url, s.page)} target="_blank" rel="noopener" className="inline-flex min-h-8 items-center gap-1 text-accent underline underline-offset-2">
                    {t.doc}{s.page ? `, ${fill(tb.page, { p: s.page })}` : ""}<ExternalLink size={11} aria-hidden />
                  </a>
                ))}
                {!x.sources.length && <span className="py-1 text-ink-2">{x.montant === null ? t.missing : x.montant === 0 ? t.zero : t.noDoc}</span>}
              </div>
            </li>
          ))}
        </ul>
      </section>
    );
  };
  return (
    <Modal title={t.title} close={t.close} onClose={onClose} testId="bm-preuve">
      <p className="text-sm text-ink-2">{e.nom}, {year}</p>
      <p className="font-medium">{nom}{ind.variante && <span className="ms-2 rounded-full bg-[var(--brand-soft)] px-2 py-0.5 text-xs">{FORMULES_TXT[locale].why}</span>}</p>
      <p className="tabular font-display text-3xl font-semibold" data-testid="preuve-resultat">{resultat}</p>
      <Cote c="haut" titre={p.lignes.some((l) => l.cote === "bas") ? t.top : t.result} />
      <Cote c="bas" titre={t.bottom} />
      {p.coef !== 1 && <p className="text-xs text-ink-2">{t.half}</p>}
      {calcul && p.lignes.length > 1 && (
        <section className="mt-4">
          <h3 className="text-sm font-semibold text-accent">{t.formula}</h3>
          <p dir="ltr" className="tabular mt-1 break-words rounded-lg bg-surface-2 p-3 text-sm">{calcul} = <strong>{resultat}</strong></p>
        </section>
      )}
      {e.type === "groupe" && <p className="mt-3 text-xs text-ink-2">{t.group}</p>}
      {ind.estimation && <p className="mt-3 text-xs text-ink-2">{t.estimate}</p>}
      <details className="mt-4"><summary className="min-h-8 cursor-pointer text-sm text-accent">{t.copy}</summary><CopyBlock label={t.title} text={texte} copy={t.copy} copied={t.copied} testId="preuve-texte" /></details>
    </Modal>
  );
}

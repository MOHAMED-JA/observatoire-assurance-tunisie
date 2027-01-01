import Link from "next/link";
import { ArrowUpRight, Check, Circle, CircleDot, HelpCircle } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { fmtDate, fmtMonth, type SiteLocale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { FILIALE_TXT } from "@/lib/i18n-filiale";
import { PATHS, localeHref } from "@/lib/nav";
import { OPERATIONS, OPERATIONS_TXT, statut, type Statut } from "@/lib/operations";
import { cn } from "@/lib/utils";

const ICON: Record<Statut, typeof Check> = { fait: Check, enCours: CircleDot, prevu: Circle, aConfirmer: HelpCircle };

/** Opérations des compagnies, étape par étape. `today` : jour de la dernière collecte. */
export function OperationsBoard({ locale, today, names }: { locale: SiteLocale; today: string; names: Map<number, string> }) {
  const t = OPERATIONS_TXT[locale];
  const when = (x: string) => (x.length === 7 ? fmtMonth(`${x}-01`, locale) : fmtDate(x, locale)) ?? x;
  return (
    <div className="space-y-6">
      {OPERATIONS.map((o) => {
        const s = o.etapes.map((e) => statut(e, today));
        return (
          <Card key={o.id} id={o.id} data-testid="operation" className="scroll-mt-24">
            <CardHeader>
              <div><CardTitle>{o.titre[locale]}</CardTitle><CardDescription className="max-w-[80ch]">{o.resume[locale]}</CardDescription></div>
            </CardHeader>
            <p className="mb-4 text-sm font-semibold" data-testid="operation-avance">{fill(t.avance, { n: s.filter((x) => x === "fait").length, t: s.length })}</p>
            <ol>
              {o.etapes.map((e, i) => {
                const Icon = ICON[s[i]!], last = i === o.etapes.length - 1;
                return (
                  <li key={e.id} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3" data-statut={s[i]}>
                    <div className="flex flex-col items-center" aria-hidden>
                      <span className={cn("grid size-8 shrink-0 place-items-center rounded-full border-2",
                        s[i] === "fait" ? "border-accent bg-accent text-accent-ink" : s[i] === "prevu" ? "border-line bg-surface text-ink-2" : "border-accent bg-surface text-accent")}><Icon size={16} /></span>
                      {!last && <span className={cn("w-0.5 flex-1", s[i] === "fait" ? "bg-accent" : "bg-line")} />}
                    </div>
                    <div className={cn("pt-1", !last && "pb-5")}>
                      <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-ink-2">
                        <strong className={cn("font-semibold", s[i] === "prevu" ? "text-ink-2" : "text-accent")}>{t.statut[s[i]!]}</strong>
                        <span className="tabular">{e.a ? fill(t.range, { a: when(e.de), b: when(e.a) }) : when(e.de)}</span>
                      </p>
                      <h3 className="font-medium">{e.titre[locale]}</h3>
                      <p className="max-w-[75ch] text-sm text-ink-2">{e.detail[locale]}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
            <dl className="mt-5 grid gap-x-8 gap-y-3 border-t border-line pt-4 sm:grid-cols-3">
              {o.chiffres.map((c) => (
                <div key={c.label.fr}><dt className="text-sm text-ink-2">{c.label[locale]}</dt><dd className="tabular font-semibold">{c.valeur[locale]}</dd></div>
              ))}
            </dl>
            <p className="mt-4 max-w-[90ch] text-sm text-ink-2">{t.note}</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              <a href={o.source.url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-1 text-accent underline underline-offset-2">
                {o.source.nom[locale]}, {when(o.source.date)}<ArrowUpRight size={15} aria-hidden className="rtl:-scale-x-100" /><span className="sr-only"> {t.newTab}</span>
              </a>
              {o.id === "star-alyssa-vie" && <Link href={`${localeHref(locale, PATHS.merger)}?onglet=filiale&soc=c5`} className="inline-flex min-h-11 items-center text-accent underline underline-offset-2" data-testid="operation-simuler">{FILIALE_TXT[locale].simulate}</Link>}
              {o.societes.map((id) => <Link key={id} href={`/${locale}/compagnies/${id}/`} className="inline-flex min-h-11 items-center text-accent underline underline-offset-2">{fill(t.fiche, { s: names.get(id) ?? "" })}</Link>)}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

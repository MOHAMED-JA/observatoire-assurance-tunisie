"use client";

import { useEffect, useId, useState } from "react";
import { CalendarPlus } from "lucide-react";
import { agenda, dateValide, ecart, echeance, SITUATIONS, type SituationId } from "@/lib/delais";
import { intlLocale, type Locale } from "@/lib/format";
import { getDelaisDict } from "@/lib/i18n-delais";

const remplir = (s: string, v: { n: string | number }) => s.replace("{n}", String(v.n));
const CHAMP = "mt-1 block h-12 w-full rounded-lg border border-line bg-surface px-3 text-base text-ink focus-visible:border-accent";

/** Une situation, une date, et les dernières limites fixées par le code. Rien n'est envoyé ni gardé. */
export function CalculDelais({ locale, articles }: { locale: Locale; articles: Record<string, string | null> }) {
  const t = getDelaisDict(locale), id = useId();
  const [choix, setChoix] = useState<SituationId>("sinistre"), [date, setDate] = useState(""), [jour, setJour] = useState("");
  // la date du jour dépend du visiteur : elle n'est connue qu'une fois la page ouverte
  useEffect(() => { const d = new Date(), j = new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10); setJour(j); setDate((x) => x || j); }, []);
  const s = SITUATIONS.find((x) => x.id === choix)!;
  const longue = (d: string) => new Intl.DateTimeFormat(intlLocale(locale), { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
  const lignes = dateValide(date) ? s.echeances.map((e) => ({ ...e, date: echeance(date, e.regle), titre: t.echeances[e.id][0], detail: t.echeances[e.id][1] })).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const reste = (d: string) => { const n = ecart(jour, d); return n === 0 ? t.aujourdhui : remplir(n > 0 ? t.reste : t.passe, { n: Math.abs(n) }); };
  const futures = lignes.filter((l) => l.date >= jour);
  const telecharger = () => {
    const url = URL.createObjectURL(new Blob([agenda(futures.map((l) => ({ date: l.date, titre: l.titre, detail: `${l.detail} ${remplir(t.article, { n: l.num })}` })), new Date())], { type: "text/calendar;charset=utf-8" }));
    Object.assign(document.createElement("a"), { href: url, download: "delais-assurance.ics" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  return (
    <section id="calcul" aria-labelledby={`${id}-t`} data-testid="calcul-delais" className="scroll-mt-24 rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <h2 id={`${id}-t`} className="font-display text-xl font-semibold tracking-tight">{t.titre}</h2>
      <p className="mt-1 max-w-[70ch] text-base leading-relaxed">{t.intro}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 no-print">
        <label className="text-[15px] font-medium">{t.quoi}<select value={choix} onChange={(e) => setChoix(e.target.value as SituationId)} className={`${CHAMP} cursor-pointer`}>{SITUATIONS.map((x) => <option key={x.id} value={x.id}>{t.situations[x.id][0]}</option>)}</select></label>
        <label className="text-[15px] font-medium">{t.situations[choix][1]}<input type="date" value={date} min="1990-01-01" max="2099-12-31" onChange={(e) => setDate(e.target.value)} className={CHAMP} /></label>
      </div>
      <div aria-live="polite">
        {lignes.length > 0 && (
          <ol className="mt-4 divide-y divide-line border-y border-line">
            {lignes.map((l) => {
              const passe = l.date < jour, art = remplir(t.article, { n: l.num });
              return (
                <li key={l.id} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]" data-testid={`delai-${l.id}`}>
                  <div><p className="text-[15px] font-medium">{l.titre}</p><p className="font-display text-xl font-semibold leading-snug"><time dateTime={l.date}>{longue(l.date)}</time></p><p className={`text-[15px] font-semibold ${passe ? "text-critical-ink" : "text-ink"}`}>{reste(l.date)}</p></div>
                  <p className="text-base leading-relaxed">{l.detail} {articles[l.num] ? <a href={articles[l.num]!} className="inline-flex min-h-6 items-center whitespace-nowrap font-medium text-accent underline underline-offset-4">{art}</a> : art}</p>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      {futures.length > 0 && <button type="button" onClick={telecharger} className="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-4 text-[15px] font-semibold hover:bg-surface-2 no-print"><CalendarPlus size={18} aria-hidden />{t.agenda}</button>}
      {s.echeances.some((e) => (e.regle.unite as string) === "ouvres") && <p className="mt-4 max-w-[75ch] text-[15px] leading-relaxed">{t.ouvres}</p>}
      <p className="mt-2 max-w-[75ch] text-[15px] leading-relaxed text-ink-2">{t.avis}</p>
    </section>
  );
}

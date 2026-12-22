import Link from "next/link";
import { CircleAlert, CircleCheck, CircleSlash, CircleX } from "lucide-react";
import { colon, type Locale, type SiteLocale } from "@/lib/format";
import { fmtDateTime } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import type { Couleur, Meta, SourceStatus } from "@/lib/types";
import { sourceLabel } from "./source-note";

const ICON = { vert: CircleCheck, orange: CircleAlert, rouge: CircleX, gris: CircleSlash } as const;
const TONE: Record<Couleur, string> = {
  vert: "text-good-ink", orange: "text-serious", rouge: "text-critical-ink", gris: "text-ink-2",
};

/** Pastille d'état : icône + libellé, jamais la couleur seule. */
export function StatusPill({ couleur, locale }: { couleur: Couleur; locale: SiteLocale }) {
  const Icon = ICON[couleur];
  return (
    <span className={`inline-flex items-center gap-1 text-sm ${TONE[couleur]}`}>
      <Icon size={16} className="shrink-0" aria-hidden /> <span className="text-ink">{getDict(locale).freshness.colors[couleur]}</span>
    </span>
  );
}

export function FreshnessBanner({ locale, sources, meta }: { locale: Locale; sources: SourceStatus[]; meta: Meta }) {
  const d = getDict(locale);
  const late = sources.filter((s) => s.couleur !== "vert");
  return (
    <section aria-label={d.freshness.title} className="rounded-xl border border-line bg-surface p-4" data-testid="freshness">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{d.freshness.title}</h2>
        <p className="text-xs text-ink-2">
          {d.lastUpdate}{colon(locale)} {fmtDateTime(meta.derniere_collecte_reussie, locale) ?? d.na}
        </p>
      </div>
      <p className="mt-2 text-sm">{late.length === 0 ? d.freshness.ok : t(d.freshness.some, { n: late.length })}</p>
      {late.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {late.map((s) => (
            <li key={s.id} className="flex items-center gap-1 text-sm">
              <span className="font-medium">{sourceLabel(s.id, locale)}</span> <StatusPill couleur={s.couleur} locale={locale} />
            </li>
          ))}
        </ul>
      )}
      <Link href={`/${locale}/sources/`} className="mt-2 inline-block text-xs text-accent hover:underline">{d.freshness.details}</Link>
    </section>
  );
}

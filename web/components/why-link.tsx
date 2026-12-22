import { ChartNoAxesGantt } from "lucide-react";
import Link from "next/link";
import { colon, type SiteLocale } from "@/lib/format";
import { getDuelDict } from "@/lib/i18n-duel";
import { fill } from "@/lib/i18n-plus";
import type { Measure } from "@/lib/why";
import { PATHS, localeHref } from "@/lib/nav";

/** Lien « Pourquoi ? » à côté d'une variation : ouvre sa décomposition (même chiffre, mêmes exercices). */
export function WhyLink({ locale, label, measure = "primes", subject = "s", from, to, by }: {
  locale: SiteLocale; label: string; measure?: Measure; subject?: string; from: number | string; to: number | string; by?: "branche" | "societe";
}) {
  const t = getDuelDict(locale).why;
  const q = new URLSearchParams({ ...(measure !== "primes" ? { m: measure } : {}), ...(subject !== "s" ? { s: subject } : {}), ...(by ? { d: by } : {}), de: String(from), a: String(to) });
  return (
    <Link href={`${localeHref(locale, PATHS.why)}?${q}`} aria-label={fill(t.whyAria, { x: label })} data-testid="why-link"
      className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"><ChartNoAxesGantt size={13} aria-hidden />{t.why}</Link>
  );
}

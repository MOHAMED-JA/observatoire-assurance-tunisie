import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PressPhoto } from "./press-wall";
import { getPress } from "@/lib/data";
import { colon, fmtDayLong, type SiteLocale } from "@/lib/format";
import { getPressDict } from "@/lib/i18n-press";
import { PATHS, localeHref } from "@/lib/nav";
import { headline, pressName, pressTitle } from "@/lib/press";

/** Accueil : la dernière actualité de la FTUSA ou du CGA, sur une carte du bandeau qui mène à la rubrique. */
export function PressStrip({ locale }: { locale: SiteLocale }) {
  const n = headline(getPress());
  if (!n) return null;
  const t = getPressDict(locale), title = pressTitle(n, locale);
  return (
    <Link href={localeHref(locale, PATHS.press)} data-testid="press-strip"
      className="group mt-6 flex max-w-xl items-center gap-3 overflow-hidden rounded-2xl bg-white/10 pe-3 text-white ring-1 ring-white/25 transition-colors hover:bg-white/15 sm:gap-4">
      <PressPhoto item={n} className="w-28 shrink-0 self-stretch sm:w-36" />
      <span className="min-w-0 flex-1 py-3">
        <span className="block text-xs text-night-ink-2"><strong className="font-semibold text-white">{t.title}</strong>{colon(locale)} {pressName(n, t.org)}{n.date && <>, {fmtDayLong(n.date, locale)}</>}</span>
        <span lang={title.lang} dir={title.lang === "ar" ? "rtl" : "ltr"} className="mt-1 line-clamp-3 text-sm font-semibold leading-snug">{title.text}</span>
      </span>
      <ArrowRight size={18} className="shrink-0 rtl:rotate-180" aria-hidden />
    </Link>
  );
}

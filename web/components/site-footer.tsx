import Link from "next/link";
import { AuthorCredit } from "./author-credit";
import { BrandMark } from "./brand";
import type { Locale } from "@/lib/format";
import { fmtDateTime } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { NAV, PATHS } from "@/lib/nav";
import type { Meta } from "@/lib/types";

export function SiteFooter({ locale, meta }: { locale: Locale; meta: Meta }) {
  const d = getDict(locale);
  const about = ["method", "sources", "legal"] as const;
  return (
    <footer className="bg-night text-night-ink">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <BrandMark flagTitle={d.ui.flag} />
            <span className="font-display text-[15px] font-medium tracking-tight">{d.site}</span>
          </div>
          <p className="max-w-md text-sm text-night-ink-2">{d.disclaimer}</p>
          <p className="text-xs text-night-ink-2">
            {d.lastUpdate} : {fmtDateTime(meta.derniere_collecte_reussie, locale) ?? d.na}
          </p>
          <div className="pt-3"><AuthorCredit label={d.ui.author} linkLabel={d.ui.authorLink} /></div>
        </div>
        <nav aria-label={d.ui.footerExplore} className="text-sm">
          <p className="mb-3 font-medium">{d.ui.footerExplore}</p>
          <ul className="space-y-2 text-night-ink-2">
            {NAV.filter((k) => k !== "home").map((k) => (
              <li key={k}><Link href={`/${locale}/${PATHS[k]}`} className="hover:text-white hover:underline">{d.nav[k]}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label={d.ui.footerAbout} className="text-sm">
          <p className="mb-3 font-medium">{d.ui.footerAbout}</p>
          <ul className="space-y-2 text-night-ink-2">
            {about.map((k) => (
              <li key={k}><Link href={`/${locale}/${PATHS[k]}`} className="hover:text-white hover:underline">{d.nav[k]}</Link></li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-night-ink-2">{d.ui.logoNote}</p>
        </nav>
      </div>
    </footer>
  );
}

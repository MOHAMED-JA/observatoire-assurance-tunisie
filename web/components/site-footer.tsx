import Link from "next/link";
import type { Locale } from "@/lib/format";
import { fmtDateTime } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import type { Meta } from "@/lib/types";

export function SiteFooter({ locale, meta }: { locale: Locale; meta: Meta }) {
  const d = getDict(locale);
  const links = [
    ["method", "methodologie/"], ["sources", "sources/"], ["legal", "mentions-legales/"],
  ] as const;
  return (
    <footer className="mt-12 border-t border-line bg-surface">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-sm text-ink-2 md:flex-row md:items-start md:justify-between">
        <div className="max-w-2xl space-y-1">
          <p>{d.disclaimer}</p>
          <p className="text-xs">{d.generated} : {fmtDateTime(meta.genere_le, locale)} · {d.lastUpdate} : {fmtDateTime(meta.derniere_collecte_reussie, locale) ?? d.na}</p>
        </div>
        <nav aria-label="footer" className="flex flex-wrap gap-4">
          {links.map(([k, p]) => <Link key={k} href={`/${locale}/${p}`} className="hover:text-ink hover:underline">{d.nav[k]}</Link>)}
        </nav>
      </div>
    </footer>
  );
}

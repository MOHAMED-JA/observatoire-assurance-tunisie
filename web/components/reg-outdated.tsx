import Link from "next/link";
import { History } from "lucide-react";
import { colon, type SiteLocale } from "@/lib/format";
import { PATHS, localeHref } from "@/lib/nav";
import { changeLine, getRegChanges } from "@/lib/reg-changes";
import { blockAnchors, textLangFor } from "@/lib/reglementation";
import type { RegBlock, RegDocument } from "@/lib/types";

/** En tête d'un texte modifié ou abrogé depuis la copie publiée : ce qui a changé, et le passage à jour. `blocksOf` lit les
 *  blocs d'un texte publié (pour l'ancre du passage). */
export function RegOutdated({ doc, locale, blocksOf }: { doc: RegDocument; locale: SiteLocale; blocksOf: (file: string) => RegBlock[] }) {
  const m = doc.modifie_depuis;
  if (!m) return null;
  const t = getRegChanges(locale), copies = (["fr", "ar"] as const).filter((l) => doc.versions[l]);
  return (
    <section className="mb-6 rounded-2xl border border-warning/60 bg-warning/12 p-4 text-sm leading-relaxed" aria-labelledby="reg-outdated" data-testid="reg-outdated" data-statut={m.statut}>
      <h2 id="reg-outdated" className="flex items-center gap-2 font-display text-base font-semibold">
        <History size={16} aria-hidden />{t.title[m.statut]}
      </h2>
      <p className="mt-1">{t.intro[m.statut]}</p>
      <ul className="mt-2 space-y-1.5" data-testid="reg-changes">
        {m.changements.map((c, i) => {
          const { what, how } = changeLine(c, locale, copies), first = textLangFor(locale);
          const lang = ([first, first === "fr" ? "ar" : "fr"] as const).find((l) => c.blocs[l] !== undefined);
          const anchor = lang && blockAnchors(blocksOf(`textes/${c.dans}.${lang}.json`))[c.blocs[lang]!];
          const read = m.statut === "abroge" ? t.readRepeal : t.read;
          return (
            <li key={i}>
              {what && <><strong className="font-semibold">{what}</strong>{colon(locale)}{" "}</>}{how}.{" "}
              {anchor && (
                <Link href={`${localeHref(locale, PATHS.regulation)}${c.dans}/?langue=${lang}#${anchor}`} className="whitespace-nowrap font-medium text-accent hover:underline"
                  aria-label={what ? `${read}${colon(locale)} ${what}` : read}>{read}</Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

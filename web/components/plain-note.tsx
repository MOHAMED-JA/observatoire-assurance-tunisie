"use client";

import { usePathname } from "next/navigation";
import { Lightbulb } from "lucide-react";
import type { SiteLocale } from "@/lib/format";
import { getLot4Dict } from "@/lib/i18n-lot4";
import { PATHS, type NavKey } from "@/lib/nav";

/** Clé de la page courante : premier segment après la langue (« compagnies/12 » donne la fiche société). */
export function pageKey(pathname: string): string {
  const parts = pathname.replace(/^\/+|\/+$/g, "").split("/");
  const i = parts.findIndex((p) => p === "fr" || p === "ar" || p === "en");
  const rest = i >= 0 ? parts.slice(i + 1) : parts;
  if (rest.length === 0 || rest[0] === "") return "home";
  if (rest[0] === "compagnies" && rest.length > 1) return "company";
  const hit = (Object.entries(PATHS) as [NavKey, string][]).find(([, p]) => p === `${rest[0]}/`);
  return hit ? hit[0] : rest[0]!;
}

/** Explication en mots simples, affichée seulement quand « Texte simplifié » est activé (classe simple-only). */
export function PlainNote({ locale }: { locale: SiteLocale }) {
  const t = getLot4Dict(locale).a11y;
  const text = t.plain[pageKey(usePathname() ?? "")];
  if (!text) return null;
  return (
    <aside className="simple-only mt-4 max-w-[68ch] gap-3 rounded-2xl border border-accent/30 bg-accent/5 p-4" data-testid="plain-note">
      <Lightbulb size={20} aria-hidden className="mt-0.5 shrink-0 text-accent" />
      <div>
        <p className="font-semibold">{t.plainTitle}</p>
        <p className="mt-1 leading-relaxed">{text}</p>
      </div>
    </aside>
  );
}

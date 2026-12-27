"use client";

import Link from "next/link";
import { useEffect } from "react";
import type { SiteLocale } from "@/lib/format";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { localeHref } from "@/lib/nav";

/** Ancienne adresse d'une page : renvoie vers la nouvelle (`to`, depuis la racine de la langue) en gardant les choix portés
 *  par le lien. `depth` : nombre de dossiers de l'ancienne adresse après la langue. */
export function Moved({ locale, to, depth = 1 }: { locale: SiteLocale; to: string; depth?: number }) {
  const t = getSpacesDict(locale).moved;
  useEffect(() => {
    const [path, query = ""] = to.split("?");
    const p = new URLSearchParams(window.location.search);
    new URLSearchParams(query).forEach((v, k) => p.set(k, v));
    const q = p.toString();
    const base = window.location.pathname.replace(/\/$/, "").split("/").slice(0, -depth).join("/");
    window.location.replace(`${base}/${path}${q ? `?${q}` : ""}${window.location.hash}`);
  }, [to, depth]);
  return (
    <div className="py-16 text-center" data-testid="moved">
      <h1 className="text-xl font-semibold">{t.title}</h1>
      <p className="mt-2 text-ink-2">{t.text} <Link href={localeHref(locale, to)} className="text-accent underline underline-offset-2">{t.go}</Link></p>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect } from "react";
import type { SiteLocale } from "@/lib/format";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { PATHS, localeHref, type MergedKey } from "@/lib/nav";

/** Ancienne adresse d'une rubrique regroupée : renvoie vers la nouvelle en gardant les choix portés par le lien. */
export function Moved({ locale, to }: { locale: SiteLocale; to: MergedKey }) {
  const t = getSpacesDict(locale).moved;
  useEffect(() => {
    const [path, query = ""] = PATHS[to].split("?");
    const p = new URLSearchParams(window.location.search);
    new URLSearchParams(query).forEach((v, k) => p.set(k, v));
    const q = p.toString();
    const base = window.location.pathname.replace(/[^/]+\/?$/, "");
    window.location.replace(`${base}${path}${q ? `?${q}` : ""}${window.location.hash}`);
  }, [to]);
  return (
    <div className="py-16 text-center" data-testid="moved">
      <h1 className="text-xl font-semibold">{t.title}</h1>
      <p className="mt-2 text-ink-2">{t.text} <Link href={localeHref(locale, PATHS[to])} className="text-accent underline underline-offset-2">{t.go}</Link></p>
    </div>
  );
}

import type { ReactNode } from "react";
import { PlainNote } from "./plain-note";
import { ShareButton } from "./share-button";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";

export function PageTitle({ title, intro, children, locale }: { title: string; intro?: string; children?: ReactNode; locale?: Locale }) {
  const ui = locale ? getDict(locale).ui : undefined;
  return (
    <div className="mb-8 pt-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-balance md:text-[2.1rem] md:leading-[1.15]">{title}</h1>
        {ui && <div className="pt-1"><ShareButton label={ui.shareView} copied={ui.linkCopied} title={title} /></div>}
      </div>
      {intro && <p className="mt-3 max-w-[68ch] text-[15px] leading-relaxed text-ink-2">{intro}</p>}
      {locale && <PlainNote locale={locale} />}
      {children}
    </div>
  );
}

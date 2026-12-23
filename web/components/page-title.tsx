import type { ReactNode } from "react";
import { PinViewButton } from "./pin-button";
import { PlainNote } from "./plain-note";
import { QrButton } from "./qr-button";
import { ShareButton } from "./share-button";
import type { SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";

export function PageTitle({ title, intro, children, locale, titleLang, pinnable = true }: { title: string; intro?: string; children?: ReactNode; locale?: SiteLocale; titleLang?: string; pinnable?: boolean }) {
  const ui = locale ? getDict(locale).ui : undefined;
  return (
    <div className="mb-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="font-display text-[1.4rem] font-semibold leading-tight tracking-tight text-balance md:text-[1.7rem]" lang={titleLang} dir={titleLang === "ar" ? "rtl" : titleLang ? "ltr" : undefined}>{title}</h1>
        {ui && locale && (
          <div className="flex flex-wrap items-center gap-2">
            {pinnable && <PinViewButton locale={locale} title={title} />}
            <QrButton locale={locale} title={title} />
            <ShareButton label={ui.shareView} copied={ui.linkCopied} title={title} />
          </div>
        )}
      </div>
      {intro && <p className="mt-1.5 max-w-[90ch] text-sm leading-relaxed text-ink-2">{intro}</p>}
      {locale && <PlainNote locale={locale} />}
      {children}
    </div>
  );
}

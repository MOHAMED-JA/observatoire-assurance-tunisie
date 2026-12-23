"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { QrCode } from "lucide-react";
import { Button } from "./ui/button";
import type { SiteLocale } from "@/lib/format";
import { getShareDict } from "@/lib/i18n-share";

// le dessin du code n'est chargé qu'à la demande
const QrDialog = dynamic(() => import("./qr-dialog"), { ssr: false });

/** QR code de la page telle qu'affichée (l'adresse porte déjà les filtres). */
export function QrButton({ locale, title }: { locale: SiteLocale; title: string }) {
  const t = getShareDict(locale);
  const [url, setUrl] = useState<string | null>(null);
  return (
    <>
      <Button variant="outline" size="sm" className="no-print w-9 px-0" onClick={() => setUrl(window.location.href)} aria-label={t.qr} title={t.qr} data-testid="qr-open"><QrCode size={15} aria-hidden /></Button>
      {url && <QrDialog locale={locale} title={title} url={url} onClose={() => setUrl(null)} />}
    </>
  );
}

"use client";

import { useMemo } from "react";
import { Download } from "lucide-react";
import { Button } from "./ui/button";
import { Modal } from "./ui/modal";
import type { SiteLocale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { getShareDict } from "@/lib/i18n-share";
import { QUIET, qrGrid, qrPath } from "@/lib/qr";

export default function QrDialog({ locale, title, url, onClose }: { locale: SiteLocale; title: string; url: string; onClose: () => void }) {
  const t = getShareDict(locale);
  const grid = useMemo(() => qrGrid(url), [url]);
  const side = (grid?.length ?? 0) + 2 * QUIET;
  const download = () => {
    const k = Math.ceil(1000 / side), c = document.createElement("canvas"), g = c.getContext("2d");
    if (!grid || !g) return;
    c.width = c.height = side * k;
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#000";
    grid.forEach((row, r) => row.forEach((on, x) => { if (on) g.fillRect((x + QUIET) * k, (r + QUIET) * k, k, k); }));
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png"); a.download = "qr-observatoire-assurance.png"; a.click();
  };
  return (
    <Modal title={t.qrTitle} close={t.close} onClose={onClose} testId="qr-dialog">
      <p className="text-sm text-ink-2">{t.qrIntro}</p>
      {grid ? (
        <svg viewBox={`0 0 ${side} ${side}`} role="img" aria-label={fill(t.qrAlt, { u: url })} shapeRendering="crispEdges" data-testid="qr-code" className="mx-auto mt-4 w-full max-w-64 rounded-xl border border-line">
          <rect width={side} height={side} fill="#fff" /><path d={qrPath(grid)} fill="#000" />
        </svg>
      ) : <p className="mt-4 text-sm font-medium" role="alert">{t.qrLong}</p>}
      <p className="mt-3 text-center text-sm font-medium">{title}</p>
      <p className="break-all text-center text-xs text-ink-2" dir="ltr">{url}</p>
      {grid && <Button className="mt-4 h-11 w-full" onClick={download} data-testid="qr-download"><Download size={16} aria-hidden />{t.qrDownload}</Button>}
    </Modal>
  );
}

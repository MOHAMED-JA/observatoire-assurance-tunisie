"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { Button } from "./ui/button";
import { Modal } from "./ui/modal";
import type { SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import { getShareDict } from "@/lib/i18n-share";
import { CARD, cardFile, drawCard, type CardData } from "@/lib/share-card";
import { SITE_URL } from "@/lib/seo";

const ADDRESS = SITE_URL.replace(/^https?:\/\//, "");

export default function CardDialog({ locale, data, onClose }: { locale: SiteLocale; data: CardData; onClose: () => void }) {
  const t = getShareDict(locale);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<"wait" | "ok" | "failed">("wait");
  useEffect(() => {
    let live = true;
    const run = async () => {
      const c = canvas.current, g = c?.getContext("2d");
      if (!c || !g) throw new Error("canvas");
      const fam = (cls: string) => { const e = document.createElement("span"); e.className = cls; document.body.append(e); const f = getComputedStyle(e).fontFamily; e.remove(); return f; };
      const text = fam(""), display = fam("font-display");
      // polices du site chargées avant le dessin ; à défaut, celles du système
      await Promise.all([document.fonts.load(`700 80px ${display}`, `${data.value} OA`), document.fonts.load(`600 50px ${text}`, data.label)]).catch(() => null);
      if (!live) return;
      drawCard(g, data, { rtl: locale === "ar", site: getDict(locale).site, address: ADDRESS, source: fill(t.source, { s: data.source }), text, display });
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (!blob) throw new Error("image");
      if (live) { setFile(new File([blob], cardFile(data), { type: "image/png" })); setState("ok"); }
    };
    run().catch(() => { if (live) setState("failed"); });
    return () => { live = false; };
  }, [data, locale, t]);
  const canShare = file !== null && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
  const download = () => {
    if (!file) return;
    const u = URL.createObjectURL(file), a = document.createElement("a");
    a.href = u; a.download = file.name; a.click();
    window.setTimeout(() => URL.revokeObjectURL(u), 1000);
  };
  const share = async () => { try { await navigator.share({ files: [file!], title: data.label }); } catch { /* partage annulé */ } };
  return (
    <Modal title={t.card} close={t.close} onClose={onClose} testId="card-dialog">
      <p className="text-sm text-ink-2">{t.cardIntro}</p>
      <canvas ref={canvas} width={CARD} height={CARD} role="img" data-testid="card-canvas" data-state={state}
        aria-label={fill(t.cardAlt, { n: [data.label, data.who].filter(Boolean).join(", "), v: [data.value, data.unit].filter(Boolean).join(" "), s: data.source })}
        className="mt-3 aspect-square w-full rounded-xl" />
      {state === "failed" && <p className="mt-3 text-sm font-medium" role="alert">{t.failed}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {canShare && <Button className="h-11 flex-1" onClick={share} data-testid="card-share"><Share2 size={16} aria-hidden />{t.cardShare}</Button>}
        <Button variant={canShare ? "outline" : "default"} className="h-11 flex-1" disabled={!file} onClick={download} data-testid="card-download"><Download size={16} aria-hidden />{t.cardDownload}</Button>
      </div>
    </Modal>
  );
}

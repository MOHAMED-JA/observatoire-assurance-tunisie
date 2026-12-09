"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy, Info, Mail, Rss, Smartphone } from "lucide-react";
import { Select } from "./ui/select";
import type { Locale } from "@/lib/format";
import { getPlusDict } from "@/lib/i18n-plus";
import { SITE_URL } from "@/lib/seo";

/** Guide pas à pas pour être prévenu des nouveaux documents, sans compte sur ce site et gratuitement :
 *  une application de lecture de flux (Feedly, Inoreader) ou un service flux → e-mail (Blogtrottr). */
export function AlertsGuide({ locale, companies }: { locale: Locale; companies: { id: number; nom: string }[] }) {
  const t = getPlusDict(locale).alerts;
  const [cid, setCid] = useState("");
  const [copied, setCopied] = useState(false);
  const feed = `${SITE_URL}/flux/${locale}${cid ? `-${cid}` : ""}.xml`;
  const enc = encodeURIComponent(feed);
  const what = cid ? companies.find((c) => String(c.id) === cid)?.nom ?? "" : t.everything;
  const btn = "inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium cursor-pointer";
  const copy = async () => { try { await navigator.clipboard.writeText(feed); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* refus */ } };
  const Step = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
    <li className="flex gap-3">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-ink" aria-hidden>{n}</span>
      <div className="min-w-0 flex-1"><p className="font-medium text-ink">{title}</p><div className="mt-1 text-sm text-ink-2">{children}</div></div>
    </li>
  );
  return (
    <section id="alertes" className="mt-8 scroll-mt-24 rounded-2xl border border-line bg-surface p-5" aria-labelledby="alerts-title" data-testid="alerts-guide">
      <h2 id="alerts-title" className="flex items-center gap-2 font-display text-lg font-semibold"><Rss size={18} className="text-[var(--series-3)]" aria-hidden />{t.title}</h2>
      <p className="mt-2 max-w-3xl text-sm text-ink-2">{t.intro}</p>

      <ol className="mt-5 space-y-5">
        <Step n={1} title={t.step1}>
          <Select id="alert-company" label={t.chooseLabel} value={cid} onChange={(e) => setCid(e.target.value)} className="mt-1 w-72 max-w-full">
            <option value="">{t.everything}</option>
            {companies.map((c) => <option key={c.id} value={String(c.id)}>{c.nom}</option>)}
          </Select>
        </Step>
        <Step n={2} title={t.step2}>
          <p>{t.step2Hint}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={`https://feedly.com/i/subscription/feed%2F${enc}`} target="_blank" rel="noopener" className={`${btn} bg-accent text-accent-ink`} data-testid="alert-feedly">
              <Smartphone size={15} aria-hidden />{t.withFeedly}<ArrowUpRight size={14} aria-hidden />
            </a>
            <a href={`https://www.inoreader.com/?add_feed=${enc}`} target="_blank" rel="noopener" className={`${btn} border border-line text-ink hover:border-accent`} data-testid="alert-inoreader">
              {t.withInoreader}<ArrowUpRight size={14} aria-hidden />
            </a>
          </div>
          <p className="mt-2 text-xs">{t.forWhat.replace("{x}", what)}</p>
        </Step>
        <Step n={3} title={t.step3}><p>{t.step3Hint}</p></Step>
      </ol>

      <div className="mt-6 rounded-xl border border-line bg-surface-2 p-4">
        <p className="flex items-center gap-2 font-medium text-ink"><Mail size={16} aria-hidden />{t.emailTitle}</p>
        <ol className="mt-2 list-decimal space-y-1 ps-5 text-sm text-ink-2">
          <li>{t.email1}{" "}
            <button type="button" onClick={copy} className="ms-1 inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2 text-xs text-ink hover:border-accent cursor-pointer" data-testid="alert-copy">
              {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}<span aria-live="polite">{copied ? t.copied : t.copy}</span>
            </button>
          </li>
          <li>{t.email2} <a href="https://blogtrottr.com/" target="_blank" rel="noopener" className="font-medium text-accent underline">blogtrottr.com</a>{t.email2b}</li>
          <li>{t.email3}</li>
        </ol>
      </div>

      <details className="mt-4 text-sm text-ink-2">
        <summary className="cursor-pointer font-medium text-ink">{t.advanced}</summary>
        <p className="mt-2">{t.advancedHint}</p>
        <p className="mt-2 break-all rounded-lg border border-line bg-surface-2 px-3 py-2 font-mono text-xs text-ink" data-testid="alert-url">{feed}</p>
      </details>

      <p className="mt-4 flex gap-2 text-xs text-ink-2"><Info size={14} className="mt-0.5 shrink-0" aria-hidden />{t.notes}</p>
    </section>
  );
}

"use client";

import { useState } from "react";
import { CopyBlock } from "./copy-block";
import type { WeekDict } from "@/lib/press-week";
import { cn } from "@/lib/utils";

type Reseau = "linkedin" | "whatsapp";

/** Texte de la semaine, mis en forme pour le réseau choisi. */
export function PressWeekShare({ t, textes }: { t: WeekDict; textes: Record<Reseau, string> }) {
  const [r, setR] = useState<Reseau>("linkedin");
  return (
    <section>
      <h2 className="text-sm font-semibold text-accent">{t.share}</h2>
      <p className="mt-1 text-sm text-ink-2">{t.help}</p>
      <div role="group" aria-label={t.share} className="my-3 flex gap-2">
        {(["linkedin", "whatsapp"] as const).map((x) => (
          <button key={x} type="button" aria-pressed={r === x} onClick={() => setR(x)}
            className={cn("min-h-11 cursor-pointer rounded-full border px-4 text-sm font-medium md:min-h-9", r === x ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface hover:border-accent")}>{t[x]}</button>
        ))}
      </div>
      <CopyBlock label={t[r]} text={textes[r]} copy={t.copy} copied={t.copied} testId="week-text" />
    </section>
  );
}

import type { ReactNode } from "react";

export function PageTitle({ title, intro, children }: { title: string; intro?: string; children?: ReactNode }) {
  return (
    <div className="mb-8 pt-2">
      <h1 className="font-display text-2xl font-semibold tracking-tight text-balance md:text-[2.1rem] md:leading-[1.15]">{title}</h1>
      {intro && <p className="mt-3 max-w-[68ch] text-[15px] leading-relaxed text-ink-2">{intro}</p>}
      {children}
    </div>
  );
}

import type { ReactNode } from "react";

export function PageTitle({ title, intro, children }: { title: string; intro?: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
      {intro && <p className="mt-2 max-w-3xl text-ink-2">{intro}</p>}
      {children}
    </div>
  );
}

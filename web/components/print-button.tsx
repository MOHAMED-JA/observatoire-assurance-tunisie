"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} data-testid="print"
      className="no-print inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm hover:border-accent cursor-pointer">
      <Printer size={14} aria-hidden />{label}
    </button>
  );
}

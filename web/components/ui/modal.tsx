"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./button";

/** Fenêtre native : focus gardé à l'intérieur, Échap ou un clic à côté la ferme, le focus revient au bouton d'origine. */
export function Modal({ title, close, onClose, testId, children }: { title: string; close: string; onClose: () => void; testId: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-labelledby={`${testId}-t`} data-testid={testId}
      className="m-auto w-[min(30rem,calc(100vw-1.5rem))] rounded-2xl border border-line bg-surface text-start text-ink shadow-panel backdrop:bg-black/50">
      <div className="p-4 sm:p-6">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 id={`${testId}-t`} className="font-display text-lg font-semibold">{title}</h2>
          <Button variant="ghost" size="icon" onClick={() => ref.current?.close()} aria-label={close}><X size={18} aria-hidden /></Button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

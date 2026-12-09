"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { Button } from "./ui/button";

/** Partage de la vue affichée : l'adresse porte les choix (société, exercice, onglet). Partage natif du
 * téléphone si disponible, sinon copie du lien. */
export function ShareButton({ label, copied, title }: { label: string; copied: string; title: string }) {
  const [done, setDone] = useState(false);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) { await navigator.share({ title, url }); return; }
      await navigator.clipboard.writeText(url);
      setDone(true);
      window.setTimeout(() => setDone(false), 2500);
    } catch { /* partage annulé */ }
  };
  return (
    <Button variant="outline" size="sm" onClick={share} data-testid="share" className="no-print">
      {done ? <Check size={14} aria-hidden /> : <Share2 size={14} aria-hidden />}
      <span aria-live="polite">{done ? copied : label}</span>
    </Button>
  );
}

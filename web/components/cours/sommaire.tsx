"use client";

import { useEffect, useState } from "react";
import { typo } from "@/lib/cours/typo";

export interface Entree { id: string; n?: string; titre: string }

/** Sommaire du chapitre : colonne fixe sur grand écran (la partie lue est marquée), liste repliée sur téléphone. */
export function Sommaire({ entrees }: { entrees: Entree[] }) {
  const [actif, setActif] = useState(""), [ouvert, setOuvert] = useState(false);
  useEffect(() => {
    const suivre = () => {
      const lu = entrees.filter((e) => (document.getElementById(e.id)?.getBoundingClientRect().top ?? Infinity) < window.innerHeight * 0.35);
      setActif(lu[lu.length - 1]?.id ?? "");
    };
    suivre();
    window.addEventListener("scroll", suivre, { passive: true });
    return () => window.removeEventListener("scroll", suivre);
  }, [entrees]);
  return (
    <nav className="c-sommaire" aria-label="Sommaire du chapitre" data-ouvert={ouvert || undefined}>
      <button type="button" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}>Sommaire du chapitre<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6 8 10 12 6" /></svg></button>
      <ol>{entrees.map((e) => <li key={e.id}><a href={`#${e.id}`} aria-current={actif === e.id ? "location" : undefined} onClick={() => setOuvert(false)}><span>{e.n}</span>{typo(e.titre)}</a></li>)}</ol>
    </nav>
  );
}

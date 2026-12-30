"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ArrowRight, BookOpen, Check, Layers } from "lucide-react";
import { jourDe, estDue, MES_CARTES } from "@/lib/cours/revision";
import { LECTURE, marquerLu } from "@/lib/cours/lecture";
import type { Locale } from "@/lib/format";
import { getSuiviDict } from "@/lib/i18n-suivi";
import { PATHS } from "@/lib/nav";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const useLecture = () => useSyncExternalStore(LECTURE.suivre, LECTURE.lire, LECTURE.vide);
export interface ChapitreNomme { id: string; n: number; titre: string }

/** Barre d'avancée. Le texte voisin donne déjà les deux nombres. */
const Barre = ({ n, total }: { n: number; total: number }) => <span aria-hidden className="mt-2 block h-2 max-w-md overflow-hidden rounded-full bg-surface-2"><span className="block h-full rounded-full bg-accent" style={{ width: `${(n / total) * 100}%` }} /></span>;

/** Là où l'on s'est arrêté : visible seulement après une première lecture. */
export function ReprendreLecture({ chapitres, locale }: { chapitres: ChapitreNomme[]; locale: Locale }) {
  const t = getSuiviDict(locale), x = useLecture();
  const cartes = useSyncExternalStore(MES_CARTES.suivre, MES_CARTES.lire, MES_CARTES.vide), [jour, setJour] = useState(0);
  useEffect(() => setJour(jourDe(new Date())), []);
  const ch = chapitres.find((c) => c.id === x.dernier?.c), lus = chapitres.filter((c) => x.lus.includes(c.id)).length;
  const dues = Object.values(cartes).filter((c) => estDue(c, jour)).length;
  if (!ch && !lus && !dues) return null;
  const cours = `${BASE}/${locale}/${PATHS.learn}cours/`;
  return (
    <section aria-labelledby="lecture-titre" data-testid="reprendre" className="mt-5 rounded-xl border border-line bg-surface p-4 no-print">
      <h3 id="lecture-titre" className="font-display text-lg font-semibold">{t.suivi}</h3>
      {ch && (
        <a href={`${cours}${ch.id}/${x.dernier!.s ? `#${x.dernier!.s}` : ""}`} className="mt-1 flex min-h-14 items-center gap-3 py-2 hover:text-accent">
          <BookOpen size={20} aria-hidden className="shrink-0 text-accent" />
          <span className="min-w-0 flex-1"><b className="block text-base font-semibold">{t.reprendre}</b><span className="block text-[15px]">{t.chapitre.replace("{n}", String(ch.n))}, <span lang="fr" dir="ltr">{ch.titre}{x.dernier!.t && ` : ${x.dernier!.t}`}</span></span></span>
          <ArrowRight size={18} aria-hidden className="shrink-0 text-accent rtl:rotate-180" />
        </a>
      )}
      {dues > 0 && <a href={`${cours}questions/#cartes`} className="flex min-h-11 items-center gap-3 py-2 text-base hover:text-accent"><Layers size={20} aria-hidden className="shrink-0 text-accent" /><span><b className="font-semibold">{t.cartes}</b>, {t.aRevoir.replace("{n}", String(dues)).toLowerCase()}</span></a>}
      <p className="mt-2 text-[15px] text-ink-2">{t.lus.replace("{n}", String(lus)).replace("{t}", String(chapitres.length))}</p>
      <Barre n={lus} total={chapitres.length} />
    </section>
  );
}

/** En bas de chaque chapitre. */
export function ChapitreLu({ id, total, locale }: { id: string; total: number; locale: Locale }) {
  const t = getSuiviDict(locale), x = useLecture(), lu = x.lus.includes(id);
  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-line bg-surface p-4 no-print" data-testid="chapitre-lu">
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-base font-semibold"><input type="checkbox" checked={lu} onChange={() => marquerLu(id, !lu)} className="size-5 accent-[var(--accent)]" />{lu ? t.lu : t.marquer}</label>
      <p className="text-[15px] text-ink-2">{t.lus.replace("{n}", String(x.lus.length)).replace("{t}", String(total))}. {t.appareil}</p>
    </div>
  );
}

/** Coche à côté du titre, dans la liste des chapitres. */
export function MarqueLu({ id }: { id: string }) {
  return useLecture().lus.includes(id) ? <span className="c-lu" data-testid={`lu-${id}`}><Check size={16} aria-hidden /> Lu</span> : null;
}

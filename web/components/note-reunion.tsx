"use client";

import { NotebookPen } from "lucide-react";
import { useState } from "react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { SiteLocale } from "@/lib/format";
import { fmtDate } from "@/lib/format";
import { getNoteDict } from "@/lib/i18n-note-reunion";
import type { Note } from "@/lib/note-reunion";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Bouton qui écrit la note Word d'une compagnie (numéro) ou d'une branche (code). */
export function NoteBouton({ locale, cible, plein }: { locale: SiteLocale; cible: string; plein?: boolean }) {
  const t = getNoteDict(locale);
  const [etat, setEtat] = useState<"" | "attente" | "erreur">("");
  const ecrire = async () => {
    setEtat("attente");
    try {
      const r = await fetch(`${BASE}/notes-reunion/${locale}-${cible}.json`);
      if (!r.ok) throw new Error(String(r.status));
      const [note, { telechargerWord }] = [(await r.json()) as Note, await import("@/lib/docx")];
      const j = new Date(), jour = fmtDate(`${j.getFullYear()}-${String(j.getMonth() + 1).padStart(2, "0")}-${String(j.getDate()).padStart(2, "0")}`, locale) ?? "";
      telechargerWord(`${note.fichier}.docx`, note.titre, note.blocs.map((b) => ("x" in b && typeof b.x === "string" ? { ...b, x: b.x.replace("{date}", jour) } : b)), locale === "ar");
      setEtat("");
    } catch { setEtat("erreur"); }
  };
  return (
    <>
      <button type="button" onClick={ecrire} disabled={etat === "attente"} data-testid="note-reunion"
        className={plein ? "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink hover:opacity-90"
          : "inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-accent px-3 py-1.5 text-sm font-medium text-accent hover:bg-accent/8"}>
        <NotebookPen size={plein ? 18 : 14} aria-hidden />{plein ? t.telecharger : t.bouton}
      </button>
      <span role="status" className={etat === "erreur" ? "text-sm text-critical-ink" : "sr-only"}>{etat === "erreur" ? t.erreur : ""}</span>
    </>
  );
}

/** Choix d'une compagnie ou d'une branche, puis téléchargement. */
export function NoteChoix({ locale, compagnies, branches }: { locale: SiteLocale; compagnies: [string, string][]; branches: [string, string][] }) {
  const t = getNoteDict(locale);
  const [cible, setCible] = useState(branches[0]![0]);
  const groupe = (nom: string, xs: [string, string][]) => <optgroup label={nom}>{xs.map(([id, x]) => <option key={id} value={id}>{x}</option>)}</optgroup>;
  return (
    <Card id="note-reunion" className="scroll-mt-32" data-testid="note-choix">
      <CardHeader><div><CardTitle>{t.titre}</CardTitle><CardDescription>{t.intro}</CardDescription></div></CardHeader>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid w-full min-w-0 gap-1 text-sm font-medium sm:w-80">{t.choisir}
          <select value={cible} onChange={(e) => setCible(e.target.value)} className="h-11 w-full min-w-0 rounded-xl border border-line bg-surface px-3 text-base font-normal">
            {groupe(t.branches, branches)}{groupe(t.compagnies, compagnies)}
          </select>
        </label>
        <NoteBouton locale={locale} cible={cible} plein />
      </div>
    </Card>
  );
}

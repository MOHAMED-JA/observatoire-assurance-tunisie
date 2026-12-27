import type { ReactNode } from "react";
import { PRORATA, PRIX, SANS_ACCIDENT, SURCOUT, TARIF_5CV, UN_ACCIDENT, ACCIDENTS } from "@/content/cours/ch05";
import type * as T from "@/lib/cours/types";
import type { AutoAnnee } from "@/lib/cours/auto";
import { jours } from "@/lib/cours/prime";
import { dt, nb } from "@/lib/cours/typo";
import { FigBarres, FigColonnes, FigEmpile, FigEtapes, FigLignes, FigTriangle, lire } from "./generiques";
import { FigAuto, FigClasses, FigCycle, FigEtages, FigFranchise, FigImpaye, FigParcours, FigProrata, FigSurface } from "./ch05";
import { FigFrise, FigMatrice, FigPlanUsine } from "./metier";
import type { Cadre } from "./outils";

export interface DessinProps extends Cadre { data?: unknown; actif?: number | null; onActif?: (i: number | null) => void }
export interface FigureCours {
  dessin: (p: DessinProps) => ReactNode;
  legende?: { cle: string; t: string }[] | ((data: unknown) => { cle: string; t: string }[]);
  /** les mêmes valeurs en tableau, quand la figure ne les écrit pas toutes */
  valeurs?: (data: unknown) => { cols: string[]; rows: string[][] };
}

/** Figures citées par le contenu des chapitres (bloc `figure`, champ `id`). */
export const FIGURES: Record<string, FigureCours> = {
  cycle: { dessin: () => <FigCycle /> },
  surface: { dessin: (p) => <FigSurface {...p} /> },
  etages: { dessin: (p) => <FigEtages {...p} e={PRIX} /> },
  "auto-reel": {
    dessin: ({ data, ...p }) => <FigAuto {...p} data={data as AutoAnnee[]} />,
    legende: [{ cle: "c-f-prix", t: "Prime par véhicule, en dinars" }, { cle: "c-f-cout", t: "Sinistres et frais par véhicule" }, { cle: "c-f-bande", t: "La prime suffit" }],
    valeurs: (d) => ({ cols: ["Année", "Prime (DT)", "Sinistres et frais (DT)", "Écart (DT)"], rows: (d as AutoAnnee[]).map((a) => [String(a.annee), nb(a.prime, 1), nb(a.cout, 1), nb(a.prime - a.cout, 1)]) }),
  },
  classes: { dessin: (p) => <FigClasses {...p} /> },
  parcours: {
    dessin: (p) => <FigParcours {...p} base={TARIF_5CV} sans={SANS_ACCIDENT} avec={UN_ACCIDENT} accidents={ACCIDENTS} titreAvec="Accident matériel la quatrième année" somme={`${dt(SURCOUT)} de plus au total`} />,
    legende: [{ cle: "c-f-prix", t: "Sans accident" }, { cle: "c-f-cout", t: "Avec un accident" }],
  },
  franchise: { dessin: (p) => <FigFranchise {...p} points={[0, 200, 500, 1000]} /> },
  prorata: { dessin: (p) => <FigProrata {...p} debut={PRORATA.debut} courus={jours(PRORATA.debut, PRORATA.fin)} prime={PRORATA.prime} evenement="26 mai : la crue" /> },
  barres: { dessin: (p) => <FigBarres {...p} data={p.data as T.Barres} /> },
  colonnes: {
    dessin: (p) => <FigColonnes {...p} data={p.data as T.Colonnes} />,
    valeurs: (d) => { const x = d as T.Colonnes; return { cols: [x.axe ?? "", "Valeur"], rows: x.items.map((i) => [i.nom, lire(i.v, x.unite, x.dec)]) }; },
  },
  lignes: {
    dessin: (p) => <FigLignes {...p} data={p.data as T.Lignes} />,
    legende: (d) => { const s = (d as T.Lignes).series; return s.length < 2 ? [] : s.map((x) => ({ cle: `c-f-${x.c}`, t: x.nom })); },
    valeurs: (d) => { const x = d as T.Lignes; return { cols: [x.axe ?? "Année", ...x.series.map((s) => s.nom)], rows: x.x.map((k, i) => [String(k), ...x.series.map((s) => { const v = s.v[i]; return v === null || v === undefined ? "non disponible" : lire(v, x.unite, x.dec); })]) }; },
  },
  empile: {
    dessin: (p) => <FigEmpile {...p} data={p.data as T.Empile} />,
    legende: (d) => (d as T.Empile).parts.map((x) => ({ cle: `c-f-${x.c}`, t: x.nom })),
    valeurs: (d) => { const x = d as T.Empile; return { cols: ["", ...x.parts.map((k) => k.nom)], rows: x.rows.map((r) => [r.nom, ...r.v.map((v) => lire(v, x.unite, x.dec))]) }; },
  },
  etapes: { dessin: (p) => <FigEtapes data={p.data as T.Etapes} /> },
  triangle: { dessin: (p) => <FigTriangle data={p.data as T.Triangle} /> },
  matrice: { dessin: (p) => <FigMatrice {...p} data={p.data as T.Matrice} /> },
  frise: { dessin: (p) => <FigFrise data={p.data as T.Frise} /> },
  "plan-usine": { dessin: (p) => <FigPlanUsine {...p} alt={(p.data as { alt: string }).alt} /> },
  impaye: { dessin: (p) => <FigImpaye {...p} /> },
};

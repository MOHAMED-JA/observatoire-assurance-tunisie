/** Outils communs aux figures du cours. Une figure reçoit sa largeur réelle et le corps du texte : elle se recompose à cette
 *  largeur, et ses étiquettes gardent la même taille sur papier, sur ordinateur et sur téléphone. */
export interface Cadre { w: number; corps: number; papier?: boolean }

const ETROITS = "iljtfr.,;:'’!|I()[]/ \u00a0\u202f";
const LARGES = "mwMWOQGDCNHU%@";
/** Largeur approchée d'un texte, en pixels (Plex Sans et polices système : écarts de quelques pour cent). */
export function largeur(s: string, corps: number, gras = false): number {
  let em = 0;
  for (const c of s) em += ETROITS.includes(c) ? 0.33 : LARGES.includes(c) ? 0.8 : /[A-ZÀ-Ý]/.test(c) ? 0.65 : /[\d+×÷−=]/.test(c) ? 0.6 : 0.55;
  return em * corps * (gras ? 1.05 : 1);
}

/** Coupe un texte en lignes qui tiennent dans `max` pixels. */
export function couper(s: string, max: number, corps: number, gras = false): string[] {
  const out: string[] = [];
  let ligne = "";
  for (const mot of s.split(" ")) {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (ligne && largeur(essai, corps, gras) > max) { out.push(ligne); ligne = mot; } else ligne = essai;
  }
  if (ligne) out.push(ligne);
  return out;
}

export type Ancre = "start" | "middle" | "end";

/** Texte sur plusieurs lignes ; `y` est la ligne de base de la première. */
export function Lignes({ x, y, t, corps, ancre = "start", className, pas = 1.3 }: { x: number; y: number; t: string[]; corps: number; ancre?: Ancre; className?: string; pas?: number }) {
  return (
    <text x={x} y={y} textAnchor={ancre} fontSize={corps} className={className}>
      {t.map((l, i) => <tspan key={i} x={x} dy={i ? corps * pas : 0}>{l}</tspan>)}
    </text>
  );
}

/** « 1er » : le suffixe passe en exposant, sans dépendre des polices. */
export const ordinal = (s: string, corps: number) => {
  const [avant, apres] = s.split(/(?<=\d)er\b/);
  return apres === undefined ? s : <>{avant}<tspan fontSize={corps * 0.7} dy={-corps * 0.32}>er</tspan><tspan dy={corps * 0.32}>{apres}</tspan></>;
};

/** Échelle linéaire. */
export const echelle = (d0: number, d1: number, r0: number, r1: number) => (v: number): number => r0 + ((v - d0) * (r1 - r0)) / (d1 - d0);

/** Suite régulière de graduations, bornes comprises. */
export const pas = (de: number, a: number, p: number): number[] => Array.from({ length: Math.floor((a - de) / p + 1e-9) + 1 }, (_, i) => de + i * p);

export const borne = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

/** Bulle de lecture : reste dans le cadre, à gauche ou à droite du point survolé. */
export function Bulle({ x, y, w, lignes, corps }: { x: number; y: number; w: number; corps: number; lignes: { t: string; fort?: boolean; cle?: string }[] }) {
  const c = corps * 0.95, l = Math.max(...lignes.map((k) => largeur(k.t, c, k.fort) + (k.cle ? c * 1.2 : 0))) + 20, h = lignes.length * c * 1.45 + 12;
  const gx = x + 12 + l > w ? Math.max(0, x - 12 - l) : x + 12;
  return (
    <g className="c-bulle" pointerEvents="none" transform={`translate(${gx} ${y})`}>
      <rect width={l} height={h} rx={6} />
      {lignes.map((k, i) => (
        <g key={i} transform={`translate(10 ${6 + c * (1.1 + i * 1.45)})`}>
          {k.cle && <rect className={k.cle} x={0} y={-c * 0.42} width={c * 0.8} height={3} rx={1.5} />}
          <text x={k.cle ? c * 1.2 : 0} fontSize={c} fontWeight={k.fort ? 600 : 400}>{k.t}</text>
        </g>
      ))}
    </g>
  );
}

/** Élément mis en couleur dans tous les graphiques reliés (compagnie, branche, série) : gardé pour la visite, jamais enregistré. */
let focus: string | null = null;
const subs = new Set<() => void>();

export const focusKey = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/^assurances\s+/, "").replace(/\s+/g, " ").trim();
export const sameFocus = (a: string | null, b: string) => a !== null && focusKey(a) === focusKey(b);
export const focusSnapshot = () => focus;
export const focusServerSnapshot = () => null;
export const subscribeFocus = (cb: () => void) => { subs.add(cb); return () => { subs.delete(cb); }; };
/** Pose le repère ; le même nom touché deux fois l'enlève. */
export function setFocus(name: string | null): void {
  focus = name !== null && sameFocus(focus, name) ? null : name;
  subs.forEach((f) => f());
}

/** Noms que l'on peut suivre dans un graphique : lignes d'un graphique horizontal (hors années), sinon ses séries. */
export function focusable(kind: string, categories: string[] | undefined, series: { name: string }[]): string[] {
  const rows = kind === "hbar" ? (categories ?? []).filter((c) => !/^\d{4}$/.test(c)) : [];
  return rows.length > 1 ? rows : series.length > 1 ? series.map((s) => s.name) : [];
}

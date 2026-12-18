// Graphe de connaissances : compagnies, groupes, documents publiés et textes réglementaires, reliés par des liens
// lus dans les fichiers publiés (membres d'un groupe, documents déposés par une société, texte qui en cite un autre).
// La disposition est calculée une fois, à la construction du site, par une simulation de forces déterministe.
import type { Changes, Company, NewsItem, Reglementation } from "./types";

export type KgKind = "cga" | "company" | "group" | "type" | "docs" | "theme" | "text";
export const KG_KINDS: KgKind[] = ["company", "group", "type", "docs", "theme", "text"];
export interface KgNode { id: string; kind: KgKind; label: { fr: string; ar: string }; href: string | null; weight: number; x: number; y: number }
export interface KgEdge { a: string; b: string; rel: KgRel; n?: number }
export type KgRel = "controle" | "membre" | "categorie" | "depose" | "theme" | "cite" | "cotee";
export interface KgGroup { id: string; nom: string; membres: number[] }

const TYPE_LABELS: Record<string, { fr: string; ar: string }> = {
  vie: { fr: "Assurance vie", ar: "تأمين على الحياة" }, non_vie: { fr: "Assurance non-vie", ar: "تأمين على غير الحياة" },
  mixte: { fr: "Compagnies mixtes (vie et non-vie)", ar: "شركات مختلطة (حياة وغير حياة)" }, reassurance: { fr: "Réassurance", ar: "إعادة التأمين" },
};
const DOC_LABELS: Record<string, { fr: string; ar: string }> = {
  etats: { fr: "États financiers annuels (CMF)", ar: "القوائم المالية السنوية (هيئة السوق المالية)" },
  etats_semestre: { fr: "États financiers du 1er semestre (CMF)", ar: "القوائم المالية للسداسي الأول (هيئة السوق المالية)" },
  indicateurs: { fr: "Indicateurs trimestriels (CMF)", ar: "المؤشرات الثلاثية (هيئة السوق المالية)" },
  rapports: { fr: "Rapports annuels des sociétés", ar: "التقارير السنوية للشركات" },
};

/** Clé courte d'un texte cité (type:année:numéro) et textes du corpus qui y répondent. */
const citeKey = (m: { type: string; annee: number | null; numero: number | string | null }) => `${m.type}:${m.annee}:${m.numero}`;

export function buildGraph(input: {
  companies: Company[]; groups: KgGroup[]; changes: Changes; news: NewsItem[]; reg: Reglementation; shares: Record<number, number>;
}): { nodes: KgNode[]; edges: KgEdge[] } {
  const nodes = new Map<string, KgNode>();
  const edges: KgEdge[] = [];
  const add = (n: Omit<KgNode, "x" | "y">) => { if (!nodes.has(n.id)) nodes.set(n.id, { ...n, x: 0, y: 0 }); return n.id; };
  const link = (a: string, b: string, rel: KgRel, n?: number) => edges.push(n === undefined ? { a, b, rel } : { a, b, rel, n });

  const cga = add({ id: "cga", kind: "cga", label: { fr: "Comité général des assurances (CGA)", ar: "الهيئة العامة للتأمين" }, href: "reglementation/", weight: 3 });
  const listed = add({ id: "bourse", kind: "type", label: { fr: "Cotées à la Bourse de Tunis", ar: "مدرجة ببورصة تونس" }, href: "bourse/", weight: 1.5 });
  for (const c of input.companies) {
    const id = add({ id: `c${c.id}`, kind: "company", label: { fr: c.nom, ar: c.nom }, href: `compagnies/${c.id}/`, weight: 1 + Math.sqrt(input.shares[c.id] ?? 0) });
    link(cga, id, "controle");
    if (c.type) link(add({ id: `t:${c.type}`, kind: "type", label: TYPE_LABELS[c.type] ?? { fr: c.type, ar: c.type }, href: null, weight: 1.5 }), id, "categorie");
    if (c.cotee) link(listed, id, "cotee");
  }
  for (const g of input.groups) {
    const id = add({ id: `g:${g.id}`, kind: "group", label: { fr: g.nom, ar: g.nom }, href: "benchmark/", weight: 1.6 });
    for (const m of g.membres) if (nodes.has(`c${m}`)) link(id, `c${m}`, "membre");
  }
  // documents déposés : un nœud par sorte de document, relié à chaque société avec le nombre de documents
  const counts = new Map<string, number>();
  const bump = (kind: string, cid: number | null) => { if (cid === null || !nodes.has(`c${cid}`)) return; const k = `${kind}|${cid}`; counts.set(k, (counts.get(k) ?? 0) + 1); };
  for (const e of input.changes.evenements) if (e.type in DOC_LABELS) bump(e.type, e.company_id);
  const seen = new Set<string>();
  for (const n of input.news) if (n.company_id !== null && !seen.has(n.url)) { seen.add(n.url); bump("rapports", n.company_id); }
  for (const [k, n] of counts) {
    const [kind, cid] = k.split("|") as [string, string];
    const id = add({ id: `d:${kind}`, kind: "docs", label: DOC_LABELS[kind]!, href: kind === "rapports" ? "veille/" : "nouveautes/", weight: 1.8 });
    link(`c${cid}`, id, "depose", n);
  }
  // réglementation : thèmes, codes, et textes qui en citent d'autres présents dans la rubrique
  const docs = input.reg.documents;
  const byKey = (k: string) => docs.find((d) => d.cle === k || (d.cle ?? "").startsWith(`${k}:`));
  const textNode = (d: (typeof docs)[number]) => {
    const theme = add({ id: `th:${d.theme}`, kind: "theme", label: input.reg.themes[d.theme] ?? { fr: d.theme, ar: d.theme }, href: "reglementation/", weight: 1.4 });
    const fr = d.titres.fr ?? d.titres.ar ?? d.slug, ar = d.titres.ar ?? d.titres.fr ?? d.slug;
    const had = nodes.has(`r:${d.slug}`);
    const id = add({ id: `r:${d.slug}`, kind: "text", label: { fr, ar }, href: `reglementation/${d.slug}/`, weight: d.type === "code" ? 1.6 : 0.8 });
    if (!had) link(theme, id, "theme");
    return id;
  };
  const cites = new Set<string>();
  for (const d of docs) {
    if (d.type === "code") textNode(d);
    for (const v of Object.values(d.versions)) for (const m of v?.modificatifs ?? []) {
      const t = byKey(citeKey(m));
      if (!t || t.slug === d.slug || cites.has(`${d.slug}>${t.slug}`)) continue;
      cites.add(`${d.slug}>${t.slug}`);
      link(textNode(d), textNode(t), "cite");
    }
  }
  for (const id of new Set(edges.filter((e) => e.rel === "theme").map((e) => e.a))) if (!edges.some((e) => e.a === cga && e.b === id)) link(cga, id, "theme");
  const out = [...nodes.values()];
  layout(out, edges);
  return { nodes: out, edges };
}

/** Simulation de forces (répulsion, ressorts, gravité) avec un départ en spirale : même entrée, même dessin. */
export function layout(nodes: KgNode[], edges: KgEdge[], iterations = 420): void {
  const idx = new Map(nodes.map((n, i) => [n.id, i]));
  nodes.forEach((n, i) => { const a = i * 2.39996, r = 0.08 * Math.sqrt(i + 1); n.x = Math.cos(a) * r; n.y = Math.sin(a) * r; });
  const vx = new Float64Array(nodes.length), vy = new Float64Array(nodes.length);
  const k = 0.15;
  const mass = nodes.map((n) => (n.kind === "text" ? 0.6 : n.kind === "company" ? 1 + n.weight * 0.6 : 2.6));
  for (let it = 0; it < iterations; it++) {
    const temp = 0.06 * (1 - it / iterations) + 0.002;
    vx.fill(0); vy.fill(0);
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const dx = nodes[i]!.x - nodes[j]!.x, dy = nodes[i]!.y - nodes[j]!.y;
      const d2 = Math.max(1e-4, dx * dx + dy * dy), f = (k * k * mass[i]! * mass[j]!) / d2;
      vx[i]! += dx * f; vy[i]! += dy * f; vx[j]! -= dx * f; vy[j]! -= dy * f;
    }
    for (const e of edges) {
      const i = idx.get(e.a)!, j = idx.get(e.b)!;
      const dx = nodes[i]!.x - nodes[j]!.x, dy = nodes[i]!.y - nodes[j]!.y, d = Math.sqrt(dx * dx + dy * dy) || 1e-3;
      const f = (d / k) * (e.rel === "controle" ? 0.15 : e.rel === "depose" || e.rel === "categorie" ? 0.5 : 1);
      vx[i]! -= dx * f; vy[i]! -= dy * f; vx[j]! += dx * f; vy[j]! += dy * f;
    }
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i]!;
      vx[i]! -= n.x * 0.06; vy[i]! -= n.y * 0.06;
      const m = Math.sqrt(vx[i]! ** 2 + vy[i]! ** 2) || 1;
      const s = Math.min(m, temp) / m;
      n.x += vx[i]! * s; n.y += vy[i]! * s;
    }
  }
  // aucun nœud posé sur un autre : on écarte les paires trop proches
  for (let pass = 0; pass < 60; pass++) {
    let moved = false;
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i]!, b = nodes[j]!, dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy);
      const min = 0.012 * (mass[i]! + mass[j]!);
      if (d >= min) continue;
      const ux = d > 1e-9 ? dx / d : Math.cos(i + j), uy = d > 1e-9 ? dy / d : Math.sin(i + j), push = (min - d) / 2;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push; moved = true;
    }
    if (!moved) break;
  }
  // ramène le dessin dans [-1, 1]
  const xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const nx = (v: number, a: number, b: number) => Math.round(((2 * (v - a)) / (b - a || 1) - 1) * 1000) / 1000;
  for (const n of nodes) { n.x = nx(n.x, x0, x1); n.y = nx(n.y, y0, y1); }
}

/** Voisins d'un nœud, avec la relation. */
export interface KgNeighbour { id: string; rel: KgRel; n?: number; out: boolean }
export function neighbours(id: string, edges: KgEdge[]): KgNeighbour[] {
  return edges.flatMap((e): KgNeighbour[] => (e.a === id ? [{ id: e.b, rel: e.rel, n: e.n, out: true }] : e.b === id ? [{ id: e.a, rel: e.rel, n: e.n, out: false }] : []));
}

// Compréhension avancée du copilote (option). Un petit modèle libre, exécuté dans le navigateur, rapproche une phrase
// familière de l'une des questions que le site sait traiter. Il n'écrit aucun texte et aucun chiffre : la question
// retenue est posée au moteur du site, qui calcule la réponse et cite la source.
import { findCompanies, findPhrase, norm, type Ctx } from "./assistant";
import type { Kb } from "./assistant-kb";
import type { Embed } from "./embedder";
import type { SiteLocale } from "./format";

export interface AiQuestion { fr: string; ar: string; en: string; /** compagnies ou gouvernorat à remplir */ need?: "c" | "cc" | "g"; /** l'année citée est reprise */ year?: boolean }
export interface AiModel { dim: number; questions: (AiQuestion | null)[]; moyenne: number[]; biais: number[]; echelle: number[]; poids: string }
export interface Classifier { model: AiModel; w: Int8Array }

/** Au-dessus : la question est posée directement. En dessous : le visiteur choisit parmi trois. */
export const SURE = 0.4;

export function prepareModel(model: AiModel): Classifier {
  const bin = atob(model.poids), w = new Int8Array(bin.length);
  for (let i = 0; i < bin.length; i++) w[i] = bin.charCodeAt(i);
  if (w.length !== model.questions.length * model.dim) throw new Error("copilote.json : taille inattendue");
  return { model, w };
}

/** Probabilité de chaque question pour un vecteur de phrase. */
export function classify({ model, w }: Classifier, v: ArrayLike<number>): number[] {
  const z = model.moyenne.map((m, d) => v[d]! - m), n = Math.hypot(...z) || 1;
  const l = model.questions.map((_, k) => {
    let s = 0;
    for (let d = 0; d < model.dim; d++) s += w[k * model.dim + d]! * z[d]!;
    return (s * model.echelle[k]!) / n + model.biais[k]!;
  });
  const top = Math.max(...l), e = l.map((x) => Math.exp(x - top)), sum = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / sum);
}

export interface Seen { /** phrase où les compagnies deviennent X et les lieux Y */ masked: string; companies: string[]; place?: { fr: string; ar: string }; year?: string }

/** Retire les noms propres : le modèle reconnaît la tournure, les noms sont lus dans la liste publiée. */
export function mask(text: string, kb: Kb): Seen {
  const raw = text.match(/[\p{L}\p{M}\p{N}%]+/gu) ?? [];
  const tokens = raw.map((r) => norm(r)), used = tokens.map((t) => !t);
  const found = findCompanies(tokens, used, kb.companies);
  const out = raw.map((r, i) => (used[i] && tokens[i] ? "X" : r));
  let place: Seen["place"];
  for (const g of kb.agents[0]?.gouv ?? []) {
    const hit = [g.fr, g.ar].map((s) => findPhrase(tokens, used, norm(s).split(" "), false)).find(Boolean);
    if (!hit) continue;
    hit.at.forEach((i) => { used[i] = true; out[i] = "Y"; });
    place ??= g;
  }
  const year = tokens.find((t, i) => !used[i] && /^(19|20)\d\d$/.test(t));
  return { masked: out.filter((x, i) => x && !(i && x === out[i - 1] && (x === "X" || x === "Y"))).join(" "), companies: found.map((c) => c.nom), place, year };
}

/** `show` : dans la langue du visiteur ; `ask` : la même en français, langue que le moteur comprend le mieux. */
export interface Asked { show: string; ask: string }
export type Guess = { kind: "sure"; question: Asked } | { kind: "maybe"; questions: Asked[] } | { kind: "off" };

export async function understand(text: string, o: { kb: Kb; locale: SiteLocale; prev?: Ctx; embed: Embed; classifier: Classifier }): Promise<Guess> {
  const seen = mask(text, o.kb);
  if (!seen.masked) return { kind: "off" };
  const p = classify(o.classifier, await o.embed(seen.masked));
  // « et elle, elle va bien ? » : la compagnie dont on parlait
  const names = seen.companies.length ? seen.companies : (o.prev?.companies ?? []).map((id) => o.kb.companies.find((c) => c.id === id)?.nom).filter((x): x is string => !!x);
  const put = (q: AiQuestion, l: SiteLocale): string | null => {
    let s = q[l];
    if (q.need === "c") { if (!names[0]) return null; s = s.replace("{C}", names[0]); }
    if (q.need === "cc") { if (names.length < 2) return null; s = s.replace("{C}", names[0]!).replace("{C}", names[1]!); }
    if (q.need === "g") { if (!seen.place) return null; s = s.replace("{G}", l === "ar" ? seen.place.ar : seen.place.fr); }
    return q.year && seen.year ? `${s} ${seen.year}` : s;
  };
  const asked = (q: AiQuestion): Asked => ({ show: put(q, o.locale)!, ask: put(q, "fr")! });
  // les questions auxquelles il manque un nom sont écartées, les autres se partagent leur part
  const all = o.classifier.model.questions.map((q, k) => ({ q, show: q ? put(q, o.locale) : "", p: p[k]! })).filter((x) => x.show !== null).sort((a, b) => b.p - a.p);
  const sum = all.reduce((a, x) => a + x.p, 0), best = all[0]!;
  if (best.p / sum >= SURE) return best.q ? { kind: "sure", question: asked(best.q) } : { kind: "off" };
  return { kind: "maybe", questions: all.filter((x) => x.q).slice(0, 3).map((x) => asked(x.q!)) };
}

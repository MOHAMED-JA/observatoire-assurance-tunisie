// Exécute une demande du copilote : chargé à la première demande seulement (moteur de l'assistant, Benchmark, marché).
import type { Ctx } from "./assistant";
import type { Kb } from "./assistant-kb";
import { pageUrl } from "./analysis";
import { prepareBenchmark } from "./benchmark";
import { clarity, isFollow, questionLang, reply, spoken } from "./copilot-brain";
import { parseCommand, type Command, type CopilotScope } from "./copilot";
import { buildDuel, duelSources, duelYears, verdict } from "./duel";
import { fmtNumber, pctSign, type SiteLocale } from "./format";
import { fusionMarket } from "./fusion";
import { getDict } from "./i18n";
import { getCopilotDict } from "./i18n-copilote";
import { getDuelDict } from "./i18n-duel";
import { fill, getPlusDict } from "./i18n-plus";
import type { Market } from "./types";
import { buildWhyData, bysFor, decompose, subjectYears } from "./why";
import { whySentences } from "./why-text";
import type { Reply } from "@/components/copilot";

const cache = new Map<string, Promise<unknown>>();
/** Fichier public du site, lu une fois ; un échec n'est pas gardé (on peut réessayer). */
export function json(name: string, base: string): Promise<unknown> {
  let p = cache.get(name);
  if (!p) {
    p = fetch(`${base}/donnees/${name}`).then((r) => { if (!r.ok) throw new Error(`${name} : ${r.status}`); return r.json() as Promise<unknown>; });
    p.catch(() => cache.delete(name));
    cache.set(name, p);
  }
  return p;
}

export interface Outcome { reply: Reply; go?: string; back?: boolean; stop?: boolean; ctx?: Ctx }
export interface RunOptions extends Omit<CopilotScope, "companies"> { kb: Kb; locale: SiteLocale; base: string; prev?: Ctx; /** langue de la réponse, si elle ne se lit pas dans la question */ lang?: SiteLocale; load?: (name: string) => Promise<unknown> }

export async function run(text: string, o: RunOptions): Promise<Outcome> {
  const { kb, locale, prev } = o;
  const load = o.load ?? ((n: string) => json(n, o.base));
  const t = getCopilotDict(locale), d = getDict(locale), dd = getDuelDict(locale);
  // « et la COMAR ? » après une question chiffrée : c'est la suite de la question, pas une page à ouvrir
  const more = !!prev && isFollow(text, kb, locale);
  const c: Command = more ? { kind: "ask" } : parseCommand(text, { companies: kb.companies, bench: o.bench, benchYears: o.benchYears, branchIds: o.branchIds }, locale);
  const nom = (id: number) => kb.companies.find((x) => x.id === id)?.nom ?? String(id);
  const say = (s: string, href?: string): Reply => ({ ok: true, text: s, sources: [], href });
  switch (c.kind) {
    case "stop": return { reply: say(t.stopped), stop: true };
    case "back": return { reply: say(t.back), back: true };
    case "page": return { reply: say(fill(t.opened, { p: d.nav[c.key] })), go: c.href };
    case "company": return { reply: say(fill(t.company, { nom: nom(c.id) })), go: c.href, ctx: { companies: [c.id], years: [] } };
    case "duel": {
      const bm = prepareBenchmark((await load("benchmark.json")) as Record<string, unknown>);
      const [a, b] = [c.a, c.b].map((id) => bm.entites.find((e) => e.id === `c${id}`)!) as [typeof bm.entites[number], typeof bm.entites[number]];
      const year = c.year ?? duelYears(bm, a, b)[0];
      if (year === undefined || !duelYears(bm, a, b).includes(year)) return { reply: { ok: false, text: dd.duel.noYear, sources: [], href: c.href } };
      const duel = buildDuel(bm, a, b, year);
      const lines = [fill(t.duel, { a: a.nom, b: b.nom, y: year }), `${verdict(duel, a, b, dd)}.`];
      const src = duelSources(bm, [a, b], duel.themes.flatMap((x) => x.rows.map((r) => r.ind)), year);
      return { reply: { ok: true, text: lines.join("\n"), say: lines, sources: src.map((s) => ({ url: pageUrl(s.url, s.page), label: `${s.nom} (${s.noms.join(", ")})` })), href: c.href }, go: c.href, ctx: { companies: [c.a, c.b], years: [year] } };
    }
    case "merger": {
      const market = (await load("market.json")) as Market;
      const parts = (market.secteur?.parts ?? []).filter((p) => o.benchYears.includes(p.annee));
      const y = parts.find((p) => p.annee === (c.year ?? Math.max(...parts.map((x) => x.annee))));
      const m = fusionMarket(y, c.a, c.b, Object.fromEntries(kb.companies.map((x) => [x.id, x.nom])));
      const v = { a: nom(c.a), b: nom(c.b) };
      const s = m ? fill(t.merger, { s: fill(dd.fusion.summary, { ...v, p: `${fmtNumber(m.ensemble.part, locale, 1)}${pctSign(locale)}`, y: y!.annee, r: m.ensemble.rang, n: m.n }) }) : fill(t.mergerNo, v);
      return { reply: { ok: true, text: s, sources: m ? [{ url: pageUrl(m.url, m.page), label: "FTUSA" }] : [], href: c.href }, go: c.href, ctx: { companies: [c.a, c.b], years: [] } };
    }
    case "why": {
      const pts = buildWhyData((await load("market.json")) as Market, Object.fromEntries(kb.companies.map((x) => [x.id, x.nom]))).primes;
      const ys = subjectYears(pts, c.subject);
      const to = c.to ?? ys.at(-1)!, from = c.from ?? ys[ys.indexOf(to) - 1];
      const by = bysFor("primes", c.subject)[0]!;
      const wy = ys.includes(to) && from !== undefined ? decompose(pts, c.subject, by, from, to) : null;
      if (!wy) return { reply: { ok: false, text: dd.why.invalid, sources: [], href: c.href } };
      const labels = getPlusDict(locale).branches.labels as Record<string, string>;
      const bl = (k: string) => (k === "acceptations" ? dd.why.acceptations : labels[k] ?? k);
      const who = c.subject === "s" ? dd.why.sector : c.subject.startsWith("b:") ? bl(c.subject.slice(2)) : nom(Number(c.subject.slice(1)));
      const lines = whySentences({ w: wy, measure: "primes", who, y0: from!, y1: to, locale, name: (k, n) => (by === "branche" ? bl(k) : n ?? k) });
      const p = pts.find((x) => x.annee === to)!;
      return { reply: { ok: true, text: lines.join("\n"), say: lines, sources: [{ url: pageUrl(p.url, p.page), label: `FTUSA ${to}` }], href: c.href }, go: c.href };
    }
    case "ask": return ask(text, o, load);
  }
}

/** Question libre : raisonnement, puis valeurs, dans la langue de la question. */
async function ask(text: string, o: RunOptions, load: (name: string) => Promise<unknown>): Promise<Outcome> {
  const lang = o.lang ?? questionLang(text, o.locale);
  const a = await reply(text, { kb: o.kb, locale: lang, prev: o.prev, load });
  const list = a.list ?? a.table?.rows.map((r) => r.filter(Boolean).join(" · "));
  const body = a.text || getCopilotDict(lang).unsure;
  return {
    reply: {
      ok: a.ok, unsure: !a.ok && !a.text, text: body, list, lang, say: spoken({ text: body, list, say: a.say }, lang), suggest: a.suggestions?.slice(0, 4),
      sources: a.sources.map((s) => ({ url: s.url.startsWith("/") ? o.base + s.url : pageUrl(s.url, s.page ?? null), label: s.label })),
      href: a.page ? `/${o.locale}/${a.page.replace(/^\//, "")}` : undefined,
    },
    ctx: a.ctx ?? o.prev,
  };
}

/** Parmi les propositions de la dictée, la plus compréhensible (la première à égalité). */
export function pickHeard(heard: string[], kb: Kb, locale: SiteLocale): string {
  return heard.map((s, i) => ({ s, k: clarity(s, kb, locale) - i * 0.5 })).sort((a, b) => b.k - a.k)[0]?.s ?? "";
}

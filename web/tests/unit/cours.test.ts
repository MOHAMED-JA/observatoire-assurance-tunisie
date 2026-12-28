import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CALCULS } from "@/components/cours/ateliers/calculs";
import { ATELIERS } from "@/components/cours/ateliers";
import { ChapitreCours } from "@/components/cours/chapitre";
import { estJuste } from "@/components/cours/exercices";
import donnees from "@/content/cours/donnees.json";
import { CHAPITRES } from "@/content/cours";
import { lireChapitre, MARCHE, PDF_COURS } from "@/content/cours/edition";
import { IDS, numero, voisins } from "@/content/cours/plan";
import { BRANCHES_MARCHE, COMPAGNIES25, PENETRATION, PRIMES_PAYS } from "@/lib/cours/pays2025";
import { auMoinsUneFois, calamite, detecter, expertise, ifrs17, parametrique } from "@/lib/cours/suite";
import { combine, fonds } from "@/lib/cours/takaful";
import { TERMES } from "@/lib/cours/termes";
import { niveau, note } from "@/lib/cours/vigilance";
import type { Bloc, Chapitre } from "@/lib/cours/types";

const chapitres: Chapitre[] = IDS.map(lireChapitre);
const blocs = (c: Chapitre): Bloc[] => [...c.ouverture.blocs, ...c.sections.flatMap((s) => s.blocs)];
const rendu = (c: Chapitre, papier: boolean) => renderToStaticMarkup(createElement(ChapitreCours, { ch: c, papier }));
const texte = (h: string) => h.replace(/<[^>]+>/g, " ");
const json = (f: string) => JSON.parse(readFileSync(`public/textes/${f}`, "utf8")) as { blocs: { t: string; num?: string; x?: string }[] };

describe("cours : structure", () => {
  it("chaque chapitre du plan est rédigé, dans l'ordre", () => {
    expect(IDS).toHaveLength(79);
    expect(Object.keys(CHAPITRES).sort()).toEqual([...IDS].sort());
    chapitres.forEach((c, i) => { expect(c.id).toBe(IDS[i]); expect(c.numero).toBe(i + 1); });
    expect(voisins("utilite").avant).toBeUndefined();
    expect(voisins("examen").apres).toBeUndefined();
    expect(voisins("risque").avant!.id).toBe("utilite");
  });

  it("figures et tableaux numérotés sans trou, renvois du texte valides", () => {
    for (const c of chapitres) {
      for (const t of ["figure", "tableau"] as const) {
        const ns = blocs(c).flatMap((b) => (b.t === t ? [b.n] : []));
        expect(ns, `${c.id} ${t}`).toEqual(ns.map((_, i) => `${c.numero}.${i + 1}`));
      }
      const brut = JSON.stringify(c);
      for (const [genre, t] of [["figure", "figure"], ["tableau", "tableau"]] as const) {
        const ns = new Set(chapitres.flatMap(blocs).flatMap((b) => (b.t === t ? [b.n] : [])));
        for (const m of brut.matchAll(new RegExp(`${genre} (\\d+\\.\\d+)`, "gi"))) expect(ns.has(m[1]!), `${c.id} : ${m[0]}`).toBe(true);
      }
      for (const m of brut.matchAll(/chapitres? (\d+)(?!\d*\.)/g)) expect(Number(m[1]), `${c.id} : ${m[0]}`).toBeLessThanOrEqual(IDS.length);
    }
  });

  it("termes : connus, traduits une seule fois par chapitre", () => {
    for (const c of chapitres) {
      const html = rendu(c, false);
      for (const m of JSON.stringify(c).matchAll(/\[\[([a-z][^\]|["]*)[\]|]/g)) expect(m[1]! in TERMES, `${c.id} : ${m[1]}`).toBe(true);
      const mots = [...html.matchAll(/class="c-mot"[^>]*>(.*?)<\/p>/g)].map((m) => m[1]);
      expect(new Set(mots).size, c.id).toBe(mots.length);
    }
    for (const [id, t] of Object.entries(TERMES)) expect(/[\u0600-\u06ff]/.test(t.ar) && Boolean(t.fr && t.en), id).toBe(true);
  });

  it.each(chapitres.map((c) => [c.id, c] as const))("%s : aucune marque de mise en forme ni valeur manquante dans le texte affiché, à l'écran comme sur papier", (_, c) => {
    for (const papier of [false, true]) {
      const t = texte(rendu(c, papier));
      expect(t.match(/.{0,40}(\*\*|\[\[|\]\]|undefined|NaN|Infinity|\[object).{0,20}/)?.[0], c.id).toBeUndefined();
      // 50,709 % : un pourcentage du texte n'a jamais trois décimales (tables de mortalité et taux de prime exceptés)
      if (!["vie", "prime"].includes(c.id)) expect(t.match(/.{0,40}\d{2},\d{3}\s?%/)?.[0], c.id).toBeUndefined();
    }
  });

  it("chaque simulateur cité existe et calcule sur ses valeurs de départ", () => {
    for (const c of chapitres) {
      const html = rendu(c, false);
      for (const b of blocs(c)) if (b.t === "atelier") {
        expect(html, `${c.id} : ${b.id}`).toContain(`id="atelier-${b.id}"`);
        const f = CALCULS[b.id];
        if (f) for (const bout of ["depart", "min", "max"] as const) {
          const v = Object.fromEntries(f.champs.map((x) => [x.id, bout === "depart" ? f.depart[x.id]! : x[bout]]));
          expect(JSON.stringify(f.calcul(v)), `${b.id} ${bout}`).not.toMatch(/NaN|Infinity|undefined|∞/);
        }
      }
    }
  });
});

describe("cours : exercices", () => {
  it("la réponse attendue figure dans le corrigé, et la saisir donne « Juste »", () => {
    for (const c of chapitres) {
      expect(c.exercices.length, c.id).toBeGreaterThanOrEqual(4);
      for (const e of c.exercices) {
        const gras = [...e.corrige.join(" ").matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1]!);
        const lettres: Record<string, string> = { un: "1", une: "1", deux: "2", trois: "3", quatre: "4", cinq: "5", six: "6", sept: "7", huit: "8", neuf: "9", dix: "10" };
        const nombres = [...gras, ...e.corrige].flatMap((g) => [...(g.match(/[−-]?\d[\d\s\u202f\u00a0]*(?:,\d+)?/g) ?? []), ...(g.toLowerCase().match(/\p{L}+/gu) ?? []).flatMap((w) => lettres[w] ?? [])]);
        for (const r of e.reponses) expect(nombres.some((n) => estJuste(n.replace("−", "-"), r)), `${c.id} / ${e.titre} / ${r.label} = ${r.valeur} ; corrigé : ${e.corrige.join(" ")}`).toBe(true);
      }
    }
  });
});

describe("cours : sources", () => {
  const code = json("code-assurances.fr.json").blocs;
  const slugs = new Set((JSON.parse(readFileSync("../data/public/reglementation.json", "utf8")) as { documents: { slug: string }[] }).documents.map((d) => d.slug));

  it("chaque encadré de loi mène à un texte publié sur le site", () => {
    for (const c of chapitres) for (const b of blocs(c)) if (b.t === "loi" && !b.texte.startsWith("https://")) expect(slugs.has(b.texte), `${c.id} : ${b.texte}`).toBe(true);
  });

  it("chaque article du code cité existe", () => {
    // certains articles modifiés n'ont pas leur propre bloc : leur titre est dans le texte
    const tout = code.map((b) => `${b.num ? `\nArticle ${b.num}\n` : "\n"}${b.x ?? ""}`).join("");
    const absents: string[] = [];
    for (const c of chapitres) for (const b of blocs(c)) if (b.t === "loi" && b.ref.startsWith("Code des assurances")) {
      for (const m of b.ref.matchAll(/\d+(?: bis| ter)?/g)) if (!new RegExp(`Art(?:icle|\\.)\\s*${m[0]}(?!\\d| bis| ter)`, "i").test(tout)) absents.push(`${c.id} : ${m[0]}`);
    }
    expect(absents).toEqual([]);
  });
});

describe("cours : chiffres de l'édition", () => {
  const d = donnees as unknown as { market: { secteur: { parts: { societes: { libelle: string; primes_dt: string }[] }[] } }; maroc: { penetration: Record<string, number>; primes: Record<string, number>; algerie: { annee: number; total: number; penetration?: number | null }[] } };

  it("primes et pénétration des trois pays", () => {
    PRIMES_PAYS.annees.forEach((a, i) => {
      expect(MARCHE.primes.find((x) => x.annee === a)!.v).toBeCloseTo(PRIMES_PAYS.tn[i]!, 3);
      expect(d.maroc.primes[a], `Maroc ${a}`).toBe(PRIMES_PAYS.ma[i]);
      expect(d.maroc.algerie.find((x) => x.annee === a)!.total / 1e9).toBeCloseTo(PRIMES_PAYS.dz[i]!, 2);
    });
    PENETRATION.annees.forEach((a, i) => {
      expect(MARCHE.penetration.find((x) => x.annee === a)!.v).toBeCloseTo(PENETRATION.tn[i]!, 2);
      expect(d.maroc.penetration[a]).toBeCloseTo(PENETRATION.ma[i]!, 2);
      expect(d.maroc.algerie.find((x) => x.annee === a)!.penetration).toBeCloseTo(PENETRATION.dz[i]!, 2);
    });
  });

  it("compagnies et branches", () => {
    const s = d.market.secteur.parts[0]!.societes.map((x) => Number(x.primes_dt) / 1e6).sort((a, b) => b - a);
    COMPAGNIES25.forEach(([nom, v], i) => expect(Math.abs(s[i]! - v), nom).toBeLessThan(0.06));
    const { total, ...branches } = BRANCHES_MARCHE;
    for (const k of [0, 1]) expect(Object.values(branches).reduce((x, b) => x + b[k]!, 0)).toBeCloseTo(total[k]!, 0);
  });
});

it("takaful : le bilan combiné s'équilibre, colonne par colonne", () => {
  const f = { cotisations: 10_000_000, wakala: 0.28, sinistres: 5_600_000, provisions: 600_000, retakaful: 300_000, placements: 500_000, moudharaba: 0.2 };
  const k = combine(f, { capital: 5_000_000, charges: 2_300_000, resteDu: 400_000 });
  expect(k.totalFonds).toBeCloseTo(k.passifFonds, 6);
  expect(k.totalEntreprise).toBeCloseTo(k.passifEntreprise, 6);
  expect(k.surplus).toBeCloseTo(1_100_000, 6);
  expect(k.resultat).toBeCloseTo(600_000, 6);
  const x = fonds({ cotisations: 6e6, wakala: 0.25, sinistres: 3.5e6, provisions: 4e5, retakaful: 0, placements: 3e5, moudharaba: 0.2 });
  expect(x.excedent).toBeCloseTo(840_000, 6);
  expect(x.commission + x.partGestion - 1_300_000).toBeCloseTo(260_000, 6);
  // totaux publiés (CMF, 31/12/2025) : fonds + entreprise = combiné, à un dinar d'arrondi près
  for (const [a, b, t] of [[401_193_629, 86_014_479, 487_208_108], [177_159_790, 42_161_959, 219_321_749]]) expect(Math.abs(a! + b! - t!)).toBeLessThanOrEqual(1);
});

it("vigilance : espèces, personne exposée et note décident du niveau", () => {
  const n = note({ client: 1, produit: 2, canal: 2, zone: 1 });
  expect(n).toBeCloseTo(1.5, 9);
  expect(note({ client: 4, produit: 4, canal: 4, zone: 4 })).toBeCloseTo(4, 9);
  expect(niveau({ note: n, especes: 4_999, ppe: false })).toBe("simplifiée");
  expect(niveau({ note: n, especes: 5_000, ppe: false })).toBe("renforcée");
  expect(niveau({ note: n, especes: 0, ppe: true })).toBe("renforcée");
  expect(niveau({ note: 2, especes: 0, ppe: false })).toBe("normale");
  expect(niveau({ note: 3, especes: 0, ppe: false })).toBe("renforcée");
});

it("le PDF publié contient la couverture et les annexes", () => {
  const f = readFileSync(`public/${PDF_COURS}`).toString("latin1");
  expect((f.match(/\/Type\s*\/Page\b/g) ?? []).length).toBeGreaterThan(150);
  expect(numero("examen")).toBe(79);
});

describe("cours : examen", () => {
  const ex = chapitres.find((c) => c.id === "examen")!, series = blocs(ex).flatMap((b) => (b.t === "quiz" ? [b] : [])), qs = series.flatMap((s) => s.questions);
  it("cinquante questions, une seule bonne réponse, un renvoi vers une section qui existe", () => {
    expect(series.map((s) => s.questions.length)).toEqual([10, 10, 10, 10, 10]);
    expect(qs.map((q) => q.n)).toEqual(qs.map((_, i) => i + 1));
    expect(new Set(qs.map((q) => q.q)).size).toBe(50);
    for (const q of qs) {
      expect(new Set(q.choix).size, q.q).toBe(3);
      expect(q.choix[q.bonne], q.q).toBeTruthy();
      expect(chapitres.find((c) => c.id === q.revoir.c)!.sections.find((s) => s.id === q.revoir.s)!.n).toBe(q.revoir.n);
    }
    // la place de la bonne réponse ne renseigne pas
    for (const k of [0, 1, 2]) expect(Math.abs(qs.filter((q) => q.bonne === k).length - 50 / 3)).toBeLessThan(3);
  });
  it("sur papier, les questions sans réponse, puis les réponses à la fin", () => {
    const t = rendu(ex, true);
    expect(t.match(/c-b-question/g)).toHaveLength(50);
    expect(t.indexOf("c-reponses")).toBeGreaterThan(t.lastIndexOf("c-question"));
  });
});

it("note de l'expert automobile : barème de la FTUSA", () => {
  expect(expertise(1_000, 15)).toMatchObject({ honoraires: 30, deplacement: 0, total: 55, carence: 30 });
  expect(expertise(2_900, 120)).toMatchObject({ honoraires: 49, deplacement: 22, total: 96, carence: 52 });
  expect(expertise(58_000, 0).honoraires).toBe(600);
  expect(expertise(200_000, 0).honoraires).toBe(600);
});

it("suite : fraude, crue, fonds agricole, contrat pluie et IFRS 17", () => {
  expect(detecter(1_000, 0.05, 0.8, 0.1)).toMatchObject({ vraies: 40, alertes: 95, total: 135 });
  expect(auMoinsUneFois(100, 30)).toBeCloseTo(0.2603, 4);
  expect(calamite(40_000, 0.5).indemnite).toBe(12_000);
  expect(calamite(40_000, 0.24).indemnite).toBe(0);
  expect(calamite(40_000, 0.25).indemnite).toBe(6_000);
  expect([210, 140, 60].map((x) => parametrique(x, 200, 100, 20_000))).toEqual([0, 12_000, 20_000]);
  expect(ifrs17(1_000, 800, 50, 3)).toEqual({ csm: 150, perte: 0, parAn: 50 });
  expect(ifrs17(1_000, 1_000, 50, 3)).toEqual({ csm: 0, perte: 50, parAn: 0 });
});

it("n'emploie jamais deux fois le même nom de simulateur", () => {
  expect(Object.keys(CALCULS).filter((id) => id in ATELIERS)).toEqual([]);
  const cites = chapitres.flatMap((c) => blocs(c).flatMap((b) => (b.t === "atelier" ? [b.id] : [])));
  expect(cites.filter((id, i) => cites.indexOf(id) !== i)).toEqual([]);
});

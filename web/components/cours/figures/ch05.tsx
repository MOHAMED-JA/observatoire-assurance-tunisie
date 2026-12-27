import type { AutoAnnee } from "@/lib/cours/auto";
import {
  CLASSES, CONTRATS_FRANCHISE, dossiersAvecFranchise, purAvecFranchise, rembourse, type AnneeConduite, type Etages,
} from "@/lib/cours/prime";
import { dt, montant, nb, pct, typo } from "@/lib/cours/typo";
import { borne, Bulle, couper, echelle, largeur, Lignes, ordinal, pas, type Cadre } from "./outils";

type Survol = { actif?: number | null; onActif?: (i: number | null) => void };

/** Figure 5.1 : les deux mêmes étapes, dans l'ordre inverse. */
export function FigCycle() {
  const etape = (n: number, c: "prix" | "cout", titre: string, x: string, inconnu = false) => (
    <div className={`c-etape c-etape-${c}${inconnu ? " c-inconnu" : ""}`}><b>{n}. {typo(titre)}</b><span>{typo(x)}</span></div>
  );
  return (
    <div className="c-cycle">
      <p>Le boulanger</p>
      {etape(1, "cout", "Il connaît son coût", "farine, four, salaires")}
      {etape(2, "prix", "Il fixe son prix", "et vend le pain")}
      <p>L’assureur</p>
      {etape(1, "prix", "Il fixe son prix", "et encaisse la prime")}
      {etape(2, "cout", "Il découvre son coût", "combien d'accidents ? à quel prix ?", true)}
      <div className="c-temps" aria-hidden="true"><span>le temps passe</span><i /><svg viewBox="0 0 8 10"><path d="M1 1 7 5 1 9" /></svg></div>
    </div>
  );
}

/** Figure 5.2 : fréquence × coût moyen = surface. */
export function FigSurface({ w, corps, papier }: Cadre) {
  const h = papier ? 222 : Math.round(borne(w * 0.6, 250, 360)), c = corps * 0.95;
  const g = { l: corps * 3.2, r: 6, t: corps * 2.1, b: corps * 3.3 };
  const X = echelle(0, 22, g.l, w - g.r), Y = echelle(0, 900, h - g.b, g.t);
  const courbe = pas(4.5, 22, 0.25).map((f, i) => `${i ? "L" : "M"}${X(f).toFixed(1)} ${Y(4000 / f).toFixed(1)}`).join("");
  const l5 = X(5) - X(0) - 12;
  return (
    <svg className="c-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img"
      aria-label="Deux rectangles de même surface : 20 % × 200 DT et 5 % × 800 DT valent chacun 40 DT.">
      {[200, 400, 600, 800].map((v) => <line key={v} className="c-grille" x1={g.l} x2={w - g.r} y1={Y(v)} y2={Y(v)} />)}
      {[0, 200, 400, 600, 800].map((v) => <text key={v} className="c-tx2" x={g.l - 6} y={Y(v) + c * 0.35} fontSize={c} textAnchor="end">{v}</text>)}
      <rect className="c-aire-prix" x={X(0)} y={Y(200)} width={X(20) - X(0)} height={Y(0) - Y(200)} />
      <rect className="c-aire-cout" x={X(0)} y={Y(800)} width={X(5) - X(0)} height={Y(0) - Y(800)} />
      <path className="c-courbe" d={courbe} />
      <line className="c-axe" x1={g.l} x2={w - g.r} y1={Y(0)} y2={Y(0)} />
      {[0, 5, 10, 15, 20].map((v) => <text key={v} className="c-tx2" x={X(v)} y={Y(0) + c * 1.4} fontSize={c} textAnchor="middle">{pct(v / 100)}</text>)}
      <text className="c-tx2" x={0} y={c} fontSize={c}>{typo("Coût moyen d'un sinistre, en dinars")}</text>
      <text className="c-tx2" x={w - g.r} y={h - c * 0.35} fontSize={c} textAnchor="end">Fréquence des sinistres</text>
      <Lignes x={X(0) + 6} y={Y(800) + c * 1.5} corps={c} className="c-tx c-fort" t={couper("Sinistres rares et lourds", l5, c, true)} />
      <Lignes x={X(0) + 6} y={Y(800) + c * (1.8 + 1.3 * couper("Sinistres rares et lourds", l5, c, true).length)} corps={c} className="c-tx" t={couper(typo("5 % × 800"), l5, c).concat("= 40\u00a0DT")} />
      <text className="c-tx c-fort" x={X(5) + 8} y={(Y(200) + Y(0)) / 2 - c * 0.25} fontSize={c}>{typo("Petits sinistres fréquents")}</text>
      <text className="c-tx" x={X(5) + 8} y={(Y(200) + Y(0)) / 2 + c * 1.15} fontSize={c}>{typo("20 % × 200 = 40 DT")}</text>
      <Lignes x={X(8.6)} y={Y(640)} corps={c} className="c-tx" t={couper(typo("Partout sur cette courbe, la prime pure vaut 40 DT"), X(22) - X(8.6), c)} />
      <line className="c-trait" x1={X(8.4)} y1={Y(600)} x2={X(7)} y2={Y(4000 / 7) - 3} />
    </svg>
  );
}

const PARTS = [["c-f-pure", "Sinistres attendus", "pure"], ["c-f-secu", "Marge de sécurité", "securite"], ["c-f-frais", "Frais", "frais"], ["c-f-gain", "Bénéfice", "benefice"], ["c-f-taxe", "Taxe", "taxe"]] as const;
const bornes = (e: Etages) => [0, e.pure, e.risque, e.risque + e.frais, e.commerciale, e.totale];

/** Simulateur de prix : le prix choisi et celui de l'exemple du cours, à la même échelle. */
export function FigCompare({ w, corps, vous, exemple }: Cadre & { vous: Etages; exemple: Etages }) {
  const c = corps * 0.95, hb = corps * 2.4, X = echelle(0, Math.max(vous.totale, exemple.totale), 0, w);
  const h = Math.ceil(corps * 2 + hb + corps * 2.6 + hb * 0.55 + 2);
  const barreDe = (e: Etages, y: number, haut: number, nom: string) => {
    const b = bornes(e);
    return (
      <g>
        <text className="c-tx" x={0} y={y - c * 0.55} fontSize={c}>{nom} <tspan className="c-fort">{dt(e.totale)}</tspan></text>
        {PARTS.map(([cls], i) => <rect key={cls} className={cls} x={X(b[i]!)} y={y} width={Math.max(0, X(b[i + 1]!) - X(b[i]!) - (i < 4 ? 1.5 : 0))} height={haut} />)}
      </g>
    );
  };
  return (
    <svg className="c-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={typo(`Votre prix : ${dt(vous.totale)}. Exemple du cours : ${dt(exemple.totale)}.`)}>
      {barreDe(vous, corps * 1.6, hb, "Votre prix\u00a0:")}
      {barreDe(exemple, corps * 1.6 + hb + corps * 2.6, hb * 0.55, "Exemple du cours\u00a0:")}
    </svg>
  );
}

/** Figure 5.3 : ce que contient le prix. */
export function FigEtages({ w, corps, e }: Cadre & { e: Etages }) {
  const c = corps * 0.95, hb = corps * 3, y0 = corps * 5.4;
  const X = echelle(0, e.totale, 0, w);
  const bords = bornes(e);
  const etage = [["Prime pure", e.pure], ["Prime de risque", e.risque], ["Prime commerciale", e.commerciale], ["Prime totale", e.totale]] as const;
  const ecart = 2.05, h = Math.ceil(y0 + hb + corps * (0.95 + ecart * 4));
  return (
    <svg className="c-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img"
      aria-label={typo(`Prime pure ${dt(e.pure)}, prime de risque ${dt(e.risque)}, prime commerciale ${dt(e.commerciale)}, prime totale ${dt(e.totale)}.`)}>
      {PARTS.map(([cls, nom, k], i) => {
        const v = e[k], x0 = X(bords[i]!), x1 = X(bords[i + 1]!), bas = i === 0 || i === 2 || i === 4;
        const lw = Math.max(1, x1 - x0 - (i < 4 ? 1.5 : 0));
        return (
          <g key={cls}>
            <rect className={cls} x={x0} y={y0} width={lw} height={hb} />
            {bas
              ? <Lignes x={i === 4 ? x1 : x0} y={y0 - c * 1.75} corps={c} ancre={i === 4 ? "end" : "start"} className="c-tx" t={[nom, montant(v)]} />
              : <>
                  <line className="c-trait" x1={(x0 + x1) / 2} x2={(x0 + x1) / 2} y1={y0 - 2} y2={c * 1.35} />
                  <text className="c-tx" x={(x0 + x1) / 2 + 2} y={c} fontSize={c} textAnchor="end">{nom} {montant(v)}</text>
                </>}
          </g>
        );
      })}
      {etage.map(([nom, v], i) => {
        const y = y0 + hb + corps * (1 + i * ecart), x = X(v);
        return (
          <g key={nom}>
            <line className="c-guide" x1={x - 0.75} x2={x - 0.75} y1={y0 + hb} y2={y} />
            <path className="c-accolade" d={`M0.75 ${y - 5}V${y}H${x - 0.75}V${y - 5}`} />
            <text className={i === 3 ? "c-tx c-fort" : "c-tx"} x={0} y={y + c * 1.25} fontSize={c}>{nom}</text>
            <text className="c-tx c-fort" x={x} y={y + c * 1.25} fontSize={c} textAnchor="end">{dt(v)}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Figure 5.4 : prime et coût par véhicule, données réelles. */
export function FigAuto({ w, corps, papier, data, actif, onActif }: Cadre & Survol & { data: AutoAnnee[] }) {
  const c = corps * 0.95, h = papier ? 205 : Math.round(borne(w * 0.52, 240, 330));
  const g = { l: corps * 2.9, r: corps * 2.6, t: 10, b: corps * 1.9 };
  const n = data.length, max = Math.ceil(Math.max(...data.flatMap((d) => [d.prime, d.cout])) / 100) * 100;
  const X = echelle(0, n - 1, g.l + 8, w - g.r - 4), Y = echelle(0, max, h - g.b, g.t), demi = (X(1) - X(0)) / 2;
  const ligne = (k: "prime" | "cout") => data.map((d, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(d[k]).toFixed(1)}`).join("");
  const saut = Math.max(1, Math.ceil((largeur("2025", c) + 10) / (X(1) - X(0)))), der = data[n - 1]!;
  const a = actif === null || actif === undefined ? null : data[actif];
  return (
    <svg className="c-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img"
      aria-label={`Prime et coût par véhicule de ${data[0]!.annee} à ${der.annee}. La prime dépasse le coût en ${data.filter((d) => d.prime >= d.cout).map((d) => d.annee).join(", ")}.`}
      onPointerMove={onActif && ((ev) => {
        const b = ev.currentTarget.getBoundingClientRect();
        onActif(borne(Math.round((((ev.clientX - b.left) / b.width) * w - X(0)) / (X(1) - X(0))), 0, n - 1));
      })}
      onPointerLeave={onActif && (() => onActif(null))}>
      {data.map((d, i) => d.prime >= d.cout && <rect key={i} className="c-bande" x={X(i) - demi} width={demi * 2} y={g.t} height={h - g.b - g.t} />)}
      {pas(0, max, max > 500 ? 200 : 100).map((v) => (
        <g key={v}>
          <line className={v ? "c-grille" : "c-axe"} x1={g.l} x2={w - g.r} y1={Y(v)} y2={Y(v)} />
          <text className="c-tx2" x={g.l - 6} y={Y(v) + c * 0.35} fontSize={c} textAnchor="end">{v}</text>
        </g>
      ))}
      {data.map((d, i) => (n - 1 - i) % saut === 0 && <text key={i} className="c-tx2" x={X(i)} y={h - c * 0.35} fontSize={c} textAnchor="middle">{d.annee}</text>)}
      <path className="c-ligne c-t-cout" d={ligne("cout")} />
      <path className="c-ligne c-t-prix" d={ligne("prime")} />
      <circle className="c-pt c-f-prix" cx={X(n - 1)} cy={Y(der.prime)} r={4} />
      <circle className="c-pt c-f-cout" cx={X(n - 1)} cy={Y(der.cout)} r={4} />
      <text className="c-tx c-fort" x={X(n - 1) + 8} y={Y(Math.max(der.prime, der.cout)) - 2} fontSize={c}>{nb(Math.max(der.prime, der.cout), 0)}</text>
      <text className="c-tx c-fort" x={X(n - 1) + 8} y={Y(Math.min(der.prime, der.cout)) + c * 1.1} fontSize={c}>{nb(Math.min(der.prime, der.cout), 0)}</text>
      {a && actif !== null && actif !== undefined && (
        <g>
          <line className="c-reticule" x1={X(actif)} x2={X(actif)} y1={g.t} y2={h - g.b} />
          <circle className="c-pt c-f-prix" cx={X(actif)} cy={Y(a.prime)} r={4} />
          <circle className="c-pt c-f-cout" cx={X(actif)} cy={Y(a.cout)} r={4} />
          <Bulle x={X(actif)} y={h - g.b - corps * 7.4} w={w} corps={corps} lignes={[
            { t: String(a.annee), fort: true }, { t: `Prime\u00a0: ${nb(a.prime, 0)}\u00a0DT`, cle: "c-f-prix" }, { t: `Sinistres et frais\u00a0: ${nb(a.cout, 0)}\u00a0DT`, cle: "c-f-cout" },
            { t: `${a.prime >= a.cout ? "Reste" : "Manque"}\u00a0: ${nb(Math.abs(a.prime - a.cout), 0)}\u00a0DT` }]} />
        </g>
      )}
    </svg>
  );
}

/** Barre au sommet arrondi, posée sur la ligne de base. */
function barre(x: number, y: number, l: number, h: number, r = 3): string {
  const k = Math.min(r, h, l / 2);
  return `M${x} ${y + h}V${y + k}Q${x} ${y} ${x + k} ${y}H${x + l - k}Q${x + l} ${y} ${x + l} ${y + k}V${y + h}Z`;
}

/** Figure 5.5 : les onze classes du bonus-malus. */
export function FigClasses({ w, corps, papier }: Cadre) {
  const c = corps * 0.95, h = papier ? 205 : Math.round(borne(w * 0.5, 225, 300));
  const g = { t: corps * 1.6, b: corps * 3 }, n = CLASSES.length;
  const lot = w / n, lb = Math.min(lot * 0.66, 34);
  const Y = echelle(0, 3.5, h - g.b, g.t), cx = (k: number) => lot * (k - 0.5);
  const x8 = cx(8), x4 = cx(4), haut = Y(2.95);
  return (
    <svg className="c-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img"
      aria-label={typo(`Coefficients des onze classes, en % du tarif : ${CLASSES.map((v, i) => `classe ${i + 1}, ${nb(v * 100)}`).join(" ; ")}.`)}>
      {CLASSES.map((v, i) => (
        <g key={i}>
          <path className={v < 1 ? "c-f-prix" : v > 1 ? "c-f-cout" : "c-f-neutre"} d={barre(cx(i + 1) - lb / 2, Y(v), lb, Y(0) - Y(v))} />
          <text className="c-tx" x={cx(i + 1)} y={Y(v) - c * 0.45} fontSize={c} textAnchor="middle">{nb(v * 100)}</text>
          <text className={i === 3 || i === 7 || i === 0 ? "c-tx c-fort" : "c-tx2"} x={cx(i + 1)} y={Y(0) + c * 1.35} fontSize={c} textAnchor="middle">{i + 1}</text>
        </g>
      ))}
      <line className="c-axe" x1={0} x2={w} y1={Y(0)} y2={Y(0)} />
      <path className="c-fleche" d={`M${x8} ${Y(2) - c * 1.6}C${x8} ${haut - 8} ${x4} ${haut - 8} ${x4} ${Y(1) - c * 1.7}`} markerEnd="url(#c-pointe)" />
      <defs><marker id="c-pointe" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0.5 7 4 0 7.5Z" /></marker></defs>
      <Lignes x={(x4 + x8) / 2} y={haut - c * (w < 400 ? 2 : 0.8) + 4} corps={c} ancre="middle" className="c-tx" t={couper("deux ans sans accident", w < 400 ? lot * 4 : 400, c)} />
      <text className="c-tx" x={cx(8)} y={Y(0) + c * 2.75} fontSize={c} textAnchor="middle">nouvel assuré</text>
      <text className="c-tx" x={cx(4)} y={Y(0) + c * 2.75} fontSize={c} textAnchor="middle">tarif plein</text>
      <Lignes x={0} y={c} corps={c} className="c-tx2" t={couper(typo("Prix à payer pour 100 DT de tarif, selon la classe"), cx(8), c)} />
    </svg>
  );
}

const croix = (x: number, y: number, r: number) => `M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`;

/** Figure 5.6 : prime payée chaque année, sans accident et avec accident. */
export function FigParcours({ w, corps, papier, base, sans, avec, accidents, titreAvec, somme }: Cadre & {
  base: number; sans: number[]; avec: number[]; accidents: AnneeConduite[]; titreAvec: string; somme: string;
}) {
  const c = corps * 0.95, h = papier ? 205 : Math.round(borne(w * 0.52, 235, 320)), n = sans.length;
  const v = (k: number) => CLASSES[k - 1]! * base;
  const g = { l: corps * 2.9, r: 4, t: corps * 2.3, b: corps * 2.9 };
  const max = Math.max(...sans.map(v), ...avec.map(v)), p = max > 400 ? 200 : 100, top = Math.ceil(max / p) * p;
  const X = echelle(0, n, g.l, w - g.r), Y = echelle(0, top, h - g.b, g.t);
  const marche = (xs: number[]) => xs.map((k, i) => `${i ? "V" : `M${X(0)} `}${Y(v(k)).toFixed(1)}H${X(i + 1).toFixed(1)}`).join("");
  const zone = sans.map((k, i) => (avec[i] === k ? "" : `M${X(i)} ${Y(v(k))}H${X(i + 1)}V${Y(v(avec[i]!))}H${X(i)}Z`)).join("");
  const diff = sans.map((k, i) => (k !== avec[i] ? i : -1)).filter((i) => i >= 0);
  // la ligne « avec accident » n'est tracée que là où elle se sépare de l'autre
  const d0 = diff[0] ?? 0, d1 = (diff[diff.length - 1] ?? -1) + 1;
  const ecart = diff.length ? `M${X(d0)} ${Y(v(sans[Math.max(0, d0 - 1)]!))}${avec.slice(d0, d1).map((k, i) => `V${Y(v(k)).toFixed(1)}H${X(d0 + i + 1).toFixed(1)}`).join("")}${d1 < n ? `V${Y(v(sans[d1]!)).toFixed(1)}` : ""}` : "";
  // l'étiquette se pose au-dessus de la plus haute marche qu'elle recouvre
  const lt = largeur(titreAvec, c, true), xt = borne(X(d0), g.l, Math.max(g.l, w - g.r - lt));
  const sous = avec.filter((_, i) => X(i + 1) > xt && X(i) < xt + lt).map(v), ls = largeur(somme, c);
  return (
    <svg className="c-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img"
      aria-label={typo(`Prime hors taxes par année. Sans accident : ${sans.map((k) => montant(v(k))).join(", ")}. Avec accident : ${avec.map((k) => montant(v(k))).join(", ")}.`)}>
      {pas(0, top, p).map((y) => (
        <g key={y}>
          <line className={y ? "c-grille" : "c-axe"} x1={g.l} x2={w - g.r} y1={Y(y)} y2={Y(y)} />
          <text className="c-tx2" x={g.l - 6} y={Y(y) + c * 0.35} fontSize={c} textAnchor="end">{y}</text>
        </g>
      ))}
      <text className="c-tx2" x={0} y={c} fontSize={c}>Prime de l’année, en dinars hors taxes</text>
      <path className="c-aire-cout c-sans-bord" d={zone} />
      <path className="c-ligne c-t-cout" d={ecart} />
      <path className="c-ligne c-t-prix" d={marche(sans)} />
      {sans.map((_, i) => {
        const a = accidents[i] ?? "aucun", x = (X(i) + X(i + 1)) / 2;
        return (
          <g key={i}>
            {a !== "aucun" && <path className="c-croix" d={croix(x, Y(0) - corps * 1.1, corps * 0.42)} />}
            <text className={a === "aucun" ? "c-tx2" : "c-tx c-fort"} x={x} y={Y(0) + c * 1.35} fontSize={c} textAnchor="middle">{i + 1}</text>
          </g>
        );
      })}
      <text className="c-tx2" x={w - g.r} y={h - c * 0.35} fontSize={c} textAnchor="end">années</text>
      {diff.length > 0 && (
        <>
          <text className="c-tx c-fort c-halo" x={xt} y={Y(Math.max(...sous)) - c * 0.55} fontSize={c}>{titreAvec}</text>
          <text className="c-tx c-halo" x={borne((X(d0) + X(d1)) / 2, g.l + ls / 2, w - g.r - ls / 2)} y={Y(Math.min(...sans.slice(d0, d1).map(v))) + c * 1.6} fontSize={c} textAnchor="middle">{somme}</text>
        </>
      )}
    </svg>
  );
}

/** Figure 5.7 : prime pure selon la franchise. */
export function FigFranchise({ w, corps, papier, points, curseur }: Cadre & { points: number[]; curseur?: number }) {
  const c = corps * 0.95, h = papier ? 185 : Math.round(borne(w * 0.48, 220, 290)), max = 1500;
  const g = { l: corps * 2.4, r: corps * 1.2, t: corps * 2.4, b: corps * 3.1 };
  const X = echelle(0, max, g.l, w - g.r), Y = echelle(0, 100, h - g.b, g.t);
  const d = [0, 150, 600, 1500].map((f, i) => `${i ? "L" : "M"}${X(f)} ${Y(purAvecFranchise(f))}`).join("");
  const valeur = curseur === undefined ? "" : dt(purAvecFranchise(curseur)), xe = curseur === undefined ? 0 : borne(X(curseur) + 9, 0, w - 2 - largeur(valeur, corps, true));
  return (
    <svg className="c-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img"
      aria-label={typo(`Prime pure selon la franchise : ${points.map((f) => `${dt(purAvecFranchise(f))} avec ${dt(f)} de franchise`).join(" ; ")}.`)}>
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line className={v ? "c-grille" : "c-axe"} x1={g.l} x2={w - g.r} y1={Y(v)} y2={Y(v)} />
          <text className="c-tx2" x={g.l - 6} y={Y(v) + c * 0.35} fontSize={c} textAnchor="end">{v}</text>
        </g>
      ))}
      <path className="c-aire-prix c-sans-bord" d={`${d}V${Y(0)}H${X(0)}Z`} />
      <path className="c-ligne c-t-prix" d={d} />
      {[0, 500, 1000, 1500].map((v) => <text key={v} className="c-tx2" x={X(v)} y={Y(0) + c * 1.4} fontSize={c} textAnchor={v === 1500 ? "end" : "middle"}>{nb(v)}</text>)}
      <text className="c-tx2" x={0} y={c} fontSize={c}>Prime pure par contrat, en dinars</text>
      <text className="c-tx2" x={w - g.r} y={h - c * 0.35} fontSize={c} textAnchor="end">Franchise, en dinars</text>
      {curseur === undefined ? points.map((f) => (
        <g key={f}>
          <circle className="c-pt c-f-prix" cx={X(f)} cy={Y(purAvecFranchise(f))} r={4.5} />
          <text className="c-tx c-fort" x={X(f) + 7} y={Y(purAvecFranchise(f)) - 6} fontSize={c}>{dt(purAvecFranchise(f))}</text>
        </g>
      )) : (
        <g>
          <line className="c-reticule" x1={X(curseur)} x2={X(curseur)} y1={Y(purAvecFranchise(curseur))} y2={Y(0)} />
          <circle className="c-pt c-f-prix" cx={X(curseur)} cy={Y(purAvecFranchise(curseur))} r={6} />
          <text className="c-tx c-fort c-halo" x={xe} y={Y(purAvecFranchise(Math.max(0, Math.min(curseur, ((xe - g.l) * max) / (w - g.r - g.l))))) - 9} fontSize={corps}>{valeur}</text>
        </g>
      )}
    </svg>
  );
}
export const lectureFranchise = (f: number) => ({ pure: purAvecFranchise(f), dossiers: dossiersAvecFranchise(f), contrats: CONTRATS_FRANCHISE });

const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
/** Figure 5.8 : l'année du contrat, partagée entre l'assureur et l'assuré. `debut` : AAAA-MM-JJ. */
export function FigProrata({ w, corps, debut, courus, prime, total = 365, evenement }: Cadre & { debut: string; courus: number; prime: number; total?: number; evenement: string }) {
  const c = corps * 0.95, hb = corps * 2.6, y0 = corps * 2, h = Math.ceil(y0 + hb + corps * 5.4);
  const X = echelle(0, total, 0, w), rendu = rembourse(prime, courus, total), t0 = Date.parse(`${debut}T00:00:00Z`), d0 = new Date(t0);
  const mois = pas(0, 12, 1).map((i) => ({
    nom: MOIS[(d0.getUTCMonth() + i) % 12]!, j: (Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + i, 1) - t0) / 864e5,
  })).filter((m) => m.j >= 0 && m.j < total - 12);
  const bloc = (x: number, l: number, ancre: "start" | "end", t: string[]) => <Lignes x={x} y={y0 + hb + c * 3} corps={c} ancre={ancre} className="c-tx" t={t.flatMap((k) => couper(k, l, c))} />;
  return (
    <svg className="c-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img"
      aria-label={typo(`${courus} jours courus, ${dt(prime - rendu)} gardés par l'assureur ; ${total - courus} jours restants, ${dt(rendu)} rendus.`)}>
      <rect className="c-f-prix" x={0} y={y0} width={Math.max(0, X(courus) - 1)} height={hb} />
      <rect className="c-aire-prix" x={X(courus) + 0.75} y={y0 + 0.75} width={Math.max(0, w - X(courus) - 1.5)} height={hb - 1.5} />
      {mois.map((m, i) => (
        <g key={i}>
          <line className="c-trait" x1={X(m.j)} x2={X(m.j)} y1={y0 + hb} y2={y0 + hb + 5} />
          {(w > 420 || i % 2 === 0) && <text className="c-tx2" x={X(m.j) + 2} y={y0 + hb + c * 1.35} fontSize={c * 0.92}>{m.nom}</text>}
        </g>
      ))}
      <line className="c-reticule" x1={X(courus)} x2={X(courus)} y1={c * 1.4} y2={y0 + hb} />
      <text className="c-tx c-fort" x={borne(X(courus) - 5, 0, Math.max(0, w - largeur(evenement, c, true)))} y={c} fontSize={c}>{ordinal(typo(evenement), c)}</text>
      {bloc(0, w * 0.45, "start", [`${nb(courus)} ${courus > 1 ? "jours" : "jour"} de protection`, `l’assureur garde ${dt(prime - rendu)}`])}
      {bloc(w, w * 0.45, "end", [`${nb(total - courus)} ${total - courus > 1 ? "jours restants" : "jour restant"}`, `il rend ${dt(rendu)}`])}
    </svg>
  );
}

/** Figure 5.9 : délais de l'article 11 du code des assurances. */
export function FigImpaye({ w, corps }: Cadre) {
  const c = corps * 0.95, X = echelle(0, 42, 1, w), hb = corps * 0.9;
  const etapes: [number, string, string][] = [
    [0, "Jour 0", "L'assureur envoie la mise en demeure"], [20, "Jour 20", "La garantie est suspendue"], [30, "Jour 30", "Il peut résilier ou aller en justice"],
  ];
  const place = (i: number) => (i < 2 ? X(etapes[i + 1]![0]) - X(etapes[i]![0]) : w - X(30)) - 8;
  const textes = etapes.map((e, i) => couper(typo(e[2]), place(i), c));
  const paye = couper("Les sinistres sont encore payés", X(20) - X(0) - 8, c), rien = couper("Aucun sinistre n’est payé", w - X(20), c);
  const y = c * (0.9 + 1.3 * Math.max(paye.length, rien.length));
  const h = Math.ceil(y + hb + c * (2.2 + 1.3 * Math.max(...textes.map((t) => t.length))));
  return (
    <svg className="c-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img"
      aria-label="Jour 0 : mise en demeure. Jour 20 : garantie suspendue. Jour 30 : résiliation ou action en justice possible.">
      <rect className="c-f-prix" x={X(0)} y={y} width={X(20) - X(0) - 1} height={hb} />
      <rect className="c-f-cout" x={X(20) + 1} y={y} width={w - X(20) - 1} height={hb} />
      <Lignes x={X(0)} y={y - c * (0.7 + 1.3 * (paye.length - 1))} corps={c} className="c-tx" t={paye} />
      <Lignes x={X(20) + 2} y={y - c * (0.7 + 1.3 * (rien.length - 1))} corps={c} className="c-tx" t={rien} />
      {etapes.map(([j, nom], i) => (
        <g key={j}>
          <line className="c-reticule" x1={X(j)} x2={X(j)} y1={y - 3} y2={y + hb + c * 0.7} />
          <text className="c-tx c-fort" x={X(j)} y={y + hb + c * 1.85} fontSize={c}>{nom}</text>
          <Lignes x={X(j)} y={y + hb + c * 3.15} corps={c} className="c-tx" t={textes[i]!} />
        </g>
      ))}
    </svg>
  );
}

// « Carte à partager » : un chiffre clé, sa date et sa source sur une image carrée (WhatsApp, LinkedIn…), dessinée dans le navigateur.
export interface CardData {
  /** nom du chiffre */
  label: string;
  /** compagnie ou secteur, s'il ne figure pas dans le nom */
  who?: string;
  /** valeur telle qu'affichée, unité comprise si elle est collée au nombre */
  value: string;
  unit?: string;
  when?: string | null;
  /** seconde ligne : comparaison, variation */
  note?: string;
  source: string;
}
export const CARD = 1080;

/** Coupe un texte en lignes d'une largeur donnée ; la dernière ligne permise reçoit « … » si le texte ne tient pas. */
export function wrapText(text: string, width: number, measure: (s: string) => number, max: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${w}` : w;
    if (!line || measure(next) <= width) { line = next; continue; }
    out.push(line); line = w;
  }
  if (line) out.push(line);
  if (out.length <= max) return out;
  const kept = out.slice(0, max);
  let last = kept[max - 1]!;
  while (last.includes(" ") && measure(`${last}…`) > width) last = last.slice(0, last.lastIndexOf(" "));
  kept[max - 1] = `${last}…`;
  return kept;
}
/** Taille de police qui fait tenir le texte dans la largeur. */
export const fitSize = (width: number, size: number, measured: number, min: number) => (measured <= width ? size : Math.max(min, Math.floor((size * width) / measured)));

export const cardFile = (d: CardData) =>
  `carte-${`${d.label} ${d.who ?? ""}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "chiffre"}.png`;

const M = 84;
/** Dessine la carte ; `fonts` : familles du site (texte, titres), `rtl` : page en arabe. */
export function drawCard(g: CanvasRenderingContext2D, d: CardData, o: { rtl: boolean; site: string; address: string; source: string; text: string; display: string }): void {
  const W = CARD, inner = W - 2 * M, start = o.rtl ? W - M : M;
  const font = (size: number, weight: number, fam = o.text) => { g.font = `${weight} ${size}px ${fam}`; };
  const measure = (s: string) => g.measureText(s).width;
  g.direction = o.rtl ? "rtl" : "ltr";
  g.textAlign = "start"; g.textBaseline = "alphabetic";
  g.fillStyle = "#0b1630"; g.fillRect(0, 0, W, W);
  g.fillStyle = "#1550e0"; g.fillRect(0, 0, W, 16);

  // signature : monogramme et nom du site
  const box = 92, bx = o.rtl ? W - M - box : M;
  g.fillStyle = "#1550e0"; g.beginPath(); g.roundRect(bx, 76, box, box, 22); g.fill();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.direction = "ltr"; font(38, 700, o.display); g.fillText("OA", bx + box / 2, 76 + 60);
  g.textAlign = "start"; g.direction = o.rtl ? "rtl" : "ltr";
  font(32, 600); g.fillText(o.site, o.rtl ? bx - 26 : bx + box + 26, 76 + 57);

  // le chiffre, puis sa signification au-dessus
  font(52, 600);
  const title = wrapText(d.label, inner, measure, 3);
  let y = 330;
  g.fillStyle = "#fff";
  for (const l of title) { g.fillText(l, start, y); y += 66; }
  if (d.who) { font(40, 400); g.fillStyle = "#b9c6e6"; for (const l of wrapText(d.who, inner, measure, 2)) { g.fillText(l, start, y); y += 52; } }

  font(190, 700, o.display);
  const size = fitSize(inner, 190, measure(d.value), 80);
  font(size, 700, o.display);
  y = Math.max(y + size * 0.85, 640);
  g.fillStyle = "#fff"; g.fillText(d.value, start, y);
  if (d.unit) {
    // à côté du nombre s'il reste de la place, sinon dessous
    const used = measure(d.value) + 28;
    font(64, 500);
    if (used + measure(d.unit) <= inner) g.fillText(d.unit, o.rtl ? start - used : start + used, y);
    else { font(46, 500); y += 70; g.fillText(d.unit, start, y); }
  }
  y += 40;
  const rest = [d.when, d.note].filter(Boolean) as string[];
  font(38, 400); g.fillStyle = "#b9c6e6";
  for (const r of rest) for (const l of wrapText(r, inner, measure, 2)) { y += 54; g.fillText(l, start, y); }

  g.fillStyle = "rgba(255,255,255,.28)"; g.fillRect(M, W - 168, inner, 2);
  font(30, 600); g.fillStyle = "#fff";
  g.fillText(wrapText(o.source, inner, measure, 1)[0]!, start, W - 112);
  font(27, 400); g.fillStyle = "#b9c6e6"; g.direction = "ltr"; g.textAlign = o.rtl ? "right" : "left";
  g.fillText(o.address, start, W - 66);
}

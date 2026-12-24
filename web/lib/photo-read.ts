// Photo d'un document : lecture du texte dans le navigateur (Tesseract.js), la photo ne quitte jamais l'appareil.
import type { SiteLocale } from "./format";
import { eraseRules, flatten, skew } from "./photo-clean";

export type DocLang = "fr" | "ar" | "en";
/** Un document arabe tunisien mêle souvent des mots et des chiffres latins : les deux modèles sont chargés. */
const MODELS: Record<DocLang, string[]> = { fr: ["fra"], ar: ["ara", "fra"], en: ["eng"] };
export const docLang = (l: SiteLocale): DocLang => l;
/** Côté le plus long de l'image lue : assez pour de petits caractères, sans épuiser la mémoire d'un téléphone. */
export const MAX_SIDE = 2400, MIN_SIDE = 1400;

export const targetScale = (w: number, h: number) => {
  const side = Math.max(w, h);
  return side > MAX_SIDE ? MAX_SIDE / side : side < MIN_SIDE ? Math.min(3, MIN_SIDE / side) : 1;
};

export interface PhotoWord { text: string; confidence: number }
export interface PhotoText { text: string; /** nombres lus avec peu de certitude, à relire en premier */ doubts: string[] }

const SURE = 80;
/** Texte prêt à relire : lignes vides et traits de tableau retirés, espaces des nombres conservés. */
export function cleanText(raw: string): string {
  return raw.split("\n").map((l) => l.replace(/[|¦_~]+/g, " ").replace(/ *\t[ \t]*/g, "\t").replace(/ +/g, " ").trim()).filter((l) => /[\p{L}\p{N}]/u.test(l)).join("\n");
}
const bare = (w: string) => w.replace(/^[^\p{N}]+|[^\p{N}%]+$/gu, "");
/** Nombres à relire : lus sans certitude, ou sans virgule alors qu'au moins la moitié des valeurs en ont une (« 68 % » pour « 6,8 % »). */
export function doubtful(words: PhotoWord[]): string[] {
  const nums = words.filter((w) => /[0-9٠-٩]/.test(w.text)).map((w) => ({ t: bare(w.text), sure: w.confidence >= SURE })).filter((n) => n.t);
  const values = nums.filter((n) => /[0-9]{2}/.test(n.t) && !/^(19|20)[0-9]{2}$/.test(n.t)), point = (t: string) => /[0-9][.,٫][0-9]/.test(t);
  const decimals = values.filter((n) => point(n.t)).length, lost = decimals >= 1 && decimals * 2 >= values.length;
  return [...new Set(nums.filter((n) => !n.sure || (lost && values.includes(n) && !point(n.t))).map((n) => n.t))].slice(0, 12);
}

async function prepare(file: Blob): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file);
  const k = targetScale(bmp.width, bmp.height), c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext("2d");
  if (!g) throw new Error("canvas");
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}

/** Image tournée de `turn` quarts de tour, puis redressée de `lean` degrés ; les coins découverts sont blancs. */
function turned(src: HTMLCanvasElement, turn: number, lean = 0): HTMLCanvasElement {
  const c = document.createElement("canvas"), odd = turn % 2 === 1;
  c.width = odd ? src.height : src.width; c.height = odd ? src.width : src.height;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.translate(c.width / 2, c.height / 2); g.rotate((turn * Math.PI) / 2 - (lean * Math.PI) / 180); g.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}
function paint(c: HTMLCanvasElement, change: (gray: Uint8ClampedArray, w: number, h: number) => Uint8ClampedArray): void {
  const g = c.getContext("2d", { willReadFrequently: true })!, px = g.getImageData(0, 0, c.width, c.height), gray = new Uint8ClampedArray(c.width * c.height);
  for (let i = 0; i < gray.length; i++) gray[i] = 0.299 * px.data[i * 4]! + 0.587 * px.data[i * 4 + 1]! + 0.114 * px.data[i * 4 + 2]!;
  const out = change(gray, c.width, c.height);
  for (let i = 0; i < gray.length; i++) px.data[i * 4] = px.data[i * 4 + 1] = px.data[i * 4 + 2] = out[i]!;
  g.putImageData(px, 0, 0);
}
/** Photo aplanie, redressée et sans quadrillage. */
function cleaned(src: HTMLCanvasElement, turn: number): { image: HTMLCanvasElement; grid: boolean } {
  const quarter = turned(src, turn);
  let lean = 0, grid = false;
  paint(quarter, (gray, w, h) => { const flat = flatten(gray, w, h); lean = skew(flat, w, h); return flat; });
  const image = lean ? turned(quarter, 0, lean) : quarter;
  paint(image, (gray, w, h) => { grid = eraseRules(gray, w, h); return gray; });
  return { image, grid };
}

/** Une lecture est bonne si elle rend beaucoup de caractères sûrs. */
export const score = (words: PhotoWord[]) => words.reduce((s, w) => s + (w.confidence >= 60 ? w.text.length : 0), 0);
/** Part des caractères lus avec certitude ; sous la moitié, la photo est sans doute de travers. */
export const sureShare = (words: PhotoWord[]) => { const n = words.reduce((s, w) => s + w.text.length, 0); return n ? score(words) / n : 0; };
/** Ligne de tableau : un grand vide entre deux mots sépare deux colonnes (tabulation). */
export function columns(words: { text: string; bbox: { x0: number; x1: number; y0: number; y1: number } }[]): string {
  // photo tournée lue telle quelle : la ligne court de haut en bas, les vides se mesurent dans ce sens
  const span = (a: "x0" | "y0", b: "x1" | "y1") => Math.max(...words.map((w) => w.bbox[b])) - Math.min(...words.map((w) => w.bbox[a]));
  const upright = !words.length || span("x0", "x1") >= span("y0", "y1");
  const along = words.map(({ bbox: b }) => (upright ? { from: b.x0, to: b.x1, tall: b.y1 - b.y0 } : { from: b.y0, to: b.y1, tall: b.x1 - b.x0 }));
  const tall = Math.max(1, ...along.map((w) => w.tall));
  return words.map((w, i) => {
    const p = along[i - 1], c = along[i]!;
    return `${!p ? "" : Math.max(c.from - p.to, p.from - c.to) > tall * 1.1 ? "\t" : " "}${w.text}`;
  }).join("");
}
/** Une ligne d'un ou deux signes peu sûrs est une tache, pas du texte. */
const speck = (l: { text: string; confidence: number }) => l.confidence < 60 && l.text.replace(/[^\p{L}\p{N}]/gu, "").length <= 3;

/** Lit une photo ; `progress` va de 0 à 1 (téléchargement du moteur compris dans la première partie). */
export async function readPhoto(file: Blob, lang: DocLang, base: string, progress: (v: number) => void): Promise<PhotoText> {
  const photo = await prepare(file);
  const { createWorker, OEM, PSM } = await import("tesseract.js");
  const dir = `${window.location.origin}${base}/ocr`;
  const worker = await createWorker(MODELS[lang], OEM.LSTM_ONLY, {
    workerPath: `${dir}/worker.min.js`, corePath: dir, langPath: dir, workerBlobURL: false,
    logger: (m) => progress(m.status === "recognizing text" ? 0.3 + 0.7 * m.progress : 0.3 * Math.min(1, m.progress)),
  });
  try {
    const read = async (image: HTMLCanvasElement, block: boolean, grid: boolean) => {
      // résolution indiquée : le moteur n'a pas à l'estimer (ni à l'écrire dans la console) ; un tableau se lit ligne par ligne
      await worker.setParameters({ user_defined_dpi: "300", tessedit_pageseg_mode: block ? PSM.SINGLE_BLOCK : PSM.AUTO });
      const { data } = await worker.recognize(image, {}, { text: true, blocks: true });
      const lines = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)).filter((l) => !speck(l));
      // sans quadrillage visible, de grands vides sur au moins la moitié des lignes font aussi un tableau
      const cut = lines.map((l) => columns(l.words)), table = grid || cut.filter((l) => l.includes("\t")).length >= Math.max(2, lines.length / 2);
      return { text: lines.map((l, i) => (table ? cut[i]! : l.text.trim())).join("\n"), words: lines.flatMap((l) => l.words as PhotoWord[]) };
    };
    const attempt = async (turn: number) => {
      const { image, grid } = cleaned(photo, turn);
      const first = await read(image, grid, grid);
      if (!grid || sureShare(first.words) >= 0.7) return first;
      // le cadre trouvé n'était que le bord de la page : lecture ordinaire
      const plain = await read(image, false, true);
      return score(plain.words) > score(first.words) ? plain : first;
    };
    let best = await attempt(0);
    // presque rien de sûr : la photo est peut-être tournée d'un quart ou d'un demi-tour
    if (sureShare(best.words) < 0.5) for (const turn of [1, 3, 2]) {
      const next = await attempt(turn);
      if (score(next.words) > score(best.words)) best = next;
      if (sureShare(best.words) >= 0.7) break;
    }
    return { text: cleanText(best.text), doubts: doubtful(best.words) };
  } finally { await worker.terminate(); }
}

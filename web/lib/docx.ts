/** Document Word (.docx) écrit dans le navigateur, sans bibliothèque : une archive ZIP sans compression et le texte en WordprocessingML. */
export interface Lien { texte: string; url: string }
export type Portion = string | Lien | { gras: string };
export type BlocWord =
  | { genre: "titre" | "h1" | "h2" | "p" | "puce" | "citation" | "petit"; x: Portion[] | string }
  | { genre: "tableau"; entetes: string[]; lignes: string[][] };

const ECHAPPE: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
// les caractères de contrôle sont interdits en XML : un seul rendrait le fichier illisible
export const xml = (s: string): string => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/[&<>"]/g, (c) => ECHAPPE[c]!);

const run = (s: string, props: string, rtl: boolean) =>
  s.split("\n").map((l, i) => `<w:r><w:rPr>${props}${rtl ? "<w:rtl/>" : ""}</w:rPr>${i ? "<w:br/>" : ""}<w:t xml:space="preserve">${xml(l)}</w:t></w:r>`).join("");

function corps(blocs: BlocWord[], rtl: boolean): { doc: string; liens: string[] } {
  const liens: string[] = [], bidi = rtl ? "<w:bidi/>" : "";
  const portions = (x: Portion[] | string) => (typeof x === "string" ? [x] : x).map((p) => {
    if (typeof p === "string") return run(p, "", rtl);
    if ("gras" in p) return run(p.gras, "<w:b/><w:bCs/>", rtl);
    liens.push(p.url);
    return `<w:hyperlink r:id="lien${liens.length}">${run(p.texte, '<w:rStyle w:val="Lien"/>', rtl)}</w:hyperlink>`;
  }).join("");
  const cellule = (t: string, tete: boolean, k: number) => `<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/>${tete ? '<w:shd w:val="clear" w:color="auto" w:fill="E8EDF7"/>' : ""}</w:tcPr><w:p><w:pPr>${bidi}<w:spacing w:before="40" w:after="40"/>${k ? '<w:jc w:val="right"/>' : ""}</w:pPr>${run(t, tete ? "<w:b/><w:bCs/>" : "", rtl)}</w:p></w:tc>`;
  const doc = blocs.map((b) => {
    if (b.genre !== "tableau") return `<w:p><w:pPr><w:pStyle w:val="${b.genre}"/>${bidi}</w:pPr>${portions(b.x)}</w:p>`;
    const bords = ["top", "bottom", "insideH"].map((c) => `<w:${c} w:val="single" w:sz="4" w:space="0" w:color="B8C2D6"/>`).join("");
    const ligne = (xs: string[], tete: boolean) => `<w:tr><w:trPr><w:cantSplit/>${tete ? "<w:tblHeader/>" : ""}</w:trPr>${xs.map((t, k) => cellule(t, tete, k)).join("")}</w:tr>`;
    return `<w:tbl><w:tblPr>${rtl ? "<w:bidiVisual/>" : ""}<w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${bords}</w:tblBorders></w:tblPr><w:tblGrid>${b.entetes.map(() => "<w:gridCol/>").join("")}</w:tblGrid>${ligne(b.entetes, true)}${b.lignes.map((l) => ligne(l, false)).join("")}</w:tbl><w:p/>`;
  }).join("");
  return { doc, liens };
}

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const TETE = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const style = (id: string, nom: string, ppr: string, rpr: string) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${nom}"/><w:basedOn w:val="p"/><w:next w:val="p"/><w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
const taille = (n: number) => `<w:sz w:val="${n}"/><w:szCs w:val="${n}"/>`;
const STYLES = `${TETE}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/>${taille(22)}</w:rPr></w:rPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="p"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:style>
${style("titre", "Title", '<w:spacing w:after="80"/>', `<w:b/><w:bCs/><w:color w:val="0B1A3C"/>${taille(40)}`)}
${style("h1", "heading 1", '<w:keepNext/><w:spacing w:before="320" w:after="100"/><w:outlineLvl w:val="0"/>', `<w:b/><w:bCs/><w:color w:val="0033CC"/>${taille(28)}`)}
${style("h2", "heading 2", '<w:keepNext/><w:spacing w:before="200" w:after="60"/><w:outlineLvl w:val="1"/>', `<w:b/><w:bCs/>${taille(24)}`)}
${style("puce", "List Bullet", '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:spacing w:after="60"/>', "")}
${style("citation", "Quote", '<w:pBdr><w:left w:val="single" w:sz="18" w:space="10" w:color="E0A800"/></w:pBdr><w:ind w:left="240"/>', "")}
${style("petit", "Note", '<w:spacing w:after="60"/>', `<w:color w:val="4A5568"/>${taille(18)}`)}
<w:style w:type="character" w:styleId="Lien"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0033CC"/><w:u w:val="single"/></w:rPr></w:style></w:styles>`;
const PUCES = `${TETE}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="240"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`;
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", CT = "application/vnd.openxmlformats-officedocument.wordprocessingml";

export function fichiersWord(titre: string, blocs: BlocWord[], rtl = false): [string, string][] {
  const { doc, liens } = corps(blocs, rtl);
  return [
    ["[Content_Types].xml", `${TETE}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${CT}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${CT}.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="${CT}.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
    ["_rels/.rels", `${TETE}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${REL}/officeDocument" Target="word/document.xml"/><Relationship Id="r2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
    ["docProps/core.xml", `${TETE}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(titre)}</dc:title></cp:coreProperties>`],
    ["word/_rels/document.xml.rels", `${TETE}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="s1" Type="${REL}/styles" Target="styles.xml"/><Relationship Id="s2" Type="${REL}/numbering" Target="numbering.xml"/>${liens.map((u, i) => `<Relationship Id="lien${i + 1}" Type="${REL}/hyperlink" Target="${xml(u)}" TargetMode="External"/>`).join("")}</Relationships>`],
    ["word/document.xml", `${TETE}<w:document ${W}><w:body>${doc}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/>${rtl ? "<w:bidi/>" : ""}</w:sectPr></w:body></w:document>`],
    ["word/styles.xml", STYLES], ["word/numbering.xml", PUCES],
  ];
}

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export function crc32(o: Uint8Array): number { let c = 0xffffffff; for (const b of o) c = TABLE[(c ^ b) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

/** Archive ZIP sans compression. */
export function zip(fichiers: [string, string | Uint8Array][]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder(), parties: Uint8Array[] = [], index: Uint8Array[] = [];
  let ou = 0;
  const entete = (signature: number, champs: [number, 2 | 4][]) => {
    const o = new DataView(new ArrayBuffer(4 + champs.reduce((n, [, t]) => n + t, 0)));
    o.setUint32(0, signature, true);
    let p = 4;
    for (const [v, t] of champs) { if (t === 2) o.setUint16(p, v, true); else o.setUint32(p, v, true); p += t; }
    return new Uint8Array(o.buffer);
  };
  for (const [nom, texte] of fichiers) {
    const n = enc.encode(nom), d = typeof texte === "string" ? enc.encode(texte) : texte, commun: [number, 2 | 4][] = [[20, 2], [0x0800, 2], [0, 2], [0, 2], [0x21, 2], [crc32(d), 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]];
    parties.push(entete(0x04034b50, commun), n, d);
    index.push(entete(0x02014b50, [[20, 2], ...commun, [0, 2], [0, 2], [0, 2], [0, 4], [ou, 4]]), n);
    ou += 30 + n.length + d.length;
  }
  const taille = index.reduce((s, x) => s + x.length, 0);
  const tout = [...parties, ...index, entete(0x06054b50, [[0, 2], [0, 2], [fichiers.length, 2], [fichiers.length, 2], [taille, 4], [ou, 4], [0, 2]])];
  const sortie = new Uint8Array(tout.reduce((s, x) => s + x.length, 0));
  let p = 0;
  for (const x of tout) { sortie.set(x, p); p += x.length; }
  return sortie;
}

export function telechargerWord(nom: string, titre: string, blocs: BlocWord[], rtl = false): void {
  const url = URL.createObjectURL(new Blob([zip(fichiersWord(titre, blocs, rtl))], { type: `${CT}.document` }));
  const a = Object.assign(document.createElement("a"), { href: url, download: nom });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Rapport d'analyse en document Word (.docx), écrit dans le navigateur : sommaire cliquable, tableaux colorés, graphiques,
 *  en-tête et pied de page numérotés, aux couleurs de la compagnie. */
import { xml, zip } from "./docx";
import type { SiteLocale } from "./format";
import type { Bloc, Rapport, Ton } from "./rapport";
import { type Charte, svgCouverture } from "./rapport-charte";
import { hauteur, LARGEUR, pngGraphique, svgGraphique, TEINTES } from "./rapport-graphiques";

const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", CT = "application/vnd.openxmlformats-officedocument.wordprocessingml";
const NS = `xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${REL}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"`;
const TETE = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
export const FOND_TON: Record<Exclude<Ton, null>, string> = { bon: "DDF1E4", mauvais: "FBE1DF" };
/** Largeur utile d'une page A4 avec 1,8 cm de marge, en vingtièmes de point. */
const UTILE = 11906 - 2 * 1020;

export interface ImageWord { octets: Uint8Array; ratio: number; /** largeur en pixels : un petit logo n'est pas agrandi jusqu'au flou */ px: number }
export interface OptionsWord { locale: SiteLocale; charte: Charte; logo: ImageWord | null; nomSite: string; sommaire: string; propos: string }

/** Largeurs relatives des colonnes d'un tableau. */
export function colonnes(z: Extract<Bloc, { g: "tableau" }>): number[] {
  const n = z.tete.length;
  if (z.texte) return n === 2 ? [0.27, 0.73] : [0.18, 0.15, 0.67];
  const premiere = z.dense && /^\d{4}$/.test(z.tete[1]?.replace(/\D/g, "") ?? "") ? 0.3 : n > 8 ? 0.24 : n > 6 ? 0.28 : 0.34;
  const derniere = n > 8 && z.lignes.some((l) => !/\d/.test(l.c[n - 1]!) && l.c[n - 1]!.length > 4) ? 0.105 : (1 - premiere) / (n - 1); // « Défavorable » tient sur une ligne
  return [premiere, ...Array.from({ length: n - 2 }, () => (1 - premiere - derniere) / (n - 2)), derniere];
}

/** Word exige un ordre précis des propriétés de paragraphe. */
const ORDRE = ["keepNext", "pageBreakBefore", "framePr", "numPr", "pBdr", "shd", "tabs", "bidi", "spacing", "ind", "jc", "outlineLvl"];
const ordonner = (ppr: string) => [...ppr.matchAll(/<w:(\w+)(?:[^>]*\/>|[^>]*>.*?<\/w:\1>)/g)].map((m) => [ORDRE.indexOf(m[1]!), m[0]] as const).sort((a, b) => a[0] - b[0]).map((z) => z[1]).join("");

export async function fichiersRapport(r: Rapport, o: OptionsWord): Promise<[string, string | Uint8Array][]> {
  const rtl = o.locale === "ar", bidi = rtl ? "<w:bidi/>" : "", c = o.charte, h6 = (h: string) => h.slice(1).toUpperCase();
  const liens: string[] = [], images: Uint8Array[] = [];
  const run = (s: string, props = "") => `<w:r><w:rPr>${props}${rtl ? "<w:rtl/>" : ""}</w:rPr><w:t xml:space="preserve">${xml(s.replace(/(\d) (?=%)/g, "$1\u00a0"))}</w:t></w:r>`;
  const para = (style: string, contenu: string, ppr = "") => `<w:p><w:pPr><w:pStyle w:val="${style}"/>${ordonner(ppr)}</w:pPr>${contenu}</w:p>`;
  const gras = "<w:b/><w:bCs/>";

  const tableau = (z: Extract<Bloc, { g: "tableau" }>) => {
    const larg = colonnes(z).map((k) => Math.round(k * UTILE)), taille = z.texte ? 18 : z.tete.length > 8 ? 14 : 16;
    const sz = `<w:sz w:val="${taille}"/><w:szCs w:val="${taille}"/>`;
    const cel = (s: string, k: number, p: { fond?: string; tete?: boolean; suite?: boolean; props?: string }) =>
      `<w:tc><w:tcPr><w:tcW w:w="${larg[k]}" w:type="dxa"/>${p.tete ? `<w:tcBorders><w:bottom w:val="single" w:sz="18" w:space="0" w:color="${h6(c.accent)}"/></w:tcBorders>` : ""}${p.fond ? `<w:shd w:val="clear" w:color="auto" w:fill="${p.fond}"/>` : ""}<w:vAlign w:val="center"/></w:tcPr><w:p><w:pPr>${p.tete || p.suite ? "<w:keepNext/>" : ""}${bidi}<w:spacing w:before="${p.tete ? 70 : 40}" w:after="${p.tete ? 70 : 40}" w:line="240" w:lineRule="auto"/>${k && !z.texte ? '<w:jc w:val="right"/>' : ""}</w:pPr>${run(s, `${p.props ?? ""}${sz}`)}</w:p></w:tc>`;
    const lg = (cs: string, tete = false) => `<w:tr><w:trPr><w:cantSplit/>${tete ? "<w:tblHeader/>" : ""}</w:trPr>${cs}</w:tr>`;
    const bords = ["top", "bottom", "insideH"].map((c) => `<w:${c} w:val="single" w:sz="4" w:space="0" w:color="DFE5EF"/>`).join("");
    return `${z.titre ? para("legende", run(z.titre), `<w:keepNext/>${bidi}`) : ""}<w:tbl><w:tblPr>${rtl ? "<w:bidiVisual/>" : ""}<w:tblW w:w="${UTILE}" w:type="dxa"/><w:tblBorders>${bords}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="60" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${larg.map((l) => `<w:gridCol w:w="${l}"/>`).join("")}</w:tblGrid>${lg(z.tete.map((h, k) => cel(h, k, { fond: h6(c.fond), tete: true, props: `${gras}<w:color w:val="FFFFFF"/>` })).join(""), true)}${z.lignes.map((l, n) => lg(l.c.map((s, k) => {
      const ton = l.tons?.[k];
      return cel(s, k, { suite: z.lignes.length <= 14 && n < z.lignes.length - 1, fond: ton ? FOND_TON[ton] : l.fort ? h6(c.moyen) : n % 2 ? h6(c.doux) : undefined, props: l.fort || (z.texte && !k) ? gras : "" });
    }).join(""))).join("")}</w:tbl><w:p><w:pPr><w:spacing w:after="60"/></w:pPr></w:p>`;
  };

  /** Image posée à une place fixe de la page (en mm), derrière le texte. */
  const ancre = (rid: string, id: number, x: number, y: number, w: number, h: number, descr: string) => {
    const E = (v: number) => Math.round(v * 36000);
    return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${id}" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${E(x)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${E(y)}</wp:posOffset></wp:positionV><wp:extent cx="${E(w)}" cy="${E(h)}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${id}" name="${rid}" descr="${xml(descr)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="${rid}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${E(w)}" cy="${E(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>`;
  };
  /** Logo dans une boîte (mm), collé au bord de début de lecture ou de fin, centré en hauteur sur `yc`. */
  const logo = (id: number, bord: number, yc: number, wMax: number, hMax: number, fin: boolean) => {
    if (!o.logo) return "";
    const w = Math.min(wMax, hMax * o.logo.ratio, (o.logo.px / 85) * 25.4), h = w / o.logo.ratio;
    return ancre("logo", id, fin === rtl ? bord : 210 - bord - w, yc - h / 2, w, h, r.titre);
  };
  const tw = (mm: number) => Math.round(mm * 56.693);
  /** Texte de couverture à une place fixe (mm) : il reste modifiable dans Word. */
  const cadre = (x: number, y: number, w: number, h: number, ps: { style: string; x: string; ppr?: string; props?: string }[]) =>
    ps.map((q) => para(q.style, run(q.x, q.props ?? ""), `<w:framePr w:w="${tw(w)}" w:h="${tw(h)}" w:hRule="exact" w:wrap="around" w:vAnchor="page" w:hAnchor="page" w:x="${tw(rtl ? 210 - x - w : x)}" w:y="${tw(y)}"/>${q.ppr ?? ""}${bidi}`)).join("");

  const image = async (z: Extract<Bloc, { g: "graphique" }>) => {
    const png = await pngGraphique(svgGraphique(z.graph, z.titre, { ...TEINTES, marque: c.fond }, rtl));
    if (!png) return "";
    images.push(png.octets);
    const n = images.length, cx = Math.round((UTILE / 20 / 72) * 914400), cy = Math.round((cx * hauteur(z.graph)) / LARGEUR);
    return para("legende", run(z.titre), `<w:keepNext/>${bidi}`) + `<w:p><w:pPr><w:spacing w:after="160"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="g${n}" descr="${xml(z.titre)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="g${n}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="img${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
  };

  const corps: string[] = [];
  let signet = 0;
  for (const [k, z] of r.blocs.entries()) {
    const suivi = ["tableau", "graphique"].includes(r.blocs[k + 1]?.g ?? "") ? `<w:keepNext/>${bidi}` : bidi;
    if (z.g === "tableau") corps.push(tableau(z));
    else if (z.g === "graphique") corps.push(await image(z));
    else if (z.g === "lien") { liens.push(z.url); corps.push(para("petit", `<w:hyperlink r:id="lien${liens.length}">${run(z.x, '<w:rStyle w:val="Lien"/>')}</w:hyperlink>`, bidi)); }
    else if (z.g === "h1") { signet++; corps.push(para("h1", `<w:bookmarkStart w:id="${signet}" w:name="c_${z.id ?? signet}"/>${run(`\u00a0${signet}\u00a0`, `<w:color w:val="FFFFFF"/><w:shd w:val="clear" w:color="auto" w:fill="${h6(c.fond)}"/>`)}${run(`\u00a0\u00a0${z.x}`)}<w:bookmarkEnd w:id="${signet}"/>`, bidi)); }
    else if (z.g === "puce") corps.push(para("puce", run(z.ton === "bon" ? "▲\u00a0" : z.ton === "mauvais" ? "▼\u00a0" : "", z.ton ? `<w:color w:val="${z.ton === "bon" ? "1F8A4C" : "C43D36"}"/>` : "") + run(z.x), `${z.ton ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="0"/></w:numPr><w:ind w:left="360" w:hanging="240"/>' : ""}${bidi}`));
    else corps.push(para(z.g === "note" ? "petit" : z.g, run(z.x), suivi));
  }
  const chapitres = r.blocs.filter((z): z is Extract<Bloc, { g: "h1" | "h2" }> => z.g === "h1");
  const fond = await pngGraphique(svgCouverture(r.couverture, c, rtl));
  const ch = r.couverture.chiffres, pas = 174 / Math.max(1, ch.length), blanc = '<w:color w:val="FFFFFF"/>', T = r.titre.length > 30 ? 50 : r.titre.length > 18 ? 66 : 88;
  const sz = (n: number) => `<w:sz w:val="${n}"/><w:szCs w:val="${n}"/>`, colle = '<w:spacing w:before="0" w:after="40" w:line="240" w:lineRule="auto"/>';
  const couverture = [
    `<w:p>${fond ? ancre("couverture", 9001, 0, 0, 210, 297, r.couverture.legende) : ""}${logo(9002, 18, 29, 78, 27, false)}</w:p>`,
    cadre(132, 25, 60, 10, [{ style: "surtitre", x: o.nomSite, ppr: `${colle}<w:jc w:val="right"/>` }]),
    cadre(18, 71, 174, 46, [{ style: "titre", x: r.titre, props: sz(T) }, { style: "soustitre", x: r.sousTitre }, { style: "soustitre", x: r.mention }]),
    ...ch.map((z, k) => cadre(18 + k * pas, 250.5, pas - 5, 20, [
      { style: "couv", x: z.nom, ppr: colle },
      { style: "couv", x: z.valeur, ppr: colle, props: `${gras}${sz(36)}` }])),
    cadre(18, 276, 174, 12, [{ style: "couv", x: r.couverture.statut, ppr: colle, props: `${blanc}${sz(15)}` }]),
    "<w:p/>",
    para("h1", run(o.sommaire), `<w:pageBreakBefore/><w:outlineLvl w:val="9"/>${bidi}`),
    ...chapitres.map((z, k) => para("sommaire", `${run(`${k + 1}`, `${gras}<w:color w:val="${h6(c.fond)}"/>`)}<w:r><w:tab/></w:r><w:hyperlink w:anchor="c_${z.id}">${run(z.x)}</w:hyperlink>`, bidi)),
    `<w:p><w:pPr><w:spacing w:after="200"/></w:pPr></w:p>`,
    ...[`\u0001${o.propos}`, r.avertissement, r.couverture.statut, r.couverture.legende].map((s) => para("encadre", run(s.replace("\u0001", ""), s[0] === "\u0001" ? `${gras}<w:color w:val="0B1630"/>${sz(24)}` : ""), bidi)),
  ].join("");

  const champ = (c: string) => `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${c} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;
  const sect = `<w:sectPr><w:headerReference w:type="default" r:id="tete"/><w:footerReference w:type="default" r:id="pied"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1474" w:right="1020" w:bottom="1134" w:left="1020" w:header="510" w:footer="510" w:gutter="0"/><w:titlePg/>${bidi}</w:sectPr>`;
  const t = (n: number) => `<w:sz w:val="${n}"/><w:szCs w:val="${n}"/>`;
  const st = (id: string, nom: string, ppr: string, rpr: string) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${nom}"/><w:basedOn w:val="p"/><w:next w:val="p"/><w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const styles = `${TETE}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/>${t(21)}<w:lang w:val="${o.locale === "en" ? "en-GB" : "fr-FR"}" w:bidi="ar-TN"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="p"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:style>${[
    st("surtitre", "Surtitre", "", `<w:color w:val="4A5878"/>${t(20)}`), st("couv", "Couverture", "", `<w:color w:val="FFFFFF"/>${t(18)}`), st("titre", "Title", '<w:spacing w:after="60" w:line="240" w:lineRule="auto"/>', `${gras}<w:color w:val="FFFFFF"/>${t(64)}`),
    st("soustitre", "Subtitle", '<w:spacing w:after="40" w:line="240" w:lineRule="auto"/>', `<w:color w:val="FFFFFF"/>${t(28)}`),
    st("encadre", "Encadre", `<w:shd w:val="clear" w:color="auto" w:fill="${h6(c.doux)}"/><w:spacing w:before="0" w:after="0" w:line="300" w:lineRule="auto"/><w:ind w:left="120" w:right="120"/>`, `<w:color w:val="4A5878"/>${t(18)}`),
    st("h1", "heading 1", `<w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="12" w:space="5" w:color="${h6(c.accent)}"/></w:pBdr><w:spacing w:before="480" w:after="180"/><w:outlineLvl w:val="0"/>`, `${gras}<w:color w:val="${h6(c.fond)}"/>${t(36)}`),
    st("h2", "heading 2", '<w:keepNext/><w:spacing w:before="220" w:after="80"/><w:outlineLvl w:val="1"/>', `${gras}<w:color w:val="0B1630"/>${t(24)}`),
    st("legende", "caption", '<w:spacing w:before="160" w:after="60"/>', `${gras}<w:color w:val="4A5878"/>${t(18)}`),
    st("puce", "List Bullet", '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:spacing w:after="70"/>', ""), st("sommaire", "toc 1", '<w:pBdr><w:bottom w:val="single" w:sz="4" w:space="4" w:color="D7DEEA"/><w:between w:val="single" w:sz="4" w:space="4" w:color="D7DEEA"/></w:pBdr><w:tabs><w:tab w:val="left" w:pos="560"/></w:tabs><w:spacing w:before="0" w:after="0" w:line="300" w:lineRule="auto"/>', t(23)),
    st("petit", "Note", '<w:spacing w:after="60"/>', `<w:color w:val="4A5878"/>${t(18)}`)].join("")}<w:style w:type="character" w:styleId="Lien"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="${h6(c.fond)}"/><w:u w:val="single"/></w:rPr></w:style></w:styles>`;
  const ov = (p: string, type: string) => `<Override PartName="/word/${p}.xml" ContentType="${CT}.${type}+xml"/>`;
  const rel = (id: string, type: string, cible: string, ext = "") => `<Relationship Id="${id}" Type="${REL}/${type}" Target="${cible}"${ext}/>`;
  const PKG = "http://schemas.openxmlformats.org/package/2006";
  return [
    ["[Content_Types].xml", `${TETE}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${ov("document", "document.main")}${ov("styles", "styles")}${ov("numbering", "numbering")}${ov("header1", "header")}${ov("footer1", "footer")}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
    ["_rels/.rels", `${TETE}<Relationships xmlns="${PKG}/relationships">${rel("r1", "officeDocument", "word/document.xml")}<Relationship Id="r2" Type="${PKG}/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
    ["docProps/core.xml", `${TETE}<cp:coreProperties xmlns:cp="${PKG}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(`${r.titre} · ${r.sousTitre}`)}</dc:title><dc:creator>${xml(o.nomSite)}</dc:creator></cp:coreProperties>`],
    ["word/_rels/document.xml.rels", `${TETE}<Relationships xmlns="${PKG}/relationships">${rel("s1", "styles", "styles.xml")}${rel("s2", "numbering", "numbering.xml")}${rel("tete", "header", "header1.xml")}${rel("pied", "footer", "footer1.xml")}${liens.map((u, i) => rel(`lien${i + 1}`, "hyperlink", xml(u), ' TargetMode="External"')).join("")}${fond ? rel("couverture", "image", "media/couverture.png") : ""}${o.logo ? rel("logo", "image", "media/logo.png") : ""}${images.map((_, i) => rel(`img${i + 1}`, "image", `media/g${i + 1}.png`)).join("")}</Relationships>`],
    ["word/document.xml", `${TETE}<w:document ${NS}><w:body>${couverture}<w:p><w:r><w:br w:type="page"/></w:r></w:p>${corps.join("")}${sect}</w:body></w:document>`],
    ["word/header1.xml", `${TETE}<w:hdr ${NS}>${para("petit", logo(9003, 18, 9.5, 42, 7, true) + run(`${r.titre} · ${r.sousTitre}`), `<w:pBdr><w:bottom w:val="single" w:sz="10" w:space="7" w:color="${h6(c.fond)}"/></w:pBdr>${bidi}`)}</w:hdr>`],
    ["word/footer1.xml", `${TETE}<w:ftr ${NS}>${para("petit", `${run(`${o.nomSite} · `)}${champ("PAGE")}${run(" / ")}${champ("NUMPAGES")}`, bidi)}</w:ftr>`],
    ["word/_rels/header1.xml.rels", `${TETE}<Relationships xmlns="${PKG}/relationships">${o.logo ? rel("logo", "image", "media/logo.png") : ""}</Relationships>`],
    ["word/styles.xml", styles],
    ["word/numbering.xml", `${TETE}<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="240"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`],
    ...(fond ? [["word/media/couverture.png", fond.octets] as [string, Uint8Array]] : []), ...(o.logo ? [["word/media/logo.png", o.logo.octets] as [string, Uint8Array]] : []),
    ...images.map((d, i): [string, Uint8Array] => [`word/media/g${i + 1}.png`, d]),
  ];
}

export async function construireWord(r: Rapport, o: OptionsWord): Promise<Blob> {
  return new Blob([zip(await fichiersRapport(r, o))], { type: `${CT}.document` });
}

/** Rapport d'analyse en document Word (.docx), écrit dans le navigateur : sommaire cliquable, tableaux colorés, graphiques,
 *  en-tête et pied de page numérotés, aux couleurs de la compagnie. */
import { xml, zip } from "./docx";
import type { SiteLocale } from "./format";
import type { Bloc, Rapport, Ton } from "./rapport";
import { hauteur, LARGEUR, pngGraphique, svgGraphique, TEINTES } from "./rapport-graphiques";

const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", CT = "application/vnd.openxmlformats-officedocument.wordprocessingml";
const NS = `xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${REL}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"`;
const TETE = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
export const FOND_TON: Record<Exclude<Ton, null>, string> = { bon: "DDF1E4", mauvais: "FBE1DF" };
/** Largeur utile d'une page A4 avec 1,8 cm de marge, en vingtièmes de point. */
const UTILE = 11906 - 2 * 1020;

export interface OptionsWord { locale: SiteLocale; couleur: string; nomSite: string; sommaire: string }

/** Largeurs relatives des colonnes d'un tableau. */
export function colonnes(z: Extract<Bloc, { g: "tableau" }>): number[] {
  const n = z.tete.length;
  if (z.texte) return n === 2 ? [0.27, 0.73] : [0.18, 0.15, 0.67];
  const premiere = z.dense && /^\d{4}$/.test(z.tete[1]?.replace(/\D/g, "") ?? "") ? 0.3 : n > 8 ? 0.24 : n > 6 ? 0.28 : 0.34;
  const derniere = n > 8 && z.lignes.some((l) => !/\d/.test(l.c[n - 1]!) && l.c[n - 1]!.length > 4) ? 0.105 : (1 - premiere) / (n - 1); // « Défavorable » tient sur une ligne
  return [premiere, ...Array.from({ length: n - 2 }, () => (1 - premiere - derniere) / (n - 2)), derniere];
}

export async function fichiersRapport(r: Rapport, o: OptionsWord): Promise<[string, string | Uint8Array][]> {
  const rtl = o.locale === "ar", bidi = rtl ? "<w:bidi/>" : "", couleur = o.couleur.replace("#", "").toUpperCase();
  const liens: string[] = [], images: Uint8Array[] = [];
  const run = (s: string, props = "") => `<w:r><w:rPr>${props}${rtl ? "<w:rtl/>" : ""}</w:rPr><w:t xml:space="preserve">${xml(s.replace(/(\d) (?=%)/g, "$1\u00a0"))}</w:t></w:r>`;
  const para = (style: string, contenu: string, ppr = "") => `<w:p><w:pPr><w:pStyle w:val="${style}"/>${ppr}</w:pPr>${contenu}</w:p>`;
  const gras = "<w:b/><w:bCs/>";

  const tableau = (z: Extract<Bloc, { g: "tableau" }>) => {
    const larg = colonnes(z).map((k) => Math.round(k * UTILE)), taille = z.texte ? 18 : z.tete.length > 8 ? 14 : 16;
    const sz = `<w:sz w:val="${taille}"/><w:szCs w:val="${taille}"/>`;
    const cel = (s: string, k: number, p: { fond?: string; props?: string }) =>
      `<w:tc><w:tcPr><w:tcW w:w="${larg[k]}" w:type="dxa"/>${p.fond ? `<w:shd w:val="clear" w:color="auto" w:fill="${p.fond}"/>` : ""}<w:vAlign w:val="center"/></w:tcPr><w:p><w:pPr>${bidi}<w:spacing w:before="30" w:after="30" w:line="240" w:lineRule="auto"/>${k && !z.texte ? '<w:jc w:val="right"/>' : ""}</w:pPr>${run(s, `${p.props ?? ""}${sz}`)}</w:p></w:tc>`;
    const lg = (cs: string, tete = false) => `<w:tr><w:trPr><w:cantSplit/>${tete ? "<w:tblHeader/>" : ""}</w:trPr>${cs}</w:tr>`;
    const bords = ["top", "bottom", "insideH"].map((c) => `<w:${c} w:val="single" w:sz="4" w:space="0" w:color="C9D2E2"/>`).join("");
    return `${z.titre ? para("legende", run(z.titre), `<w:keepNext/>${bidi}`) : ""}<w:tbl><w:tblPr>${rtl ? "<w:bidiVisual/>" : ""}<w:tblW w:w="${UTILE}" w:type="dxa"/><w:tblBorders>${bords}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="60" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${larg.map((l) => `<w:gridCol w:w="${l}"/>`).join("")}</w:tblGrid>${lg(z.tete.map((h, k) => cel(h, k, { fond: "0B1630", props: `${gras}<w:color w:val="FFFFFF"/>` })).join(""), true)}${z.lignes.map((l, n) => lg(l.c.map((s, k) => {
      const ton = l.tons?.[k];
      return cel(s, k, { fond: ton ? FOND_TON[ton] : l.fort ? "E6ECF8" : n % 2 ? "F6F8FC" : undefined, props: l.fort || (z.texte && !k) ? gras : "" });
    }).join(""))).join("")}</w:tbl><w:p><w:pPr><w:spacing w:after="60"/></w:pPr></w:p>`;
  };

  const image = async (z: Extract<Bloc, { g: "graphique" }>) => {
    const png = await pngGraphique(svgGraphique(z.graph, z.titre, { ...TEINTES, marque: o.couleur }, rtl));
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
    else if (z.g === "h1") { signet++; corps.push(para("h1", `<w:bookmarkStart w:id="${signet}" w:name="c_${z.id ?? signet}"/>${run(z.x)}<w:bookmarkEnd w:id="${signet}"/>`, bidi)); }
    else if (z.g === "puce") corps.push(para("puce", run(z.ton === "bon" ? "▲\u00a0" : z.ton === "mauvais" ? "▼\u00a0" : "", z.ton ? `<w:color w:val="${z.ton === "bon" ? "1F8A4C" : "C43D36"}"/>` : "") + run(z.x), `${z.ton ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="0"/></w:numPr><w:ind w:left="360" w:hanging="240"/>' : ""}${bidi}`));
    else corps.push(para(z.g === "note" ? "petit" : z.g, run(z.x), suivi));
  }
  const chapitres = r.blocs.filter((z): z is Extract<Bloc, { g: "h1" | "h2" }> => z.g === "h1");
  const couverture = [
    `<w:p><w:pPr><w:spacing w:before="2600"/></w:pPr></w:p>`,
    para("surtitre", run(o.nomSite), bidi), para("titre", run(r.titre), bidi), para("soustitre", run(r.sousTitre), bidi), para("soustitre", run(r.mention), bidi),
    para("encadre", run(r.avertissement), bidi),
    para("h2", run(o.sommaire), `<w:pageBreakBefore/>${bidi}`),
    ...chapitres.map((z) => para("sommaire", `<w:hyperlink w:anchor="c_${z.id}">${run(z.x, '<w:rStyle w:val="Lien"/>')}</w:hyperlink>`, bidi)),
  ].join("");

  const champ = (c: string) => `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${c} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;
  const sect = `<w:sectPr><w:headerReference w:type="default" r:id="tete"/><w:footerReference w:type="default" r:id="pied"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1247" w:right="1020" w:bottom="1134" w:left="1020" w:header="567" w:footer="510" w:gutter="0"/><w:titlePg/>${bidi}</w:sectPr>`;
  const t = (n: number) => `<w:sz w:val="${n}"/><w:szCs w:val="${n}"/>`;
  const st = (id: string, nom: string, ppr: string, rpr: string) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${nom}"/><w:basedOn w:val="p"/><w:next w:val="p"/><w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const styles = `${TETE}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/>${t(21)}<w:lang w:val="${o.locale === "en" ? "en-GB" : "fr-FR"}" w:bidi="ar-TN"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="p"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:style>${[
    st("surtitre", "Surtitre", "", `<w:color w:val="4A5878"/>${t(24)}`), st("titre", "Title", '<w:spacing w:after="60" w:line="240" w:lineRule="auto"/>', `${gras}<w:color w:val="${couleur}"/>${t(64)}`),
    st("soustitre", "Subtitle", '<w:spacing w:after="60"/>', `<w:color w:val="0B1630"/>${t(28)}`),
    st("encadre", "Encadre", `<w:pBdr><w:top w:val="single" w:sz="18" w:space="8" w:color="${couleur}"/></w:pBdr><w:spacing w:before="900"/>`, `<w:color w:val="4A5878"/>${t(19)}`),
    st("h1", "heading 1", '<w:keepNext/><w:spacing w:before="400" w:after="120"/><w:outlineLvl w:val="0"/>', `${gras}<w:color w:val="${couleur}"/>${t(32)}`),
    st("h2", "heading 2", '<w:keepNext/><w:spacing w:before="220" w:after="80"/><w:outlineLvl w:val="1"/>', `${gras}<w:color w:val="0B1630"/>${t(24)}`),
    st("legende", "caption", '<w:spacing w:before="160" w:after="60"/>', `${gras}<w:color w:val="4A5878"/>${t(18)}`),
    st("puce", "List Bullet", '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:spacing w:after="70"/>', ""), st("sommaire", "toc 1", '<w:spacing w:after="60"/>', t(22)),
    st("petit", "Note", '<w:spacing w:after="60"/>', `<w:color w:val="4A5878"/>${t(18)}`)].join("")}<w:style w:type="character" w:styleId="Lien"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0033CC"/><w:u w:val="single"/></w:rPr></w:style></w:styles>`;
  const ov = (p: string, type: string) => `<Override PartName="/word/${p}.xml" ContentType="${CT}.${type}+xml"/>`;
  const rel = (id: string, type: string, cible: string, ext = "") => `<Relationship Id="${id}" Type="${REL}/${type}" Target="${cible}"${ext}/>`;
  const PKG = "http://schemas.openxmlformats.org/package/2006";
  return [
    ["[Content_Types].xml", `${TETE}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${ov("document", "document.main")}${ov("styles", "styles")}${ov("numbering", "numbering")}${ov("header1", "header")}${ov("footer1", "footer")}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
    ["_rels/.rels", `${TETE}<Relationships xmlns="${PKG}/relationships">${rel("r1", "officeDocument", "word/document.xml")}<Relationship Id="r2" Type="${PKG}/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
    ["docProps/core.xml", `${TETE}<cp:coreProperties xmlns:cp="${PKG}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(`${r.titre} · ${r.sousTitre}`)}</dc:title><dc:creator>${xml(o.nomSite)}</dc:creator></cp:coreProperties>`],
    ["word/_rels/document.xml.rels", `${TETE}<Relationships xmlns="${PKG}/relationships">${rel("s1", "styles", "styles.xml")}${rel("s2", "numbering", "numbering.xml")}${rel("tete", "header", "header1.xml")}${rel("pied", "footer", "footer1.xml")}${liens.map((u, i) => rel(`lien${i + 1}`, "hyperlink", xml(u), ' TargetMode="External"')).join("")}${images.map((_, i) => rel(`img${i + 1}`, "image", `media/g${i + 1}.png`)).join("")}</Relationships>`],
    ["word/document.xml", `${TETE}<w:document ${NS}><w:body>${couverture}<w:p><w:r><w:br w:type="page"/></w:r></w:p>${corps.join("")}${sect}</w:body></w:document>`],
    ["word/header1.xml", `${TETE}<w:hdr ${NS}>${para("petit", run(`${r.titre} · ${r.sousTitre}`), `<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="${couleur}"/></w:pBdr>${bidi}`)}</w:hdr>`],
    ["word/footer1.xml", `${TETE}<w:ftr ${NS}>${para("petit", `${run(`${o.nomSite} · `)}${champ("PAGE")}${run(" / ")}${champ("NUMPAGES")}`, bidi)}</w:ftr>`],
    ["word/styles.xml", styles],
    ["word/numbering.xml", `${TETE}<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="240"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`],
    ...images.map((d, i): [string, Uint8Array] => [`word/media/g${i + 1}.png`, d]),
  ];
}

export async function construireWord(r: Rapport, o: OptionsWord): Promise<Blob> {
  return new Blob([zip(await fichiersRapport(r, o))], { type: `${CT}.document` });
}

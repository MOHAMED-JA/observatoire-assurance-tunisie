// Textes de la page « Graphe de connaissances », en français et en arabe.
import type { SiteLocale } from "./format";
import type { KgKind, KgRel } from "./knowledge-graph";

const fr = {
  title: "Graphe de connaissances",
  intro: "Les {c} compagnies, leurs groupes, les documents qu'elles publient et les textes réglementaires, reliés entre eux : {n} nœuds et {e} liens. Cliquez sur un nœud pour voir ses liens ; faites glisser pour déplacer le graphe, molette ou boutons pour zoomer.",
  kinds: {
    cga: "Autorité de contrôle", company: "Compagnies", group: "Groupes", type: "Catégories", docs: "Documents publiés", theme: "Thèmes réglementaires", text: "Textes réglementaires",
  } satisfies Record<KgKind, string>,
  rels: {
    controle: "contrôle", membre: "membre du groupe", categorie: "catégorie", depose: "documents publiés", theme: "thème", cite: "renvoie à", cotee: "cotée",
  } satisfies Record<KgRel, string>,
  citedBy: "cité par",
  filters: "Afficher",
  search: "Chercher un nœud",
  searchPh: "Ex. STAR, Code des assurances…",
  noMatch: "Aucun nœud ne correspond.",
  zoomIn: "Zoomer", zoomOut: "Dézoomer", reset: "Recentrer",
  chart: "Graphe de {n} nœuds et {e} liens. La liste ci-dessous donne les mêmes liens en texte.",
  pick: "Choisissez un nœud dans le graphe ou dans la recherche.",
  links: "{n} liens",
  open: "Ouvrir la page",
  docsN: "{n} documents",
  list: "Voir tous les nœuds et leurs liens en liste",
  legend: "Taille d'une compagnie : sa part du marché ({y}). Lien « renvoie à » : un texte de la rubrique Réglementation cite un autre texte présent dans la rubrique.",
  note: "Liens lus dans les fichiers publiés : membres des groupes (benchmark), catégorie et cotation (liste de la CGA et du CMF), documents déposés au CMF et rapports annuels (veille), thèmes et textes modificatifs cités (rubrique Réglementation). Seuls les textes cités qui figurent dans la rubrique sont reliés ; un texte cité absent de la rubrique n'est pas dessiné.",
  close: "Fermer",
};
type Dict = typeof fr;
const ar: Dict = {
  title: "شبكة المعارف",
  intro: "شركات التأمين الـ{c} ومجموعاتها والوثائق التي تنشرها والنصوص الترتيبية، مترابطة فيما بينها: {n} عقدة و{e} رابطًا. انقر على عقدة لرؤية روابطها؛ اسحب لتحريك الشبكة، واستعمل العجلة أو الأزرار للتكبير.",
  kinds: {
    cga: "سلطة الرقابة", company: "الشركات", group: "المجموعات", type: "الأصناف", docs: "الوثائق المنشورة", theme: "المحاور الترتيبية", text: "النصوص الترتيبية",
  },
  rels: {
    controle: "رقابة", membre: "عضو في المجموعة", categorie: "صنف", depose: "وثائق منشورة", theme: "محور", cite: "يحيل إلى", cotee: "مدرجة",
  },
  citedBy: "يحيل إليه",
  filters: "إظهار",
  search: "البحث عن عقدة",
  searchPh: "مثال: STAR، مجلة التأمين…",
  noMatch: "لا توجد عقدة مطابقة.",
  zoomIn: "تكبير", zoomOut: "تصغير", reset: "إعادة التوسيط",
  chart: "شبكة من {n} عقدة و{e} رابطًا. تعرض القائمة أدناه الروابط نفسها نصًّا.",
  pick: "اختر عقدة في الشبكة أو عبر البحث.",
  links: "{n} روابط",
  open: "فتح الصفحة",
  docsN: "{n} وثيقة",
  list: "عرض كل العقد وروابطها في قائمة",
  legend: "حجم الشركة: حصّتها من السوق ({y}). رابط « يحيل إلى »: نص من ركن التشريعات يستشهد بنص آخر موجود في الركن.",
  note: "روابط مقروءة من الملفات المنشورة: أعضاء المجموعات (المقارنة المرجعية)، الصنف والإدراج (قائمة الهيئة العامة للتأمين وهيئة السوق المالية)، الوثائق المودعة لدى هيئة السوق المالية والتقارير السنوية (الرصد)، المحاور والنصوص المنقِّحة المذكورة (ركن التشريعات). لا تُربط إلا النصوص المذكورة الموجودة في الركن؛ ولا يُرسم نص مذكور غائب عنه.",
  close: "إغلاق",
};

const en: Dict = {
  title: "Knowledge graph",
  intro: "The {c} companies, their groups, the documents they publish and the regulatory texts, linked together: {n} nodes and {e} links. Click a node to see its links; drag to move the graph, wheel or buttons to zoom. The texts keep their official title, in French or Arabic.",
  kinds: {
    cga: "Supervisor", company: "Companies", group: "Groups", type: "Categories", docs: "Published documents", theme: "Regulatory topics", text: "Regulatory texts",
  },
  rels: {
    controle: "supervision", membre: "member of the group", categorie: "category", depose: "published documents", theme: "topic", cite: "refers to", cotee: "listed",
  },
  citedBy: "cited by",
  filters: "Show",
  search: "Find a node",
  searchPh: "e.g. STAR, Code des assurances…",
  noMatch: "No node matches.",
  zoomIn: "Zoom in", zoomOut: "Zoom out", reset: "Recentre",
  chart: "Graph of {n} nodes and {e} links. The list below gives the same links as text.",
  pick: "Choose a node in the graph or in the search.",
  links: "{n} links",
  open: "Open the page",
  docsN: "{n} documents",
  list: "See all the nodes and their links as a list",
  legend: "Size of a company: its market share ({y}). “Refers to” link: a text of the Regulation section cites another text in that section.",
  note: "Links read in the published files: members of the groups (benchmark), category and listing (list of the CGA and the CMF), documents filed with the CMF and annual reports (news), topics and amending texts cited (Regulation section). Only cited texts that are in the section are linked; a cited text missing from the section is not drawn.",
  close: "Close",
};

export const getGrapheDict = (l: SiteLocale): Dict => (l === "en" ? en : l === "ar" ? ar : fr);

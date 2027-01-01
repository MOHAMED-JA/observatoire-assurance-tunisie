// Données ouvertes : catalogue des fichiers JSON publiés tels quels sous /donnees/<fichier>, et description
// OpenAPI 3.1 de ces fichiers. Pas de serveur ni de clé : ce sont des fichiers statiques, mis à jour à chaque
// collecte (deux fois par jour).

export interface OpenFile {
  fichier: string;
  fr: string;
  ar: string;
  en: string;
  /** Principales clés de premier niveau, pour orienter la lecture. */
  cles: string[];
  sources: string[];
}

export const OPEN_FILES: OpenFile[] = [
  { fichier: "meta.json", fr: "Date et version de la dernière exportation des données.", ar: "تاريخ آخر تصدير للمعطيات وإصداره.",
    en: "Date and version of the latest data export.",
    cles: ["genere_le", "derniere_collecte_reussie"], sources: [] },
  { fichier: "sources.json", fr: "État de chaque source (dernier succès, dernière donnée publiée) et ses 20 dernières exécutions.",
    ar: "حالة كل مصدر (آخر نجاح، آخر معطى منشور) وآخر 20 عملية جمع.", en: "Status of each source (last success, latest data published) and its last 20 runs.",
    cles: ["id", "statut", "couleur", "historique"], sources: [] },
  { fichier: "market.json", fr: "Marché : séries du CGA (primes, indemnisations, branches), parts de marché et HHI, et séries longues de la FTUSA (pénétration, prime par habitant, primes par société depuis 2003), PIB nominal de l'INS et pénétration recalculée (primes FTUSA / PIB INS).",
    ar: "السوق: سلاسل الهيئة العامة للتأمين، الحصص ومؤشر التركيز، والسلاسل الطويلة للجامعة التونسية لشركات التأمين.",
    en: "Market: CGA series (premiums, claims paid, lines of business), market shares and HHI, and long FTUSA series (penetration, premium per inhabitant, premiums by company since 2003), INS nominal GDP and recalculated penetration (FTUSA premiums / INS GDP).",
    cles: ["series", "concentration", "secteur"], sources: ["cga_stats", "ftusa_secteur"] },
  { fichier: "maroc.json", fr: "Marché marocain d'après l'ACAPS (pénétration, densité, primes par branche, Takaful, micro-assurance, concentration) pour la comparaison Tunisie-Maroc-Algérie ; montants en dirhams. Bloc « algerie » : chiffre d'affaires du marché algérien d'après les notes de conjoncture du CNA (dommages, personnes, Takaful, acceptations), production des dommages par branche et sinistres réglés, en dinars algériens, avec le PIB nominal de l’ONS (à défaut, du FMI) et le taux de pénétration calculé. Bloc « algerie_societes » : production et parts de marché des sociétés algériennes d'après « L'assurance algérienne en chiffres » du CNA, sections contrôlées et sections écartées avec leur motif.",
    ar: "السوق المغربية وفق هيئة مراقبة التأمينات (الاختراق، الكثافة، الأقساط حسب الفرع، التكافل، التأمين الأصغر، التركّز) للمقارنة بين تونس والمغرب والجزائر؛ المبالغ بالدرهم. قسم «algerie»: رقم أعمال السوق الجزائرية وفق مذكرات الظرف للمجلس الوطني للتأمينات، وإنتاج الأضرار حسب الفرع والحوادث المسوّاة، بالدينار الجزائري، مع الناتج الاسمي للديوان الوطني للإحصائيات ونسبة الاختراق المحسوبة. قسم «algerie_societes»: إنتاج الشركات الجزائرية وحصصها السوقية وفق «التأمين الجزائري بالأرقام» للمجلس الوطني للتأمينات، مع الأقسام المراقبة والأقسام المستبعدة وسببها.",
    en: "Moroccan market according to ACAPS (penetration, density, premiums by line of business, Takaful, microinsurance, concentration) for the Tunisia-Morocco-Algeria comparison; amounts in dirhams. “algerie” block: turnover of the Algerian market from the CNA economic notes (property and casualty, personal insurance, Takaful, acceptances), property and casualty production by line of business and claims paid, in Algerian dinars, with the ONS nominal GDP (IMF where the ONS has none) and the calculated penetration rate. “algerie_societes” block: production and market shares of Algerian companies from the CNA publication “L'assurance algérienne en chiffres”, with the sections checked and the sections left out, and why.",
    cles: ["series", "branches", "takaful_kdh", "concentration", "documents", "algerie"], sources: ["acaps_maroc"] },
  { fichier: "companies.json", fr: "Référentiel des sociétés : nom, anciennes dénominations, type, cotation, site officiel, logo.",
    ar: "مرجع الشركات: الاسم، التسميات السابقة، النوع، الإدراج في البورصة، الموقع الرسمي.", en: "Company directory: name, former names, type, listing, official website, logo.",
    cles: ["id", "nom", "cle", "alias", "type", "cotee"], sources: ["cga_societes", "cmf_ape"] },
  { fichier: "activity.json", fr: "Indicateurs d'activité trimestriels publiés au CMF, par société (format compact : [période, valeur, document, page]).",
    ar: "مؤشرات النشاط الثلاثية المنشورة لدى هيئة السوق المالية، حسب الشركة.", en: "Quarterly activity indicators published by the CMF, by company (compact format: [period, value, document, page]).",
    cles: ["format_point", "indicateurs", "documents", "societes"], sources: ["cmf_indic_trim"] },
  { fichier: "analyse.json", fr: "États financiers annuels (CMF) : postes lus, ratios et agrégats du secteur.",
    ar: "القوائم المالية السنوية: البنود والنسب ومجاميع القطاع.", en: "Annual financial statements (CMF): items read, ratios and sector aggregates.",
    cles: ["postes", "ratios", "societes", "marche"], sources: ["cmf_etats"] },
  { fichier: "agents.json", fr: "Agents d'assurance par gouvernorat et par société (rapport annuel du CGA).",
    ar: "وكلاء التأمين حسب الولاية والشركة (التقرير السنوي للهيئة).", en: "Insurance agents by governorate and by company (CGA annual report).",
    cles: ["annee", "societes", "gouvernorats"], sources: ["cga_agents"] },
  { fichier: "rates.json", fr: "Taux et indices : taux directeur, TMM, cours de change (BCT), inflation (INS).",
    ar: "النسب والمؤشرات: نسبة الفائدة المديرية، السوق النقدية، أسعار الصرف، التضخم.", en: "Rates and indices: key policy rate, money market rate (TMM), exchange rates (BCT), inflation (INS).",
    cles: ["<code>.serie", "<code>.derniere"], sources: ["bct_taux_directeur", "bct_tmm", "bct_cours", "ins_ipc"] },
  { fichier: "news.json", fr: "Veille : publications officielles détectées (rapports, communiqués, documents CMF).",
    ar: "الرصد: المنشورات الرسمية المرصودة.", en: "News watch: official publications detected (reports, press releases, CMF documents).",
    cles: ["titre", "source_id", "url", "date", "categorie"], sources: ["cga_rapports", "ftusa_rapport", "cmf_rapports"] },
  { fichier: "actualites.json", fr: "Actualités de la FTUSA, du CGA, de compagnies et de courtiers : titre, court extrait, date et lien. Ces textes et photos restent la propriété de leurs éditeurs (hors licence CC BY).",
    ar: "أخبار الجامعة التونسية لشركات التأمين والهيئة العامة للتأمين وشركات ووسطاء: العنوان ومقتطف قصير والتاريخ والرابط. تبقى النصوص والصور ملكًا لناشريها (خارج رخصة CC BY).", en: "News from the FTUSA, the CGA, insurers and brokers: title, short excerpt, date and link. These texts and photos remain the property of their publishers (outside the CC BY licence).",
    cles: ["titre", "titre_ar", "source_id", "date", "extrait", "url"], sources: ["ftusa_actualites", "cga_actualites", "cmf_communiques", "societes_actualites"] },
  { fichier: "publications.json", fr: "Documents publiés au CMF (états financiers, indicateurs) avec leur statut de lecture.",
    ar: "الوثائق المنشورة لدى هيئة السوق المالية مع حالة قراءتها.", en: "Documents published by the CMF (financial statements, indicators) with their reading status.",
    cles: ["etats_financiers", "indicateurs_trimestriels"], sources: ["cmf_etats", "cmf_indic_trim"] },
  { fichier: "rapports.json", fr: "Rapports annuels du CGA et de la FTUSA : lisibilité et synthèse (phrases du rapport, avec leur page).",
    ar: "التقارير السنوية: قابلية القراءة والملخص (جمل من التقرير مع صفحاتها).", en: "CGA and FTUSA annual reports: readability and summary (sentences from the report, with their page).",
    cles: ["rapports"], sources: ["rapports_texte"] },
  { fichier: "reglementation.json", fr: "Textes législatifs et réglementaires : référence, date, langues, lisibilité (texte natif ou OCR).",
    ar: "النصوص التشريعية والترتيبية: المرجع، التاريخ، اللغات، قابلية القراءة.", en: "Laws and regulations: reference, date, languages, readability (native text or OCR).",
    cles: ["documents"], sources: ["cga_reglementation", "ftusa_reglementation"] },
  { fichier: "lois_finances.json", fr: "Lois de finances découpées en articles : intitulé, texte, thèmes d'assurance, dispositions visées, et comparaison article par article des deux lois les plus récentes (rapprochement automatique).",
    ar: "قوانين المالية مقسمة إلى فصول: العنوان والنص ومواضيع التأمين والأحكام المعنية، ومقارنة فصلا بفصل بين آخر قانونين (مقارنة آلية).", en: "Finance laws split into articles: heading, text, insurance topics, provisions concerned, and article-by-article comparison of the two most recent laws (automatic matching).",
    cles: ["lois", "comparaison", "categories"], sources: ["finances_lois"] },
  { fichier: "preuves.json", fr: "Preuves : chaque document source avec son empreinte SHA-256 au moment de la collecte et sa capture horodatée sur la Wayback Machine (Internet Archive).",
    ar: "الإثباتات: كل وثيقة مصدر مع بصمتها SHA-256 عند الجمع ونسختها المؤرخة في أرشيف الإنترنت.", en: "Proofs: each source document with its SHA-256 fingerprint at collection time and its time-stamped capture on the Wayback Machine (Internet Archive).",
    cles: ["documents", "resume"], sources: [] },
  { fichier: "benchmark.json", fr: "Benchmark : postes et ratios par société et par groupe (vision consolidée sans élimination) depuis 2022, comptes techniques par branche (annexe 13 des états financiers), parts de marché FTUSA, estimation de la marge de solvabilité (articles 58 et 58 bis du Code des assurances), couleurs des logos et sources de chaque poste.",
    ar: "المقارنة المرجعية: البنود والنسب حسب الشركة والمجمع منذ 2022، الحسابات الفنية حسب الفرع (الملحق 13)، الحصص السوقية، تقدير هامش الملاءة، ألوان الشعارات ومصدر كل بند.", en: "Benchmark: items and ratios by company and by group (consolidated view without elimination) since 2022, technical accounts by line of business (appendix 13 of the financial statements), FTUSA market shares, solvency margin estimate (articles 58 and 58 bis of the Insurance Code), logo colours and the source of each item.",
    cles: ["annees", "branches", "indicateurs", "entites", "marche", "documents", "solvabilite_methode"], sources: ["cmf_etats", "ftusa_secteur"] },
  { fichier: "manifest.json", fr: "Empreinte SHA-256 et taille de chaque fichier publié, pour vérifier qu'un fichier téléchargé est intact.",
    ar: "بصمة SHA-256 وحجم كل ملف منشور، للتحقق من سلامة ملف محمّل.", en: "SHA-256 fingerprint and size of each published file, to check that a downloaded file is intact.",
    cles: ["fichiers", "algorithme"], sources: [] },
  { fichier: "changes.json", fr: "Journal des changements : nouveaux documents et chiffres corrigés.",
    ar: "سجل التغييرات: الوثائق الجديدة والأرقام المصححة.", en: "Change log: new documents and corrected figures.",
    cles: ["evenements", "revisions"], sources: [] },
  { fichier: "millesimes.json", fr: "Données telles que publiées à une date : toutes les versions successives de chaque valeur (indicateurs trimestriels et états financiers CMF), avec leur date de publication, leur document et leur page.",
    ar: "المعطيات كما نُشرت في تاريخ معيّن: كل النسخ المتتالية لكل قيمة (المؤشرات الثلاثية والقوائم المالية لهيئة السوق المالية) مع تاريخ نشرها ووثيقتها وصفحتها.", en: "Data as published on a given date: every successive version of each value (CMF quarterly indicators and financial statements), with its publication date, document and page.",
    cles: ["methode", "indicateurs", "documents", "series", "nb_revisions"], sources: ["cmf_indic_trim", "cmf_etats"] },
];

export const OPEN_FILE_NAMES = OPEN_FILES.map((f) => f.fichier);

/** Description OpenAPI 3.1 des fichiers publiés (lecture seule, sans authentification). */
export function openApi(siteUrl: string, version: string): Record<string, unknown> {
  const paths: Record<string, unknown> = {};
  for (const f of OPEN_FILES) {
    const op = f.fichier.replace(".json", "").replace(/[^a-z]/g, "_");
    paths[`/donnees/${f.fichier}`] = {
      get: {
        operationId: `get_${op}`,
        summary: f.fr,
        description: `${f.fr}${f.sources.length ? ` Sources : ${f.sources.join(", ")} (voir sources.json).` : ""} Clés principales : ${f.cles.join(", ")}.`,
        tags: ["données"],
        responses: {
          "200": { description: "Fichier JSON (UTF-8). Une valeur absente est null : rien n'est estimé à sa place.",
            content: { "application/json": { schema: { type: f.fichier === "news.json" || f.fichier === "actualites.json" || f.fichier === "companies.json" || f.fichier === "sources.json" ? "array" : "object" } } } },
        },
      },
    };
  }
  return {
    openapi: "3.1.0",
    info: {
      title: "Observatoire Assurance Tunisie — données ouvertes",
      version,
      description: "Fichiers JSON statiques, gratuits et sans clé, mis à jour à chaque collecte (deux fois par jour). Chaque valeur renvoie à son document officiel (url, page, dates). Les indicateurs calculés par l'observatoire sont signalés comme tels. Citez la source d'origine (CGA, FTUSA, CMF, BCT, INS) et l'observatoire.",
    },
    servers: [{ url: siteUrl }],
    paths,
  };
}

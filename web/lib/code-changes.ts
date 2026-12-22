// Ce que chaque loi de finances (2020 à 2027) change dans le code des assurances, lu article par article.
// Chaque extrait est recopié du texte de la loi : le test unitaire échoue s'il ne s'y trouve plus.
type L10n = { fr: string; ar: string; en: string };

export interface LawMeasure {
  /** article de la loi de finances */
  num: string;
  /** passage exact de la loi (en français pour 2020 à 2024, en arabe ensuite) */
  extrait: string;
  texte: L10n;
  /** articles du code des assurances modifiés ou abrogés ; absent si la mesure est hors du code */
  code?: string[];
}
export interface LawYear { annee: number; mesures: LawMeasure[];
  /** d'autres articles touchent l'assurance sans modifier le code (liste automatique de la page) */
  autres?: true }

export const LAW_YEARS: LawYear[] = [
  {
    annee: 2020, mesures: [
      {
        num: "21", code: ["176"], extrait: "La contribution des assurés ou des adhérents.",
        texte: {
          fr: "Article 176 (ressources du Fonds de garantie des victimes) : les entreprises d'assurance takaful, leurs fonds des adhérents et les adhérents contribuent au même titre que les entreprises d'assurance et les assurés.",
          ar: "الفصل 176 (موارد صندوق ضمان ضحايا حوادث المرور): تساهم مؤسسات التأمين التكافلي وصناديق المشتركين والمشتركون على غرار مؤسسات التأمين والمؤمَّن لهم.",
          en: "Article 176 (resources of the Victims' Guarantee Fund): takaful insurance companies, their members' funds and the members contribute on the same footing as insurance companies and policyholders.",
        },
      },
      {
        num: "11", extrait: "Est ajouté au paragraphe I de l’article 45 du code de l’impôt sur l",
        texte: {
          fr: "Articles 11 à 20 et 22 : régime fiscal propre à l'assurance takaful (impôt sur les sociétés, TVA, droits d'enregistrement, taxe unique sur les assurances, contributions aux fonds).",
          ar: "الفصول من 11 إلى 20 والفصل 22: نظام جبائي خاص بالتأمين التكافلي (الضريبة على الشركات، الأداء على القيمة المضافة، معاليم التسجيل، المعلوم الوحيد على التأمين، المساهمات في الصناديق).",
          en: "Articles 11 to 20 and 22: tax rules specific to takaful insurance (corporate tax, VAT, registration duties, single tax on insurance, contributions to the funds).",
        },
      },
    ],
  },
  {
    annee: 2021, mesures: [{
      num: "16", extrait: "Le montant de «10.000 dinars»",
      texte: {
        fr: "Contrats d'assurance vie et de capitalisation : le montant déductible de l'impôt sur le revenu passe de 10 000 à 100 000 dinars par an, sous réserve du minimum d'impôt.",
        ar: "عقود التأمين على الحياة وعقود تكوين الأموال: يرتفع المبلغ القابل للطرح من الضريبة على الدخل من 10.000 إلى 100.000 دينار سنويا، مع مراعاة الضريبة الدنيا.",
        en: "Life insurance and capitalisation contracts: the amount deductible from income tax rises from 10,000 to 100,000 dinars a year, subject to the minimum tax.",
      },
    }],
  },
  { annee: 2022, mesures: [] },
  { annee: 2023, mesures: [] },
  {
    annee: 2024, mesures: [
      {
        num: "15", extrait: "un pourcentage de 0.25% des bénéfices des sociétés pétrolières, sociétés d’assurances",
        texte: {
          fr: "Fonds national pour la réforme éducative, financé notamment par 0,25 % des bénéfices des sociétés d'assurance.",
          ar: "الصندوق الوطني لإصلاح التعليم، يموَّل من بين موارده بنسبة 0,25% من أرباح شركات التأمين.",
          en: "National fund for education reform, financed among others by 0.25% of the profits of insurance companies.",
        },
      },
      {
        num: "64", extrait: "Ladite taxe est fixée à 4% des bénéfices",
        texte: {
          fr: "Taxe conjoncturelle de 4 % des bénéfices en 2024 et 2025, avec un minimum de 10 000 dinars par an, due aussi par les entreprises d'assurance et de réassurance, takaful compris.",
          ar: "معلوم ظرفي بنسبة 4% من الأرباح خلال سنتي 2024 و2025، بحد أدنى قدره 10.000 دينار سنويا، تدفعه أيضا مؤسسات التأمين وإعادة التأمين بما فيها التكافلي.",
          en: "Temporary tax of 4% of profits in 2024 and 2025, with a minimum of 10,000 dinars a year, also owed by insurance and reinsurance companies, takaful included.",
        },
      },
    ],
  },
  {
    annee: 2025, autres: true, mesures: [{
      num: "18", code: ["172", "174", "175", "176"], extrait: "تلغى أحكام الفصول 172 ومن 174 إلى 176 من مجلة التأمين",
      texte: {
        fr: "Articles 172 et 174 à 176 abrogés à partir du 1er janvier 2025 : le Fonds de garantie des victimes devient un compte du Trésor. L'article 173 reste applicable jusqu'au décret prévu.",
        ar: "إلغاء الفصول 172 ومن 174 إلى 176 ابتداء من 1 جانفي 2025: يصبح صندوق ضمان ضحايا حوادث المرور حسابا في الخزينة. ويبقى الفصل 173 ساري المفعول إلى حين صدور الأمر المنصوص عليه.",
        en: "Articles 172 and 174 to 176 repealed from 1 January 2025: the Victims' Guarantee Fund becomes a Treasury account. Article 173 still applies until the planned decree.",
      },
    }],
  },
  { annee: 2026, mesures: [], autres: true },
  { annee: 2027, mesures: [], autres: true },
];

/** Même texte aux espaces, apostrophes et signes brefs arabes près. */
export const foldLaw = (s: string) =>
  s.normalize("NFKC").replace(/[\u064B-\u0652\u0670]/g, "").replace(/[’‘]/g, "'").replace(/\s+/g, " ");

/** Articles du code des assurances touchés, avec l'année de la loi, dans l'ordre des lois. */
export function codeChanges(): { annee: number; num: string; code: string[] }[] {
  return LAW_YEARS.flatMap((y) => y.mesures.flatMap((m) => (m.code ? [{ annee: y.annee, num: m.num, code: m.code }] : [])));
}

// Explications en langage courant des ratios et des postes (page « Analyse financière »), pour un lecteur sans
// formation en assurance ni en finance. Les formules elles-mêmes viennent d'analyse.json (une seule définition).
import type { SiteLocale } from "./format";

type Text = Record<SiteLocale, string>;

/** Nom courant de chaque poste, affiché dans les formules à côté du nom comptable. */
export const POSTE_PLAIN: Record<string, Text> = {
  TA: { fr: "Tout ce que possède la société", ar: "كل ما تملكه الشركة", en: "Everything the company owns" },
  AI: { fr: "Logiciels, fonds de commerce…", ar: "برمجيات وأصل تجاري…", en: "Software, goodwill…" },
  PLAC: { fr: "Argent placé (obligations, actions, immobilier)", ar: "الأموال الموظفة (رقاع، أسهم، عقارات)", en: "Money invested (bonds, shares, property)" },
  CP: { fr: "Argent apporté et laissé par les actionnaires", ar: "أموال المساهمين", en: "Money contributed and left by shareholders" },
  RN: { fr: "Bénéfice (ou perte) de l'année", ar: "ربح السنة (أو خسارتها)", en: "Profit (or loss) for the year" },
  PT: { fr: "Argent réservé pour ce qui est dû aux assurés", ar: "أموال مرصودة لما هو مستحق للمؤمَّن لهم", en: "Money set aside for what is owed to policyholders" },
  CA: { fr: "Primes facturées dans l'année", ar: "الأقساط المفوترة خلال السنة", en: "Premiums billed during the year" },
  PA: { fr: "Primes de l'année (part qui couvre l'exercice)", ar: "أقساط السنة (الجزء الذي يغطي السنة المالية)", en: "Premiums of the year (the part covering the year)" },
  CS: { fr: "Coût des sinistres (indemnisations)", ar: "كلفة الحوادث (التعويضات)", en: "Cost of claims (compensation)" },
  FG: { fr: "Frais de fonctionnement et de vente", ar: "مصاريف التسيير والبيع", en: "Running and selling costs" },
  RT: { fr: "Bénéfice du métier d'assurance", ar: "ربح نشاط التأمين نفسه", en: "Profit from the insurance business" },
  RTNV: { fr: "Bénéfice du métier d'assurer, hors vie (auto, santé, incendie…)", ar: "ربح نشاط التأمين على غير الحياة (سيارات، صحة، حريق…)", en: "Profit from insurance other than life (motor, health, fire…)" },
  RTV: { fr: "Bénéfice du métier d'assurer, vie et capitalisation", ar: "ربح نشاط التأمين على الحياة والرسملة", en: "Profit from life insurance and savings" },
  RPLAC: { fr: "Gains des placements", ar: "أرباح التوظيفات", en: "Gains on investments" },
  RNT: { fr: "Résultat hors assurance", ar: "النتيجة خارج نشاط التأمين", en: "Result outside insurance" },
  TREV: { fr: "Tous les revenus (primes et produits financiers)", ar: "كل الإيرادات (أقساط وعائدات مالية)", en: "All income (premiums and financial income)" },
  DISP: { fr: "Argent disponible tout de suite (banque, caisse)", ar: "أموال متاحة فورًا (بنك، خزينة)", en: "Money available right away (bank, cash)" },
  DCT: { fr: "Sommes à payer bientôt (assurés, réassureurs, État, fournisseurs)", ar: "مبالغ تُدفع قريبًا (مؤمَّن لهم، معيدو تأمين، الدولة، مزودون)", en: "Amounts to pay soon (policyholders, reinsurers, State, suppliers)" },
  CA_1: { fr: "Primes facturées l'année précédente", ar: "الأقساط المفوترة في السنة السابقة", en: "Premiums billed the previous year" },
  CRE: { fr: "Sommes que l'on doit à la société (assurés, intermédiaires, réassureurs)", ar: "مبالغ مستحقة للشركة (مؤمَّن لهم، وسطاء، معيدو تأمين)", en: "Amounts owed to the company (policyholders, intermediaries, reinsurers)" },
  ACE: { fr: "Bureaux équipés, matériel, véhicules", ar: "تجهيزات المكاتب، المعدات، العربات", en: "Office equipment, machinery, vehicles" },
  IS: { fr: "Impôt payé sur le bénéfice", ar: "الضريبة المدفوعة على الربح", en: "Tax paid on the profit" },
  RAI: { fr: "Bénéfice avant impôt", ar: "الربح قبل الضريبة", en: "Profit before tax" },
  PAV: { fr: "Primes de l'année en assurance vie", ar: "أقساط السنة في التأمين على الحياة", en: "Life insurance premiums of the year" },
  CAV: { fr: "Primes facturées en assurance vie", ar: "الأقساط المفوترة في التأمين على الحياة", en: "Life insurance premiums billed" },
  CSV: { fr: "Sommes versées et mises en réserve pour les contrats vie", ar: "المبالغ المدفوعة والمرصودة لعقود الحياة", en: "Amounts paid and set aside for life policies" },
  PM: { fr: "Épargne et engagements des contrats vie", ar: "ادخار والتزامات عقود الحياة", en: "Savings and commitments of life policies" },
  PMC: { fr: "Part de l'épargne vie confiée aux réassureurs", ar: "نصيب ادخار الحياة المسند لمعيدي التأمين", en: "Share of life savings passed on to reinsurers" },
};

/** Pour chaque ratio : la question à laquelle il répond et comment lire la valeur. */
export const RATIO_PLAIN: Record<string, { q: Text; read: Text }> = {
  roe: {
    q: { fr: "Combien gagnent les actionnaires pour 100 dinars qu'ils ont investis ?", ar: "كم يربح المساهمون عن كل 100 دينار استثمروها؟", en: "How much do shareholders earn for every 100 dinars they invested?" },
    read: { fr: "Plus il est élevé, mieux l'argent des actionnaires est rémunéré. Repère du cours : au-dessus de 9 %.", ar: "كلما ارتفع كان مردود أموال المساهمين أفضل. مرجع الدرس: أكثر من 9 %.", en: "The higher it is, the better the shareholders' money is rewarded. Course benchmark: above 9%." },
  },
  taux_profit: {
    q: { fr: "Sur 100 dinars de primes, combien reste-t-il en bénéfice ?", ar: "من كل 100 دينار من الأقساط، كم يبقى ربحًا؟", en: "Out of 100 dinars of premiums, how much is left as profit?" },
    read: { fr: "Mesure ce que l'activité rapporte une fois toutes les charges payées. Repère : au-dessus de 10 %.", ar: "يقيس ما يدره النشاط بعد دفع كل المصاريف. المرجع: أكثر من 10 %.", en: "Measures what the business earns once all expenses are paid. Benchmark: above 10%." },
  },
  rotation_cp: {
    q: { fr: "Combien de primes la société encaisse-t-elle pour 1 dinar de fonds propres ?", ar: "كم من الأقساط تحصّل الشركة مقابل دينار واحد من أموالها الذاتية؟", en: "How much in premiums does the company collect for 1 dinar of equity?" },
    read: { fr: "Un chiffre élevé signifie beaucoup d'activité sur peu de fonds propres : plus de rendement possible, mais plus de risque (risque de tarification). Repère du cours pour un assureur : 1 dinar de fonds propres pour 1 à 3 dinars de primes.", ar: "رقم مرتفع يعني نشاطًا كبيرًا بأموال ذاتية قليلة: مردود ممكن أعلى ومخاطر أكبر (خطر التسعير). مرجع الدرس لشركة تأمين: دينار من الأموال الذاتية مقابل 1 إلى 3 دنانير من الأقساط.", en: "A high figure means a lot of business on little equity: more possible return, but more risk (pricing risk). Course benchmark for an insurer: 1 dinar of equity for 1 to 3 dinars of premiums." },
  },
  trt: {
    q: { fr: "Sur 100 dinars de primes, combien l'assureur gagne-t-il sur son métier même (assurer) ?", ar: "من كل 100 دينار من الأقساط، كم يربح المؤمِّن من نشاط التأمين نفسه؟", en: "Out of 100 dinars of premiums, how much does the insurer earn on insurance itself?" },
    read: { fr: "Positif : assurer est bénéficiaire en soi, après réassurance. Négatif : le métier perd de l'argent.", ar: "موجب: التأمين مربح في حد ذاته بعد إعادة التأمين. سالب: النشاط يخسر.", en: "Positive: insuring is profitable in itself, after reinsurance. Negative: the business loses money." },
  },
  sp: {
    q: { fr: "Sur 100 dinars de primes, combien sont reversés aux assurés victimes de sinistres ?", ar: "من كل 100 دينار من الأقساط، كم يُدفع للمؤمَّن لهم المتضررين؟", en: "Out of 100 dinars of premiums, how much goes to policyholders who had a claim?" },
    read: { fr: "S/P = sinistres ÷ primes. Plus il est bas, plus il reste de marge. Repère : moins de 75 %.", ar: "ح/ق = الحوادث ÷ الأقساط. كلما انخفض بقي هامش أكبر. المرجع: أقل من 75 %.", en: "Loss ratio = claims ÷ premiums. The lower it is, the more margin is left. Benchmark: below 75%." },
  },
  frais: {
    q: { fr: "Sur 100 dinars de primes, combien coûtent le fonctionnement et la vente ?", ar: "من كل 100 دينار من الأقساط، كم تكلف المصاريف والبيع؟", en: "Out of 100 dinars of premiums, how much do running and selling cost?" },
    read: { fr: "Salaires, commissions des intermédiaires, locaux, informatique… Repère : moins de 20 %.", ar: "أجور، عمولات الوسطاء، مقرات، إعلامية… المرجع: أقل من 20 %.", en: "Salaries, intermediaries' commissions, premises, IT… Benchmark: below 20%." },
  },
  combine: {
    q: { fr: "Sinistres + frais : l'assureur dépense-t-il plus qu'il n'encaisse ?", ar: "الحوادث + المصاريف: هل ينفق المؤمِّن أكثر مما يحصّل؟", en: "Claims + expenses: does the insurer spend more than it collects?" },
    read: { fr: "Sous 100 % : l'assurance est rentable avant même les placements. Au-dessus : la société compte sur ses placements pour gagner de l'argent.", ar: "أقل من 100 %: التأمين مربح حتى قبل التوظيفات. أكثر: تعتمد الشركة على توظيفاتها لتربح.", en: "Below 100%: insurance is profitable even before investments. Above: the company relies on its investments to make money." },
  },
  trp: {
    q: { fr: "Sur 100 dinars de primes, combien rapportent les placements ?", ar: "من كل 100 دينار من الأقساط، كم تدرّ التوظيفات؟", en: "Out of 100 dinars of premiums, how much do investments bring in?" },
    read: { fr: "L'assureur place les primes en attendant de payer les sinistres. Ce ratio mesure ce gain, rapporté à l'activité.", ar: "يوظف المؤمِّن الأقساط في انتظار دفع الحوادث. تقيس هذه النسبة هذا الربح مقارنة بالنشاط.", en: "The insurer invests premiums while waiting to pay claims. This ratio measures that gain, relative to the business." },
  },
  rendement_plac: {
    q: { fr: "Quel intérêt rapporte l'argent placé ?", ar: "ما العائد الذي تدره الأموال الموظفة؟", en: "What interest does the invested money earn?" },
    read: { fr: "Comme le taux d'un compte d'épargne, mais pour tout le portefeuille de l'assureur. Repère : plus de 5 %.", ar: "مثل نسبة حساب ادخار، لكن لكامل محفظة المؤمِّن. المرجع: أكثر من 5 %.", en: "Like the rate on a savings account, but for the insurer's whole portfolio. Benchmark: above 5%." },
  },
  levier_plac: {
    q: { fr: "Pour 1 dinar de primes, combien la société a-t-elle placé ?", ar: "مقابل دينار واحد من الأقساط، كم وظفت الشركة؟", en: "For 1 dinar of premiums, how much has the company invested?" },
    read: { fr: "Élevé surtout en assurance vie, où l'épargne des assurés s'accumule d'année en année.", ar: "مرتفع خاصة في تأمين الحياة، حيث يتراكم ادخار المؤمَّن لهم سنة بعد سنة.", en: "High mainly in life insurance, where policyholders' savings build up year after year." },
  },
  trnt: {
    q: { fr: "Les opérations hors assurance rapportent-elles ou coûtent-elles ?", ar: "هل تدر العمليات خارج التأمين ربحًا أم تكلف؟", en: "Do operations outside insurance bring in or cost money?" },
    read: { fr: "Produits et charges divers ou exceptionnels. Positif : ils ajoutent au résultat.", ar: "إيرادات ومصاريف متنوعة أو استثنائية. موجب: تضيف إلى النتيجة.", en: "Sundry or exceptional income and expenses. Positive: they add to the result." },
  },
  roa: {
    q: { fr: "Combien rapportent 100 dinars de tout ce que possède la société ?", ar: "كم تدر 100 دينار من كل ما تملكه الشركة؟", en: "How much do 100 dinars of everything the company owns bring in?" },
    read: { fr: "Mesure l'efficacité de tout le bilan. Il se décompose en marge × productivité (méthode Dupont). Repère : plus de 1 %.", ar: "يقيس نجاعة كامل الموازنة، ويُفكك إلى هامش × إنتاجية (طريقة دوبون). المرجع: أكثر من 1 %.", en: "Measures how efficient the whole balance sheet is. It breaks down into margin × turnover (DuPont method). Benchmark: above 1%." },
  },
  marge: {
    q: { fr: "Sur 100 dinars de revenus, combien de bénéfice ?", ar: "من كل 100 دينار من الإيرادات، كم ربحًا؟", en: "Out of 100 dinars of income, how much is profit?" },
    read: { fr: "Première étape de Dupont : la société gagne-t-elle bien sa vie sur ce qu'elle encaisse ?", ar: "المرحلة الأولى من دوبون: هل تربح الشركة جيدًا مما تحصّله؟", en: "First step of DuPont: does the company make a good living from what it collects?" },
  },
  productivite: {
    q: { fr: "Combien de revenus produit 1 dinar d'actifs ?", ar: "كم من الإيرادات ينتجها دينار واحد من الأصول؟", en: "How much income does 1 dinar of assets produce?" },
    read: { fr: "Deuxième étape de Dupont : marge × productivité = rentabilité des actifs.", ar: "المرحلة الثانية من دوبون: الهامش × الإنتاجية = مردودية الأصول.", en: "Second step of DuPont: margin × turnover = return on assets." },
  },
  levier_fin: {
    q: { fr: "Combien d'actifs pour 1 dinar de primes émises ?", ar: "كم من الأصول مقابل دينار واحد من الأقساط المصدرة؟", en: "How many dinars of assets for 1 dinar of written premiums?" },
    read: { fr: "Plus il est grand, plus le bilan est lourd par rapport à l'activité de l'année (typique de l'assurance vie).", ar: "كلما كبر كانت الموازنة أثقل مقارنة بنشاط السنة (سمة تأمين الحياة).", en: "The larger it is, the heavier the balance sheet compared with the year's business (typical of life insurance)." },
  },
  tms: {
    q: { fr: "Les fonds propres suffisent-ils à absorber un coup dur ?", ar: "هل تكفي الأموال الذاتية لامتصاص صدمة؟", en: "Is equity enough to absorb a hard blow?" },
    read: { fr: "Version simplifiée : fonds propres (sans les actifs incorporels) comparés à 20 % des primes émises. Au-dessus de 100 %, la marge exigée est couverte.", ar: "صيغة مبسطة: الأموال الذاتية (دون الأصول غير المادية) مقارنة بـ 20 % من الأقساط المصدرة. فوق 100 % يكون الهامش المطلوب مغطى.", en: "Simplified version: equity (without intangible assets) compared with 20% of written premiums. Above 100%, the required margin is covered." },
  },
  couverture: {
    q: { fr: "Les placements couvrent-ils ce qui est dû aux assurés ?", ar: "هل تغطي التوظيفات ما هو مستحق للمؤمَّن لهم؟", en: "Do investments cover what is owed to policyholders?" },
    read: { fr: "Les provisions techniques sont l'argent dû aux assurés (sinistres à payer, épargne). Au-dessus de 100 %, chaque dinar dû est couvert par un dinar placé.", ar: "المدخرات الفنية هي الأموال المستحقة للمؤمَّن لهم (حوادث للدفع، ادخار). فوق 100 % كل دينار مستحق يقابله دينار موظف.", en: "Technical provisions are the money owed to policyholders (claims to pay, savings). Above 100%, every dinar owed is covered by an invested dinar." },
  },
  autonomie: {
    q: { fr: "Quelle part du bilan appartient aux actionnaires ?", ar: "ما الجزء من الموازنة الذي يعود إلى المساهمين؟", en: "What share of the balance sheet belongs to shareholders?" },
    read: { fr: "Fonds propres après résultat divisés par le total du bilan. Plus elle est élevée, plus la société peut absorber des pertes sans toucher à ce qu'elle doit aux assurés. Le cours ne fixe pas d'objectif.", ar: "الأموال الذاتية بعد النتيجة مقسومة على مجموع الموازنة. كلما ارتفعت زادت قدرة الشركة على امتصاص الخسائر دون المساس بما تدين به للمؤمَّن لهم. لا يحدد الدرس هدفًا.", en: "Equity after result divided by the balance sheet total. The higher it is, the more losses the company can absorb without touching what it owes policyholders. The course sets no target." },
  },
  liquidite: {
    q: { fr: "L'argent en banque et en caisse suffit-il à payer les dettes courantes ?", ar: "هل تكفي الأموال في البنك والخزينة لتسديد الديون الجارية؟", en: "Is the money in the bank and in cash enough to pay current debts?" },
    read: { fr: "Disponibilités divisées par les autres dettes du bilan (dettes envers les assurés, les réassureurs, l'État, le personnel et les fournisseurs). À 100 %, chaque dinar dû est disponible tout de suite. Un assureur garde surtout des placements, vendables rapidement : un taux bas n'est pas à lui seul un signe de difficulté. Aucun objectif n'est publié.", ar: "السيولة المتاحة مقسومة على الديون الأخرى في الموازنة (ديون تجاه المؤمَّن لهم ومعيدي التأمين والدولة والأعوان والمزودين). عند 100 % يكون كل دينار مستحق متاحًا فورًا. تحتفظ شركة التأمين أساسًا بتوظيفات يمكن بيعها بسرعة: النسبة المنخفضة وحدها ليست علامة صعوبة. لا يوجد هدف منشور.", en: "Cash divided by the other payables of the balance sheet (owed to policyholders, reinsurers, the State, staff and suppliers). At 100%, every dinar owed is available right away. An insurer mostly holds investments that can be sold quickly: a low rate alone is not a sign of difficulty. No target is published." },
  },
  part_disp: {
    q: { fr: "Quelle part du bilan est en banque et en caisse ?", ar: "ما الجزء من الموازنة الموجود في البنك والخزينة؟", en: "What share of the balance sheet is in the bank and in cash?" },
    read: { fr: "Disponibilités divisées par le total du bilan. Trop bas, la société devra vendre des placements pour payer un gros sinistre ; trop haut, l'argent dort au lieu de rapporter. À comparer entre exercices et avec le secteur.", ar: "السيولة المتاحة مقسومة على مجموع الموازنة. إذا كانت منخفضة جدًا ستضطر الشركة إلى بيع توظيفات لدفع حادث كبير؛ وإذا كانت مرتفعة جدًا تبقى الأموال دون مردود. تُقارن بين السنوات ومع القطاع.", en: "Cash divided by the balance sheet total. Too low, the company would have to sell investments to pay a large claim; too high, the money sits idle instead of earning. To be compared between years and with the sector." },
  },
  croissance: {
    q: { fr: "Les primes facturées ont-elles augmenté par rapport à l'année précédente ?", ar: "هل زادت الأقساط المفوترة مقارنة بالسنة السابقة؟", en: "Did billed premiums increase compared with the previous year?" },
    read: { fr: "Mesure le développement de l'activité. À comparer au secteur : croître plus vite que le marché fait gagner des parts de marché, mais une croissance trop rapide peut cacher des affaires mal tarifées.", ar: "يقيس تطور النشاط. يُقارن بالقطاع: النمو أسرع من السوق يكسب حصصًا، لكن النمو السريع جدًا قد يخفي عقودًا سيئة التسعير.", en: "Measures how the business develops. Compare with the sector: growing faster than the market gains market share, but growth that is too fast may hide badly priced business." },
  },
  taux_marge: {
    q: { fr: "Sur 100 dinars de primes, combien reste-t-il une fois les sinistres payés ?", ar: "من كل 100 دينار من الأقساط، كم يبقى بعد دفع الحوادث؟", en: "Out of 100 dinars of premiums, how much is left once claims are paid?" },
    read: { fr: "C'est le solde de souscription (primes − sinistres). Il doit couvrir les frais de gestion : s'il est plus petit que le taux de frais, le métier d'assurer perd de l'argent.", ar: "هو رصيد الاكتتاب (الأقساط − الحوادث). يجب أن يغطي مصاريف التصرف: إذا كان أصغر من نسبة المصاريف فنشاط التأمين يخسر.", en: "This is the underwriting balance (premiums − claims). It must cover management expenses: if it is smaller than the expense ratio, the insurance business loses money." },
  },
  taux_primes: {
    q: { fr: "Quelle production de l'année face à ce qui est dû aux assurés ?", ar: "ما حجم إنتاج السنة مقارنة بما هو مستحق للمؤمَّن لهم؟", en: "How large is the year's production compared with what is owed to policyholders?" },
    read: { fr: "Plus il est élevé, plus les primes nouvelles peuvent renforcer les placements qui couvrent les engagements.", ar: "كلما ارتفع زادت قدرة الأقساط الجديدة على تدعيم التوظيفات التي تغطي الالتزامات.", en: "The higher it is, the more new premiums can strengthen the investments that cover commitments." },
  },
  pt_primes: {
    q: { fr: "Combien d'années de primes la société garde-t-elle en réserve pour les assurés ?", ar: "كم سنة من الأقساط تحتفظ بها الشركة احتياطيًا للمؤمَّن لهم؟", en: "How many years of premiums does the company keep in reserve for policyholders?" },
    read: { fr: "Donne une idée de la durée des engagements : faible en santé (quelques mois), plusieurs années en automobile, en responsabilité ou en vie.", ar: "يعطي فكرة عن مدة الالتزامات: قصيرة في الصحة (بضعة أشهر)، وعدة سنوات في السيارات والمسؤولية والحياة.", en: "Gives an idea of how long commitments last: short in health (a few months), several years in motor, liability or life." },
  },
  taux_is: {
    q: { fr: "Quelle part du bénéfice avant impôt part en impôt ?", ar: "ما نصيب الضريبة من الربح قبل الضريبة؟", en: "What share of the profit before tax goes to tax?" },
    read: { fr: "À comparer au taux légal de l'impôt sur les sociétés applicable aux assureurs : un écart vient des produits exonérés, des charges non déductibles ou des contributions exceptionnelles.", ar: "يُقارن بالنسبة القانونية للضريبة على الشركات المطبقة على شركات التأمين: الفارق يأتي من المداخيل المعفاة أو الأعباء غير القابلة للطرح أو المساهمات الاستثنائية.", en: "Compare with the legal corporate tax rate for insurers: a gap comes from exempt income, non-deductible expenses or exceptional contributions." },
  },
  creances_pe: {
    q: { fr: "Quelle part des primes de l'année reste à encaisser ?", ar: "ما نصيب أقساط السنة الذي لم يُستخلص بعد؟", en: "What share of the year's premiums remains to be collected?" },
    read: { fr: "Plus il est bas, mieux la société encaisse ses primes : des créances élevées pèsent sur la trésorerie et peuvent cacher des impayés.", ar: "كلما انخفض كان استخلاص الأقساط أفضل: المستحقات المرتفعة تثقل الخزينة وقد تخفي ديونًا غير مدفوعة.", en: "The lower it is, the better the company collects its premiums: high receivables weigh on cash and may hide unpaid amounts." },
  },
  immo_fp: {
    q: { fr: "Quelle part des fonds propres est immobilisée dans l'outil d'exploitation ?", ar: "ما نصيب الأموال الذاتية المجمد في أدوات الاستغلال؟", en: "What share of equity is tied up in operating assets?" },
    read: { fr: "Logiciels, fonds de commerce et matériel ne couvrent pas les engagements envers les assurés : plus ce ratio est bas, plus les fonds propres restent disponibles.", ar: "البرمجيات والأصل التجاري والمعدات لا تغطي الالتزامات تجاه المؤمَّن لهم: كلما انخفضت النسبة بقيت الأموال الذاتية متاحة أكثر.", en: "Software, goodwill and equipment do not cover commitments to policyholders: the lower this ratio, the more equity stays available." },
  },
  pt_cp: {
    q: { fr: "Combien de dinars dus aux assurés pour 1 dinar de fonds propres ?", ar: "كم دينارًا مستحقًا للمؤمَّن لهم مقابل دينار واحد من الأموال الذاتية؟", en: "How many dinars owed to policyholders for 1 dinar of equity?" },
    read: { fr: "Mesure le risque de provisionnement : si les provisions sont sous-estimées, ce sont les fonds propres qui paient. Repère du cours pour un assureur : rapport de 1 à 3.", ar: "يقيس خطر التدبير: إذا قُدّرت المدخرات بأقل من الواقع فالأموال الذاتية هي التي تدفع. مرجع الدرس لشركة تأمين: نسبة من 1 إلى 3.", en: "Measures reserving risk: if provisions are underestimated, equity pays. Course benchmark for an insurer: a ratio of 1 to 3." },
  },
};

/** Une phrase par famille de ratios. */
export const GROUP_PLAIN: Record<string, Text> = {
  roe: { fr: "L'assureur enrichit-il ses actionnaires ?", ar: "هل يُثري المؤمِّن مساهميه؟", en: "Does the insurer make its shareholders richer?" },
  technique: { fr: "Le métier d'assurer est-il rentable : sinistres et frais face aux primes.", ar: "هل نشاط التأمين مربح: الحوادث والمصاريف مقابل الأقساط.", en: "Is the insurance business profitable: claims and expenses against premiums." },
  placements: { fr: "Ce que rapporte l'argent placé en attendant de payer les sinistres.", ar: "ما تدره الأموال الموظفة في انتظار دفع الحوادث.", en: "What the money invested while waiting to pay claims brings in." },
  roa: { fr: "La rentabilité de tout le bilan, décomposée en marge et productivité.", ar: "مردودية كامل الموازنة، مفككة إلى هامش وإنتاجية.", en: "The return of the whole balance sheet, broken down into margin and turnover." },
  prudentiel: { fr: "La solidité : la société peut-elle tenir ses engagements ?", ar: "الصلابة: هل تستطيع الشركة الوفاء بالتزاماتها؟", en: "Soundness: can the company meet its commitments?" },
  liquidite: { fr: "La trésorerie : l'argent disponible tout de suite face aux dettes à payer.", ar: "الخزينة: الأموال المتاحة فورًا مقابل الديون الواجب دفعها.", en: "Cash: the money available right away against the debts to pay." },
  structure: { fr: "Croissance de l'activité et équilibre du bilan : primes, sinistres, provisions et fonds propres.", ar: "نمو النشاط وتوازن الموازنة: الأقساط والحوادث والمدخرات والأموال الذاتية.", en: "Business growth and balance sheet structure: premiums, claims, provisions and equity." },
};

export const tr = (x: Text | undefined, locale: SiteLocale) => (x ? x[locale] : "");

/** Sens de lecture déduit de l'objectif : « plus haut = mieux », « plus bas = mieux » ou neutre. */
export function direction(cible: string | null): "up" | "down" | null {
  if (!cible) return null;
  return cible.trim().startsWith(">") ? "up" : cible.trim().startsWith("<") ? "down" : null;
}

/** Numérateur et dénominateur d'un ratio recalculés à partir des postes (en dinars), pour l'exemple chiffré. */
export function ratioParts(
  r: { numerateur: string[]; moins: string[]; denominateur: string[]; coef: string },
  postes: Record<string, { valeur: string | null } | undefined>,
): { num: number; den: number } | null {
  const v = (k: string) => {
    const x = postes[k]?.valeur;
    return x === null || x === undefined ? null : Number(x);
  };
  const all = [...r.numerateur, ...r.moins, ...r.denominateur].map(v);
  if (all.some((x) => x === null || Number.isNaN(x))) return null;
  const num = r.numerateur.reduce((s, k) => s + v(k)!, 0) - r.moins.reduce((s, k) => s + v(k)!, 0);
  const den = r.denominateur.reduce((s, k) => s + v(k)!, 0) * Number(r.coef);
  return den === 0 ? null : { num, den };
}

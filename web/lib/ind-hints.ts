import type { SiteLocale } from "./format";

/** Explication en mots simples de chaque indicateur du benchmark et du duel. */
const HINTS: Record<string, Record<SiteLocale, string>> = {
  ror: {
    fr: "Pour 100 dinars de primes acquises, ce qui reste en bénéfice une fois payés les sinistres, les frais et l'impôt, revenus des placements compris. ROR vient de l'anglais « Return on Revenue ».",
    ar: "ما يبقى ربحًا من كل 100 دينار من الأقساط المكتسبة بعد دفع الحوادث والمصاريف والضريبة، بما في ذلك مداخيل التوظيفات. وROR اختصار للعبارة الإنجليزية Return on Revenue.",
    en: "Out of every 100 dinars of earned premiums, what is left as profit once claims, expenses and tax are paid, investment income included. ROR stands for “Return on Revenue”.",
  },
  roe: {
    fr: "Ce que rapportent 100 dinars apportés par les actionnaires ou laissés dans la compagnie : le bénéfice net de l'année, divisé par la moyenne des capitaux propres du début et de la fin de l'année. Un ROE élevé peut aussi venir de capitaux propres faibles : lisez-le avec la solvabilité. ROE vient de l'anglais « Return on Equity ».",
    ar: "ما تدرّه كل 100 دينار وضعها المساهمون في الشركة أو أبقوها فيها: الربح الصافي للسنة مقسومًا على متوسط الأموال الذاتية بين بداية السنة ونهايتها. وقد ترتفع هذه النسبة أيضًا بسبب ضعف الأموال الذاتية، لذلك تُقرأ مع الملاءة. ويُرمز إليها بالإنجليزية بـ ROE (Return on Equity).",
    en: "What every 100 dinars put in by shareholders, or left in the company, bring in: the net profit for the year divided by average equity between the start and the end of the year. A high ROE can also come from low equity, so read it together with solvency. ROE stands for “Return on Equity”.",
  },
  combine: {
    fr: "Pour 100 dinars de primes acquises, ce que coûtent les sinistres et les frais (acquisition et gestion). Sous 100 %, l'assurance gagne de l'argent par elle-même ; au-dessus, elle en perd, avant les revenus des placements. Plus il est bas, mieux c'est. « Brut » veut dire avant réassurance.",
    ar: "ما تكلّفه الحوادث والمصاريف (الاقتناء والتصرف) من كل 100 دينار من الأقساط المكتسبة. تحت 100 % يحقق نشاط التأمين ربحًا بذاته، وفوقها يخسر، قبل احتساب مداخيل التوظيفات. وكلما انخفضت النسبة كان ذلك أفضل. و«الخام» يعني قبل إعادة التأمين.",
    en: "Out of every 100 dinars of earned premiums, what claims and expenses (acquisition and management) cost. Below 100%, insurance makes money on its own; above, it loses money, before investment income. The lower, the better. “Gross” means before reinsurance.",
  },
  frais: {
    fr: "Pour 100 dinars de primes acquises, ce que la compagnie dépense pour vendre et gérer ses contrats : commissions, salaires et autres frais d'acquisition et de gestion. Plus il est bas, moins le fonctionnement coûte cher. Ajouté au S/P brut, il donne le ratio combiné brut.",
    ar: "من كل 100 دينار من الأقساط المكتسبة، ما تنفقه الشركة لبيع عقودها وإدارتها: العمولات والأجور وغيرها من مصاريف الاقتناء والتصرف. وكلما انخفضت النسبة قلّت كلفة التسيير. وبإضافتها إلى نسبة الحوادث الخام نحصل على النسبة المجمعة الخام.",
    en: "Out of every 100 dinars of earned premiums, what the company spends to sell and manage its policies: commissions, salaries and other acquisition and management expenses. The lower it is, the less it costs to run the business. Added to the gross loss ratio, it gives the gross combined ratio.",
  },
  rendement_plac: {
    fr: "Ce que rapportent 100 dinars placés par la compagnie (titres, dépôts, immobilier…) : les revenus des placements, moins les charges qui leur sont liées, divisés par la moyenne des placements du début et de la fin de l'année. Plus il est élevé, plus l'argent placé rapporte ; mais un rendement élevé peut aussi venir de placements plus risqués.",
    ar: "ما تدرّه كل 100 دينار توظفها الشركة (أوراق مالية وودائع وعقارات...): مداخيل التوظيفات بعد طرح الأعباء المرتبطة بها، مقسومة على متوسط التوظيفات بين بداية السنة ونهايتها. وكلما ارتفعت النسبة زاد مردود الأموال الموظفة، لكن المردود المرتفع قد ينتج أيضًا عن توظيفات أكثر مخاطرة.",
    en: "What every 100 dinars invested by the company (securities, deposits, real estate…) bring in: investment income, less the related charges, divided by average investments between the start and the end of the year. The higher it is, the more the invested money earns; but a high yield can also come from riskier investments.",
  },
  sp_brut: {
    fr: "S/P veut dire « sinistres sur primes » : pour 100 dinars de primes acquises, ce que coûtent les sinistres, payés ou mis en provision, sans compter les frais. Plus il est bas, moins les sinistres pèsent. « Brut » veut dire avant réassurance.",
    ar: "نسبة الحوادث إلى الأقساط: ما تكلّفه الحوادث، المدفوعة أو المرصودة لها مدخرات، من كل 100 دينار من الأقساط المكتسبة، دون احتساب المصاريف. وكلما انخفضت النسبة خفّ عبء الحوادث. و«الخام» يعني قبل إعادة التأمين.",
    en: "Loss ratio: out of every 100 dinars of earned premiums, what claims cost, whether paid or set aside in provisions, not counting expenses. The lower it is, the lighter the burden of claims. “Gross” means before reinsurance.",
  },
  sp_net: {
    fr: "Le même calcul que le S/P brut (sinistres sur primes), mais sur ce que la compagnie garde pour elle : on retire les sinistres pris en charge par les réassureurs et les primes qui leur sont versées. Plus il est bas, moins les sinistres pèsent.",
    ar: "الحساب نفسه المعتمد في نسبة الحوادث الخام، لكن على ما تحتفظ به الشركة لنفسها: تُطرح الحوادث التي يتحملها معيدو التأمين والأقساط المدفوعة لهم. وكلما انخفضت النسبة خفّ عبء الحوادث.",
    en: "The same calculation as the gross loss ratio, but on what the company keeps for itself: claims borne by reinsurers and the premiums paid to them are taken out. The lower it is, the lighter the burden of claims.",
  },
  sp_vie: {
    fr: "Pour 100 dinars de primes d'assurance vie, les prestations versées et l'argent mis de côté pour les assurés. L'épargne des clients y compte : un taux élevé n'est donc pas forcément mauvais, et il ne se compare pas à celui des autres branches. « Brut » : avant réassurance ; « net » : après.",
    ar: "من كل 100 دينار من أقساط التأمين على الحياة: المنافع المدفوعة والأموال المرصودة للمؤمَّن لهم. وتدخل فيها مدخرات الحرفاء، لذلك لا تعني النسبة المرتفعة بالضرورة نتيجة سيئة، ولا تُقارن بنسب الفروع الأخرى. «الخام»: قبل إعادة التأمين، و«الصافية»: بعدها.",
    en: "Out of every 100 dinars of life insurance premiums, the benefits paid and the money set aside for policyholders. Customers' savings count here, so a high ratio is not necessarily bad, and it cannot be compared with other lines. “Gross”: before reinsurance; “net”: after.",
  },
  cession: {
    fr: "Pour 100 dinars de primes acquises, la part que la compagnie verse à ses réassureurs pour qu'ils prennent en charge une partie des risques. Un taux élevé protège mieux contre les gros sinistres, mais la compagnie garde moins de primes. Il n'y a donc pas de bon niveau unique : il dépend de la branche, par exemple l'incendie ou le transport.",
    ar: "من كل 100 دينار من الأقساط المكتسبة، الجزء الذي تدفعه الشركة لمعيدي التأمين ليتحملوا قسمًا من الأخطار. النسبة المرتفعة تحمي أكثر من الحوادث الكبيرة، لكن الشركة تحتفظ بأقساط أقل. لذلك لا يوجد مستوى مثالي واحد: فهو يختلف حسب الفرع، مثل الحريق أو النقل.",
    en: "Out of every 100 dinars of earned premiums, the share the company pays its reinsurers to take on part of the risks. A high rate gives more protection against large claims, but the company keeps less of the premiums. There is therefore no single right level: it depends on the line of business, for example fire or marine.",
  },
  solvabilite: {
    fr: "Les fonds dont la compagnie dispose pour faire face aux imprévus, comparés au minimum exigé. À 100 %, elle a juste le minimum ; à 200 %, le double. Plus il est élevé, plus la marge de sécurité est grande. C'est une estimation de l'observatoire à partir des comptes publiés, pas un chiffre officiel.",
    ar: "الأموال التي تملكها الشركة لمواجهة الطوارئ مقارنةً بالحد الأدنى المطلوب. عند 100 % تملك الحد الأدنى فقط، وعند 200 % ضعفه. وكلما ارتفعت النسبة كبر هامش الأمان. وهي تقدير من المرصد انطلاقًا من الحسابات المنشورة، وليست رقمًا رسميًا.",
    en: "The funds the company holds to cope with the unexpected, compared with the required minimum. At 100% it holds just the minimum; at 200%, twice as much. The higher it is, the larger the safety margin. This is the observatory's estimate from published accounts, not an official figure.",
  },
  rt_pa: {
    fr: "Pour 100 dinars de primes acquises, ce que gagne ou perd le métier d'assurance : primes, moins sinistres et frais, après réassurance, avec la part des revenus des placements qui lui revient, avant impôt. Négatif, le métier d'assurance perd de l'argent. Plus il est élevé, mieux c'est.",
    ar: "ما يربحه أو يخسره نشاط التأمين من كل 100 دينار من الأقساط المكتسبة: الأقساط بعد طرح الحوادث والمصاريف وبعد إعادة التأمين، مع نصيبه من مداخيل التوظيفات، وقبل الضريبة. وإذا كانت النسبة سلبية فنشاط التأمين يخسر. وكلما ارتفعت كان ذلك أفضل.",
    en: "Out of every 100 dinars of earned premiums, what the insurance business itself makes or loses: premiums less claims and expenses, after reinsurance, with its share of investment income, before tax. If negative, the insurance business loses money. The higher, the better.",
  },
  part: {
    fr: "Sur 100 dinars de primes de toutes les compagnies du marché, ce que cette compagnie encaisse à elle seule. Elle mesure la taille, pas la rentabilité : on peut être grand et gagner peu.",
    ar: "من كل 100 دينار من أقساط جميع شركات السوق، ما تجمعه هذه الشركة وحدها. وهي تقيس الحجم لا المردودية: قد تكون الشركة كبيرة وربحها قليل.",
    en: "Out of every 100 dinars of premiums across all companies in the market, what this company alone collects. It measures size, not profitability: a company can be large and earn little.",
  },
  croissance: {
    fr: "De combien les primes émises ont augmenté ou baissé par rapport à l'année précédente. La hausse des prix y compte : si elle est inférieure à l'inflation, la croissance réelle est négative.",
    ar: "نسبة ارتفاع الأقساط المصدرة أو انخفاضها مقارنة بالسنة السابقة. ويدخل فيها ارتفاع الأسعار: فإذا كانت أقل من نسبة التضخم فالنمو الحقيقي سلبي.",
    en: "How much written premiums rose or fell compared with the previous year. Price rises are included: if it is below inflation, real growth is negative.",
  },
  plac_pt: {
    fr: "Les provisions techniques sont l'argent que la compagnie doit garder pour payer ses assurés. Ce rapport dit combien de fois ses placements les couvrent : à 1, ils sont juste égaux ; au-dessus de 1, les placements les dépassent. Provisions comptées avant réassurance.",
    ar: "المدخرات الفنية هي الأموال التي يجب أن تحتفظ بها الشركة لتسديد حقوق المؤمَّن لهم. وتبيّن هذه النسبة كم مرة تغطيها توظيفات الشركة: عند 1 تكون مساوية لها تمامًا، وفوق 1 تتجاوزها. وتُحتسب المدخرات قبل إعادة التأمين.",
    en: "Technical provisions are the money the company must keep to pay its policyholders. This ratio says how many times its investments cover them: at 1, they are just equal; above 1, investments exceed them. Provisions are counted before reinsurance.",
  },
  taux_is: {
    fr: "Pour 100 dinars de bénéfice avant impôt, ce que la compagnie paie réellement d'impôt sur les sociétés. Il peut s'écarter du taux fixé par la loi, car le bénéfice imposable n'est pas exactement le bénéfice comptable.",
    ar: "من كل 100 دينار من الربح قبل الضريبة، ما تدفعه الشركة فعلًا من الضريبة على الشركات. وقد يختلف عن النسبة التي يحددها القانون لأن الربح الخاضع للضريبة ليس بالضبط الربح المحاسبي.",
    en: "Out of every 100 dinars of profit before tax, what the company is actually charged in corporate tax. It can differ from the rate set by law, because taxable profit is not exactly accounting profit.",
  },
  rentabilite_brute: {
    fr: "Comme le ROE, mais avant impôt : ce que rapportent 100 dinars de capitaux propres avant de payer l'impôt sur les sociétés. Il permet de comparer des compagnies qui ne paient pas le même impôt.",
    ar: "مثل مردودية الأموال الذاتية لكن قبل الضريبة: ما تدرّه كل 100 دينار من الأموال الذاتية قبل دفع الضريبة على الشركات. وتسمح بمقارنة شركات لا تدفع الضريبة نفسها.",
    en: "Like ROE, but before tax: what every 100 dinars of equity bring in before corporate tax. It makes it possible to compare companies that do not pay the same tax.",
  },
  creances_pe: {
    fr: "L'argent que l'on doit encore à la compagnie (assurés, agents, courtiers, réassureurs et autres), comparé aux primes émises de l'année. À 30 %, il lui reste à encaisser l'équivalent de 30 dinars pour 100 dinars de primes. Plus il est bas, mieux elle encaisse.",
    ar: "الأموال التي ما زالت مستحقة للشركة (المؤمَّن لهم والوكلاء والسماسرة ومعيدو التأمين وغيرهم) مقارنة بالأقساط المصدرة خلال السنة. عند 30 % يبقى لها ما يعادل 30 دينارًا من كل 100 دينار من الأقساط. وكلما انخفضت النسبة كان الاستخلاص أفضل.",
    en: "The money still owed to the company (policyholders, agents, brokers, reinsurers and others), compared with the year's written premiums. At 30%, it still has the equivalent of 30 dinars to collect for every 100 dinars of premiums. The lower it is, the better it collects.",
  },
  immo_fp: {
    fr: "La part des fonds propres immobilisée dans ce qui sert à travailler : logiciels, matériel, installations. Cet argent n'est pas disponible pour payer les assurés. Plus il est bas, plus les fonds propres restent libres. Valeurs après amortissement, c'est-à-dire usure déduite.",
    ar: "جزء الأموال الذاتية المجمَّد في وسائل العمل: البرمجيات والمعدات والتجهيزات. وهذه الأموال ليست متاحة لتسديد حقوق المؤمَّن لهم. وكلما انخفضت النسبة بقيت الأموال الذاتية أكثر حرية. والقيم بعد الاستهلاكات، أي بعد طرح التقادم.",
    en: "The share of equity tied up in what is used to work: software, equipment, installations. This money is not available to pay policyholders. The lower it is, the more equity stays free. Values are after depreciation, that is, net of wear.",
  },
  immo_brut_fp: {
    fr: "Le même rapport, mais avec le prix d'achat des logiciels, du matériel et des installations, avant amortissement. Il montre l'effort d'investissement accumulé, même quand les équipements sont anciens.",
    ar: "النسبة نفسها لكن بثمن شراء البرمجيات والمعدات والتجهيزات، قبل الاستهلاكات. وهي تبيّن مجهود الاستثمار المتراكم حتى عندما تكون التجهيزات قديمة.",
    en: "The same ratio, but using the purchase price of software, equipment and installations, before depreciation. It shows the accumulated investment effort, even when the equipment is old.",
  },
  effectifs: {
    fr: "Le nombre de personnes employées par la compagnie. Les agents généraux et les courtiers, qui sont indépendants, n'en font normalement pas partie.",
    ar: "عدد الأشخاص الذين تشغّلهم الشركة. ولا يشمل عادةً الوكلاء العامين والسماسرة لأنهم مستقلون.",
    en: "The number of people employed by the company. General agents and brokers, who are independent, are normally not included.",
  },
  "effectifs.croissance": {
    fr: "De combien le nombre d'employés a augmenté ou baissé par rapport à l'année précédente. À lire avec la croissance des primes : si les primes montent plus vite, chaque employé en gère davantage.",
    ar: "نسبة ارتفاع عدد الأعوان أو انخفاضه مقارنة بالسنة السابقة. وتُقرأ مع نمو الأقساط: فإذا ارتفعت الأقساط بسرعة أكبر أصبح كل عون يدير أكثر منها.",
    en: "How much the number of employees rose or fell compared with the previous year. Read it with premium growth: if premiums rise faster, each employee handles more of them.",
  },
  masse_salariale: {
    fr: "Tout ce que le personnel coûte à la compagnie sur l'année, en dinars : salaires, primes et cotisations sociales. Une grande compagnie a logiquement une masse salariale plus élevée : pour comparer, regardez plutôt le coût moyen par salarié.",
    ar: "كل ما يكلّفه الأعوان للشركة خلال السنة بالدينار: الأجور والمنح والمساهمات الاجتماعية. ومن الطبيعي أن تكون كتلة الأجور أكبر في شركة كبيرة: وللمقارنة يُستحسن النظر إلى متوسط الكلفة لكل عون.",
    en: "Everything staff cost the company over the year, in dinars: salaries, bonuses and social contributions. A large company naturally has a larger payroll: to compare, look at the average cost per employee instead.",
  },
  cout_moyen_salarie: {
    fr: "La masse salariale divisée par le nombre d'employés, en dinars par an. Ce n'est pas le salaire reçu : les cotisations payées par la compagnie y sont comptées.",
    ar: "كتلة الأجور مقسومة على عدد الأعوان، بالدينار في السنة. وهي ليست الأجر المقبوض: إذ تشمل المساهمات الاجتماعية التي تدفعها الشركة.",
    en: "Payroll divided by the number of employees, in dinars per year. It is not the salary received: the contributions paid by the company are included.",
  },
  part_personnel: {
    fr: "Pour 100 dinars de charges de fonctionnement de la compagnie, ce qui va au personnel. Le reste va aux autres charges, comme les loyers, les services achetés ou les impôts et taxes, selon le détail publié par chaque compagnie.",
    ar: "من كل 100 دينار من أعباء تسيير الشركة، ما يذهب إلى الأعوان. ويذهب الباقي إلى الأعباء الأخرى، مثل الإيجارات والخدمات المشتراة والضرائب والأداءات، حسب التفصيل الذي تنشره كل شركة.",
    en: "Out of every 100 dinars of the company's operating expenses, what goes to staff. The rest goes to other expenses, such as rent, purchased services or taxes, according to the breakdown each company publishes.",
  },
  primes_par_salarie: {
    fr: "Les primes émises dans l'année divisées par le nombre d'employés, en dinars. Un montant élevé peut venir d'une bonne productivité, mais aussi d'une compagnie qui passe surtout par des agents, des courtiers ou une banque.",
    ar: "الأقساط المصدرة خلال السنة مقسومة على عدد الأعوان، بالدينار. وقد يعود المبلغ المرتفع إلى إنتاجية جيدة، أو إلى أن الشركة تبيع خاصة عبر الوكلاء أو السماسرة أو أحد البنوك.",
    en: "The year's written premiums divided by the number of employees, in dinars. A high amount can come from good productivity, but also from a company that sells mainly through agents, brokers or a bank.",
  },
  solde_reass: {
    fr: "Pour 100 dinars de primes acquises, ce que la réassurance a rapporté ou coûté une fois tout compté : sinistres et commissions reçus des réassureurs, moins les primes qui leur ont été payées. Un chiffre négatif est le prix normal d'une protection ; il devient positif l'année d'un gros sinistre.",
    ar: "من كل 100 دينار من الأقساط المكتسبة، ما عادت به إعادة التأمين أو ما كلّفته بعد احتساب كل شيء: الحوادث والعمولات المقبوضة من معيدي التأمين ناقص الأقساط المدفوعة لهم. والرقم السالب هو الثمن العادي للحماية، ويصبح موجبًا سنة وقوع حادث كبير.",
    en: "Out of every 100 dinars of earned premiums, what reinsurance brought in or cost overall: claims and commissions received from reinsurers, less the premiums paid to them. A negative figure is the normal price of protection; it turns positive in a year with a large claim.",
  },
  sp_reass: {
    fr: "Pour 100 dinars de primes cédées, les sinistres pris en charge par les réassureurs. Au-dessus de 100 %, ils ont payé plus de sinistres qu'ils n'ont reçu de primes. Ce ratio bouge beaucoup d'une année à l'autre.",
    ar: "من كل 100 دينار من الأقساط المسندة، ما تحمّله معيدو التأمين من حوادث. فوق 100 % دفعوا حوادث أكثر مما قبضوا من أقساط. وتتغير هذه النسبة كثيرًا من سنة إلى أخرى.",
    en: "Out of every 100 dinars of ceded premiums, the claims borne by reinsurers. Above 100%, they paid more in claims than they received in premiums. This ratio moves a lot from one year to the next.",
  },
  com_reass: {
    fr: "Pour 100 dinars de primes cédées, la commission que les réassureurs reversent à la compagnie pour ses frais. Plus elle est élevée, moins la réassurance coûte cher.",
    ar: "من كل 100 دينار من الأقساط المسندة، العمولة التي يعيدها معيدو التأمين إلى الشركة مقابل مصاريفها. وكلما ارتفعت كانت إعادة التأمين أقل كلفة.",
    en: "Out of every 100 dinars of ceded premiums, the commission reinsurers pay back to the company for its expenses. The higher it is, the cheaper reinsurance is.",
  },
  poids: {
    fr: "Part de cette branche dans les primes de la compagnie. Une branche très lourde rend le résultat dépendant d'elle.",
    ar: "حصة هذا الفرع من أقساط الشركة. وإذا كان الفرع كبيرًا جدًا أصبحت النتيجة رهينة له.",
    en: "Share of this line in the company's premiums. A very heavy line makes the result depend on it.",
  },
  acquisition: {
    fr: "Pour 100 dinars de primes acquises, ce que coûte la vente des contrats : surtout les commissions des agents, des courtiers et des banques.",
    ar: "من كل 100 دينار من الأقساط المكتسبة، كلفة بيع العقود: خاصة عمولات الوكلاء والسماسرة والبنوك.",
    en: "Out of every 100 dinars of earned premiums, the cost of selling policies: mainly commissions to agents, brokers and banks.",
  },
  administration: {
    fr: "Pour 100 dinars de primes acquises, ce que coûte la gestion des contrats : personnel, informatique, locaux et autres frais de fonctionnement.",
    ar: "من كل 100 دينار من الأقساط المكتسبة، كلفة إدارة العقود: الأعوان والإعلامية والمقرات وغيرها من مصاريف التسيير.",
    en: "Out of every 100 dinars of earned premiums, the cost of managing policies: staff, IT, premises and other running costs.",
  },
  psap_pa: {
    fr: "L'argent mis de côté pour les sinistres déjà arrivés mais pas encore payés, comparé aux primes de l'année. 100 % veut dire une année de primes en réserve. La branche automobile, avec ses dossiers corporels longs, fait monter ce ratio.",
    ar: "الأموال المرصودة للحوادث التي وقعت ولم تُدفع بعد، مقارنة بأقساط السنة. 100 % تعني ما يعادل أقساط سنة كاملة. ويرفع فرع السيارات هذه النسبة بسبب طول ملفات الأضرار البدنية.",
    en: "Money set aside for claims that have happened but are not yet paid, compared with the year's premiums. 100% means one year of premiums in reserve. Motor insurance, with its long bodily injury files, pushes this ratio up.",
  },
  creances_assures: {
    fr: "Pour 100 dinars de primes émises, ce que les assurés et les intermédiaires doivent encore à la compagnie. Plus il est bas, mieux les primes rentrent.",
    ar: "من كل 100 دينار من الأقساط المصدرة، ما زال بذمة المؤمَّن لهم والوسطاء لفائدة الشركة. وكلما انخفضت النسبة كان الاستخلاص أفضل.",
    en: "Out of every 100 dinars of written premiums, what policyholders and intermediaries still owe the company. The lower it is, the better premiums are collected.",
  },
  creances_reass: {
    fr: "Ce que les réassureurs doivent à la compagnie, comparé à ses fonds propres. Un chiffre élevé veut dire que sa solidité dépend aussi de la leur.",
    ar: "ما يدين به معيدو التأمين للشركة مقارنة بأموالها الذاتية. والرقم المرتفع يعني أن متانتها مرتبطة أيضًا بمتانتهم.",
    en: "What reinsurers owe the company, compared with its equity. A high figure means its strength also depends on theirs.",
  },
  plac: {
    fr: "Sur 100 dinars placés, la part mise dans cette catégorie. La répartition montre si la compagnie cherche la sécurité (obligations, dépôts) ou accepte plus de variations (actions, participations).",
    ar: "من كل 100 دينار موظفة، الحصة الموجهة إلى هذا الصنف. ويبيّن التوزيع هل تبحث الشركة عن الأمان (سندات وودائع) أم تقبل تقلبات أكبر (أسهم ومساهمات).",
    en: "Out of every 100 dinars invested, the share placed in this category. The mix shows whether the company seeks safety (bonds, deposits) or accepts more variation (shares, holdings).",
  },
  fp_bilan: {
    fr: "Pour 100 dinars au bilan, la part qui appartient à la compagnie elle-même. Le reste est dû, surtout aux assurés. Plus c'est élevé, plus elle peut absorber une mauvaise année.",
    ar: "من كل 100 دينار في الموازنة، الجزء الذي تملكه الشركة نفسها. أما الباقي فهو مستحق خاصة للمؤمَّن لهم. وكلما ارتفعت النسبة زادت قدرتها على تحمّل سنة صعبة.",
    en: "Out of every 100 dinars on the balance sheet, the part that belongs to the company itself. The rest is owed, mainly to policyholders. The higher it is, the better it can absorb a bad year.",
  },
  fp_capital: {
    fr: "Les fonds propres comparés au capital versé par les actionnaires. À 3, la compagnie a accumulé en bénéfices gardés deux fois son capital de départ. Sous 1, elle a perdu une partie de son capital.",
    ar: "الأموال الذاتية مقارنة برأس المال الذي دفعه المساهمون. عند 3 تكون الشركة قد راكمت من الأرباح المحتفظ بها ضعف رأس مالها. وتحت 1 تكون قد خسرت جزءًا منه.",
    en: "Equity compared with the capital paid in by shareholders. At 3, the company has built up twice its initial capital in retained profits. Below 1, it has lost part of its capital.",
  },
  pt_fp: {
    fr: "Combien de dinars la compagnie doit à ses assurés pour chaque dinar de fonds propres. Il est naturellement plus élevé en assurance vie, où elle garde l'épargne longtemps.",
    ar: "كم دينارًا تدين به الشركة للمؤمَّن لهم مقابل كل دينار من أموالها الذاتية. وهو أعلى بطبيعته في التأمين على الحياة حيث تُحفظ المدخرات طويلًا.",
    en: "How many dinars the company owes its policyholders for each dinar of equity. It is naturally higher in life insurance, where savings are kept for a long time.",
  },
};

/** « combine.auto » et « combine.nv » : même texte ; en vie, le S/P contient l'épargne des assurés. */
export function indHint(code: string, locale: SiteLocale): string | undefined {
  const key = code in HINTS ? code : /^sp_.*\.vie$/.test(code) ? "sp_vie" : code.split(".")[0]!;
  return HINTS[key]?.[locale];
}

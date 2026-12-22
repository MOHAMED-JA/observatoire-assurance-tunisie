// Dispositions à retenir du code des assurances : explications rédigées à partir des deux versions publiées par le CGA.
// Chaque extrait est recopié du texte officiel ; tests/unit/code-provisions.test.ts vérifie qu'il s'y trouve encore.
import type { RegBlock } from "./types";

type L10n = Record<"fr" | "ar", string>;

export const CODE_SLUG = "code-assurances";
export const THEMES = ["souscrire", "payer", "sinistre", "indemnite", "litige", "vie", "auto", "construction", "acteurs", "takaful"] as const;
export type ProvisionTheme = (typeof THEMES)[number];

export interface Delay { quoi: L10n; delai: L10n }
export interface Provision {
  num: string;
  theme: ProvisionTheme;
  titre: L10n;
  texte: L10n;
  extrait: L10n;
  delais?: Delay[];
  /** l'article a été touché par la loi de finances 2025 (voir LF2025) */
  lf2025?: true;
}

/** Loi de finances 2025, article 18 : le fonds de garantie devient un compte du Trésor. */
export const LF2025 = { slug: "loi-2024-48-art3", num: "18", extrait: "تلغى أحكام الفصول 172 ومن 174 إلى 176 من مجلة التأمين" };

export const PROVISIONS: Provision[] = [
  {
    num: "2", theme: "souscrire",
    titre: { fr: "Un contrat lisible, des changements signés", ar: "عقد واضح وتغييرات ممضاة" },
    texte: {
      fr: "Le contrat est écrit en caractères apparents. Tout changement passe par un avenant signé des deux parties. En attendant le contrat, une note de couverture peut déjà engager l'assureur et l'assuré.",
      ar: "يُحرَّر العقد بأحرف بارزة، وكل تغيير يتم بملحق يمضيه الطرفان. وقبل تسليم العقد، يمكن لمذكرة تغطية أن تُلزم المؤمِّن والمؤمَّن له.",
    },
    extrait: { fr: "Le contrat d'assurance est rédigé en caractères apparents.", ar: "يحرر عقد التأمين بأحرف بارزة" },
  },
  {
    num: "8", theme: "souscrire",
    titre: { fr: "Mentir sur le risque peut annuler le contrat", ar: "التصريح الكاذب بالخطر قد يبطل العقد" },
    texte: {
      fr: "Une omission ou une fausse déclaration volontaire annule le contrat, mais c'est à l'assureur de prouver la mauvaise foi. Si l'erreur est involontaire : avant un sinistre, l'assureur peut résilier, sauf si l'assuré accepte une prime plus élevée ; après un sinistre, il réduit l'indemnité en proportion de la prime payée.",
      ar: "الكتمان أو التصريح الكاذب عن عمد يبطل العقد، لكن على المؤمِّن إثبات سوء النية. أما إذا كان الخطأ غير متعمد: فقبل وقوع حادث يمكن للمؤمِّن فسخ العقد ما لم يقبل المؤمَّن له قسطا أعلى، وبعد الحادث يخفّض التعويض بنسبة القسط المدفوع.",
    },
    extrait: { fr: "que lorsque l'assureur prouve la mauvaise foi de l'assuré", ar: "إذا أقام المؤمن الدليل على سوء نية المؤمن له" },
    delais: [{ quoi: { fr: "Erreur involontaire découverte avant sinistre : résiliation possible par l'assureur, après notification", ar: "خطأ غير متعمد اكتُشف قبل الحادث: إمكانية الفسخ من المؤمِّن بعد الإعلام" }, delai: { fr: "10 jours", ar: "10 أيام" } }],
  },
  {
    num: "12", theme: "souscrire",
    titre: { fr: "Les clauses qui ne valent rien", ar: "شروط لا قيمة لها" },
    texte: {
      fr: "Sont nulles : une nullité, une déchéance ou une exclusion qui n'est pas écrite en caractères très apparents ; la perte de la garantie pour un simple retard à prévenir les autorités ou à remettre des documents ; et la perte générale de la garantie pour infraction à une loi, sauf crime ou délit intentionnel.",
      ar: "تعتبر ملغاة: حالات البطلان أو السقوط أو الاستثناء التي لم تُكتب بشكل ظاهر جدا، وسقوط الحق لمجرد التأخير في إعلام السلط أو في تقديم الوثائق، وسقوط الحق بصفة عامة عند مخالفة القانون إلا إذا كانت جناية أو جنحة قصدية.",
    },
    extrait: { fr: "non mentionnées en caractères très apparents", ar: "كل شرط لم يبرز بشكل ظاهر جدا" },
  },
  {
    num: "43", theme: "souscrire",
    titre: { fr: "Assurance proposée par un organisme à son profit", ar: "تأمين تقترحه مؤسسة لفائدتها" },
    texte: {
      fr: "Quand un organisme propose, par convention avec un assureur, une assurance dont il est le bénéficiaire, il doit remettre à l'assuré une notice : nom et adresse de l'assureur, durée, risques couverts et risques exclus.",
      ar: "إذا اقترحت مؤسسة، بمقتضى اتفاقية مع مؤمِّن، تأمينا تعود منفعته إليها، فعليها أن تسلم للمؤمَّن له مذكرة تبيّن اسم المؤمِّن وعنوانه ومدة التأمين والأخطار المشمولة وغير المشمولة.",
    },
    extrait: { fr: "doit remettre à l'assuré une notice", ar: "أن تسلم للمؤمن له مذكرة" },
  },
  {
    num: "11", theme: "payer",
    titre: { fr: "Prime impayée : d'abord une lettre, puis la suspension", ar: "قسط غير مدفوع: إنذار أولا ثم إيقاف العقد" },
    texte: {
      fr: "La garantie ne s'arrête pas le jour de l'impayé. L'assureur doit envoyer une mise en demeure par lettre recommandée ; la suspension commence ensuite, puis l'assureur peut résilier ou agir en justice. Si l'assuré paie ses arriérés, le contrat reprend le lendemain.",
      ar: "لا يتوقف الضمان يوم حلول الأجل. على المؤمِّن توجيه إنذار برسالة مضمونة الوصول، ثم يبدأ الإيقاف، وبعده يمكنه الفسخ أو التقاضي. وإذا دُفعت الأقساط المتخلدة، يستأنف العقد مفعوله من اليوم الموالي.",
    },
    extrait: { fr: "La suspension ne prend effet que vingt jours après l'envoi", ar: "ولا يكون للإيقاف مفعول إلا بعد مرور عشرين يوما على توجيه إنذار بالدفع" },
    delais: [
      { quoi: { fr: "Prime impayée : la suspension prend effet après l'envoi de la mise en demeure", ar: "قسط غير مدفوع: يبدأ الإيقاف بعد توجيه الإنذار" }, delai: { fr: "20 jours", ar: "20 يوما" } },
      { quoi: { fr: "Prime toujours impayée : l'assureur peut résilier, après ces 20 jours", ar: "تواصل عدم الدفع: يمكن للمؤمِّن الفسخ بعد انقضاء العشرين يوما" }, delai: { fr: "10 jours", ar: "10 أيام" } },
    ],
  },
  {
    num: "9", theme: "payer",
    titre: { fr: "Le risque change, la prime aussi", ar: "إذا تغيّر الخطر تغيّر القسط" },
    texte: {
      fr: "Si le risque s'aggrave, dans un cas prévu au contrat, l'assureur peut augmenter la prime ; si l'assuré refuse, il peut résilier. Si le risque diminue, c'est l'assuré qui peut demander une baisse et, en cas de refus, résilier. L'assureur qui continue d'encaisser les primes en connaissant l'aggravation ne peut plus l'invoquer.",
      ar: "إذا تفاقم الخطر في حالة ينص عليها العقد، يمكن للمؤمِّن الترفيع في القسط، وله الفسخ إن رفض المؤمَّن له. وإذا تقلص الخطر، يمكن للمؤمَّن له طلب التخفيض والفسخ عند الرفض. والمؤمِّن الذي يواصل قبول الأقساط مع علمه بالتفاقم لا يمكنه الاحتجاج به.",
    },
    extrait: { fr: "En cas de diminution des risques en cours de contrat, l'assuré a le droit de demander une diminution de la prime", ar: "ويحق للمؤمن له في حالة تقلص المخاطر أثناء سريان العقد طلب تخفيض قسط التأمين" },
    delais: [{ quoi: { fr: "Hausse ou baisse de prime refusée : résiliation, après notification", ar: "رفض الترفيع أو التخفيض في القسط: الفسخ بعد الإعلام" }, delai: { fr: "30 jours", ar: "30 يوما" } }],
  },
  {
    num: "5", theme: "payer",
    titre: { fr: "Résilier son contrat chaque année", ar: "فسخ العقد كل سنة" },
    texte: {
      fr: "Si le contrat dure plus d'un an, l'assuré peut le résilier à chaque échéance annuelle, à condition de prévenir à temps : par huissier notaire, par lettre recommandée avec accusé de réception, par un autre moyen prévu au contrat, ou par déclaration aux bureaux de l'assureur contre récépissé. L'assurance vie suit ses propres règles.",
      ar: "إذا تجاوزت مدة العقد سنة، يمكن للمؤمَّن له فسخه عند كل حلول أجل سنوي بشرط الإعلام في الأجل: بواسطة عدل منفذ، أو برسالة مضمونة الوصول مع الإعلام بالبلوغ، أو بأي وسيلة أخرى ينص عليها العقد، أو بتصريح بمكاتب المؤمِّن مقابل وصل. وللتأمين على الحياة أحكامه الخاصة.",
    },
    extrait: { fr: "en prévenant l'assureur au moins deux mois avant la date d'échéance", ar: "وقبل انتهاء السنة الجارية بشهرين على الأقل" },
    delais: [{ quoi: { fr: "Résiliation annuelle : prévenir avant l'échéance", ar: "الفسخ السنوي: الإعلام قبل حلول الأجل" }, delai: { fr: "2 mois au moins", ar: "شهران على الأقل" } }],
  },
  {
    num: "22", theme: "payer",
    titre: { fr: "Vente de la voiture, décès de l'assuré", ar: "بيع السيارة أو وفاة المؤمَّن له" },
    texte: {
      fr: "En cas de décès ou de vente du bien, l'assurance continue au profit de l'héritier ou de l'acheteur. Exception, le véhicule vendu : son contrat est suspendu, puis résilié de plein droit, sauf accord entre l'assureur et l'acheteur. Le vendeur doit donner la date de vente à l'assureur par lettre recommandée. La suspension ne peut pas être opposée aux victimes d'un accident.",
      ar: "عند وفاة المؤمَّن له أو بيع الشيء المؤمَّن عليه، يتواصل التأمين لفائدة الوارث أو المشتري. ويُستثنى من ذلك بيع العربة: يتوقف عقدها ثم يُفسخ وجوبا، إلا إذا تم الاتفاق على استئنافه. وعلى البائع إعلام المؤمِّن بتاريخ البيع برسالة مضمونة الوصول. ولا يمكن معارضة ضحايا الحوادث بهذا الإيقاف.",
    },
    extrait: { fr: "le contrat d'assurance est suspendu de plein droit dix jours après la date d'aliénation", ar: "يتوقف وجوبا في حالة التفويت في عربة ذات محرك بعد عشرة أيام من تاريخ التفويت" },
    delais: [
      { quoi: { fr: "Véhicule vendu : contrat suspendu après la vente", ar: "بيع عربة: إيقاف العقد بعد البيع" }, delai: { fr: "10 jours", ar: "10 أيام" } },
      { quoi: { fr: "Véhicule vendu : contrat résilié après la vente, sans accord", ar: "بيع عربة: فسخ العقد بعد البيع في غياب اتفاق" }, delai: { fr: "2 mois", ar: "شهران" } },
    ],
  },
  {
    num: "7", theme: "sinistre",
    titre: { fr: "Déclarer à temps", ar: "التصريح في الآجال" },
    texte: {
      fr: "L'assuré doit payer la prime, répondre loyalement au formulaire de risque, signaler ce qui change et déclarer tout sinistre. Ces délais peuvent être prolongés d'un commun accord. La force majeure protège l'assuré qui prouve qu'il n'a pas pu déclarer à temps. Pour l'assurance vie, seule l'obligation de répondre loyalement s'applique.",
      ar: "على المؤمَّن له دفع القسط والإجابة بأمانة عن مطبوعة الخطر والإعلام بكل تغيير وبكل حادث. ويمكن التمديد في هذه الآجال باتفاق الطرفين. والقوة القاهرة تحمي من يثبت أنه استحال عليه التصريح في الأجل. وفي التأمين على الحياة لا ينطبق إلا واجب الإجابة بأمانة.",
    },
    extrait: { fr: "au plus tard dans un délai ne dépassant pas cinq jours ouvrés", ar: "في أجل لا يتجاوز خمسة أيام عمل من تاريخ علمه بالحادث" },
    delais: [
      { quoi: { fr: "Déclarer un sinistre à l'assureur", ar: "التصريح بحادث لدى المؤمِّن" }, delai: { fr: "5 jours ouvrés", ar: "5 أيام عمل" } },
      { quoi: { fr: "Déclarer un vol", ar: "التصريح بسرقة" }, delai: { fr: "2 jours ouvrés", ar: "يومان" } },
      { quoi: { fr: "Déclarer la mort de bétail", ar: "التصريح بهلاك الماشية" }, delai: { fr: "24 heures", ar: "24 ساعة" } },
      { quoi: { fr: "Signaler une circonstance nouvelle qui change le risque", ar: "التصريح بظروف جديدة تغيّر الخطر" }, delai: { fr: "8 jours", ar: "8 أيام" } },
    ],
  },
  {
    num: "18", theme: "sinistre",
    titre: { fr: "Deux assurances pour le même risque", ar: "تأمينان لنفس الخطر" },
    texte: {
      fr: "Celui qui assure la même chose contre le même risque chez plusieurs assureurs doit le dire tout de suite à chacun, avec le nom de l'autre assureur et la somme assurée. Sans fraude, tous les contrats sont valables, chacun pour sa part, sans dépasser la valeur du bien.",
      ar: "من يؤمِّن نفس المصلحة ضد نفس الخطر لدى عدة مؤمِّنين عليه إعلام كل واحد منهم حالا، مع ذكر اسم المؤمِّن الآخر والمبلغ المؤمَّن عليه. وفي غياب الغش تكون كل العقود نافذة، كل بقدر حصته، دون تجاوز قيمة الشيء.",
    },
    extrait: { fr: "sans que l'ensemble des indemnités dépasse la valeur de la chose assurée", ar: "على أن لا تتجاوز جملة التعويضات قيمة الشيء المؤمن عليه" },
  },
  {
    num: "10", theme: "indemnite",
    titre: { fr: "L'assureur doit payer dans le délai convenu", ar: "على المؤمِّن الدفع في الأجل المتفق عليه" },
    texte: {
      fr: "L'indemnité est due dans le délai fixé au contrat, dans la limite de la somme assurée. En cas de retard, des intérêts au taux légal courent automatiquement. Même s'il est réassuré, l'assureur reste seul responsable envers l'assuré.",
      ar: "يُدفع التعويض في الأجل المحدد بالعقد وفي حدود المبلغ المؤمَّن عليه. وعند التأخير تُحتسب فوائض بالنسبة القانونية بصفة آلية. وحتى إذا أعاد المؤمِّن التأمين، يبقى وحده مسؤولا تجاه المؤمَّن له.",
    },
    extrait: { fr: "Les sommes non versées produisent intérêts de plein droit au taux de l'intérêt légal", ar: "وتنتج المبالغ غير المدفوعة وجوبا فوائض تحتسب بنسبة الفائض القانوني" },
  },
  {
    num: "16", theme: "indemnite",
    titre: { fr: "L'assurance répare, elle n'enrichit pas", ar: "التأمين يعوّض ولا يُثري" },
    texte: {
      fr: "L'indemnité ne dépasse pas la valeur du bien au moment du sinistre. Les pertes dues à un défaut propre du bien ne sont pas à la charge de l'assureur.",
      ar: "لا يتجاوز التعويض قيمة الشيء زمن وقوع الحادث. ولا يتحمل المؤمِّن الخسائر الناجمة عن عيب في الشيء نفسه.",
    },
    extrait: { fr: "ne peut pas dépasser le montant de la valeur de la chose assurée au moment du sinistre", ar: "لا يجوز أن يتجاوز مبلغ التعويض قيمة الشيء المؤمن عليه زمن وقوع الحادث" },
  },
  {
    num: "17", theme: "indemnite",
    titre: { fr: "Bien sous-assuré : la règle proportionnelle", ar: "التأمين الناقص: قاعدة النسبية" },
    texte: {
      fr: "Si le contrat le prévoit et que le bien vaut plus que la somme garantie, l'assuré garde une part du dommage à sa charge. L'assureur doit alors joindre au contrat une notice qui explique cette règle.",
      ar: "إذا نص العقد على ذلك وكانت قيمة الشيء تفوق المبلغ المضمون، يتحمل المؤمَّن له حصة نسبية من الضرر. وعلى المؤمِّن عندئذ إرفاق العقد بمذكرة تفسر هذه القاعدة.",
    },
    extrait: { fr: "elle doit faire l'objet d'une notice explicative adressée à l'assuré", ar: "يجب أن تكون موضوع مذكرة تفسر محتواها توجه للمؤمن له" },
  },
  {
    num: "26", theme: "indemnite",
    titre: { fr: "La victime peut s'adresser directement à l'assureur", ar: "للمتضرر مطالبة المؤمِّن مباشرة" },
    texte: {
      fr: "Le tiers lésé peut agir directement contre l'assureur du responsable, dans la limite de son dommage et de la garantie prévue au contrat.",
      ar: "يمكن للغير المتضرر مطالبة مؤمِّن المسؤول مباشرة، في حدود ضرره وقيمة التأمين المحددة بالعقد.",
    },
    extrait: { fr: "le tiers lésé a le droit d'agir directement contre l'assureur", ar: "للمتضرر الحق في مطالبة المؤمن مباشرة" },
  },
  {
    num: "13", theme: "litige",
    titre: { fr: "Quel tribunal saisir ?", ar: "أي محكمة مختصة؟" },
    texte: {
      fr: "L'assuré qui agit a le choix : tribunal de son domicile, de celui de l'assureur, du lieu où se trouvent les meubles assurés ou du lieu du dommage. L'assureur, lui, doit saisir le tribunal du domicile de l'assuré. Pour un immeuble, c'est le tribunal du lieu où il se trouve.",
      ar: "للمؤمَّن له الخيار: محكمة مقره، أو محكمة مقر المؤمِّن، أو محكمة مكان المنقولات المؤمَّنة، أو محكمة مكان الضرر. أما المؤمِّن فعليه القيام لدى محكمة مقر المؤمَّن له. وبالنسبة للعقارات تختص محكمة موقع العقار.",
    },
    extrait: { fr: "Si l'action est engagée par l'assureur, le tribunal compétent est celui du domicile de l'assuré.", ar: "فإن المحكمة المختصة هي المحكمة التي بدائرتها مقر المؤمن له" },
  },
  {
    num: "14", theme: "litige",
    titre: { fr: "Deux ans pour agir", ar: "عامان للقيام بالدعوى" },
    texte: {
      fr: "Passé ce délai, l'action née du contrat d'assurance est prescrite. Il court à partir de l'événement, ou du jour où l'intéressé a appris le sinistre s'il prouve qu'il l'ignorait. Quand un tiers réclame à l'assuré, il court à partir de l'action en justice de ce tiers ou de son indemnisation.",
      ar: "بعد هذا الأجل تسقط الدعوى الناشئة عن عقد التأمين. ويُحتسب من تاريخ الحدث، أو من يوم العلم بالحادث إذا أثبت المعني أنه كان يجهله. وإذا طالب الغير المؤمَّن له، يُحتسب من يوم قيام ذلك الغير بالدعوى أو حصوله على التعويض.",
    },
    extrait: { fr: "sont prescrites dans un délai de deux ans à compter de l'évènement qui y donne naissance", ar: "بعد مضي عامين من تاريخ الحدث الذي تولدت عنه" },
    delais: [{ quoi: { fr: "Agir en justice à propos d'un contrat d'assurance", ar: "القيام بدعوى ناشئة عن عقد تأمين" }, delai: { fr: "2 ans", ar: "عامان" } }],
  },
  {
    num: "15", theme: "litige",
    titre: { fr: "Une lettre recommandée arrête le compteur", ar: "رسالة مضمونة الوصول تقطع الأجل" },
    texte: {
      fr: "La prescription est interrompue par la désignation d'un expert après un sinistre, ou par une lettre recommandée avec accusé de réception : celle de l'assuré qui réclame son indemnité, celle de l'assureur qui réclame la prime.",
      ar: "ينقطع أجل السقوط بتعيين خبير بعد الحادث، أو برسالة مضمونة الوصول مع الإعلام بالبلوغ: من المؤمَّن له لطلب التعويض، أو من المؤمِّن لطلب القسط.",
    },
    extrait: { fr: "par l'envoi d'une lettre recommandée avec accusé de réception", ar: "بتوجيه رسالة مضمونة الوصول مع الإعلام بالبلوغ" },
  },
  {
    num: "32", theme: "vie",
    titre: { fr: "Assurance de groupe : une notice pour chaque adhérent", ar: "التأمين الجماعي: مذكرة لكل منخرط" },
    texte: {
      fr: "Le souscripteur, par exemple l'employeur, doit remettre à chaque adhérent une notice rédigée par l'assureur et l'informer par écrit des modifications. Il ne peut l'exclure que si le lien entre eux est rompu ou si l'adhérent cesse de payer. Les prestations déjà acquises restent dues.",
      ar: "على المكتتب، كالمشغّل مثلا، أن يسلم كل منخرط مذكرة يحررها المؤمِّن وأن يعلمه كتابيا بالتغييرات. ولا يمكنه حرمانه إلا إذا انتهت العلاقة بينهما أو توقف المنخرط عن الدفع. وتبقى الخدمات المستحقة سابقا واجبة الدفع.",
    },
    extrait: { fr: "Le souscripteur est tenu de remettre à l'adhérent une notice", ar: "على المكتتب أن يسلم للمنخرط مذكرة محررة من المؤمن" },
  },
  {
    num: "36", theme: "vie",
    titre: { fr: "Pas d'assurance décès sur autrui sans son accord", ar: "لا تأمين على وفاة الغير دون موافقته" },
    texte: {
      fr: "L'assurance décès prise par un tiers sur la tête d'une personne est nulle si cette personne n'a pas donné son accord par écrit avant la souscription.",
      ar: "يبطل التأمين في صورة الوفاة الذي يعقده الغير على حياة شخص إذا لم يعط هذا الشخص موافقته كتابيا قبل الاكتتاب.",
    },
    extrait: { fr: "est nulle si ce dernier n'y a pas donné son consentement par écrit", ar: "باطلا إذا لم يعط هذا الأخير موافقته كتابيا" },
  },
  {
    num: "39", theme: "vie",
    titre: { fr: "Le bénéficiaire a un droit propre", ar: "للمستفيد حق خاص" },
    texte: {
      fr: "La personne désignée au contrat reçoit directement les sommes prévues. Si le contrat vise « les héritiers » sans les nommer, chacun reçoit selon sa part d'héritage. Renoncer à la succession ne fait pas perdre l'assurance.",
      ar: "يتحصل الشخص المعين بالعقد مباشرة على المبالغ المنصوص عليها. وإذا ذكر العقد «الورثة» دون أسمائهم، ينتفع كل واحد بقدر منابه من الإرث. والتنازل عن الإرث لا يُفقد حق الانتفاع بالتأمين.",
    },
    extrait: { fr: "Le bénéficiaire désigné au contrat acquiert un droit propre et direct sur lesdites sommes.", ar: "ويكتسب المستفيد المعين بالعقد حقا خاصا ومباشرا على هذه المبالغ" },
  },
  {
    num: "41", theme: "vie",
    titre: { fr: "Assurance vie : on peut arrêter de payer", ar: "التأمين على الحياة: يمكن التوقف عن الدفع" },
    texte: {
      fr: "L'assureur ne peut pas poursuivre l'assuré pour des primes d'assurance vie : l'arrêt des paiements entraîne seulement la résiliation ou la réduction du contrat. Pour certains contrats décès, dont la vie entière, il ne peut que réduire le capital ou la rente dès que trois primes annuelles ont été payées.",
      ar: "لا يمكن للمؤمِّن القيام بدعوى للمطالبة بأقساط التأمين على الحياة: لا يترتب عن التوقف عن الدفع إلا فسخ العقد أو التخفيض من مفعوله. وفي بعض عقود الوفاة، ومنها التأمين مدى الحياة، لا يمكن إلا تخفيض رأس المال أو الجراية إذا دُفعت ثلاثة أقساط سنوية على الأقل.",
    },
    extrait: { fr: "L'assureur n'a pas d'action pour exiger le paiement des primes.", ar: "لا يحق للمؤمن القيام بدعوى للمطالبة باستخلاص أقساط التأمين" },
  },
  {
    num: "42", theme: "vie",
    titre: { fr: "Le rachat est un droit", ar: "اشتراء العقد حق" },
    texte: {
      fr: "En assurance vie, l'assureur doit accepter le rachat du contrat quand le contractant le demande. L'assurance temporaire en cas de décès n'ouvre pas ce droit.",
      ar: "في التأمين على الحياة، على المؤمِّن قبول اشتراء العقد عندما يطلب المتعاقد ذلك. أما التأمين الوقتي في صورة الوفاة فلا يخوّل هذا الحق.",
    },
    extrait: { fr: "le rachat du contrat est obligatoire à la demande du contractant", ar: "إلزاميا عندما يطلب المتعاقد ذلك" },
  },
  {
    num: "110", theme: "auto",
    titre: { fr: "L'assurance auto est obligatoire", ar: "تأمين السيارات إجباري" },
    texte: {
      fr: "Toute personne dont la responsabilité peut être engagée par la circulation d'un véhicule terrestre à moteur doit l'assurer. Chaque remorque s'assure à part, attelée ou non.",
      ar: "على كل شخص يمكن أن تُلقى عليه المسؤولية المدنية من جراء استعمال عربة برية ذات محرك أن يؤمّنها. وتؤمَّن كل مجرورة على حدة.",
    },
    extrait: { fr: "Toute remorque doit être assurée séparément", ar: "يجب على كل شخص طبيعي أو معنوي يمكن أن تلقى على عاتقه المسؤولية المدنية" },
  },
  {
    num: "112", theme: "auto",
    titre: { fr: "Refus d'assurer : le Bureau central de tarification", ar: "رفض التأمين: المكتب المركزي للتعريفة" },
    texte: {
      fr: "L'assureur agréé pour l'auto doit fournir l'assurance obligatoire. S'il ne répond pas, son silence vaut refus. La personne refusée saisit alors le Bureau central de tarification, par lettre recommandée ou tout moyen écrit ; il fixe la prime et l'assureur est tenu de couvrir.",
      ar: "على المؤمِّن المرخص له في تأمين السيارات توفير التأمين الإجباري. وإذا لم يجب، يُعتبر سكوته رفضا. وللشخص المرفوض اللجوء إلى المكتب المركزي للتعريفة برسالة مضمونة الوصول أو بأي وسيلة كتابية، فيحدد القسط ويصبح المؤمِّن ملزما بالضمان.",
    },
    extrait: { fr: "est considéré un refus implicite", ar: "رفض ضمني" },
    delais: [{ quoi: { fr: "Demande d'assurance auto sans réponse : vaut refus", ar: "طلب تأمين سيارة دون جواب: يعتبر رفضا" }, delai: { fr: "Plus de 10 jours", ar: "بعد 10 أيام" } }],
  },
  {
    num: "113", theme: "auto",
    titre: { fr: "Pas de garanties imposées (113 bis)", ar: "لا ضمانات مفروضة (113 مكرر)" },
    texte: {
      fr: "L'assureur ne peut pas exiger l'achat d'autres garanties pour accepter l'assurance auto obligatoire. L'amende va de 5 000 à 30 000 dinars pour la société, et de 1 000 à 10 000 dinars pour l'intermédiaire en faute. L'article 113 bis se lit à la suite de l'article 113.",
      ar: "لا يمكن للمؤمِّن تعليق قبول التأمين الإجباري للسيارة على اكتتاب ضمانات إضافية. وتتراوح الخطية بين 5000 و30000 دينار للمؤسسة، وبين 1000 و10000 دينار للوسيط المخالف. ويُقرأ الفصل 113 مكرر مباشرة بعد الفصل 113.",
    },
    extrait: { fr: "à la souscription de garanties supplémentaires couvrant tout autre risque", ar: "على اكتتاب ضمانات إضافية لتغطية" },
  },
  {
    num: "115", theme: "auto",
    titre: { fr: "Rouler sans assurance est un délit", ar: "السياقة دون تأمين جنحة" },
    texte: {
      fr: "La sanction est une amende de 100 à 1 000 dinars et une peine de seize jours à trois mois de prison, ou l'une des deux. L'amende est doublée en cas de récidive.",
      ar: "العقوبة خطية من 100 إلى 1000 دينار والسجن من ستة عشر يوما إلى ثلاثة أشهر أو إحدى العقوبتين. وتُضاعف الخطية عند العود.",
    },
    extrait: { fr: "une amende de 100 à 1000 dinars et d'un emprisonnement de seize jours à trois mois", ar: "بخطية من مائة إلى ألف دينار وبالسجن من ستة عشر يوما إلى ثلاثة أشهر" },
  },
  {
    num: "117", theme: "auto",
    titre: { fr: "Ce que l'assurance obligatoire ne couvre pas", ar: "ما لا يشمله التأمين الإجباري" },
    texte: {
      fr: "Elle couvre les dommages causés aux autres, personnes et biens. Elle ne couvre pas, entre autres, les dommages subis par le conducteur lui-même, par le voleur du véhicule et ses complices, ni les dommages dus au chargement ou au déchargement.",
      ar: "يشمل الأضرار اللاحقة بالغير، أشخاصا وممتلكات. ولا يشمل، من بين ما لا يشمله، الأضرار اللاحقة بالسائق نفسه وبسارق العربة وشركائه، ولا أضرار الشحن والتفريغ.",
    },
    extrait: { fr: "Les dommages subis par le conducteur du véhicule.", ar: "الأضرار اللاحقة بسائق العربة" },
  },
  {
    num: "118", theme: "auto",
    titre: { fr: "Sans permis valable, la garantie peut tomber", ar: "دون رخصة سارية قد يسقط الضمان" },
    texte: {
      fr: "Le contrat peut exclure trois cas : le conducteur n'a pas l'âge requis ; il n'a pas de permis valable ; les personnes transportées le sont sans respecter les règles de sécurité, pour leurs propres dommages.",
      ar: "يمكن أن ينص العقد على الاستثناء في ثلاث حالات: إذا لم يبلغ السائق السن القانونية، أو لم تكن له شهادة سياقة صالحة، أو نُقل أشخاص دون احترام شروط السلامة، وذلك بالنسبة إلى الأضرار التي تلحقهم.",
    },
    extrait: { fr: "Le contrat d'assurances peut prévoir des exclusions de garantie dans les cas suivants", ar: "يمكن التنصيص بعقد التأمين على الاستثناء من الضمان في الحالات التالية" },
  },
  {
    num: "119", theme: "auto",
    titre: { fr: "La victime est payée, même si l'assuré est en faute", ar: "يُعوَّض المتضرر حتى إذا أخطأ المؤمَّن له" },
    texte: {
      fr: "L'assureur ne peut opposer à la victime ni la réduction d'indemnité pour déclaration inexacte (article 8), ni une déchéance. Il paie, puis peut se retourner contre l'assuré.",
      ar: "لا يمكن للمؤمِّن معارضة المتضرر بتخفيض التعويض بسبب تصريح غير صحيح (الفصل 8) ولا بسقوط الحق. فهو يدفع ثم يمكنه الرجوع على المؤمَّن له.",
    },
    extrait: { fr: "L'assureur ne peut pas opposer aux victimes des accidents de la circulation", ar: "لا يمكن للمؤمن أن يعارض ضحايا حوادث المرور" },
  },
  {
    num: "122", theme: "auto",
    titre: { fr: "Les victimes sont indemnisées malgré leur faute", ar: "تعويض الضحايا رغم خطئهم" },
    texte: {
      fr: "La faute de la victime ne lui est pas opposable pour ses dommages corporels, sauf si elle a voulu son dommage ou commis une faute grave injustifiable. Le conducteur, lui, est indemnisé selon sa part de responsabilité (article 123).",
      ar: "لا يُعارض المتضرر بخطئه بالنسبة إلى الأضرار البدنية، إلا إذا تعمد إلحاق الضرر بنفسه أو ارتكب خطأ فادحا لا يمكن تبريره. أما السائق فيُعوَّض حسب نسبة مسؤوليته (الفصل 123).",
    },
    extrait: { fr: "sans que puisse leur être opposée leur propre faute", ar: "دون إمكانية معارضتهم بخطإ في جانبهم" },
  },
  {
    num: "148", theme: "auto",
    titre: { fr: "Accident corporel : demander une transaction amiable", ar: "حادث بدني: طلب تسوية صلحية" },
    texte: {
      fr: "La victime, ou ses ayants droit, peut envoyer une réclamation amiable après avoir reçu le procès-verbal d'enquête. L'assureur doit alors faire une offre. Le délai est suspendu tant que le dossier est incomplet (articles 152 à 156).",
      ar: "يمكن للمتضرر أو من يؤول إليهم الحق طلب التسوية الصلحية بعد تسلم محضر البحث. وعلى المؤمِّن عندئذ تقديم عرض. ويُعلَّق الأجل ما دام الملف منقوصا (الفصول 152 إلى 156).",
    },
    extrait: { fr: "dans un délai maximum de six mois à compter de la date de la réclamation amiable", ar: "في أجل أقصاه ستة أشهر من تاريخ طلب التسوية الصلحية" },
    delais: [
      { quoi: { fr: "Accident corporel : réclamation amiable, après réception du procès-verbal", ar: "حادث بدني: طلب التسوية بعد تسلم محضر البحث" }, delai: { fr: "1 mois", ar: "شهر" } },
      { quoi: { fr: "Accident corporel : offre de l'assureur, après la réclamation", ar: "حادث بدني: عرض المؤمِّن بعد الطلب" }, delai: { fr: "6 mois au plus", ar: "6 أشهر على الأكثر" } },
    ],
  },
  {
    num: "160", theme: "auto",
    titre: { fr: "Accord signé : paiement sous trente jours", ar: "بعد الصلح: الدفع في ثلاثين يوما" },
    texte: {
      fr: "Après le procès-verbal de transaction, l'assureur a trente jours pour payer. Au-delà, l'accord peut être rendu exécutoire par le président du tribunal et des intérêts courent au taux légal majoré de moitié.",
      ar: "بعد إبرام محضر الصلح، للمؤمِّن ثلاثون يوما للدفع. وبعدها يمكن إكساء المحضر بالصيغة التنفيذية من رئيس المحكمة، وتُحتسب فوائض بمرة ونصف النسبة القانونية.",
    },
    extrait: { fr: "dans un délai maximum de trente jours", ar: "في أجل أقصاه ثلاثون يوما من تاريخ إبرام محضر الصلح" },
    delais: [{ quoi: { fr: "Accident corporel : paiement, après l'accord amiable", ar: "حادث بدني: الدفع بعد إبرام الصلح" }, delai: { fr: "30 jours au plus", ar: "30 يوما على الأكثر" } }],
  },
  {
    num: "125", theme: "auto",
    titre: { fr: "Accident de la circulation : trois ans pour agir", ar: "حوادث المرور: ثلاث سنوات للقيام" },
    texte: {
      fr: "Les actions nées d'un accident de la circulation se prescrivent en trois ans, à partir du jour où la victime connaît son dommage ou son auteur. C'est un an de plus que pour le contrat d'assurance (article 14).",
      ar: "تسقط الدعاوى الناشئة عن حوادث المرور بعد ثلاث سنوات من علم المتضرر بالضرر أو بمن تسبب فيه، أي سنة إضافية مقارنة بعقد التأمين (الفصل 14).",
    },
    extrait: { fr: "sont prescrites dans un délai de trois ans", ar: "بعد مضي ثلاث سنوات من تاريخ علم المتضرر" },
    delais: [{ quoi: { fr: "Agir en justice après un accident de la circulation", ar: "القيام بدعوى بعد حادث مرور" }, delai: { fr: "3 ans", ar: "3 سنوات" } }],
  },
  {
    num: "173", theme: "auto", lf2025: true,
    titre: { fr: "Responsable inconnu ou non assuré : la garantie des victimes", ar: "المسؤول مجهول أو غير مؤمَّن: ضمان الضحايا" },
    texte: {
      fr: "Si le responsable de l'accident est inconnu ou n'est pas assuré, la victime adresse sa demande d'indemnisation, par lettre recommandée ou tout moyen écrit, au dispositif de garantie des victimes. Après le délai, elle perd son droit. Elle doit être tunisienne, résider en Tunisie ou relever d'un État lié à la Tunisie par un accord de réciprocité.",
      ar: "إذا كان المسؤول عن الحادث مجهولا أو غير مؤمَّن، يوجه المتضرر مطلب التعويض برسالة مضمونة الوصول أو بأي وسيلة كتابية إلى آلية ضمان الضحايا. وبعد الأجل يسقط حقه. وعليه أن يكون تونسيا أو مقيما بتونس أو تابعا لدولة أبرمت مع تونس اتفاق معاملة بالمثل.",
    },
    extrait: { fr: "dans un délai ne dépassant pas trois ans à compter de la date où elle a eu connaissance de la non assurance", ar: "في أجل لا يتجاوز الثلاث سنوات من تاريخ العلم بعدم التأمين" },
    delais: [{ quoi: { fr: "Responsable inconnu ou non assuré : saisir la garantie des victimes", ar: "المسؤول مجهول أو غير مؤمَّن: مطالبة ضمان الضحايا" }, delai: { fr: "3 ans", ar: "3 سنوات" } }],
  },
  {
    num: "95", theme: "construction",
    titre: { fr: "Un seul contrat par chantier, avant l'ouverture", ar: "عقد وحيد لكل حضيرة قبل افتتاحها" },
    texte: {
      fr: "Le maître de l'ouvrage assure la responsabilité de tous les intervenants par un contrat unique, signé avant l'ouverture du chantier. Il retient à chacun sa part de prime. Une personne qui construit son propre logement ou celui de sa famille n'est pas concernée (article 99). L'infraction coûte de 5 000 à 50 000 dinars (article 100).",
      ar: "يؤمّن صاحب المنشأة مسؤولية كل المتدخلين بعقد وحيد يبرم قبل افتتاح الحضيرة، ويخصم من كل متدخل حصته من القسط. ولا يعني هذا الواجب من يبني مسكنه أو مسكن عائلته (الفصل 99). وتتراوح خطية المخالفة بين 5000 و50000 دينار (الفصل 100).",
    },
    extrait: { fr: "un contrat d'assurance unique par chantier souscrit avant l'ouverture du chantier", ar: "بمقتضى عقد تأمين وحيد لكل حضيرة يبرم قبل افتتاحها" },
  },
  {
    num: "98", theme: "construction",
    titre: { fr: "Réparer d'abord, chercher le responsable ensuite", ar: "الإصلاح أولا والبحث عن المسؤول لاحقا" },
    texte: {
      fr: "L'assureur paie les réparations avant toute recherche de responsabilité, sauf pour les dommages limités à l'étanchéité. En cas de désaccord sur le montant, il verse 75 % de l'évaluation de l'expert dans le même délai, en attendant le tribunal.",
      ar: "يدفع المؤمِّن مصاريف الإصلاح قبل أي بحث في المسؤولية، باستثناء الأضرار التي تلحق مركب العزل وحده. وعند الخلاف حول المبلغ، يصرف 75% من تقدير الخبير في نفس الأجل في انتظار المحكمة.",
    },
    extrait: { fr: "75% de ce montant", ar: "قبل إجراء أي بحث في المسؤولية" },
    delais: [{ quoi: { fr: "Construction : indemnité, après la constatation des dommages par l'expert", ar: "البناء: صرف التعويض بعد معاينة الأضرار من الخبير" }, delai: { fr: "100 jours", ar: "100 يوم" } }],
  },
  {
    num: "69", theme: "acteurs",
    titre: { fr: "Courtier ou agent : qui travaille pour qui ?", ar: "سمسار أم نائب: من يعمل لفائدة من؟" },
    texte: {
      fr: "Le courtier est le mandataire de l'assuré et répond envers lui ; il choisit librement les sociétés. L'agent conclut les contrats au nom d'une ou de plusieurs sociétés d'assurance. Le producteur vie, les banques et la Poste peuvent aussi présenter des contrats.",
      ar: "السمسار وكيل المؤمَّن له ومسؤول تجاهه، وله حرية اختيار المؤسسات. أما النائب فيبرم العقود باسم مؤسسة تأمين أو عدة مؤسسات. ويمكن لمنتج التأمين على الحياة والبنوك والبريد أيضا عرض عقود التأمين.",
    },
    extrait: { fr: "Le courtier est le mandataire de l'assuré et est responsable envers lui.", ar: "هو وكيل المؤمن له ومسؤول تجاهه" },
  },
  {
    num: "70", theme: "acteurs",
    titre: { fr: "Une carte professionnelle et un registre", ar: "بطاقة مهنية وسجل" },
    texte: {
      fr: "Les courtiers, agents et producteurs vie doivent avoir une carte professionnelle et être inscrits au registre tenu par le CGA. Les banques, les institutions de microfinance et la Poste en sont dispensées.",
      ar: "على السماسرة والنواب ومنتجي التأمين على الحياة الحصول على بطاقة مهنية والترسيم بسجل تمسكه الهيئة العامة للتأمين. وتُستثنى من ذلك البنوك ومؤسسات التمويل الصغير والبريد.",
    },
    extrait: { fr: "doivent justifier de la possession d'une carte professionnelle", ar: "أن يثبتوا حصولهم على بطاقة مهنية" },
  },
  {
    num: "50", theme: "acteurs",
    titre: { fr: "Pas d'activité sans agrément", ar: "لا نشاط دون ترخيص" },
    texte: {
      fr: "Une société d'assurance doit être agréée par le ministre des Finances, sur avis du CGA, catégorie par catégorie. Sont examinés le programme d'activité, les moyens, la qualification des dirigeants et la structure du capital.",
      ar: "على مؤسسة التأمين الحصول على ترخيص من وزير المالية باقتراح من الهيئة العامة للتأمين، ويحدد الترخيص أصناف التأمين. ويُنظر في برنامج النشاط والإمكانيات ومؤهلات المسيرين وهيكلة رأس المال.",
    },
    extrait: { fr: "est prise dans un délai de quatre mois", ar: "في أجل أربعة أشهر" },
    delais: [{ quoi: { fr: "Décision d'agrément d'une société, dossier complet", ar: "قرار الترخيص لمؤسسة، بعد اكتمال الملف" }, delai: { fr: "4 mois", ar: "4 أشهر" } }],
  },
  {
    num: "178", theme: "acteurs",
    titre: { fr: "Le CGA protège les assurés", ar: "الهيئة العامة للتأمين تحمي المؤمَّن لهم" },
    texte: {
      fr: "Le Comité général des assurances veille aux droits des assurés et des bénéficiaires, à la solidité financière des sociétés d'assurance et de réassurance et à leur capacité à tenir leurs engagements.",
      ar: "تسهر الهيئة العامة للتأمين على حماية حقوق المؤمَّن لهم والمستفيدين، وعلى سلامة المراكز المالية لمؤسسات التأمين وإعادة التأمين وقدرتها على الوفاء بالتزاماتها.",
    },
    extrait: { fr: "Le comité veille à la protection des droits des assurés", ar: "تسهر الهيئة على تحقيق حماية حقوق المؤمن لهم" },
  },
  {
    num: "201", theme: "takaful",
    titre: { fr: "Le takaful, une entraide organisée", ar: "التأمين التكافلي، تعاون منظم" },
    texte: {
      fr: "Les adhérents versent une cotisation, à titre de donation, dans un fonds commun qui paie les indemnités. Ce fonds est totalement séparé des comptes de la société, qui le gère contre une commission.",
      ar: "يدفع المشتركون معلوم اشتراك على سبيل التبرع في صندوق مشترك يُخصص لدفع التعويضات. وهذا الصندوق منفصل تماما عن حسابات المؤسسة التي تديره مقابل عمولة.",
    },
    extrait: { fr: "totalement séparé des comptes de l'entreprise d'assurance Takaful", ar: "منفصلا بشكل تام عن حسابات مؤسسة التأمين التكافلي" },
  },
  {
    num: "202", theme: "takaful",
    titre: { fr: "Takaful ou classique, pas les deux", ar: "تكافلي أو تقليدي، لا الاثنان معا" },
    texte: {
      fr: "Une société ne peut pas exercer à la fois l'assurance classique et l'assurance takaful. La règle vaut aussi pour l'agent d'assurances (article 204).",
      ar: "لا يمكن لمؤسسة الجمع بين نشاط التأمين التقليدي ونشاط التأمين التكافلي. وتنطبق القاعدة أيضا على نائب التأمين (الفصل 204).",
    },
    extrait: { fr: "ne peuvent pas cumuler les activités d'assurances conventionnelles et les activités d'assurance Takaful", ar: "الجمع بين نشاط التأمين التقليدي ونشاط التأمين التكافلي" },
  },
  {
    num: "211", theme: "takaful",
    titre: { fr: "Le surplus revient aux adhérents", ar: "الفائض يعود إلى المشتركين" },
    texte: {
      fr: "Le surplus d'assurance est distribué aux adhérents ; aucun bénéfice ne peut en être tiré pour les actionnaires. Au moins 30 % du surplus annuel sert d'abord de réserve d'équilibrage (article 212). Si le fonds est en déficit, la société lui prête sans intérêt (article 213).",
      ar: "يوزَّع الفائض التأميني على المشتركين، ولا يمكن توزيع أرباح منه على المساهمين. ويُخصص 30% على الأقل من الفائض السنوي أولا لتكوين مدخرات (الفصل 212). وعند عجز الصندوق تقرضه المؤسسة قرضا حسنا دون فائض (الفصل 213).",
    },
    extrait: { fr: "ne peut distribuer aucun bénéfice aux actionnaires sur le surplus d'assurance", ar: "لا يمكن لمؤسسة التأمين التكافلي توزيع أرباح على المساهمين" },
  },
];

const squash = (s: string) => s.replace(/[’‘]/g, "'").replace(/\s+/g, " ");
/** L'extrait figure-t-il dans le texte ? (apostrophes et espaces unifiés) */
export const quotes = (text: string, extract: string) => squash(text).includes(squash(extract));

/** Rang du bloc de l'article dans le corps du code. La loi de promulgation (en tête de la version arabe) et les textes
 * d'application (à la fin) ont leurs propres articles 1, 2, 3… : c'est l'extrait qui désigne le bon. */
export function provisionBlock(blocks: RegBlock[], num: string, extract: string): number | null {
  const i = blocks.findIndex((b) => b.t === "a" && b.num === num && quotes(b.x, extract));
  return i < 0 ? null : i;
}

/** Tous les délais, dans l'ordre des thèmes. */
export function delayRows(): { num: string; delay: Delay }[] {
  return THEMES.flatMap((t) => PROVISIONS.filter((p) => p.theme === t)).flatMap((p) => (p.delais ?? []).map((delay) => ({ num: p.num, delay })));
}

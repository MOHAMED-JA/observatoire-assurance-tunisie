import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { PageTitle } from "@/components/page-title";
import { Prose } from "@/components/prose";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "legal", getDict(locale).legal.title);
}

function Fr() {
  return (
    <Prose>
      <h2>Éditeur</h2>
      <p>L&apos;Observatoire Assurance Tunisie est un projet personnel, non commercial, sans lien avec les institutions dont il reprend les publications (BCT, CMF, CGA, INS, BVMT, FTUSA). Contact : par ticket sur le <a href="https://github.com/MOHAMED-JA/observatoire-assurance-tunisie/issues">dépôt public du projet</a>, où se trouvent aussi le code et l&apos;historique complet des données.</p>
      <h2>Hébergement</h2>
      <p>GitHub Pages — GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.</p>

      <h2>Nature des informations</h2>
      <p>Les données sont reprises automatiquement de publications officielles. Elles sont fournies à titre informatif, sans garantie d&apos;exactitude ni d&apos;exhaustivité, et ne constituent ni une information officielle ni un conseil en investissement. Chaque valeur renvoie au document dont elle est extraite : en cas de doute, ce document fait foi.</p>

      <h2>Données personnelles (loi organique n° 2004-63 du 27 juillet 2004)</h2>
      <ul>
        <li>Le site ne collecte aucune donnée à caractère personnel : pas de compte, pas de formulaire, pas de publicité, pas de cookie.</li>
        <li>Mesure d&apos;audience : depuis le 8 décembre 2026, les pages vues sont comptées par <a href="https://www.goatcounter.com/">GoatCounter</a>, service open source qui ne dépose aucun cookie et ne conserve ni adresse IP ni identifiant personnel. Il enregistre la page vue, le site d&apos;où vous venez, le navigateur, la taille de l&apos;écran et le pays déduit de l&apos;adresse IP (non conservée). Seul le nombre total de visiteurs est affiché sur la page d&apos;accueil. Un bloqueur de statistiques suffit à ne pas être compté ; voir la <a href="https://www.goatcounter.com/help/privacy">politique de confidentialité de GoatCounter</a>.</li>
        <li>En dehors de cette mesure, aucun service tiers n&apos;est appelé par les pages (polices, cartes) : votre navigateur ne contacte que le serveur du site et GoatCounter.</li>
        <li>Le choix du thème clair ou sombre est enregistré uniquement dans votre navigateur (stockage local) et n&apos;est jamais transmis.</li>
        <li>L&apos;hébergeur peut conserver des journaux techniques de connexion (adresse IP, date, page demandée) pour la sécurité du service ; voir la <a href="https://docs.github.com/fr/site-policy/privacy-policies/github-general-privacy-statement">déclaration de confidentialité de GitHub</a>. L&apos;éditeur n&apos;a pas accès à ces journaux.</li>
        <li>L&apos;autorité compétente en Tunisie est l&apos;Instance nationale de protection des données personnelles (INPDP).</li>
      </ul>

      <h2>Réutilisation</h2>
      <p>Les données, graphiques et textes de l&apos;observatoire sont publiés sous licence <a href="https://creativecommons.org/licenses/by/4.0/deed.fr">CC BY 4.0</a> ; formats de citation et kit presse : page <a href="../citer/">Citer l&apos;observatoire</a>. Les tableaux peuvent être téléchargés (CSV, XLSX). En cas de réutilisation, citez la source d&apos;origine indiquée à côté de chaque valeur, ainsi que l&apos;observatoire. Les indicateurs marqués « calculé » sont produits par l&apos;observatoire selon les formules de la page Méthodologie.</p>

      <h2>Logos et marques</h2>
      <p>Les logos des sociétés d&apos;assurance sont repris de leurs sites officiels (adresse donnée par la CGA) ou, à défaut, du site de la FTUSA, et restent la propriété de leurs titulaires. Ils servent uniquement à identifier chaque société ; à défaut de logo vérifié, ses initiales sont affichées. Les logos du CGA et de la FTUSA, repris de leurs sites, accompagnent leurs propres publications.</p>

      <h2>Signaler une erreur</h2>
      <p>Les anomalies détectées automatiquement sont écartées et signalées à l&apos;éditeur. Si vous constatez une erreur, comparez avec le document source (lien sous chaque valeur).</p>
    </Prose>
  );
}

function Ar() {
  return (
    <Prose>
      <h2>الناشر</h2>
      <p>مرصد التأمين في تونس مشروع شخصي غير تجاري، ولا تربطه أي صلة بالمؤسسات التي يعيد نشر معطياتها (البنك المركزي، هيئة السوق المالية، الهيئة العامة للتأمين، المعهد الوطني للإحصاء، بورصة تونس، الجامعة التونسية لشركات التأمين). للتواصل: عبر تذكرة في <a href="https://github.com/MOHAMED-JA/observatoire-assurance-tunisie/issues">المستودع العمومي للمشروع</a>، حيث يوجد أيضًا الكود والسجل الكامل للمعطيات.</p>
      <h2>الاستضافة</h2>
      <p>GitHub Pages — GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107، الولايات المتحدة.</p>

      <h2>طبيعة المعلومات</h2>
      <p>تُستخرج المعطيات آليًا من منشورات رسمية، وتُقدَّم للإعلام فقط دون ضمان لدقتها أو شموليتها، ولا تمثّل معلومة رسمية ولا نصيحة استثمارية. كل قيمة مرفقة بالوثيقة التي استُخرجت منها، وهي المرجع عند الشك.</p>

      <h2>المعطيات الشخصية (القانون الأساسي عدد 63 لسنة 2004 المؤرخ في 27 جويلية 2004)</h2>
      <ul>
        <li>لا يجمع الموقع أي معطيات شخصية: لا حسابات، لا استمارات، لا إشهار، ولا ملفات تعريف الارتباط.</li>
        <li>قياس الزيارات: منذ 8 ديسمبر 2026 تُحتسب الصفحات المعروضة عبر <a href="https://www.goatcounter.com/">GoatCounter</a>، وهي خدمة مفتوحة المصدر لا تضع أي ملف تعريف ارتباط ولا تحتفظ بعنوان IP ولا بأي معرّف شخصي. تسجّل الصفحة المعروضة والموقع الذي جئت منه والمتصفح وحجم الشاشة والبلد المستنتج من عنوان IP (دون الاحتفاظ به). لا يُعرض في الصفحة الرئيسية إلا العدد الإجمالي للزوار. يكفي مانع الإحصائيات لعدم احتسابك، انظر <a href="https://www.goatcounter.com/help/privacy">سياسة الخصوصية لـ GoatCounter</a>.</li>
        <li>باستثناء هذا القياس، لا تستدعي الصفحات أي خدمة خارجية: لا يتصل متصفحك إلا بخادم الموقع وبـ GoatCounter.</li>
        <li>يُحفظ اختيار المظهر الفاتح أو الداكن في متصفحك فقط ولا يُرسل أبدًا.</li>
        <li>قد يحتفظ المستضيف بسجلات اتصال تقنية (عنوان IP، التاريخ، الصفحة المطلوبة) لضمان أمن الخدمة، انظر <a href="https://docs.github.com/fr/site-policy/privacy-policies/github-general-privacy-statement">بيان الخصوصية لـ GitHub</a>. لا يطّلع الناشر على هذه السجلات.</li>
        <li>الهيئة المختصة في تونس هي الهيئة الوطنية لحماية المعطيات الشخصية.</li>
      </ul>

      <h2>الشعارات والعلامات</h2>
      <p>شعارات شركات التأمين مأخوذة من مواقعها الرسمية (العنوان المذكور لدى الهيئة العامة للتأمين) أو، عند تعذّر ذلك، من موقع الجامعة التونسية لشركات التأمين، وتبقى ملكًا لأصحابها، ولا تُستعمل إلا للتعريف بكل شركة؛ وعند غياب شعار متحقَّق منه تُعرض الأحرف الأولى من اسمها.</p>

      <h2>إعادة الاستعمال</h2>
      <p>تُنشر معطيات المرصد ورسومه ونصوصه بالرخصة <a href="https://creativecommons.org/licenses/by/4.0/deed.ar">CC BY 4.0</a>؛ صيغ الاستشهاد والملف الصحفي في صفحة <a href="../citer/">الاستشهاد بالمرصد</a>. يمكن تنزيل الجداول (CSV وXLSX). عند إعادة الاستعمال، يُرجى ذكر المصدر الأصلي المبيّن بجانب كل قيمة وذكر المرصد. المؤشرات الموسومة «محسوب» ينتجها المرصد وفق الصيغ المبيّنة في صفحة المنهجية.</p>

      <h2>الإبلاغ عن خطأ</h2>
      <p>تُستبعد الحالات الشاذة التي يتم رصدها آليًا ويُنبَّه الناشر إليها. إذا لاحظت خطأ، قارن بالوثيقة المصدر (الرابط تحت كل قيمة).</p>
    </Prose>
  );
}

export default async function LegalPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return (
    <>
      <PageTitle locale={locale} title={getDict(locale).legal.title} />
      {locale === "ar" ? <Ar /> : <Fr />}
    </>
  );
}

import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { sectionMeta } from "@/lib/seo";
import { PageTitle } from "@/components/page-title";
import { Prose, proseParts } from "@/components/prose";
import { Card } from "@/components/ui/card";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { getActivity, getAnalysis, getMarket, getRates } from "@/lib/data";
import { indicatorDefinition, posteDefinition, posteLabel, rateLabel, ratioLabel } from "@/lib/data-labels";
import { fmtTarget, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { CMF_BASES, MARKET_BASES } from "@/lib/series";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "method", getDict(locale).method.title);
}

function Fr() {
  return (
    <Prose>
      <h2>Sources et fréquences</h2>
      <ul>
        <li><strong>BCT</strong> (Banque centrale de Tunisie) : taux directeur, taux du marché monétaire, TMM, cours de change — lus chaque jour.</li>
        <li><strong>INS</strong> (Institut national de la statistique) : indice des prix à la consommation — mensuel.</li>
        <li><strong>CMF</strong> (Conseil du marché financier) : indicateurs d&apos;activité trimestriels publiés par les sociétés d&apos;assurance faisant appel public à l&apos;épargne — lus dans les PDF officiels.</li>
        <li><strong>CGA</strong> (Comité général des assurances) : statistiques annuelles du marché et primes par société.</li>
        <li><strong>FTUSA</strong> : rapports annuels du marché (veille ; servent au recoupement).</li>
        <li><strong>CMF, états financiers</strong> : bilans et états de résultat annuels (norme NCT 26) déposés par les sociétés faisant appel public à l&apos;épargne — base de l&apos;analyse financière.</li>
        <li><strong>Bourse de Tunis</strong> (tunis-stockexchange.com) : fiches des sociétés cotées (ISIN, marché, chiffres clés, BPA, PER, PBR, rendement du dividende). Les cours en séance ne sont pas repris.</li>
      </ul>
      <p>La collecte s&apos;exécute deux fois par jour, à 06:00 et 18:30 (heure de Tunis). Chaque document lu est archivé (ou son empreinte SHA-256 s&apos;il est volumineux) pour pouvoir rejouer l&apos;extraction.</p>

      <h2>Unités et périodes</h2>
      <ul>
        <li>Montants affichés en <strong>millions de dinars (MDT)</strong>. Les indicateurs CMF sont publiés en dinars ou en milliers de dinars : l&apos;unité est lue dans le document ; un document sans unité indiquée est écarté, l&apos;unité n&apos;est jamais devinée.</li>
        <li><code>T3 2026</code> : le trimestre seul ; <code>Cumul T3 2026</code> : du 1er janvier au 30 septembre 2026 ; <code>2025</code> : l&apos;exercice complet.</li>
        <li>Primes CMF (émises, brutes) et primes CGA (nettes) ne mesurent pas la même chose : elles ne sont pas additionnées.</li>
      </ul>

      <h2>Contrôles de qualité</h2>
      <ul>
        <li>Bornes plausibles et variations maximales pour chaque taux ; concordance entre deux pages d&apos;une même source.</li>
        <li>Somme des branches = total publié, pour chaque indicateur et chaque période (CMF et CGA). En cas d&apos;écart, la section concernée est mise en <strong>quarantaine</strong> et n&apos;est pas publiée.</li>
        <li>Si la structure d&apos;une page ou d&apos;un PDF change, rien n&apos;est publié pour ce document et une alerte est émise.</li>
        <li>Révisions : quand une société corrige un chiffre dans une publication ultérieure, la nouvelle valeur remplace l&apos;ancienne, qui reste conservée dans l&apos;historique. Une publication plus ancienne ne remplace jamais une valeur plus récente.</li>
      </ul>

      <h2>Indicateurs calculés par l&apos;observatoire</h2>
      <ul>
        <li><strong>Part de marché</strong> = primes nettes de la société ÷ somme des primes nettes des entreprises d&apos;assurance directe (CGA, réassurance exclue).</li>
        <li><strong>Indice de Herfindahl-Hirschman (HHI)</strong> = somme des carrés des parts de marché exprimées en %. De 0 (marché atomisé) à 10 000 (monopole) ; sous 1 500, le marché est généralement considéré comme peu concentré.</li>
        <li><strong>Indemnisations / primes</strong> = indemnisations réglées ÷ primes nettes de la même année, par branche. Indicateur indicatif, distinct d&apos;un ratio sinistres / primes comptable (les règlements d&apos;une année portent aussi sur des sinistres antérieurs).</li>
        <li><strong>Évolution</strong> = (valeur − valeur précédente) ÷ valeur précédente.</li>
      </ul>

      <h2>Analyse financière (états financiers NCT 26)</h2>
      <p>Les ratios reprennent le cours d&apos;analyse financière des entreprises d&apos;assurance du cycle CTFA (séances 1 à 8). Les postes sont lus par leur code dans le bilan et les états de résultat (AC, CP, PA, PRNV, CHNV, PRV, CHV, PRNT, CHNT) ; le tableau ci-dessous donne la composition de chaque poste et de chaque ratio. Les soldes sont bruts de réassurance, vie et non-vie additionnées, comme dans l&apos;exemple du cours ; le résultat technique est net de réassurance.</p>
      <ul>
        <li>Chaque document est contrôlé : total de l&apos;actif = total des capitaux propres et du passif, capitaux propres avant résultat = somme des postes CP1 à CP5, résultat net du bilan = résultat de l&apos;état de résultat, résultat technique de l&apos;état de résultat = somme des états techniques. En cas d&apos;écart, le document est mis en quarantaine et n&apos;est pas publié.</li>
        <li>Les états scannés (images), rédigés en arabe ou au format non standard ne sont pas lus : leurs ratios restent « non disponibles ».</li>
        <li>Agrégats du secteur et des sociétés cotées : somme des numérateurs ÷ somme des dénominateurs, sur les sociétés lues (indiquées pour chaque valeur), publié à partir de trois sociétés. Le réassureur est exclu du secteur.</li>
        <li>La marge de solvabilité et la couverture des provisions techniques sont des approximations publiques : leurs versions réglementaires sont calculées par la CGA sur des éléments non publiés.</li>
      </ul>

      <h2>Limites connues</h2>
      <ul>
        <li>Seules les sociétés qui font appel public à l&apos;épargne publient des indicateurs trimestriels au CMF (8 sociétés depuis 2021).</li>
        <li>Huit publications CMF n&apos;indiquent aucune unité : elles sont écartées.</li>
        <li>CGA, primes par société : le total « assurance directe » 2025 publié (3 819,6 MD) ne correspond pas à la somme des sociétés (4 242,6 MD, égale au total du marché publié ailleurs par le CGA). Le total erroné n&apos;est pas repris.</li>
      </ul>
    </Prose>
  );
}

function Ar() {
  return (
    <Prose>
      <h2>المصادر والدورية</h2>
      <ul>
        <li><strong>البنك المركزي التونسي</strong>: النسبة المديرية ونسب السوق النقدية ومعدلها الشهري وأسعار الصرف — تُقرأ يوميًا.</li>
        <li><strong>المعهد الوطني للإحصاء</strong>: مؤشر أسعار الاستهلاك — شهريًا.</li>
        <li><strong>هيئة السوق المالية</strong>: المؤشرات الثلاثية لنشاط شركات التأمين التي تلجأ إلى المساهمة العامة — تُقرأ من الوثائق الرسمية بصيغة PDF.</li>
        <li><strong>الهيئة العامة للتأمين</strong>: الإحصائيات السنوية للسوق والأقساط حسب الشركة.</li>
        <li><strong>الجامعة التونسية لشركات التأمين</strong>: التقارير السنوية للسوق (رصد ومقارنة).</li>
        <li><strong>هيئة السوق المالية، القوائم المالية</strong>: الموازنات وقوائم النتائج السنوية (المعيار المحاسبي 26) — أساس التحليل المالي.</li>
        <li><strong>بورصة تونس</strong> (tunis-stockexchange.com): بطاقات الشركات المدرجة (ISIN، السوق، الأرقام الرئيسية، ربح السهم، PER، PBR، عائد الربح الموزع). لا تُعرض الأسعار الآنية.</li>
      </ul>
      <p>يتم الجمع مرتين يوميًا على الساعة 06:00 و18:30 بتوقيت تونس. تُحفظ كل وثيقة مقروءة (أو بصمتها SHA-256 إن كانت كبيرة) لإمكانية إعادة الاستخراج.</p>

      <h2>الوحدات والفترات</h2>
      <ul>
        <li>تُعرض المبالغ <strong>بملايين الدنانير (م.د)</strong>. تُنشر مؤشرات هيئة السوق المالية بالدينار أو بآلاف الدنانير: تُقرأ الوحدة من الوثيقة، وتُستبعد كل وثيقة لا تذكر الوحدة، ولا يتم تخمينها أبدًا.</li>
        <li>«الثلاثي 3 2026»: الثلاثي وحده؛ «(متراكم)»: من 1 جانفي إلى نهاية الثلاثي؛ «2025»: السنة المحاسبية كاملة.</li>
        <li>الأقساط الصادرة (هيئة السوق المالية) والأقساط الصافية (الهيئة العامة للتأمين) لا تقيس الشيء نفسه، فلا تُجمع.</li>
      </ul>

      <h2>مراقبة الجودة</h2>
      <ul>
        <li>حدود معقولة وتغيّرات قصوى لكل نسبة، وتطابق بين صفحتين من المصدر نفسه.</li>
        <li>مجموع الفروع = المجموع المنشور لكل مؤشر وكل فترة. عند وجود فارق، يوضع القسم المعني <strong>في الحجر</strong> ولا يُنشر.</li>
        <li>إذا تغيّر هيكل صفحة أو وثيقة، لا يُنشر أي شيء منها ويصدر تنبيه.</li>
        <li>المراجعات: عندما تصحّح شركة رقمًا في منشور لاحق، تحلّ القيمة الجديدة محل القديمة التي تبقى محفوظة في السجل. ولا يحلّ منشور أقدم محلّ قيمة أحدث.</li>
      </ul>

      <h2>المؤشرات التي يحسبها المرصد</h2>
      <ul>
        <li><strong>الحصة في السوق</strong> = الأقساط الصافية للشركة ÷ مجموع الأقساط الصافية لمؤسسات التأمين المباشر (دون إعادة التأمين).</li>
        <li><strong>مؤشر هيرفندال-هيرشمان (HHI)</strong> = مجموع مربعات الحصص بالنسبة المائوية، من 0 إلى 10000؛ دون 1500 تُعتبر السوق ضعيفة التركّز.</li>
        <li><strong>التعويضات / الأقساط</strong> = التعويضات المدفوعة ÷ الأقساط الصافية للسنة نفسها حسب الفرع، وهو مؤشر تقريبي.</li>
        <li><strong>التطور</strong> = (القيمة − القيمة السابقة) ÷ القيمة السابقة.</li>
      </ul>

      <h2>التحليل المالي (القوائم المالية، المعيار 26)</h2>
      <p>تعتمد النسب درس التحليل المالي لشركات التأمين (مرحلة CTFA، الحصص 1 إلى 8). تُقرأ البنود برموزها في الموازنة وقوائم النتائج، ويبيّن الجدول أدناه تركيب كل بند وكل نسبة.</p>
      <ul>
        <li>تُراقب كل وثيقة: مجموع الأصول = مجموع الأموال الذاتية والخصوم، والنتيجة الصافية في الموازنة = النتيجة في قائمة النتائج. عند وجود فارق توضع الوثيقة في الحجر ولا تُنشر.</li>
        <li>القوائم الممسوحة ضوئيًا أو المحررة بالعربية أو بصيغة غير معيارية لا تُقرأ، فتبقى نسبها «غير متوفرة».</li>
        <li>النسب المجمعة: مجموع البسوط ÷ مجموع المقامات للشركات المقروءة، ابتداءً من ثلاث شركات، مع استثناء معيد التأمين من القطاع.</li>
      </ul>

      <h2>حدود معروفة</h2>
      <ul>
        <li>تنشر المؤشرات الثلاثية فقط الشركات التي تلجأ إلى المساهمة العامة (8 شركات منذ 2021).</li>
        <li>ثماني وثائق لا تذكر أي وحدة، فتم استبعادها.</li>
        <li>الهيئة العامة للتأمين، الأقساط حسب الشركة: المجموع المنشور للتأمين المباشر لسنة 2025 (3819,6 م.د) لا يطابق مجموع الشركات (4242,6 م.د)، فلم يُعتمد.</li>
      </ul>
    </Prose>
  );
}

function En() {
  return (
    <Prose>
      <h2>Sources and frequency</h2>
      <ul>
        <li><strong>BCT</strong> (Central Bank of Tunisia): key interest rate, money market rate, TMM, exchange rates — read every day.</li>
        <li><strong>INS</strong> (National Institute of Statistics): consumer price index — monthly.</li>
        <li><strong>CMF</strong> (Financial Market Council): quarterly activity indicators published by insurance companies that raise funds from the public — read in the official PDFs.</li>
        <li><strong>CGA</strong> (General Insurance Committee): annual market statistics and premiums by company.</li>
        <li><strong>FTUSA</strong>: annual market reports (publications watch; used for cross-checking).</li>
        <li><strong>CMF, financial statements</strong>: annual balance sheets and income statements (Tunisian standard NCT 26) filed by companies that raise funds from the public — basis of the financial analysis.</li>
        <li><strong>Tunis Stock Exchange</strong> (tunis-stockexchange.com): pages of the listed companies (ISIN, market, key figures, EPS, P/E, P/B, dividend yield). Live prices are not shown.</li>
      </ul>
      <p>Data is collected twice a day, at 06:00 and 18:30 (Tunis time). Every document read is archived (or its SHA-256 fingerprint if it is large) so that the extraction can be replayed.</p>

      <h2>Units and periods</h2>
      <ul>
        <li>Amounts are shown in <strong>million dinars (m TND)</strong>. CMF indicators are published in dinars or in thousand dinars: the unit is read in the document; a document that states no unit is set aside, the unit is never guessed.</li>
        <li><code>Q3 2026</code>: the quarter alone; <code>Q1–Q3 2026</code>: from 1 January to 30 September 2026; <code>2025</code>: the full financial year.</li>
        <li>CMF premiums (written, gross) and CGA premiums (net) do not measure the same thing: they are not added together.</li>
      </ul>

      <h2>Quality checks</h2>
      <ul>
        <li>Plausible bounds and maximum changes for each rate; agreement between two pages of the same source.</li>
        <li>Sum of the lines of business = published total, for each indicator and each period (CMF and CGA). If they differ, the section concerned is put in <strong>quarantine</strong> and is not published.</li>
        <li>If the structure of a page or a PDF changes, nothing is published for that document and an alert is raised.</li>
        <li>Revisions: when a company corrects a figure in a later publication, the new value replaces the old one, which is kept in the history. An older publication never replaces a more recent value.</li>
      </ul>

      <h2>Indicators calculated by the observatory</h2>
      <ul>
        <li><strong>Market share</strong> = net premiums of the company ÷ sum of the net premiums of direct insurance companies (CGA, reinsurance excluded).</li>
        <li><strong>Herfindahl-Hirschman index (HHI)</strong> = sum of the squared market shares expressed in %. From 0 (fragmented market) to 10,000 (monopoly); below 1,500, a market is generally considered to have low concentration.</li>
        <li><strong>Claims paid / premiums</strong> = claims paid ÷ net premiums of the same year, by line of business. For guidance only, and different from an accounting loss ratio (the payments of a year also relate to earlier claims).</li>
        <li><strong>Change</strong> = (value − previous value) ÷ previous value.</li>
      </ul>

      <h2>Financial analysis (NCT 26 financial statements)</h2>
      <p>The ratios follow the course on financial analysis of insurance companies of the CTFA programme (sessions 1 to 8). Items are read by their code in the balance sheet and income statements (AC, CP, PA, PRNV, CHNV, PRV, CHV, PRNT, CHNT); the table below gives the composition of each item and each ratio. Balances are gross of reinsurance, life and non-life combined, as in the example of the course; the technical result is net of reinsurance.</p>
      <ul>
        <li>Every document is checked: total assets = total equity and liabilities, equity before result = sum of items CP1 to CP5, net result in the balance sheet = result in the income statement, technical result in the income statement = sum of the technical statements. If they differ, the document is put in quarantine and is not published.</li>
        <li>Statements that are scanned (images), written in Arabic or in a non-standard format are not read: their ratios stay “not available”.</li>
        <li>Aggregates of the sector and of listed companies: sum of the numerators ÷ sum of the denominators, over the companies read (stated for each value), published from three companies upwards. The reinsurer is excluded from the sector.</li>
        <li>The solvency margin and the coverage of technical provisions are public approximations: their regulatory versions are calculated by the CGA from unpublished items.</li>
      </ul>

      <h2>Known limits</h2>
      <ul>
        <li>Only companies that raise funds from the public publish quarterly indicators with the CMF (8 companies since 2021).</li>
        <li>Eight CMF publications state no unit: they are set aside.</li>
        <li>CGA, premiums by company: the published 2025 “direct insurance” total (3,819.6 m TND) does not match the sum of the companies (4,242.6 m TND, equal to the market total published elsewhere by the CGA). The incorrect total is not used.</li>
      </ul>

      <h2>Translation</h2>
      <p>The English pages are translated by the observatory, for information. Official publications, laws and report titles stay in their original language.</p>
    </Prose>
  );
}

export default async function MethodPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const activity = getActivity();
  const market = getMarket();
  const rates = getRates();
  const analysis = getAnalysis();
  const defs: { label: string; unit: string; def: { text: string; lang: "fr" | "en" } }[] = [
    ...MARKET_BASES.map((b) => market.series[`${b}.total`]).filter((x) => x !== undefined)
      .map((m) => ({ label: d.bases[m.code.split(".")[0]!] ?? m.code, unit: d.unitMDT, def: indicatorDefinition(m.code.split(".")[0]!, m.definition, locale) })),
    ...CMF_BASES.map((b) => activity.indicateurs[`${b}.total`]).filter((x) => x !== undefined)
      .map((m) => ({ label: d.bases[m.code.split(".")[0]!] ?? m.code, unit: m.unite === "nombre" ? d.unitCount : d.unitMDT, def: indicatorDefinition(m.code.split(".")[0]!, m.definition, locale) })),
    ...Object.entries(rates).map(([code, r]) => ({ label: rateLabel(code, r, locale), unit: r.unite === "TND" ? d.unitTND : r.unite, def: indicatorDefinition(code, r.definition, locale) })),
  ];
  const sp = getSpacesDict(locale).tabs;
  const parts = proseParts(locale === "ar" ? Ar() : locale === "en" ? En() : Fr());
  return (
    <>
      <PageTitle locale={locale} title={d.method.title} />
      <PageTabs locale={locale} tabs={[...parts.map(({ id, label }) => ({ id, label })), { id: "definitions", label: sp.definitions! }, { id: "ratios", label: sp.ratios! }]}>
      {parts.map((x) => <PageTab key={x.id} id={x.id}><Prose>{x.content}</Prose></PageTab>)}
      <PageTab id="definitions">
      <Card>
        <h2 className="mb-3 text-lg font-semibold">{d.method.defsTitle}</h2>
        <Table>
          <THead><TR><TH scope="col">{d.indicator}</TH><TH scope="col">{d.method.unit}</TH><TH scope="col">{d.method.definition}</TH></TR></THead>
          <TBody>{defs.map((x) => <TR key={x.label}><TD className="font-medium">{x.label}</TD><TD>{x.unit}</TD><TD lang={x.def.lang} className="text-ink-2">{x.def.text}</TD></TR>)}</TBody>
        </Table>
      </Card>
      </PageTab>
      <PageTab id="ratios">
      <Card data-testid="method-analysis">
        <h2 className="mb-3 text-lg font-semibold">{d.analysis.title}</h2>
        <Table>
          <THead><TR><TH scope="col">{d.analysis.ratio}</TH><TH scope="col">{d.method.definition}</TH><TH scope="col">{d.analysis.target}</TH></TR></THead>
          <TBody>
            {analysis.ratios.map((r) => (
              <TR key={r.code}>
                <TD className="font-medium">{ratioLabel(r, locale)}</TD>
                <TD lang="fr" className="tabular text-ink-2">
                  {`(${r.numerateur.join(" + ")}${r.moins.length ? ` − ${r.moins.join(" − ")}` : ""}) ÷ ${r.coef !== "1" ? `${r.coef} × ` : ""}${r.denominateur.join(" + ")}`}
                </TD>
                <TD className="tabular">{fmtTarget(r.cible, locale) ?? "—"}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
        <Table className="mt-6">
          <THead><TR><TH scope="col">{d.analysis.poste}</TH><TH scope="col">{d.analysis.definitionCol}</TH></TR></THead>
          <TBody>
            {Object.entries(analysis.postes).map(([k, p]) => {
              const def = posteDefinition(k, p.definition, locale);
              return <TR key={k}><TD className="font-medium">{k} · {posteLabel(k, p, locale)}</TD><TD lang={def.lang} className="text-ink-2">{def.text}</TD></TR>;
            })}
          </TBody>
        </Table>
      </Card>
      </PageTab>
      </PageTabs>
    </>
  );
}

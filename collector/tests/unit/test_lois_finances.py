"""Lois de finances : découpage en articles, articles qui touchent l'assurance, comparaison, export.

Textes fictifs (DEMO-TEST) écrits sur le modèle des lois de finances publiées par le ministère des Finances."""

from __future__ import annotations

from pathlib import Path

from oat import lois_finances as lf
from oat.db import Store
from oat.export_lois_finances import build_lois_finances
from oat.sources import reglementation as rg

LINES_2026 = [
    "قانون عدد 99 لسنة 2099 مؤرخ في 1 ديسمبر 2099 يتعلق بقانون المالية لسنة 2100 (DEMO-TEST).",
    "يصدر رئيس الجمهورية القانون الآتي نصه :",
    "أحكام الميزانية",
    "الفصل الأول تقدر مداخيل ميزانية الدولة لسنة 2100 كما يلي:",
    "- مداخيل ميزانية الدولة : 1.000.000 دينار",
    "الفصل 2 يرخص في أن يستخلص لفائدة ميزانية الدولة مداخيل قدرها 1.000.000 دينار.",
    "المحور الأول دعم الاستثمار",
    "تخفيف العبء الجبائي على شركات التأمين",
    "الفصلـ 3 ـ تضاف إلى الفصل 38 من مجلة الضريبة على دخل الأشخاص الطبيعيين والضريبة على الشركات فقرة",
    "الفصل 12 من القانون عدد 5 لسنة 2001 يبقى ساري المفعول.",
    "تأمين التزويد بالمواد الأساسية",
    "الفصل 4 يتم تأمين التزويد المنتظم للسوق بالمواد الأساسية.",
    "الفصل 5 تخضع عقود التأمين على الحياة إلى معلوم بنسبة 1% ويؤدى إلى حساب ضمان ضحايا حوادث المرور.",
    "تونس في 1 ديسمبر 2099.",
    "الفصل 1 جدول أ (ملحق لا يدخل في القانون).",
]


def test_split_articles_headings_titles_and_end() -> None:
    arts = lf.split_articles(LINES_2026)
    assert [a.n for a in arts] == [1, 2, 3, 4, 5]
    one, two, three, four, five = arts
    assert one.titre == "أحكام الميزانية" and "مداخيل ميزانية الدولة : 1.000.000 دينار" in one.texte
    assert two.titre == ""  # une ligne de liste chiffrée n'est pas un intitulé
    assert three.partie == "المحور الأول دعم الاستثمار" and three.titre == "تخفيف العبء الجبائي على شركات التأمين"
    # un renvoi « الفصل 12 من … » en début de ligne reste dans le texte de l'article
    assert "الفصل 12 من القانون عدد 5 لسنة 2001" in three.texte
    assert four.titre == "تأمين التزويد بالمواد الأساسية" and four.partie == three.partie
    assert "تونس في" not in five.texte and "جدول" not in five.texte


def test_assurance_needs_precise_expressions() -> None:
    arts = {a.n: a for a in lf.split_articles(LINES_2026)}
    assert arts[3].assurance == ["entreprises"]  # par son intitulé
    assert arts[4].assurance == []  # « تأمين التزويد » : garantir l'approvisionnement, pas l'assurance
    assert arts[5].assurance == ["contrats", "vie", "auto"]
    assert lf.assurance_codes("تعفى مجّلة التأمين") == ["controle"]  # chadda ignorée
    assert lf.assurance_codes("Les primes d'assurance vie et la réassurance") == ["contrats", "reassurance", "vie"]


def test_cibles_codes_and_laws() -> None:
    texte = ("يضاف إلى الفصل 38 من مجلة الضريبة على دخل الأشخاص الطبيعيين وبالفصل 49 من القانون عدد 66 لسنة 2017 "
             "والفصل 12 مكرر من المرسوم عدد 21 لسنة 2021 والفصل 9 من هذا القانون")
    assert lf.cibles(texte) == ["irpp_is:38", "loi:2017-66:49", "decret_loi:2021-21:12 مكرر"]
    assert lf.code_label("irpp_is:38") == "Code de l'IRPP et de l'IS, art. 38"
    assert lf.code_label("loi:2017-66:49") == "Loi n° 2017-66, art. 49"


def test_comparer_statuts() -> None:
    old = [lf.Article(1, "يرخص في أن يستخلص لفائدة ميزانية الدولة لسنة 2099 مداخيل قدرها 900 دينار"),
           lf.Article(2, "تلغى أحكام الفصل 7 من مجلة الديوانة وتعوض بما يلي نص قديم مختلف تماما", cibles=["douanes:7"]),
           lf.Article(3, "إحداث صندوق خاص للتنمية الفلاحية بالجهات الداخلية")]
    new = [lf.Article(1, "يرخص في أن يستخلص لفائدة ميزانية الدولة لسنة 2100 مداخيل قدرها 1000 دينار"),
           lf.Article(2, "يضاف إلى الفصل 7 من مجلة الديوانة عدد جديد يتعلق بالمعدات الطبية", cibles=["douanes:7"]),
           lf.Article(3, "رقمنة خدمات الاستخلاص عن بعد")]
    res = lf.comparer(new, old)
    assert [(x["n"], x["statut"], x["avec"]) for x in res["lignes"]] == [
        (1, "proche", 1), (2, "meme_disposition", 2), (3, "nouveau", None)]
    assert res["lignes"][1]["cibles_communes"] == ["douanes:7"]
    # mêmes mots, montants et années différents : signalé
    assert [x["chiffres_differents"] for x in res["lignes"]] == [True, False, None]
    assert lf._numbers("قدره 52.560.000.000 دينار و 3% لسنة 2026") == ["2026", "3", "52560000000"]
    assert lf.numbers_differ("قانون 2022 لسنة 2026", "قانون 2022 لسنة 2025", (2026, 2025)) is False
    assert lf.numbers_differ("بنسبة 3% لسنة 2026", "بنسبة 4% لسنة 2025", (2026, 2025)) is True
    # années relatives : la même mesure prorogée d'un an n'est pas un changement de chiffres
    same = lf.comparer([lf.Article(1, "يمدد العمل بالإجراء إلى غاية 31 ديسمبر 2027 لسنة 2026")],
                       [lf.Article(4, "يمدد العمل بالإجراء إلى غاية 31 ديسمبر 2026 لسنة 2025")], (2026, 2025))
    assert same["lignes"][0]["chiffres_differents"] is False
    assert res["sans_suite"] == [3]


def test_export_lois_finances(store: Store, tmp_path: Path) -> None:
    base = {"source_id": rg.SID_FINANCES, "page_url": "https://www.finances.gov.tn/fr/loi_finance",
            "theme": "lois_finances", "langue": "ar", "date_source": None, "pages": 3, "lisible": True,
            "motif": None}
    for year, lines in ((2099, LINES_2026), (2098, LINES_2026[:6])):
        arts = [a.as_json() for a in lf.split_articles(lines)]
        store.reg_upsert(url=f"https://www.finances.gov.tn/demo/LF{year}.pdf", titre=f"قانون المالية لسنة {year}",
                         sha256=str(year), contenu={"blocs": [{"t": "p", "x": "نص"}], "modificatifs": [],
                                                    "lf": {"version": lf.LF_VERSION, "articles": arts}}, **base)
    regl = {"documents": [{"slug": "loi-2099-99", "doublons": [],
                           "versions": {"ar": {"url": "https://www.finances.gov.tn/demo/LF2099.pdf"}}}]}
    data = build_lois_finances(store, regl)
    assert [(x["annee"], x["nb_articles"], x["nb_assurance"], x["slug"]) for x in data["lois"]] == [
        (2099, 5, 2, "loi-2099-99"), (2098, 2, 0, None)]
    art3 = data["lois"][0]["articles"][2]
    assert art3["cibles"] == [{"cle": "irpp_is:38", "fr": "Code de l'IRPP et de l'IS, art. 38"},
                              {"cle": "loi:2001-5:12", "fr": "Loi n° 2001-5, art. 12"}]
    comp = data["comparaison"]
    assert comp["recente"] == 2099 and comp["precedente"] == 2098
    assert [x["statut"] for x in comp["lignes"]][:2] == ["proche", "proche"]
    assert set(data["categories"]) >= {"entreprises", "reassurance", "takaful", "auto"}


def test_official_version_preferred_over_press_copy(store: Store) -> None:
    """Même loi (DEMO-TEST) lue dans une copie du JORT mise en ligne par un journal puis chez le ministère : à
    nombre d'articles égal, la version du ministère est retenue, quel que soit l'ordre de lecture."""
    arts = [a.as_json() for a in lf.split_articles(LINES_2026)]
    for sid, url in ((rg.SID_JORT_LAPRESSE, "https://www.lapresse.tn/demo/JORT.pdf"),
                     (rg.SID_FINANCES, "https://www.finances.gov.tn/demo/LF2099.pdf")):
        store.reg_upsert(url=url, titre="قانون المالية لسنة 2099", sha256=sid, source_id=sid, page_url=url,
                         theme="lois_finances", langue="ar", date_source=None, pages=3, lisible=True, motif=None,
                         contenu={"blocs": [], "modificatifs": [], "lf": {"version": lf.LF_VERSION, "articles": arts}})
    data = build_lois_finances(store, {"documents": []})
    assert [(x["annee"], x["source_id"]) for x in data["lois"]] == [(2099, rg.SID_FINANCES)]


def test_arabic_text_preferred_and_never_compared_with_french(store: Store) -> None:
    """DEMO-TEST : le texte arabe passe avant sa traduction française ; une loi lue en français n'est pas comparée
    à une loi lue en arabe, et une loi hors comparaison n'exporte que ses articles sur l'assurance."""
    fr = [a.as_json() for a in lf.split_articles(LINES_FR, "fr")]
    ar = [a.as_json() for a in lf.split_articles(LINES_2026)]

    def add(year: int, langue: str, arts: list[dict[str, object]]) -> None:
        url = f"https://jibaya.tn/demo/LF{year}-{langue}.pdf"
        store.reg_upsert(url=url, titre=f"Loi de finances {year}", sha256=url, source_id=rg.SID_JIBAYA, page_url=url,
                         theme="lois_finances", langue=langue, date_source=None, pages=3, lisible=True, motif=None,
                         contenu={"blocs": [], "modificatifs": [], "lf": {"version": lf.LF_VERSION, "articles": arts}})

    add(2098, "fr", fr)
    add(2099, "ar", ar)
    assert build_lois_finances(store, {"documents": []})["comparaison"] is None
    add(2098, "ar", ar[:2])
    add(2097, "fr", fr)
    data = build_lois_finances(store, {"documents": []})
    assert [(x["annee"], x["langue"], x["complet"], x["nb_articles"], len(x["articles"])) for x in data["lois"]] == [
        (2099, "ar", True, 5, 5), (2098, "ar", True, 2, 2), (2097, "fr", False, 4, 3)]
    assert data["comparaison"]["precedente"] == 2098


LINES_FR = [
    "Loi n° 2098-1 du 1er décembre 2098, portant loi de finances pour l’année 2099 (DEMO-TEST).",
    "Dispositions budgétaires",
    "Article premier - Les recettes sont estimées à 1 000 dinars.",
    "Page 12 Journal Officiel de la République Tunisienne — 2 décembre 2098 N° 1",
    "Régime fiscal de l’assurance",
    "Art. 2 -",
    "1) Est modifié l’article 176 du code des assurances comme suit :",
    "Article 3 : texte cité, qui n'est pas un article de la loi.",
    "2) Sont modifiées les dispositions de l’article 20 de la loi n° 2005-106 du 19 décembre 2005.",
    "Art. 3 - La contribution des assurés est maintenue.",
    "Article 4 :",
    "Les entreprises d’assurance paient une taxe prévue par l’article 13 bis du code de la taxe sur la valeur ajoutée.",
    "Tunis, le 1 décembre 2098.",
    "Art. 5 - Tableau annexé.",
]


def test_split_articles_in_french() -> None:
    arts = lf.split_articles(LINES_FR, "fr")
    assert [a.n for a in arts] == [1, 2, 3, 4]
    one, two, three, four = arts
    assert one.titre == "Dispositions budgétaires" and "Journal Officiel" not in one.texte
    assert two.titre == "Régime fiscal de l’assurance" and "Article 3 : texte cité" in two.texte
    assert two.cibles == ["assurances:176", "loi:2005-106:20"] and "controle" in two.assurance
    assert three.assurance == ["contrats"]
    # « Article 4 : » en toutes lettres : c'est bien l'article 4, aucun « Art. 4 » n'existe
    assert four.assurance == ["entreprises"] and four.cibles == ["tva:13 bis"]
    assert "Tableau" not in four.texte

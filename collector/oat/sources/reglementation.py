"""Cadre législatif et réglementaire : textes publiés par le CGA (rubrique « Cadre légal »), par la FTUSA
(« Cadre institutionnel », notes communes, conventions), codes fiscaux de jibaya.tn (ministère des Finances) et
codes publiés par le ministère du Transport (code de commerce maritime : assurances maritimes).

Ce module repère les documents sur les pages des sources ; l'extraction du texte est dans `oat.textes`. Aucune
liste de textes n'est écrite ici : seules les pages de rubrique sont connues, leur contenu est lu à chaque passage."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from typing import Any
from urllib.parse import quote, unquote, urljoin, urlsplit

from bs4 import BeautifulSoup, Tag

from oat import textes
from oat.sources import StructureChanged

SID_CGA = "cga_reglementation"
SID_FTUSA = "ftusa_reglementation"
SID_JIBAYA = "jibaya_codes"
SID_TRANSPORT = "transport_reglementation"
SID_BNA = "bna_documents"
SID_JORT_LAPRESSE = "jort_lapresse"
SID_FINANCES = "finances_lois"

CGA_BASE = "https://www.cga.gov.tn/"
FTUSA_BASE = "https://www.ftusanet.org/"
JIBAYA_BASE = "https://jibaya.tn/"
TRANSPORT_BASE = "https://www.transport.tn/"
FINANCES_BASE = "https://www.finances.gov.tn/"
_FTUSA_AR_CADRE = "ar/الإطار-التشريعي/"

# Thèmes (rubriques du site) : clé → (libellé FR, libellé AR)
THEMES: dict[str, tuple[str, str]] = {
    "code_assurances": ("Code des assurances", "مجلة التأمين"),
    "textes_application": ("Lois, décrets et arrêtés", "القوانين والأوامر والقرارات"),
    "circulaires": ("Circulaires", "المناشير"),
    "cga": ("Règlements et décisions du CGA", "تراتيب وقرارات الهيئة العامة للتأمين"),
    "mutuelles": ("Mutuelles", "التعاونيات"),
    "normes_comptables": ("Normes comptables", "المعايير المحاسبية"),
    "fiscalite": ("Fiscalité", "الجباية"),
    "lois_finances": ("Lois de finances", "قوانين المالية"),
    "lbaft": ("Lutte contre le blanchiment (LBA/FT)", "مكافحة غسل الأموال وتمويل الإرهاب"),
    "acces_information": ("Accès à l'information", "النفاذ إلى المعلومة"),
    "deontologie": ("Déontologie des intermédiaires", "قواعد أخلاقيات المهنة"),
    "conventions": ("Conventions et accords", "الاتفاقيات"),
    "tarifs": ("Tarifs et bonus-malus", "التعريفات ونظام المكافأة"),
    "maritime": ("Commerce et assurance maritimes", "التجارة والتأمين البحري"),
    "droit_civil": ("Obligations et contrats (droit civil)", "الالتزامات والعقود"),
}


@dataclass(frozen=True)
class Rubrique:
    source_id: str
    url: str
    langue: str
    theme: str
    mode: str  # « liens » (documents liés), « page » (la page est un seul texte), « sections » (un texte par titre)


def _cga(page_id: int, theme: str) -> list[Rubrique]:
    return [Rubrique(SID_CGA, f"{CGA_BASE}index.php?id={page_id}&L={i}", lang, theme, "liens")
            for i, lang in ((0, "fr"), (1, "ar"))]


def _ftusa(path_fr: str, path_ar: str, theme: str, mode: str) -> list[Rubrique]:
    return [Rubrique(SID_FTUSA, FTUSA_BASE + quote(path_fr, safe="/-"), "fr", theme, mode),
            Rubrique(SID_FTUSA, FTUSA_BASE + quote(path_ar, safe="/-"), "ar", theme, mode)]


RUBRIQUES: list[Rubrique] = [
    *_cga(28, "code_assurances"), *_cga(29, "textes_application"), *_cga(30, "circulaires"),
    *_cga(31, "mutuelles"), *_cga(32, "fiscalite"), *_cga(33, "cga"), *_cga(222, "lbaft"),
    *_cga(234, "acces_information"), *_cga(273, "deontologie"), *_cga(274, "deontologie"),
    *_ftusa("cadre-institutionnel/code-des-assurances/", _FTUSA_AR_CADRE + "code-des-assurances/",
            "code_assurances", "page"),
    *_ftusa("cadre-institutionnel/les-decrets/", _FTUSA_AR_CADRE + "les-decrets/", "textes_application", "sections"),
    *_ftusa("cadre-institutionnel/les-arretes/", _FTUSA_AR_CADRE + "les-arretes/", "textes_application", "sections"),
    *_ftusa("cadre-institutionnel/les-textes-legislatifs-et-reglementaires/",
            _FTUSA_AR_CADRE + "les-textes-legislatifs-et-reglementaires/", "textes_application", "sections"),
    *_ftusa("notes-communes/", "ar/notes-communes/", "fiscalite", "liens"),
    *_ftusa("conventions-et-accords/", "ar/الإتفاقيات/", "conventions", "liens"),
    *_ftusa("tarifs/", "ar/تعريفات-التأمين/", "tarifs", "liens"),
    *_ftusa("bonus-malus/", "ar/نظام-المكافاة/", "tarifs", "liens"),
    # ministère du Transport, « Réglementation » du transport maritime : seuls les codes reconnus sont retenus
    Rubrique(SID_TRANSPORT, f"{TRANSPORT_BASE}fr/maritime/reglement", "fr", "maritime", "liens"),
    Rubrique(SID_TRANSPORT, f"{TRANSPORT_BASE}ar/maritime/reglement", "ar", "maritime", "liens"),
    # ministère des Finances, page « Loi de finances » : la loi de l'année et celle de l'année suivante dès sa
    # publication (lue chaque jour)
    Rubrique(SID_FINANCES, f"{FINANCES_BASE}fr/loi_finance", "fr", "lois_finances", "liens"),
]

# Documents publiés à une adresse fixe, sans page de rubrique à lire. Le code des obligations et des contrats n'est
# en accès libre sur aucun site public joignable (legislation.tn refuse les connexions de l'étranger) : la BNA met en
# ligne l'édition du ministère de la Justice (réorganisation de la loi n° 2005-87). Son serveur coupe les
# connexions HTTPS : le document est lu en HTTP, son empreinte SHA-256 permet de vérifier qu'il n'a pas changé.
DOCUMENTS_FIXES: list[tuple[str, str, str, str, str]] = [
    (SID_BNA, "http://www.bna.tn/documents/Code_des_obligations_et_des_contrats.pdf", "fr", "droit_civil",
     "Code des obligations et des contrats"),
    # JORT n° 118 du 11/12/2026 (édition arabe) : loi n° 2026-22 du 10/12/2026, loi de finances 2027. Copie
    # intégrale mise en ligne par La Presse (signalée par l'auteur du projet le 13/12/2026) tant que le
    # ministère des Finances et jibaya.tn ne la publient pas ; seul le JORT fait foi.
    (SID_JORT_LAPRESSE, "https://www.lapresse.tn/wp-content/uploads/2026/12/Journal-Arabe-1182026.pdf", "ar",
     "lois_finances", "قانون المالية لسنة 2027 (القانون عدد 22 لسنة 2026، الرائد الرسمي عدد 118)"),
    # Loi de finances 2016 (JORT n° 104 du 29/12/2015), extrait du JORT mis en ligne par le ministère des Finances
    # (jibaya.tn, fiche « Loi de finances 2016 ») : son article 56 subordonne la délivrance des attestations
    # d'assurance automobile au paiement des taxes de circulation (demandé par l'auteur du projet le 21/12/2026).
    (SID_JIBAYA, "https://jibaya.tn/wp-content/uploads/2024/01/Loi-de-Finances-2016.pdf", "fr", "lois_finances",
     "Loi n° 2015-53 du 25 décembre 2015 portant loi de finances pour l'année 2016 (JORT n° 104 du 29/12/2015)"),
    # Lois de finances 2020 à 2024, édition française du JORT mise en ligne par le ministère des Finances (jibaya.tn) :
    # relues pour savoir lesquelles changent le code des assurances, dont les copies du CGA s'arrêtent à 2018 et 2019
    # (demandé par l'auteur du projet le 22/12/2026).
    (SID_JIBAYA, "https://jibaya.tn/wp-content/uploads/2024/01/Loi-de-Finances-2020-FR.pdf", "fr", "lois_finances",
     "Loi n° 2019-78 du 23 décembre 2019 portant loi de finances pour l'année 2020 (JORT n° 104 du 27/12/2019)"),
    (SID_JIBAYA, "https://jibaya.tn/wp-content/uploads/2024/01/Loi2020_46.pdf", "fr", "lois_finances",
     "Loi n° 2020-46 du 23 décembre 2020 portant loi de finances pour l'année 2021 (JORT n° 128 du 25/12/2020)"),
    (SID_JIBAYA, "https://jibaya.tn/wp-content/uploads/2024/01/Loi-de-Finances-2022.pdf", "fr", "lois_finances",
     "Décret-loi n° 2021-21 du 28 décembre 2021 portant loi de finances pour l'année 2022 (JORT n° 119 du 28/12/2021)"),
    (SID_JIBAYA, "https://jibaya.tn/wp-content/uploads/2024/02/Decret-loi2022_79_compressed.pdf", "fr",
     "lois_finances",
     "Décret-loi n° 2022-79 du 22 décembre 2022 portant loi de finances pour l'année 2023 (JORT n° 141 du 23/12/2022)"),
    (SID_JIBAYA, "https://jibaya.tn/wp-content/uploads/2024/02/Loi2023_13.pdf", "fr", "lois_finances",
     "Loi n° 2023-13 du 11 décembre 2023 portant loi de finances pour l'année 2024 (JORT n° 144 du 12/12/2023)"),
    # Arrêté du ministre des Finances du 31/12/2015 modifiant l'arrêté du 12/04/2006 (forme et contenu de
    # l'attestation d'assurance) : JORT n° 3 du 08/01/2016, pages 63-64, extrait mis en ligne par la FTUSA. Son
    # article 4 (bis) fixe les pièces à fournir pour souscrire ou renouveler une assurance automobile.
    (SID_FTUSA, "https://www.ftusanet.org/wp-content/uploads/2016/02/ATTESTATION-DASSURANCE.pdf", "ar",
     "textes_application", "قرار من وزير المالية مؤرخ في 31 ديسمبر 2015 يتعلق بتنقيح قرار وزير المالية المؤرخ في "
     "12 أفريل 2006 المتعلق بضبط شكل شهادة التأمين ومحتواها (الرائد الرسمي عدد 3 بتاريخ 8 جانفي 2016)"),
]

# Page de présentation d'un document fixe (lien « source »), quand ce n'est pas le document lui-même.
PAGES_FIXES: dict[str, str] = {
    "https://jibaya.tn/wp-content/uploads/2024/01/Loi-de-Finances-2016.pdf": "https://jibaya.tn/docs/loi-de-finances-2016/",
    "https://jibaya.tn/wp-content/uploads/2024/01/Loi-de-Finances-2020-FR.pdf":
        "https://jibaya.tn/docs/loi-n-2019-78-du-23-decembre-2019-portant-loi-de-finances-pour-lannee-2020/",
    "https://jibaya.tn/wp-content/uploads/2024/01/Loi2020_46.pdf":
        "https://jibaya.tn/docs/loi-n-2020-46-du-23-decembre-2020-portant-loi-de-finances-pour-lannee-2021/",
    "https://jibaya.tn/wp-content/uploads/2024/01/Loi-de-Finances-2022.pdf":
        "https://jibaya.tn/docs/decret-loi-n-2021-21-du-28-decembre-2021-portant-loi-de-finances-pour-lannee-2022/",
    "https://jibaya.tn/wp-content/uploads/2024/02/Decret-loi2022_79_compressed.pdf":
        "https://jibaya.tn/docs/loi-de-finances-2023/",
    "https://jibaya.tn/wp-content/uploads/2024/02/Loi2023_13.pdf": "https://jibaya.tn/docs/loi-de-finances-2024/",
}


@dataclass(frozen=True)
class Disposition:
    """Article d'un texte signalé en tête du lecteur : numéro lu dans le texte (`num`, et début du texte de
    l'article quand le numéro se répète, `debut`), numéro affiché (`etiquette_…`), résumé en français et en
    arabe, référence de publication."""

    num: str
    debut: str
    etiquette_fr: str
    etiquette_ar: str
    fr: str
    ar: str
    publication_fr: str
    publication_ar: str


# Articles signalés, par adresse du document (le résumé reprend le texte publié, sans l'interpréter).
DISPOSITIONS: dict[str, Disposition] = {
    "https://jibaya.tn/wp-content/uploads/2024/01/Loi-de-Finances-2016.pdf": Disposition(
        num="56", debut="", etiquette_fr="56", etiquette_ar="56",
        fr="Article 56 : la délivrance des attestations d'assurance des véhicules par les entreprises d'assurance "
           "et les intermédiaires est subordonnée à la présentation d'une copie de la quittance de paiement des taxes "
           "de circulation échues (ajout à l'article 109 bis du code des droits et procédures fiscaux) ; amende "
           "fiscale administrative égale à cinq fois les taxes non payées (nouvel article 84 septies).",
        ar="الفصل 56: يتوقف تسليم شهادات تأمين العربات من قبل مؤسسات التأمين ووسطاء التأمين على تقديم نسخة من "
           "وصل خلاص معاليم الجولان الحال أجلها (إضافة إلى الفصل 109 مكرر من مجلة الحقوق والإجراءات الجبائية)، "
           "مع خطية جبائية إدارية تساوي خمس مرات المعاليم غير المدفوعة (فصل جديد 84 سابعا).",
        publication_fr="JORT n° 104 du 29 décembre 2015, p. 3154",
        publication_ar="الرائد الرسمي عدد 104 بتاريخ 29 ديسمبر 2015، صفحة 3154"),
    "https://www.ftusanet.org/wp-content/uploads/2016/02/ATTESTATION-DASSURANCE.pdf": Disposition(
        num="4", debut="(مكرر)", etiquette_fr="4 bis", etiquette_ar="4 مكرر",
        fr="Article 4 (bis) : lors de la souscription ou du renouvellement d'un contrat d'assurance des véhicules "
           "terrestres à moteur, il faut fournir une copie du certificat de visite technique en cours de validité, "
           "une copie de la carte d'identité nationale (ou du registre du commerce pour une personne morale) et une "
           "copie de la carte grise (ou d'un document équivalent pour un véhicule non immatriculé en Tunisie).",
        ar="الفصل 4 (مكرر): يتعين عند اكتتاب أو تجديد عقد تأمين العربات البرية ذات محرك تقديم نسخة من شهادة "
           "الفحص الفني سارية المفعول، ونسخة من بطاقة التعريف الوطنية (أو من السجل التجاري بالنسبة للذوات "
           "المعنوية)، ونسخة من البطاقة الرمادية أو ما يعادلها بالنسبة للعربات غير المسجلة بتونس.",
        publication_fr="JORT n° 3 du 8 janvier 2016, p. 64",
        publication_ar="الرائد الرسمي عدد 3 بتاريخ 8 جانفي 2016، صفحة 64"),
}

# La Presse (lapresse.tn) : le plan des articles récents (« news-sitemap », 48 dernières heures, autorisé par
# robots.txt) est lu à chaque passage. Un article dont le titre annonce une loi de finances est ouvert, et les PDF
# qu'il met en ligne sont retenus. Un PDF n'est gardé que s'il s'agit bien d'un numéro du JORT contenant la loi de
# finances annoncée (`jort_lf_year`) : copie non officielle, remplacée par la version du ministère des Finances dès
# sa publication. Le site du JORT (iort.tn) n'est pas lu : il bloque la navigation automatisée.
PRESSE_SITEMAP = "https://www.lapresse.tn/news-sitemap.xml"
PRESSE_MAX_ARTICLES = 5
_PRESSE_HOSTS = ("www.lapresse.tn", "lapresse.tn")
# Marques d'un numéro du JORT dans le texte (le titre de la première page est une image) : l'en-tête « السنة 169
# … عدد 118 » au début, ou le cachet de dépôt légal de la dernière page.
_JORT_HEAD = re.compile(r"السن[ـ]*ة\s+\d{2,3}\s+(?:.{0,200}?\s)?ع[ـ]*دد\s+\d{1,3}\b", re.S)
_JORT_DEPOT = re.compile(r"هذا\s+العدد\s+من\s+الرائد\s+الرسمي\s+للجمهورية\s+التونسية")
_JORT_LF = re.compile(r"قانون\s+عدد\s+\d+\s+لسنة\s+20\d\d\s+مؤرخ\s+في\s+.{0,40}?يتعلق\s+بقانون\s+المالية"
                      r"\s+لسنة\s+(20\d\d)", re.S)


def parse_presse_sitemap(xml: str) -> list[tuple[str, str, int]]:
    """Articles récents de La Presse qui annoncent une loi de finances : (adresse, titre, année de la loi)."""
    soup = BeautifulSoup(xml, "xml")
    urls = soup.find_all("url")
    if not urls:
        raise StructureChanged(SID_JORT_LAPRESSE, "plan des articles récents vide ou illisible")
    out: list[tuple[str, str, int]] = []
    for u in urls:
        loc, title = _text(u.find("loc")), _text(u.find("title"))
        y = lf_year(title)
        if loc and y is not None:
            out.append((loc, title, y))
    return out[:PRESSE_MAX_ARTICLES]


def parse_presse_article(html: str, page_url: str, annee: int) -> list[Candidat]:
    """PDF mis en ligne par un article de La Presse (dossier « wp-content/uploads » du journal)."""
    soup = BeautifulSoup(html, "lxml")
    seen: dict[str, Candidat] = {}
    for a in soup.select("a[href]"):
        url = urljoin(page_url, str(a["href"])).split("#")[0]
        parts = urlsplit(url)
        if parts.hostname in _PRESSE_HOSTS and "/wp-content/uploads/" in parts.path \
                and parts.path.lower().endswith(".pdf"):
            seen.setdefault(url, Candidat(SID_JORT_LAPRESSE, page_url, "lois_finances", "ar",
                                          f"قانون المالية لسنة {annee} (الرائد الرسمي، نسخة نشرتها جريدة لابراس)",
                                          url, extra={"annee": annee}))
    return list(seen.values())


def jort_lf_year(text: str) -> int | None:
    """Année de la loi de finances publiée dans un numéro du JORT (édition arabe), d'après son texte ; None si ce
    n'est pas un numéro du JORT ou s'il ne contient pas de loi de finances (« قانون عدد 22 لسنة 2026 مؤرخ في …
    يتعلق بقانون المالية لسنة 2027 »)."""
    if not (_JORT_HEAD.search(text[:600]) or _JORT_DEPOT.search(text)):
        return None
    m = _JORT_LF.search(text)
    return int(m.group(1)) if m else None


# jibaya.tn (WordPress) : recherche des documents ; le code le plus récent est choisi d'après l'année du titre.
JIBAYA_SEARCHES: list[tuple[str, str]] = [
    ("Code de l'IRPP et IS", "fiscalite"),
    ("assurance", "fiscalite"),  # notes communes du ministère des Finances sur l'assurance
    ("loi de finances", "lois_finances"),  # lois de finances (les deux années les plus récentes)
]

# lois de finances suivies : les LF_ANNEES années les plus récentes publiées (loi de l'année et suivante)
LF_ANNEES = 2
_LF = re.compile(r"lois?[\s-]+(?:des?[\s-]+)?finances?(?![\s-]+(?:compl|rectif))[\s-]+"
                 r"(?:pour[\s-]+l.ann[ée]e[\s-]+)?(20\d\d)"
                 r"|قانون[\s-]+المالية[\s-]+(?:لسنة[\s-]+)?(20\d\d)", re.I)


def lf_year(text: str) -> int | None:
    """Année d'une loi de finances d'après son intitulé ou son adresse (« Loi des finances pour l'année 2026 »,
    « loi-des-finances-2026 », « قانون المالية لسنة 2027 ») ; None pour un autre document ou une loi
    complémentaire."""
    m = _LF.search(text)
    return int(m.group(1) or m.group(2)) if m else None


def _latest_lf(cands: list[tuple[int, Candidat]]) -> list[Candidat]:
    years = sorted({y for y, _ in cands}, reverse=True)[:LF_ANNEES]
    return [c for y, c in cands if y in years]


@dataclass
class Candidat:
    """Un document repéré sur une page de rubrique."""

    source_id: str
    page_url: str
    theme: str
    langue: str
    titre: str
    url: str  # adresse publique du document (PDF) ou de la page avec ancre (texte en ligne)
    items: list[tuple[str, str]] | None = None  # texte en ligne (HTML), déjà découpé
    date_source: str | None = None  # date de mise à jour donnée par la source (jibaya)
    extra: dict[str, Any] = field(default_factory=dict)

    @property
    def inline(self) -> bool:
        return self.items is not None


_DRIVE = re.compile(r"https?://drive\.google\.com/file/d/([\w-]+)")


def download_url(url: str) -> str | None:
    """Adresse de téléchargement : PDF direct, ou fichier public Google Drive (lien de téléchargement)."""
    m = _DRIVE.match(url)
    if m:
        return f"https://drive.usercontent.google.com/download?id={m.group(1)}&export=download&confirm=t"
    if urlsplit(url).path.lower().endswith(".pdf"):
        return url
    return None


def cache_name(url: str) -> str:
    """Nom du fichier en cache local : identifiant Google Drive, sinon dernier segment de l'adresse."""
    m = _DRIVE.match(url)
    if m:
        return f"drive-{m.group(1)}.pdf"
    return unquote(urlsplit(url).path.rsplit("/", 1)[-1]) or "document.pdf"


def _text(el: Tag | None) -> str:
    return re.sub(r"\s+", " ", el.get_text(" ", strip=True)).strip() if el is not None else ""


def _page_title(soup: BeautifulSoup) -> str:
    t = _text(soup.title)
    t = re.sub(r"^\s*CGA\s*:\s*", "", t)
    suffix = r"\s*[-–|]\s*(FTUSA|Fédération Tunisienne des Sociétés d.Assurances|الجامعة التونسية.*)$"
    while True:
        t2 = re.sub(suffix, "", t, flags=re.I)
        if t2 == t:
            return t
        t = t2


def _title_from_file(url: str) -> str:
    name = unquote(urlsplit(url).path.rsplit("/", 1)[-1])
    name = re.sub(r"\.pdf$", "", name, flags=re.I)
    return re.sub(r"[_]+", " ", name).strip()


def _paragraphe(a: Tag) -> Tag | None:
    return a.find_parent(["p", "li", "td"])


def _link_title(a: Tag) -> str:
    """Intitulé d'un lien : son texte ; à défaut, le texte du paragraphe qui le porte."""
    t = _text(a)
    if len(t) >= 6:
        return t
    pt = _text(_paragraphe(a))
    return pt if len(pt) >= 6 and len(pt) < 400 else t


_LIBELLE_LANGUE = re.compile(r"^\W*(?:ar|fr|arabe|عربي|فرنسي)\W*$", re.I)


def _liens_egares(liens: list[tuple[Tag, str]]) -> set[str]:
    """Documents liés par un simple mot de l'intitulé d'un autre document. Sur le site du CGA, le mot « CGA » de
    « Règlement CGA n° 2-2022 » ouvre le règlement n° 1/2021 : l'intitulé du paragraphe n'est pas celui de ce lien."""
    return {u for a, u in liens if 0 < len(_text(a)) < 6 and not _LIBELLE_LANGUE.match(_text(a))
            and any(v != u and len(_text(b)) >= 6 for b, v in liens)}


def parse_cga(html: str, rub: Rubrique) -> list[Candidat]:
    soup = BeautifulSoup(html, "lxml")
    box = soup.find(id="content-left-column-ar" if rub.langue == "ar" else "content-left-column")
    if not isinstance(box, Tag):
        box = soup.find(id=re.compile(r"^content-left-column"))
    if not isinstance(box, Tag):
        raise StructureChanged(SID_CGA, f"zone de contenu absente : {rub.url}")
    page_title = _page_title(soup)
    found: dict[str, Candidat] = {}
    liens = [(a, urljoin(rub.url, str(a["href"]).strip())) for a in box.find_all("a", href=True)]
    liens = [(a, url) for a, url in liens if download_url(url) is not None and "index.php" not in url]
    for a, url in liens:
        parent = _paragraphe(a)
        egares = _liens_egares([(b, u) for b, u in liens if parent is not None and _paragraphe(b) is parent])
        titre = _text(a) if url in egares else _text(parent) if egares and len(_text(parent)) < 400 else _link_title(a)
        if url in found:
            if len(titre) > len(found[url].titre):
                found[url].titre = titre
            continue
        found[url] = Candidat(SID_CGA, rub.url, rub.theme, rub.langue, titre, url)
    for c in found.values():
        if len(c.titre) < 6 or c.titre.upper() in ("CGA", "ICI", "LIEN"):
            c.titre = page_title if len(found) == 1 else _title_from_file(c.url)
    return list(found.values())


def _ftusa_content(soup: BeautifulSoup, url: str) -> Tag:
    box = soup.select_one("section.interne div.content")
    if box is None:
        raise StructureChanged(SID_FTUSA, f"zone de contenu absente : {url}")
    for junk in box.select(".addtoany_share_save_container, script, style, form"):
        junk.decompose()
    return box


def _slug_anchor(s: str) -> str:
    return re.sub(r"[^\w]+", "-", textes._clean(s).lower(), flags=re.U).strip("-")[:80]


def parse_ftusa(html: str, rub: Rubrique) -> list[Candidat]:
    soup = BeautifulSoup(html, "lxml")
    box = _ftusa_content(soup, rub.url)
    page_title = _page_title(soup)
    out: list[Candidat] = []
    # documents liés (PDF) — conventions, tarifs, notes communes, annexes des arrêtés
    seen: set[str] = set()
    for a in box.find_all("a", href=True):
        url = urljoin(rub.url, str(a["href"]).strip())
        url = re.sub(r"\?phpMyAdmin=.*$", "", url)
        if download_url(url) is None or url in seen:
            continue
        seen.add(url)
        out.append(Candidat(SID_FTUSA, rub.url, rub.theme, rub.langue, _link_title(a) or _title_from_file(url), url))
    if rub.mode == "liens":
        return out
    items = textes.html_items(box)
    if rub.mode == "page":
        if len(items) < 5:
            raise StructureChanged(SID_FTUSA, f"texte absent : {rub.url}")
        out.append(Candidat(SID_FTUSA, rub.url, rub.theme, rub.langue, page_title, rub.url, items=items))
        return out
    # « sections » : un texte par titre du plus haut niveau employé dans la page
    top = "h1" if any(k == "h1" for k, _ in items) else "h2"
    current: Candidat | None = None
    for kind, s in items:
        if kind == top and not textes.article_header(s, rub.langue):
            current = Candidat(SID_FTUSA, rub.url, rub.theme, rub.langue, s, f"{rub.url}#{_slug_anchor(s)}", items=[])
            out.append(current)
            continue
        if current is not None and current.items is not None:
            current.items.append((kind, s))
    return [c for c in out if not c.inline or (c.items and len(c.items) >= 2)]


def jibaya_api(langue: str, query: str) -> str:
    prefix = "ar/" if langue == "ar" else ""
    return (f"{JIBAYA_BASE}{prefix}wp-json/wp/v2/docs?search={quote(query)}&per_page=50"
            "&_fields=id,slug,title,modified,link,content")


def parse_jibaya(payload: str, langue: str, query: str, theme: str) -> list[Candidat]:
    """Réponse de l'API WordPress de jibaya.tn : documents et lien du PDF dans leur contenu."""
    try:
        docs = json.loads(payload)
    except json.JSONDecodeError as exc:
        raise StructureChanged(SID_JIBAYA, f"réponse illisible pour « {query} »") from exc
    if not isinstance(docs, list):
        raise StructureChanged(SID_JIBAYA, f"réponse inattendue pour « {query} »")
    out: list[Candidat] = []
    codes: list[tuple[int, Candidat]] = []
    lfs: list[tuple[int, Candidat]] = []
    for d in docs:
        title = BeautifulSoup(d.get("title", {}).get("rendered", ""), "lxml").get_text(" ", strip=True)
        content = d.get("content", {}).get("rendered", "")
        pdfs = re.findall(r"https?://[^\"'\s<>]+\.pdf", content)
        if not pdfs:
            continue
        slug = d.get("slug", "")
        c = Candidat(SID_JIBAYA, d.get("link") or f"{JIBAYA_BASE}docs/{slug}/", theme, langue, title, pdfs[0],
                     date_source=(d.get("modified") or "")[:10] or None, extra={"slug": slug})
        if slug.startswith(("code-de-lirpp", "code-irpp", "code-dirpp", "code_irpp")):
            year = re.search(r"(20\d{2})", slug)
            if year:
                codes.append((int(year.group(1)), c))
            continue
        if theme == "lois_finances":
            y = lf_year(slug) or lf_year(title)
            if y:
                lfs.append((y, c))
            continue
        if "note-commune" in slug and re.search(r"assurance", title + " " + content[:4000], re.I):
            out.append(c)
    if codes:
        out.append(max(codes, key=lambda t: t[0])[1])  # édition la plus récente du code
    return out + _latest_lf(lfs)


def parse_finances(html: str, rub: Rubrique) -> list[Candidat]:
    """Page « Loi de finances » du ministère des Finances : une fiche par document (intitulé, lien « Télécharger »).
    Seules les lois de finances des deux années les plus récentes sont retenues (pas les rapports annexes) ; la
    langue est celle indiquée dans l'intitulé (« (Ar) »)."""
    soup = BeautifulSoup(html, "lxml")
    items = soup.select("div.wrpLien")
    if not items:
        raise StructureChanged(SID_FINANCES, f"aucune fiche de document sur {rub.url}")
    found: list[tuple[int, Candidat]] = []
    for it in items:
        title = _text(it.select_one(".ttr"))
        a = it.select_one(".linkLien a[href]")
        y = lf_year(title)
        if not a or y is None:
            continue
        langue = "ar" if re.search(r"\(\s*ar\s*\)", title, re.I) else rub.langue
        titre = f"قانون المالية لسنة {y}" if langue == "ar" else re.sub(r"\s*\(\s*fr\s*\)\s*$", "", title, flags=re.I)
        found.append((y, Candidat(SID_FINANCES, rub.url, rub.theme, langue, titre, urljoin(rub.url, str(a["href"])))))
    return _latest_lf(found)


def parse_transport(html: str, rub: Rubrique) -> list[Candidat]:
    """Page « Réglementation » du transport maritime (transport.tn) : un tableau « objet, thème, télécharger ».
    Seuls les codes que l'observatoire suit (`textes.CODES`) sont retenus : les autres textes (ports, travail
    maritime…) ne concernent pas l'assurance."""
    soup = BeautifulSoup(html, "html.parser")
    rows = soup.select("table tr")
    if not rows:
        raise StructureChanged(SID_TRANSPORT, f"tableau des textes introuvable sur {rub.url}")
    out: list[Candidat] = []
    for tr in rows:
        cells = tr.find_all("td")
        a = tr.find("a", href=re.compile(r"\.pdf$", re.I))
        if not cells or not isinstance(a, Tag):
            continue
        titre = _text(cells[0])
        if not titre or textes.detect_code(titre) is None:
            continue
        out.append(Candidat(SID_TRANSPORT, rub.url, rub.theme, rub.langue, titre, urljoin(rub.url, str(a["href"]))))
    return out

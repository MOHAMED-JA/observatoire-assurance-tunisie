"""Lecture de l'annexe 13 des états financiers (NCT 26) : « Résultat technique par catégorie d'assurance non-vie ».

Chaque colonne est une catégorie (automobile, incendie, groupe maladie…) ; chaque ligne un élément du compte
technique : primes émises et acquises, charges de prestations, solde de souscription, charges d'acquisition et de
gestion, solde financier, part des réassureurs, solde de réassurance, résultat technique. La présentation varie
d'une société à l'autre (ordre des colonnes, libellés sur deux lignes, signe moins détaché du montant, tiret pour
un montant nul), d'où une lecture prudente :

- une colonne n'est retenue que si ses montants vérifient les égalités du compte :
  primes acquises + charges de prestations = solde de souscription, et
  solde de souscription + charges d'acquisition et de gestion + solde financier + solde de réassurance =
  résultat technique ;
- quand la colonne « Total » existe, la somme des catégories doit l'égaler, et son résultat technique doit
  égaler celui de l'état de résultat technique non-vie (RTNV) lu par ailleurs ;
- sinon la catégorie est « non disponible » : aucune valeur n'est devinée.

Les montants sont rendus en dinars, positifs pour les charges (convention de l'analyse : charges de sinistres,
commissions, frais), signés pour les soldes et le résultat."""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from decimal import Decimal

from oat.etats_financiers import _NUM, _number, _plain, detect_unit, respaced

# --------------------------------------------------------------------------- catégories

# Regroupement des catégories publiées en cinq branches, celles du benchmark du secteur (rapport FTUSA) :
# automobile, incendie, transport, santé (groupe maladie), risques divers (toutes les autres).
BRANCHES: dict[str, tuple[str, str]] = {
    "auto": ("Automobile", "السيارات"),
    "incendie": ("Incendie", "الحريق"),
    "transport": ("Transport", "النقل"),
    "sante": ("Santé (groupe maladie)", "الصحة (المرض الجماعي)"),
    "rds": ("Risques divers et autres", "مخاطر مختلفة وأخرى"),
}


def branche(label: str) -> str | None:
    """Branche d'une colonne d'après son en-tête ; None pour la colonne « Total »."""
    t = _plain(label)
    if re.search(r"\btotal", t) or re.fullmatch(r"\s*montant\s*", t):
        return None
    if re.search(r"\bauto", t):
        return "auto"
    if re.search(r"incendie", t):
        return "incendie"
    if re.search(r"transport|maritime|aviation|marchandise|\bcorps\b|facultes", t):
        return "transport"
    if re.search(r"maladie|groupe|\bsante|assurance de gr", t):
        return "sante"
    return "rds"


# --------------------------------------------------------------------------- éléments du compte

# Éléments lus : code → (libellé, expression rationnelle sur le libellé simplifié). L'ordre compte : premier
# motif reconnu. Les lignes « part des réassureurs » sont écartées des motifs bruts.
_REASS = r"reassur|retrocess|cession|cede"
ELEMENTS: list[tuple[str, str, str]] = [
    ("sr", "Solde de réassurance", r"solde.{0,6}(de )?reassurance|solde.{0,4}de retrocession"),
    ("ced", "Primes cédées", r"primes? cedee|part (des )?reassureurs.{0,60}primes acquises"),
    ("cedpe", "Part des réassureurs dans les primes émises", r"part (des )?reass?u+reurs.{0,60}primes emises"),
    # « Part des réass et/ou des rétroc dans les primes acquise » (Lloyd Tunisien, sous « Primes cédées ») : la
    # variation des primes cédées non acquises, que l'égalité du solde de réassurance confirme
    ("cedpna", "Part des réassureurs dans la variation des primes non acquises",
     r"part (des )?reass?u+reurs.{0,60}primes non acquises|part (des )?reass? et.{0,40}primes acquises?"),
    ("com", "Commissions reçues des réassureurs", r"commissions? recu"),
    ("cint", "Intérêts servis aux réassureurs", r"^\W*interets? servi"),
    # second motif : lignes imprimées sous un intitulé commun « Part réassureurs dans : » (STAR)
    ("rpay", "Part des réassureurs dans les prestations payées",
     r"part (des )?reass?(u+reurs| et).{0,60}(prestations?|sinistres?) (et frais )?paye|^les prestations paye"),
    ("rprov", "Part des réassureurs dans les charges de provisions",
     r"part (des )?reass?(u+reurs| et).{0,60}charges? (de |des |pour )?prov|^les charges de provi"),
    ("rpb", "Part des réassureurs dans la participation aux bénéfices",
     r"part (des )?reass?(u+reurs| et).{0,60}(participation|dans les pb)|^la participation aux"),
    ("regal", "Part des réassureurs dans la provision pour égalisation",
     r"part (des )?reass?u+reurs.{0,60}egalisation"),
    ("rfrep", "Part des réassureurs dans les frais reportés", r"part (des )?reass?u+reurs.{0,60}frais reportes"),
    ("rfacq", "Part des réassureurs dans les frais d'acquisition",
     r"part (des )?reass?u+reurs.{0,60}frais d.?acquisition"),
    ("ract", "Part des réassureurs dans les autres charges techniques",
     r"part (des )?reass?u+reurs.{0,60}autres charges"),
    ("pe", "Primes émises", r"^\W*primes? e ?m ?i ?s ?e ?s"),
    ("vpna", "Variation des primes non acquises", r"variation des primes non acquises"),
    ("pa", "Primes acquises", r"^\W*primes? acquises?\W*$|^\W*primes? acquises?\s"),
    ("ppay", "Prestations et frais payés", r"prestations et frais payes|sinistres payes"),
    ("cprov", "Charges des provisions pour prestations",
     r"charges? des? provisions? (pour|de) (prestations?|sinistres)"),
    ("vaptp", "Variation des autres provisions techniques", r"variation des autres provisions techniques"),
    ("cprest", "Charges de prestations", r"^\W*charges? de prestations?\W*$|^\W*charges? de prestations?\s*$"),
    ("ss", "Solde de souscription", r"solde (de )?souscription"),
    ("cag", "Charges d'acquisition et de gestion nettes", r"charges d.?acquisition et de gestion"),
    ("facq", "Frais d'acquisition", r"^\W*frais d.?acquisition\W*$|^\W*frais d.?acquisition\s*$"),
    ("fadm", "Frais d'administration", r"frais d.?administration|autres charges de gestion nettes"),
    ("pnp", "Produits nets de placements", r"produits (nets )?(de|des) placements"),
    ("part", "Participation aux résultats", r"^\W*participation aux (resultats|benefices)"),
    ("sf", "Solde financier", r"solde financier"),
    ("rt", "Résultat technique", r"resultat technique"),
]
_ELEMENTS_RX = [(k, re.compile(rx)) for k, _, rx in ELEMENTS]
LIBELLES = {k: lib for k, lib, _ in ELEMENTS}

# Éléments publiés (après contrôle) : charges en montant positif
PUBLIES = ("pe", "pa", "charges", "ss", "facq", "fadm", "cag", "sf", "ced", "com", "cint", "chc", "sr", "rt")
LIBELLES_PUBLIES: dict[str, tuple[str, str]] = {
    "pe": ("Primes émises (chiffre d'affaires)", "الأقساط المصدرة (رقم المعاملات)"),
    "pa": ("Primes acquises", "الأقساط المكتسبة"),
    "charges": ("Charges de sinistres (prestations)", "عبء الحوادث"),
    "ss": ("Solde de souscription", "رصيد الاكتتاب"),
    "facq": ("Commissions et frais d'acquisition", "العمولات ومصاريف الاقتناء"),
    "fadm": ("Frais d'administration", "مصاريف الإدارة"),
    "cag": ("Charges d'acquisition et de gestion", "أعباء الاقتناء والتصرف"),
    "sf": ("Solde financier", "الرصيد المالي"),
    "ced": ("Primes cédées aux réassureurs", "الأقساط المسندة لمعيدي التأمين"),
    "com": ("Commissions reçues des réassureurs", "العمولات المقبوضة من معيدي التأمين"),
    "chc": ("Charges de sinistres cédées", "عبء الحوادث المسند"),
    "cint": ("Intérêts servis aux réassureurs", "الفوائد المدفوعة لمعيدي التأمين"),
    "sr": ("Solde de réassurance", "رصيد إعادة التأمين"),
    "rt": ("Résultat technique", "النتيجة الفنية"),
}

_TITLE = re.compile(r"resultattechni\w*(nonvie|non-vie)?(par|dela)categori|resultattechni\w*nonviepar")
_END = re.compile(r"informationscomplementaires|annexe\W*n?\W*1[4-9]|tableauderaccordement|annexe1[4-9]")
_YEAR_IN_LABEL = re.compile(r"\((?:19|20)(\d\d)\)|\b(?:19|20)\d\d\b")
_TOL = Decimal("0.003")


def _ok(a: Decimal, b: Decimal) -> bool:
    return abs(a - b) <= max(Decimal(3), abs(b) * _TOL)


# --------------------------------------------------------------------------- structures


@dataclass
class Tok:
    value: Decimal | None          # None : tiret isolé (zéro ou signe détaché)
    start: int
    end: int
    raw: str = ""


@dataclass
class Row:
    key: str
    page: int
    toks: list[Tok]
    label: str


@dataclass
class BranchExtraction:
    """Résultat de la lecture : par colonne publiée, les éléments contrôlés (en dinars)."""
    columns: list[str] = field(default_factory=list)                    # en-têtes lus
    values: dict[str, dict[str, Decimal]] = field(default_factory=dict)  # en-tête → élément → montant
    branches: dict[str, dict[str, Decimal]] = field(default_factory=dict)  # branche (ou "total") → élément
    page: int | None = None
    notes: list[str] = field(default_factory=list)


# --------------------------------------------------------------------------- découpage


def _despaced(s: str) -> str:
    # traits d'union typographiques (« Non‐Vie », U+2010) ramenés au tiret simple
    return re.sub(r"[\s'’_]", "", re.sub(r"[\u2010-\u2015\u2212]", "-", _plain(s)))


def find_sections(text: str) -> list[tuple[int, list[str]]]:
    """Sections candidates : (page, lignes) depuis un titre d'annexe 13 jusqu'aux informations complémentaires
    (au plus la page suivante). Une annexe « vie » (sans « non vie ») est écartée sauf si la société n'a pas
    d'autre tableau par catégorie."""
    pages = text.split("\f")
    out: list[tuple[int, list[str]]] = []
    for pno, page in enumerate(pages, start=1):
        lines = page.splitlines()
        for i, ln in enumerate(lines):
            d = _despaced(ln)
            if not _TITLE.search(d) or "raccordement" in d or len(d) > 140:
                continue
            vie_seule = "vie" in d.replace("nonvie", "").replace("non-vie", "") and "nonvie" not in d \
                and "non-vie" not in d
            if vie_seule:
                continue
            sec = lines[i + 1:]
            if pno < len(pages):
                sec = sec + pages[pno].splitlines()       # tableau qui déborde sur la page suivante
            cut: list[str] = []
            for s in sec:
                if _END.search(_despaced(s)) and cut:
                    break
                cut.append(s)
            out.append((pno, cut))
    return out


def _toks(line: str, start: int) -> list[Tok]:
    out: list[Tok] = []
    # tirets isolés : « - » entouré d'espaces (zéro ou signe détaché)
    for m in re.finditer(r"(?<![\w-])-(?=\s|$)|" + _NUM.pattern, line[start:]):
        s, e = m.start() + start, m.end() + start
        raw = m.group(0)
        if raw == "-":
            out.append(Tok(None, s, e))
            continue
        raw = m.group(1) or raw
        if raw.count("(") != raw.count(")"):
            raw = raw.strip("()")
        out.append(Tok(_number(raw), s, e, raw))
    return out


def _label_end(line: str) -> int:
    """Fin du libellé : premier montant (ou tiret de montant) précédé d'au moins deux espaces."""
    m = re.search(r"\s{2,}(?=\(?-?\s*\d|-\s)", line)
    if m is None:
        return len(line)
    # code NCT en tête (« PRNV11 », « CHNV41, CHNV42 ») : fait partie du libellé
    return m.start()


def _classify(label: str, exercice: int | None) -> str | None:
    t = re.sub(r"\s+", " ", _plain(label)).strip(" :.-")
    t = re.sub(r"^(?:(?:prnv|chnv|prnt|chnt|rtnv)\s?\d*\s*,?\s*)+", "", t).strip()
    if not t:
        return None
    y = _YEAR_IN_LABEL.search(t)
    if y and exercice is not None and str(exercice)[2:] not in y.group(0) and str(exercice) not in y.group(0):
        return None                                          # ligne de l'exercice précédent
    for key, rx in _ELEMENTS_RX:
        if not rx.search(t):
            continue
        if key in {"pe", "pa", "vpna", "ppay", "cprov", "part"} and re.search(_REASS, t):
            continue
        return key
    return None


_NUMBERED = re.compile(r"(?<![\d,.])\d{1,2}\s?-\s?[A-Za-zÀ-ÿ]")
_FRAG_HAUT = re.compile(r"-?\d{1,3}(?: \d{3})*")
_FRAG_BAS = re.compile(r"\d{3}")


def _merge_wrapped(lines: list[str]) -> list[str]:
    """Montant imprimé sur deux lignes dans une case trop étroite (« 108 320 » au-dessus de la ligne, « 535 »
    au-dessous) : réuni dans la ligne du milieu, à la place vide de sa colonne. Seulement si chaque morceau est
    le seul montant de sa ligne, que les deux finissent au même endroit et que la case est vide."""
    out = list(lines)

    def lone(i: int) -> re.Match[str] | None:
        ms = list(re.finditer(r"(?<![\w-])-?\d{1,3}(?: \d{3})*(?![\w])", out[i]))
        return ms[0] if len(ms) == 1 else None

    for i in range(1, len(out) - 1):
        up, down = lone(i - 1), lone(i + 1)
        if up is None or down is None:
            continue
        a, b = up.group(0).strip(), down.group(0).strip()
        if not _FRAG_HAUT.fullmatch(a) or not _FRAG_BAS.fullmatch(b) or abs(up.end() - down.end()) > 4:
            continue
        mid = out[i]
        if len([c for c in re.split(r"\s{2,}", mid) if re.search(r"\d", c)]) < 3:
            continue
        merged = f"{a} {b}"
        end = max(up.end(), down.end())
        start = end - len(merged)
        padded = mid.ljust(end)
        # case vide : deux espaces au moins de part et d'autre
        if start < 2 or padded[start - 2:end + 2].strip():
            continue
        out[i] = padded[:start] + merged + padded[end:]
        out[i - 1] = out[i - 1][:up.start()] + " " * (up.end() - up.start()) + out[i - 1][up.end():]
        out[i + 1] = out[i + 1][:down.start()] + " " * (down.end() - down.start()) + out[i + 1][down.end():]
    return out


def parse_rows(lines: list[str], page: int, exercice: int | None) -> tuple[list[str], list[Row]]:
    """Lignes reconnues (premier exemplaire de chaque élément) et lignes d'en-tête (avant la première ligne)."""
    rows: list[Row] = []
    header: list[str] = []
    buffer: list[str] = []
    seen: set[str] = set()
    clean = [re.sub(r"[\u00ad\u2010\u2011\u2012\u2013\u2212]", "-", r) for r in lines if r.strip()]
    clean = [r for r in _merge_wrapped(clean) if r.strip()]
    consumed: set[int] = set()
    for i, raw in enumerate(clean):
        if i in consumed:
            continue
        cut = _label_end(raw)
        label = raw[:cut].strip()
        toks = _toks(raw, cut)
        nums = [t for t in toks if t.value is not None]
        if not rows and _NUMBERED.search(raw) and not [
                t for t in _toks(_NUMBERED.sub(" ", raw), 0) if t.value is not None]:
            nums = []                                   # en-têtes numérotés (« 1-AUTO   2-TRANSPORT »)
        if not nums:
            if not rows and re.search(r"[A-Za-zÀ-ÿ]", raw):
                header.append(raw)
            if re.search(r"[A-Za-zÀ-ÿ]{3}", raw):
                buffer.append(raw.strip())
                buffer = buffer[-2:]
            continue
        own = _classify(label, exercice)
        if own is not None and buffer and _classify(buffer[-1], exercice) is not None:
            # la ligne au-dessus est l'intitulé d'une rubrique (« Primes acquises », puis « Primes émises ») :
            # le libellé de la ligne suffit
            key: str | None = own
        else:
            key = _classify(" ".join([*buffer, label]), exercice) or own
        if key is None and buffer and not label and i + 1 < len(clean):
            # libellé imprimé de part et d'autre des montants (« Charges d'acquisition et de » / montants /
            # « gestion nettes ») : la fin du libellé est sur la ligne suivante, sans montant
            nxt = clean[i + 1]
            # suite en minuscule : pas le titre de la ligne suivante
            if re.match(r"\s*[a-zà-ÿ]{3}", nxt) and not [t for t in _toks(nxt, _label_end(nxt)) if t.value]:
                key = _classify(" ".join([*buffer, label, nxt.strip()]), exercice)
                if key is not None:
                    consumed.add(i + 1)
        buffer = []
        if key is None or key in seen:
            continue
        seen.add(key)
        rows.append(Row(key, page, toks, label))
    return header, rows


# --------------------------------------------------------------------------- colonnes


def _cluster(ends: list[int], gap: int = 4, min_count: int = 3) -> list[int]:
    if not ends:
        return []
    ends = sorted(ends)
    groups: list[list[int]] = [[ends[0]]]
    for e in ends[1:]:
        if e - groups[-1][-1] <= gap:
            groups[-1].append(e)
        else:
            groups.append([e])
    return [max(g) for g in groups if len(g) >= min_count]


def _header_columns(header: list[str], ends: list[int]) -> list[str]:
    """Libellé de chaque colonne : mots de l'en-tête rattachés à la colonne dont la fin est la plus proche à
    droite de leur centre (les montants sont alignés à droite sous l'en-tête)."""
    labels: list[list[tuple[int, int, str]]] = [[] for _ in ends]
    spans: list[tuple[int, int, str]] = []        # libellés coupés mot à mot sur plusieurs colonnes

    def nearest(centre: float) -> int | None:
        k = min(range(len(ends)), key=lambda j: abs(ends[j] - 4 - centre))
        return k if abs(ends[k] - 4 - centre) <= 18 else None

    for i, ln in enumerate(header):
        for m in re.finditer(r"\S+(?: \S+)*", ln):
            group = m.group(0)
            if not re.search(r"[A-Za-zÀ-ÿ]", group) or re.search(r"annexe|exprim|dinar|\(en|elements|categories",
                                                                 _plain(group)) or _not_a_column(group):
                continue
            # mots séparés d'un seul espace : un même libellé, sauf s'ils tombent sur des colonnes différentes
            # (« AUTOMOBILE ACCEPTATION » imprimés côte à côte)
            words = [(w.start() + m.start(), w.end() + m.start(), w.group(0)) for w in re.finditer(r"\S+", group)]
            cols = [nearest((a + b) / 2) for a, b, _ in words]
            whole = nearest((m.start() + m.end()) / 2)
            if len(words) > 1 and len({c for c in cols if c is not None}) > 1 and all(c is not None for c in cols):
                for (a, _, w), c in zip(words, cols, strict=True):
                    labels[c].append((i, a, w))  # type: ignore[index]
                spans.append((m.start(), m.end(), group))
            elif whole is not None:
                labels[whole].append((i, m.start(), group))
    # colonne sans en-tête à côté d'un libellé de plusieurs mots (« TRANSPORT MALADIE » imprimés côte à côte au
    # dessus de deux colonnes) : le dernier mot revient à la colonne vide
    for k in range(len(labels)):
        if labels[k] or k == 0 or len(labels[k - 1]) != 1:
            continue
        i, a, group = labels[k - 1][0]
        mots = group.split(" ")
        if len(mots) == 2 and all(len(w) >= 3 for w in mots):
            labels[k - 1] = [(i, a, mots[0])]
            labels[k] = [(i, a + len(mots[0]) + 1, mots[1])]
    out = [" ".join(w for _, _, w in sorted(ws)) for ws in labels]
    # colonne restée sans libellé sous un libellé coupé mot à mot (« CREDIT EXPORT RISQUES FINANCIE
    # ACCEPTATION ») : le libellé entier, seulement si tous ses mots relèvent de la même branche (le découpage
    # exact n'importe alors pas pour le regroupement par branche)
    for k, nm in enumerate(out):
        if nm or k == len(out) - 1:
            continue
        for a, b, group in spans:
            brs = {branche(w) for w in group.split(" ")}
            if a <= ends[k] and b >= ends[k] - 20 and len(brs) == 1 and None not in brs:
                out[k] = group
                break
    return out


def _not_a_column(group: str) -> bool:
    """« LIBELLES », « Rubriques » ou intitulé d'une rubrique du compte (« Primes acquises ») : pas une colonne."""
    t = _plain(group).strip(" :")
    return bool(re.fullmatch(r"libelles?|rubriques?|designations?|elements?", t)) or _classify(t, None) is not None


def _unique(names: list[str]) -> list[str]:
    """Deux colonnes du même nom (libellé partagé) : numérotées, pour ne pas se recouvrir."""
    seen: dict[str, int] = {}
    out = []
    for nm in names:
        if nm and names.count(nm) > 1:
            seen[nm] = seen.get(nm, 0) + 1
            out.append(f"{nm} ({seen[nm]})")
        else:
            out.append(nm)
    return out


def _header_by_order(header: list[str], n: int) -> list[str] | None:
    """En-têtes rangés de gauche à droite (mots superposés sur plusieurs lignes réunis) ; None si leur nombre
    n'est pas celui des colonnes de chiffres."""
    groups: list[tuple[float, int, str]] = []
    for i, ln in enumerate(header):
        for m in re.finditer(r"\S+(?: \S+)*", ln):
            g = m.group(0)
            if not re.search(r"[A-Za-zÀ-ÿ]", g) or re.search(r"annexe|exprim|dinar|\(en|elements|categories",
                                                             _plain(g)) or _not_a_column(g):
                continue
            groups.append(((m.start() + m.end()) / 2, i, g))
    groups.sort()
    merged: list[list[tuple[float, int, str]]] = []
    for grp in groups:
        if merged and abs(grp[0] - merged[-1][0][0]) <= 6 and all(x[1] != grp[1] for x in merged[-1]):
            merged[-1].append(grp)
        else:
            merged.append([grp])
    if len(merged) != n:
        return None
    return [" ".join(w for _, _, w in sorted(col, key=lambda x: x[1])) for col in merged]


_NUMBERED_ITEM = re.compile(r"(?<![\d,.])(\d{1,2})\s?-\s?([A-Za-zÀ-ÿ].*?)"
                            r"(?=[ ]?(?<![\d,.])\d{1,2}\s?-\s?[A-Za-zÀ-ÿ]|\s{2,}|$)")


def _header_numbered(header: list[str], n: int) -> list[str] | None:
    """En-têtes numérotés (« 1-AUTO », « 2-TRANSPORT »… « TOTAL ») imprimés sur deux lignes en quinconce : rangés
    par leur numéro, la colonne « Total » en dernier ; None si leur nombre n'est pas celui des colonnes."""
    items: list[tuple[int, str]] = []
    total: list[str] = []
    for ln in header:
        for m in _NUMBERED_ITEM.finditer(ln):
            items.append((int(m.group(1)), m.group(2).strip()))
        total += re.findall(r"(?<!\S)total(?: general)?(?!\S)", ln, flags=re.I)
    if len(items) < 3 or len({k for k, _ in items}) != len(items) or len(items) + len(total) != n:
        return None
    return [nm for _, nm in sorted(items)] + total


def _col_of(ends: list[int], end: int) -> int | None:
    k = min(range(len(ends)), key=lambda j: abs(ends[j] - end), default=None)
    return k if k is not None and abs(ends[k] - end) <= 5 else None


def _split(t: Tok, ends: list[int]) -> list[Tok]:
    """Deux montants séparés d'un seul espace (« 3 116 515 108 889 672 ») : coupés là où la première partie
    finit au plus près d'une colonne. Au-delà de quatre groupes de chiffres, un montant n'est pas plausible."""
    if t.value is None or "," in t.raw:
        return [t]
    groups = re.split(r"[ .\u00a0\u202f]", t.raw.strip("()-"))
    if len(groups) <= 4:
        return [t]
    neg = t.raw.startswith(("-", "("))
    offset = t.start + (len(t.raw) - len(t.raw.lstrip("(-")))
    best: tuple[int, int] | None = None          # (écart à la colonne, k)
    for k in range(1, len(groups)):
        if k > 4 or len(groups) - k > 4 or len(groups[k]) != 3:
            continue
        lend = offset + len(" ".join(groups[:k]))
        cl, cr = _col_of(ends, lend), _col_of(ends, t.end)
        if cl is None or cr is None or cl == cr:
            continue
        dist = abs(ends[cl] - lend)
        if best is None or dist < best[0]:
            best = (dist, k)
    if best is None:
        return [t]
    k = best[1]
    left, right = " ".join(groups[:k]), " ".join(groups[k:])
    lend = offset + len(left)
    lv, rv = _number(left), _number(right)
    return [Tok(-lv if neg else lv, t.start, lend, left), Tok(rv, lend + 1, t.end, right)]


def _assign(row: Row, ends: list[int], n: int, dash_zero: bool = False) -> dict[int, Decimal] | None:
    """Montants d'une ligne par colonne. Tirets : zéro s'ils tombent sur une colonne vide, sinon signe du montant
    qui suit."""
    def col_of(end: int) -> int | None:
        return _col_of(ends, end)

    toks = [part for t in row.toks for part in _split(t, ends)]
    nums = [t for t in toks if t.value is not None]
    # signe détaché collé au montant suivant (« - 12 810 430 ») : rattaché quand le tiret n'est pas sur une colonne
    out: dict[int, Decimal] = {}
    used: set[int] = set()
    if len(nums) == n and not any(t.value is None for t in toks):
        return {k: t.value for k, t in enumerate(nums) if t.value is not None}
    for t in nums:
        k = col_of(t.end)
        if k is None or k in used:
            return None
        used.add(k)
        out[k] = t.value  # type: ignore[assignment]
    for i, t in enumerate(toks):
        if t.value is not None:
            continue
        k = col_of(t.end)
        if k is not None and k not in used:
            out[k] = Decimal(0)
            used.add(k)
            continue
        if dash_zero:
            continue                     # négatifs entre parenthèses : un tiret n'est jamais un signe
        nxt = next((x for x in toks[i + 1:] if x.value is not None), None)
        if nxt is None:
            continue
        kn = col_of(nxt.end)
        if kn is None:
            continue
        # tiret qui n'est pas un zéro : signe moins détaché du montant qui le suit
        if kn in out and out[kn] > 0:
            out[kn] = -out[kn]
    return out


# --------------------------------------------------------------------------- contrôle d'une colonne


def _check(col: dict[str, Decimal], ocr: bool = False) -> dict[str, Decimal] | None:
    """Éléments contrôlés d'une colonne, charges en positif ; None si les égalités du compte ne tombent pas.
    Lecture par OCR : seuls les éléments recoupés par une égalité sont gardés (frais d'acquisition et de gestion
    si leur somme donne les charges d'acquisition et de gestion ; ni cessions ni commissions)."""
    g = col.get
    pa = g("pa")
    pe0, vpna0 = g("pe"), g("vpna")
    if pa is None and pe0 is not None and vpna0 is not None:
        pa = pe0 + vpna0
    rt = g("rt")
    if pa is None or g("ss") is None or rt is None:
        return None
    # charges de prestations : ligne imprimée, ou somme de ses rubriques (certaines sociétés laissent la variation
    # des autres provisions techniques hors du sous-total imprimé)
    cands: list[Decimal | None] = [g("cprest")]
    ppay = g("ppay")
    if ppay is not None:
        cprov = g("cprov") or Decimal(0)
        cands += [ppay + cprov + (g("vaptp") or Decimal(0)), ppay + cprov]
    ss = g("ss")
    charges_pos: Decimal | None = None
    for charges in cands:
        if charges is None or ss is None:
            continue
        if _ok(ss, pa + charges):                     # charges imprimées en négatif
            charges_pos = -charges
            break
        if _ok(ss, pa - charges):
            charges_pos = charges
            break
    if charges_pos is None or ss is None:
        return None
    sf, sr, cag = g("sf"), g("sr"), g("cag")
    pnp = g("pnp")
    if sf is None and pnp is not None:
        sf = pnp + (g("part") or Decimal(0))
    if cag is None or sf is None or sr is None:
        return None
    if _ok(rt, ss + cag + sf + sr):
        cag_pos = -cag
    elif _ok(rt, ss - cag + sf + sr):
        cag_pos = cag
    else:
        return None
    out = {"pa": pa, "charges": charges_pos, "ss": ss, "cag": cag_pos, "sf": sf, "sr": sr, "rt": rt}
    pe = g("pe")
    if pe is not None and (g("vpna") is None or _ok(pa, pe + g("vpna"))):  # type: ignore[operator]
        out["pe"] = pe
    if ocr:
        fa, fd = g("facq"), g("fadm")
        if fa is not None and fd is not None and _ok(abs(fa) + abs(fd), abs(cag_pos)):
            out["facq"], out["fadm"] = abs(fa), abs(fd)
        return out
    for k in ("facq", "fadm"):
        v = g(k)
        if v is not None and abs(v) <= abs(cag_pos) + 3:
            out[k] = abs(v)
    if "ced" not in col and "cedpe" in col and "cedpna" in col:
        out["ced"] = abs(col["cedpe"] + col["cedpna"])           # primes cédées acquises = émises + variation
    for k in ("ced", "com"):
        v = g(k)
        if v is not None:
            out[k] = abs(v)
    # intérêts servis sur les dépôts des réassureurs (BIAT) : compris dans le solde de réassurance, signe conservé
    if (v := g("cint")) is not None:
        out["cint"] = v
    _reassurance(col, out)
    return out


# lignes du solde de réassurance qui ne sont ni des primes ni des sinistres
_AUTRES_REASS = ("com", "cint", "rpb", "regal", "rfrep", "rfacq", "ract")


def _reassurance(col: dict[str, Decimal], out: dict[str, Decimal]) -> None:
    """Sinistres cédés lus directement (part des réassureurs dans les prestations payées et dans les charges de
    provisions) et primes cédées acquises, si les lignes imprimées redonnent le solde de réassurance. ASTREE et COMAR
    impriment à part la variation des primes cédées non acquises : elle s'ajoute alors aux primes cédées."""
    if not {"sr", "rpay", "rprov"} <= col.keys():
        return
    zero = Decimal(0)
    sinistres = col["rpay"] + col["rprov"]
    reste = sinistres + sum((col.get(k, zero) for k in _AUTRES_REASS), zero)
    var = col.get("cedpna", zero)
    bases = [col["ced"] + var, col["ced"]] if "ced" in col else [col["cedpe"] + var] if "cedpe" in col else []
    for ced in bases:
        if _ok(col["sr"], ced + reste):
            out["ced"], out["chc"] = abs(ced), sinistres
            return


def _check_col(col: dict[str, Decimal], ocr: bool = False) -> dict[str, Decimal] | None:
    """Comme `_check` ; si la ligne intitulée « Primes acquises » porte en fait les primes émises (ASTREE 2024 :
    solde de souscription = cette ligne + variation des primes non acquises − charges), seconde lecture où les
    primes acquises sont recalculées. Les égalités du compte tranchent."""
    res = _check(col, ocr)
    if res is None and "pa" in col and "vpna" in col and "pe" not in col and col["vpna"] != 0:
        res = _check({**col, "pe": col["pa"], "pa": col["pa"] + col["vpna"]}, ocr)
    return res


# --------------------------------------------------------------------------- lecture


# égalités du compte servant à placer une case vide : élément → (total, composantes)
_EGALITES: dict[str, tuple[str, tuple[str, ...]]] = {
    "pe": ("pa", ("pe", "vpna")),
    "vpna": ("pa", ("pe", "vpna")),
}


def _read_section(lines: list[str], page: int, exercice: int | None, ocr: bool = False) -> BranchExtraction | None:
    header, rows = parse_rows(lines, page, exercice)
    if not any(r.key == "rt" for r in rows):
        return None
    ends = _cluster([t.end for r in rows for t in r.toks if t.value is not None])
    counts = [len([t for t in r.toks if t.value is not None]) for r in rows]
    n = max(set(counts), key=counts.count) if counts else 0
    if len(ends) < 2:
        return None
    cols: dict[int, dict[str, Decimal]]
    by_order = n != len(ends) and n >= 2 and counts.count(n) >= 0.6 * len(counts)
    if by_order:
        # colonnes mal alignées (couche texte réespacée) : chaque ligne complète est lue dans l'ordre des colonnes
        names = _header_by_order(header, n)
        if names is None:
            return None
        cols = {k: {} for k in range(n)}
        full = [r for r in rows if len(r.toks) == n and all(t.value is not None for t in r.toks)]
        for r in full:
            for k, t in enumerate(r.toks):
                cols[k][r.key] = t.value  # type: ignore[assignment]
        # ligne à une case vide : la case manquante est placée là où l'égalité du compte tombe juste dans toutes
        # les autres colonnes, et seulement si une seule place convient ; la colonne de la case vide reste sans
        # valeur pour cet élément (non disponible)
        for r in rows:
            nums = [t.value for t in r.toks if t.value is not None]
            if r in full or len(nums) != n - 1 or len(nums) != len(r.toks) or r.key not in _EGALITES:
                continue
            tot, comp = _EGALITES[r.key]
            fits: list[tuple[int, list[Decimal]]] = []
            for pos in range(n):
                vec = [*nums[:pos], Decimal(0), *nums[pos:]]
                if all(k == pos or (tot in cols[k] and all(q in cols[k] for q in comp if q != r.key) and _ok(
                        cols[k][tot], sum((vec[k] if q == r.key else cols[k][q] for q in comp), Decimal(0))))
                       for k in range(n)):
                    fits.append((pos, vec))
            if len(fits) == 1:
                pos, vec = fits[0]
                for k in range(n):
                    if k != pos:
                        cols[k][r.key] = vec[k]
    else:
        n = len(ends)
        cols = {k: {} for k in range(n)}
        # montants négatifs imprimés entre parenthèses dans le tableau : les tirets sont des zéros
        dash_zero = sum(1 for r in rows for t in r.toks if t.raw.startswith("(")) >= 3
        for r in rows:
            got = _assign(r, ends, n, dash_zero)
            if got is None:
                continue
            # case vide sur une ligne lue : montant nul (les égalités du compte le vérifient) ; par OCR, une case
            # sans montant est illisible (« # ») et reste non disponible
            for k in range(n):
                if k in got or not ocr:
                    cols[k][r.key] = got.get(k, Decimal(0))
        names = _header_numbered(header, n) or _header_columns(header, ends)
        if any(not nm for nm in names):
            # une colonne sans en-tête : les libellés sont décalés ; lecture dans l'ordre si elle donne autant
            # d'en-têtes que de colonnes, sinon aucune catégorie n'est nommée (seul le total, contrôlé, compte)
            names = _header_by_order(header, n) or [""] * n
    names = _unique(names)
    ex = BranchExtraction(columns=names, page=page)
    checked: dict[int, dict[str, Decimal]] = {}
    for k in range(n):
        c = _check_col(cols[k], ocr)
        if c is not None:
            checked[k] = c
    if not checked:
        return None
    totals = [k for k, nm in enumerate(names) if nm and branche(nm) is None]
    # dernière colonne sans en-tête « Total » mais égale, élément par élément, à la somme des précédentes (société
    # d'une seule branche : la colonne est imprimée deux fois) : c'est le total, à ne pas additionner
    if not totals and n > 1 and len(checked) == n and all(
            abs(sum((checked[k].get(e, Decimal(0)) for k in range(n - 1)), Decimal(0)) - v) <= 1
            for e, v in checked[n - 1].items()):
        names = [re.sub(r" \(1\)$", "", nm) if n == 2 else nm for nm in names[:-1]] + ["Total"]
        ex.columns = names
        totals = [n - 1]
        ex.notes.append("dernière colonne égale à la somme des autres : lue comme colonne Total")
    total_k = totals[-1] if totals else None
    # somme des catégories = total : sinon une colonne a été mal rattachée, la lecture est écartée
    if total_k is not None and total_k in checked:
        parts = [k for k in range(n) if k not in totals]
        if all(k in checked for k in parts):
            for e in ("pa", "charges", "ss", "cag", "sf", "sr", "rt"):
                s = sum((checked[k][e] for k in parts), Decimal(0))
                if not _ok(s, checked[total_k][e]):
                    # colonne « Total » tronquée ou mal lue : écartée ; le total est alors la somme des catégories,
                    # contrôlée ensuite contre le résultat technique de l'état de résultat
                    ex.notes.append(f"somme des catégories ≠ colonne Total pour « {e} » : colonne Total écartée")
                    del checked[total_k]
                    break
    for k, c in checked.items():
        ex.values[names[k] or f"colonne {k + 1}"] = c
    return ex


def _richesse(ex: BranchExtraction) -> tuple[int, int]:
    """Colonnes contrôlées, puis nombre d'éléments lus : départage deux lectures d'une même annexe."""
    return len(ex.values), sum(len(v) for v in ex.values.values())


def extract(text: str, exercice: int | None, rtnv: Decimal | None = None, ocr: bool = False) -> BranchExtraction:
    """Lit l'annexe 13. `rtnv` : résultat technique non-vie de l'état de résultat (en dinars), pour contrôle.
    `ocr` : texte reconnu par OCR (`ocr.table_pages`), lu avec les règles prudentes de `_check`."""
    unit = detect_unit(text) or 1
    best: BranchExtraction | None = None
    for attempt in (text,) if ocr else (text, respaced(text)):
        for page, lines in find_sections(attempt):
            ex = _read_section(lines, page, exercice, ocr)
            if ex is None:
                continue
            if best is None or _richesse(ex) > _richesse(best):
                best = ex
        # lecture complète : chaque colonne contrôlée, primes cédées comprises
        if best is not None and best.values and len(best.values) == len([c for c in best.columns if c]) \
                and all("ced" in v for v in best.values.values()):
            break
    if best is None:
        return BranchExtraction(notes=["annexe 13 non trouvée ou non lisible"])
    if unit != 1:
        best.values = {c: {k: v * unit for k, v in vals.items()} for c, vals in best.values.items()}
    if ocr:
        best.notes.append("annexe insérée en image, lue par OCR (éléments non recoupés par une égalité écartés)")
    _aggregate(best, rtnv)
    return best


def _aggregate(ex: BranchExtraction, rtnv: Decimal | None) -> None:
    """Branches : somme des colonnes de chaque branche, si toutes ses colonnes sont contrôlées. Total : colonne
    « Total » (ou somme de toutes les colonnes) contrôlée contre le résultat technique non-vie."""
    names = [c for c in ex.columns if c]
    # plusieurs colonnes « Total » (affaires directes, puis acceptations, puis total général) : la dernière est le
    # total ; les autres sont des sous-totaux, ni catégories ni total
    totals = [c for c in names if branche(c) is None]
    total = totals[-1] if totals else None
    cats = [c for c in names if branche(c) is not None]
    if total is not None and total in ex.values:
        ex.branches["total"] = dict(ex.values[total])
    elif cats and all(c in ex.values for c in cats):
        ex.branches["total"] = {e: sum((ex.values[c][e] for c in cats if e in ex.values[c]), Decimal(0))
                                for e in PUBLIES if all(e in ex.values[c] for c in cats)}
    if "total" in ex.branches and rtnv is not None and not _ok(ex.branches["total"]["rt"], rtnv):
        ex.notes.append(f"résultat technique de l'annexe {ex.branches['total']['rt']} ≠ état de résultat {rtnv} : "
                        "lecture écartée")
        ex.branches.clear()
        ex.values.clear()
        return
    by_b: dict[str, list[str]] = {}
    for c in cats:
        b = branche(c)
        if b:
            by_b.setdefault(b, []).append(c)
    for b, cs in by_b.items():
        if not all(c in ex.values for c in cs):
            continue
        ex.branches[b] = {e: sum((ex.values[c][e] for c in cs), Decimal(0))
                          for e in PUBLIES if all(e in ex.values[c] for c in cs)}

"""Effectif et charges de personnel publiés dans les notes des états financiers annuels (CMF).

Chaque société présente ces informations à sa façon : en-tête de la note de présentation (« Effectif : 512 »),
tableau « Répartition de l'effectif par catégorie », phrase (« l'effectif total s'établit à 282 employés »),
note « Ventilation des charges de personnel », tableau des charges par nature ou tableau de passage des charges
par nature aux charges par destination. Le lecteur n'accepte une valeur que si elle se contrôle :

- tableau avec une ligne « Total » : la somme des catégories doit lui être égale ;
- tableau sans total (COMAR, CARTE) : somme des catégories publiées, seulement sous un titre explicite ;
- ligne d'un tableau à plusieurs colonnes : la dernière colonne doit être la somme des autres (tableau de
  passage), ou la troisième la différence des deux premières (variation N / N-1) ;
- un titre ou un en-tête portant un autre exercice que celui du document écarte la valeur ;
- deux lectures différentes du même montant : rien n'est retenu (la note l'explique).

Rien n'est déduit ni estimé : une valeur absente reste absente (« non disponible »).
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field
from decimal import ROUND_HALF_UP, Decimal

_YEAR = re.compile(r"\b(20\d\d)\b")
_CHUNKS = re.compile(r"\s{2,}")
_AMOUNT = re.compile(r"^[<(\-‐]?\s*(\d{1,3}(?:[ \u00a0\u202f.]\d{3})+|\d{1,9})(?:,(\d{1,3}))?\s*[>)]?$")
_INT = re.compile(r"^(\d{1,5}|\d{1,2} \d{3})$")
_PCT = re.compile(r"^-?\d+(?:[.,]\d+)?\s?%$")

MAX_EFFECTIF = 5_000              # plus grand assureur tunisien : quelques centaines de salariés
MIN_CHARGES = Decimal(100_000)    # en dinars ; en deçà, ce n'est pas une masse salariale d'assureur
MAX_CHARGES = Decimal(500_000_000)


def _plain(s: str) -> str:
    s = unicodedata.normalize("NFKD", s.replace("’", "'").replace("‘", "'").replace("‐", "-"))
    return "".join(c for c in s if not unicodedata.combining(c)).lower()


def _amount(chunk: str) -> Decimal | None:
    c = chunk.strip()
    # « 19 957 151.975 » : milliers séparés par des espaces, millimes après un point
    m = re.match(r"^(\d{1,3}(?: \d{3})+)\.(\d{3})$", c)
    if m:
        return Decimal(m.group(1).replace(" ", "") + "." + m.group(2))
    m = _AMOUNT.match(c)
    if not m:
        return None
    entier = re.sub(r"\D", "", m.group(1))
    v = Decimal(entier + ("." + m.group(2) if m.group(2) else ""))
    return -v if c[0] in "<(-‐" else v


def _chunks(line: str) -> list[str]:
    return [c for c in _CHUNKS.split(line.strip()) if c]


def _split(line: str) -> tuple[str, list[str]]:
    """Libellé (texte avant le premier nombre) et colonnes numériques d'une ligne de tableau."""
    parts = _chunks(line)
    label: list[str] = []
    nums: list[str] = []
    for p in parts:
        if nums or _amount(p) is not None or _PCT.match(p) or (p in ("-", "–") and label):
            nums.append(p)
        else:
            label.append(p)
    # « Effectif : 512 » : le nombre colle au libellé
    if not nums and label:
        m = re.match(r"^(.*?[:\s])(\d[\d ]*)$", label[-1])
        if m and _amount(m.group(2)) is not None:
            label[-1] = m.group(1).strip()
            nums = [m.group(2)]
    return re.sub(r"^\W+|[\s*:•-]+$", "", " ".join(label)), nums


def _values(nums: list[str]) -> list[Decimal]:
    """Montants d'une ligne, pourcentages ignorés ; « - » vaut zéro."""
    out: list[Decimal] = []
    for n in nums:
        if _PCT.match(n):
            continue
        if n in ("-", "–"):
            out.append(Decimal(0))
            continue
        v = _amount(n)
        if v is not None:
            out.append(v)
    return out


@dataclass
class Lecture:
    valeur: Decimal
    page: int
    methode: str


@dataclass
class Personnel:
    effectif: Lecture | None = None
    charges: Lecture | None = None
    charges_nature: Lecture | None = None      # total des charges par nature (dénominateur de la part du personnel)
    notes: list[str] = field(default_factory=list)


def _header_autre_annee(lines: list[str], i: int, exercice: int, back: int = 8) -> bool:
    """L'en-tête de colonnes au-dessus de la ligne i porte-t-il d'abord (le plus à gauche) un autre exercice ?
    L'en-tête peut tenir sur plusieurs lignes (« 31/12/2022 » puis, plus bas et plus à droite, « 31/12/2021 »)."""
    found: list[tuple[int, int]] = []
    for j in range(i - 1, max(-1, i - back - 1), -1):
        if re.search(r"\d{1,3}[ .]\d{3}[ .]\d{3}", lines[j]):
            if found:
                break                  # au-dessus de l'en-tête : un autre tableau
            continue                   # autre ligne du même tableau
        # colonnes de montants : à droite du libellé (une année au fil d'une phrase n'est pas un en-tête)
        found += [(m.start(), int(m.group(1))) for m in _YEAR.finditer(lines[j]) if m.start() >= 30]
    return bool(found) and min(found)[1] != exercice


def _dinars(v: Decimal) -> Decimal:
    return v.quantize(Decimal(1), rounding=ROUND_HALF_UP)


def _page_of(text: str, pos: int) -> int:
    return text.count("\f", 0, pos) + 1


def _other_year(line: str, exercice: int) -> bool:
    """La ligne porte-t-elle une date ou un exercice, et est-ce un autre que celui du document ?"""
    years = [int(y) for y in _YEAR.findall(line)]
    return bool(years) and years[0] != exercice


# --------------------------------------------------------------------------- effectif

_EFF_TITLE = re.compile(
    r"(repartition|ventilation|detail|structure)\W+(de\W+)?(l\W?)?effectifs?|effectifs?\W+(du\W+personnel|employes?"
    r"|par\W+categorie|au\W+\d|au\W+31)|effectif\W+du\W+personnel\W+se\W+detaille")
_EFF_EXCLU = re.compile(r"montant effectif|participation|cles? de repartition|temps effectif|taux effectif|"
                        r"engagement effectif|selon l.effectif|effectif de la direction|cantonnement")
_EFF_PHRASE = re.compile(r"effectif\W+(total|global)?[^.]{0,80}?(s.etablit|s.eleve|est\s+de|atteint|totalise)"
                         r"[^0-9]{0,25}?(\d{1,2} \d{3}|\d{1,4})\s+(employes|salaries|agents|personnes|collaborateurs)")
_EFF_LIGNE = re.compile(r"^effectifs?(\s*\([^)]*\))?(\s+(total|global|au 31/12/\d{4}))?$")
_TOTAL = re.compile(r"^(sous-)?total\b")


def _first_end(line: str) -> int | None:
    """Colonne où finit le premier montant de la ligne (alignement sur la colonne de l'exercice)."""
    for m in re.finditer(r"\S+(?: \S+)*", line):
        if _amount(m.group()) is not None or m.group() in ("-", "–"):
            return m.end()
        mm = re.search(r"(\d[\d ]*)$", m.group())
        if mm and _amount(mm.group(1)) is not None and re.search(r"[:\s]$", m.group()[:mm.start(1)] or " "):
            return m.end()
    return None


Row = tuple[str, list[Decimal], list[str]]


def _table(lines: list[str], start: int, exercice: int, max_rows: int = 14) \
        -> tuple[list[Row], tuple[str, list[Decimal]] | None, bool]:
    """Lignes (libellé, montants, colonnes brutes) d'un petit tableau qui suit un titre ; ligne de total ; en-tête
    portant un autre exercice. Un montant qui n'est pas aligné sur la première colonne (libellé coupé sur deux
    lignes, case vide de l'exercice) ne compte pas pour l'exercice."""
    raw_rows: list[tuple[str, list[Decimal], list[str], int | None]] = []
    total: tuple[str, list[Decimal], int | None] | None = None
    autre_annee = False
    pending = ""
    blank = 0
    texte_libre = 0
    for raw in lines[start:start + 40]:
        line = raw.replace("\f", " ")
        if not line.strip():
            blank += 1
            if blank > 3 and raw_rows:
                break
            continue
        blank = 0
        label, nums = _split(line)
        pl = _plain(label)
        vals = _values(nums)
        if not vals:
            if _YEAR.search(line) and not raw_rows:
                autre_annee = autre_annee or _other_year(line, exercice)
                continue
            if raw_rows and len(pl) > 60:          # retour au texte courant
                break
            if not raw_rows:
                texte_libre += 1
                if texte_libre > 4:
                    break
            pending = (pending + " " + label).strip() if label else pending
            continue
        if len(vals) >= 2 and all(2000 <= v <= 2100 and v == v.to_integral_value() for v in vals):
            autre_annee = autre_annee or vals[0] != exercice      # en-tête « 2024  2023  2022 »
            continue
        if not label and pending:
            label, pending = pending, ""
            pl = _plain(label)
        if _TOTAL.match(pl):
            total = (label, vals, _first_end(line))
            break
        if len(pl) > 70:
            break
        raw_rows.append((label, vals, nums, _first_end(line)))
        pending = ""
        if len(raw_rows) >= max_rows:
            break
    # colonne de l'exercice : celle du total, sinon la plus fréquente
    ends = [e for *_, e in raw_rows if e is not None]
    col = total[2] if total is not None and total[2] is not None else (max(set(ends), key=ends.count) if ends else None)
    rows: list[Row] = []
    for label, vals, nums, e in raw_rows:
        if col is not None and e is not None and abs(e - col) > 6:
            vals = []                              # montant d'une autre colonne
        if not label and rows and not rows[-1][1]:
            rows[-1] = (rows[-1][0], vals, nums)   # suite d'un libellé coupé
            continue
        if not label and not vals:
            continue
        rows.append((label, vals, nums))
    rows = [r for r in rows if r[1]]
    return rows, (total[0], total[1]) if total is not None else None, autre_annee


def _is_int(v: Decimal) -> bool:
    return v == v.to_integral_value() and 0 <= v <= MAX_EFFECTIF


def effectif(text: str, exercice: int) -> tuple[Lecture | None, list[str]]:
    lines = text.split("\n")
    pos = [0]
    for ln in lines[:-1]:
        pos.append(pos[-1] + len(ln) + 1)
    lectures: list[Lecture] = []
    notes: list[str] = []
    for i, line in enumerate(lines):
        pl = _plain(line)
        if "effectif" not in pl or _EFF_EXCLU.search(pl):
            continue
        page = _page_of(text, pos[i])
        # 1) phrase : « l'effectif total de la société s'établit à 282 employés »
        joined = _plain(" ".join(x.strip() for x in lines[i:i + 3]))
        m = _EFF_PHRASE.search(joined)
        if m and not _other_year(joined[:m.start(3)], exercice):
            n = Decimal(m.group(3).replace(" ", ""))
            if 0 < n <= MAX_EFFECTIF:
                lectures.append(Lecture(n, page, "phrase"))
                continue
        # 2) ligne « Effectif : 512 » ou « Effectif (hors commerciaux)  222  100,0 %  222 »
        label, nums = _split(line)
        vals = _values(nums)
        if _EFF_LIGNE.match(_plain(label)) and vals and _is_int(vals[0]) and vals[0] > 0:
            if _other_year(_plain(label), exercice) or _header_autre_annee(lines, i, exercice):
                notes.append(f"effectif p. {page} : exercice de l'en-tête différent de {exercice}")
                continue
            lectures.append(Lecture(vals[0], page, "ligne"))
            continue
        # 3) tableau par catégorie sous un titre
        if not _EFF_TITLE.search(pl):
            continue
        if _other_year(pl, exercice):
            notes.append(f"effectif p. {page} : titre daté d'un autre exercice ({line.strip()[:60]})")
            continue
        rows, total, autre = _table(lines, i + 1, exercice)
        if autre:
            notes.append(f"effectif p. {page} : colonnes d'un autre exercice en premier")
            continue
        firsts = [r[1][0] for r in rows if r[1]]
        if not firsts or not all(_is_int(v) for v in firsts):
            continue
        if total is not None:
            t = total[1][0] if total[1] else None
            if t is not None and _is_int(t) and t == sum(firsts, Decimal(0)) and t > 0:
                lectures.append(Lecture(t, page, "tableau, total contrôlé"))
            else:
                notes.append(f"effectif p. {page} : total {t} ≠ somme des catégories {sum(firsts, Decimal(0))}")
        elif len(firsts) >= 2 and re.search(r"effectif\W+(employe\W+)?par\W+categorie|effectif\W+au\W+31", pl):
            lectures.append(Lecture(sum(firsts, Decimal(0)), page, "somme des catégories (pas de total imprimé)"))
    return _unique(lectures, "effectif", notes)


def _unique(lectures: list[Lecture], quoi: str, notes: list[str]) -> tuple[Lecture | None, list[str]]:
    if not lectures:
        return None, notes
    vals = {lec.valeur for lec in lectures}
    if len(vals) > 1:
        notes.append(f"{quoi} : lectures différentes ({', '.join(str(v) for v in sorted(vals))}), rien n'est retenu")
        return None, notes
    # la lecture la mieux contrôlée d'abord
    rang = {"tableau, total contrôlé": 0, "phrase": 1, "ligne": 2}
    return sorted(lectures, key=lambda x: rang.get(x.methode, 3))[0], notes


# --------------------------------------------------------------------------- charges de personnel

_PERS_LABEL = re.compile(r"^(sous-total des |total des |total )?(charges|frais|depenses) d[eu]s? personnels?"
                         r"( et charges connexes)?$")
_MONTANT = r"(?<![\d/])(\d{1,3}(?:[ .]\d{3})+(?:[,.]\d{1,3})?)"
_PERS_PHRASE = re.compile(r"(charges|frais) d[eu]s? personnels?\b[^.]{0,80}?(s.elevent|totalisent|atteignent)"
                          r"(?:[^0-9<]|\d{1,2}/\d{1,2}/\d{4}){0,60}?" + _MONTANT + r"\s*(dt|dinars|tnd|d\b)")
_PERS_TITRE = re.compile(r"(ventilation|repartition|detail)\W+(des?\W+)?(la\W+)?(charges?|frais)\W+d[eu]s?\W+"
                         r"personnels?|^\W*(charges|frais) d[eu]s? personnels?\W*:?$")
_NATURE_LABEL = re.compile(r"^total (des |general des )?charges par natures?$")
_NATURE_PHRASE = re.compile(r"charges par natures?\b[^.]{0,40}?(s.elevent|totalisent|atteignent)"
                            r"(?:[^0-9<]|\d{1,2}/\d{1,2}/\d{4}|en \d{4}){0,60}?" + _MONTANT
                            + r"\s*(dt|dinars|tnd|d\b)")


_PASSAGE = re.compile(r"charges( techniques)? par natures?\b|regroupement de charges")
_PASSAGE_TITRE = re.compile(r"tableau de passage|passage des charges")
_PASSAGE_PERS = re.compile(r"^(salaires?( et (complements? de salaires?|charges (sociales|connexes)))?|conges payes"
                           r"|(autres )?charges sociales( legales)?"
                           r"|(charges|frais) d[eu]s? personnels?( et (avantages assimiles|charges connexes))?)$")
_PASSAGE_TOTAL = re.compile(r"^total( general| charges techniques| des charges)?$")


def _passage(lines: list[str], i: int) -> tuple[Decimal, Decimal] | None:
    """Tableau de passage des charges par nature aux charges par destination, dont le titre est à la ligne i :
    (charges de personnel, total des charges). Le personnel est la somme des lignes de salaires et de charges
    sociales. Rien n'est lu si le total imprimé n'est pas la somme des lignes."""
    rows: list[tuple[str, list[Decimal]]] = []
    for line in lines[i + 1:i + 45]:
        if "\f" in line and rows:
            return None
        label, nums = _split(line)
        vals = _values(nums)
        lab = _plain(label).strip()
        if not vals or not lab:
            continue
        if not _PASSAGE_TOTAL.match(lab):
            rows.append((lab, vals))
            continue
        pers = [v for r, v in rows if _PASSAGE_PERS.match(r)]
        if not pers or len(rows) < 4:
            return None
        ecart = Decimal(len(rows))                       # arrondis : un dinar par ligne au plus
        for col in (0, -1):                              # colonne « Montant » en tête, ou « Total » à la fin
            if all(len(v) > 1 and abs(2 * v[col] - sum(v, Decimal(0))) <= 3 for v in [*pers, vals]) \
                    and abs(sum(v[col] for _, v in rows) - vals[col]) <= ecart:
                return sum((v[col] for v in pers), Decimal(0)), vals[col]
        if all(len(v) == len(vals) for _, v in rows) \
                and all(abs(sum(v[k] for _, v in rows) - vals[k]) <= ecart for k in range(len(vals))):
            return sum((x for v in pers for x in v), Decimal(0)), sum(vals, Decimal(0))
        return None
    return None


def _plausible(v: Decimal) -> bool:
    return MIN_CHARGES <= v <= MAX_CHARGES


def _montant_ligne(vals: list[Decimal]) -> Decimal | None:
    """Montant de l'exercice sur une ligne de tableau : 1 ou 2 colonnes (N, N-1) ; 3 colonnes avec variation ;
    davantage : tableau de passage dont la dernière colonne est la somme des autres."""
    if len(vals) in (1, 2):
        return vals[0]
    if len(vals) == 3 and vals[0] - vals[1] == vals[2]:
        return vals[0]
    if len(vals) >= 3 and sum(vals[:-1]) == vals[-1]:
        return vals[-1]
    return None


def charges(text: str, exercice: int) -> tuple[Lecture | None, Lecture | None, list[str]]:
    lines = text.split("\n")
    pos = [0]
    for ln in lines[:-1]:
        pos.append(pos[-1] + len(ln) + 1)
    phrases: list[Lecture] = []
    lignes: list[Lecture] = []
    nature: list[Lecture] = []
    notes: list[str] = []
    for i, line in enumerate(lines):
        pl = _plain(line)
        if "personnel" not in pl and "nature" not in pl:
            continue
        page = _page_of(text, pos[i])
        joined = _plain(" ".join(x.strip() for x in lines[i:i + 2]))
        for rx, cible in ((_PERS_PHRASE, phrases), (_NATURE_PHRASE, nature)):
            m = rx.search(joined)
            if m and m.start() < len(pl) + 1:
                if _other_year(joined[:m.start(3 if rx is _PERS_PHRASE else 2)], exercice):
                    continue
                v = _amount(m.group(3 if rx is _PERS_PHRASE else 2))
                if v is not None and _plausible(v):
                    cible.append(Lecture(v, page, "phrase"))
        label, nums = _split(line)
        lab = _plain(label)
        vals = _values(nums)
        if vals and (_PERS_LABEL.match(lab) or _NATURE_LABEL.match(lab)):
            v = _montant_ligne(vals)
            if _header_autre_annee(lines, i, exercice):
                notes.append(f"p. {page} : « {label} » sous un en-tête d'un autre exercice, écarté")
            elif v is not None and _plausible(v):
                (nature if _NATURE_LABEL.match(lab) else lignes).append(Lecture(v, page, "ligne"))
            continue
        # note « Ventilation des charges de personnel » : catégories et total contrôlé
        if _PERS_TITRE.search(pl) and not vals:
            rows, total, autre = _table(lines, i + 1, exercice)
            if autre or total is None or not total[1] or not rows:
                continue
            firsts = [r[1][0] for r in rows if r[1]]
            # arrondis : un dinar d'écart par ligne au plus
            if abs(total[1][0] - sum(firsts, Decimal(0))) <= len(firsts) and _plausible(total[1][0]):
                lignes.append(Lecture(total[1][0], page, "tableau, total contrôlé"))
    # tableau « effectif et salaires par catégorie » sans total (CARTE)
    for i, line in enumerate(lines):
        pl = _plain(line)
        if re.search(r"effectif\W+employe\W+par\W+categorie\W+et\W+les\W+frais\W+de\W+personnel", pl) \
                and not _other_year(pl, exercice):
            rows, total, autre = _table(lines, i + 1, exercice)
            sal = [r[1][1] for r in rows if len(r[1]) == 2]
            somme = sum(sal, Decimal(0))
            if not autre and total is None and len(sal) == len(rows) >= 2 and _plausible(somme):
                lignes.append(Lecture(somme, _page_of(text, pos[i]), "somme des catégories (pas de total imprimé)"))
    # tableau de passage par nature et par destination : sert quand aucune ligne « charges de personnel » n'est lue
    if not phrases and not lignes:
        for i, line in enumerate(lines):
            pl = _plain(line)
            titre = " ".join(_plain(x) for x in lines[max(0, i - 6):i + 1])
            if not (_PASSAGE.search(pl) and _PASSAGE_TITRE.search(titre)):
                continue
            lu = _passage(lines, i)
            if lu is not None and not _other_year(" ".join(lines[max(0, i - 2):i + 1]), exercice) and _plausible(lu[0]):
                page = _page_of(text, pos[i])
                lignes.append(Lecture(lu[0], page, "tableau de passage, total contrôlé"))
                nature.append(Lecture(lu[1], page, "tableau de passage, total contrôlé"))
    for lec in (*phrases, *lignes, *nature):
        lec.valeur = _dinars(lec.valeur)
    # la phrase de la note fait foi ; les lignes doivent toutes lui être égales (sinon : rien)
    pers, notes = _unique(phrases or lignes, "charges de personnel", notes)
    if pers is not None and phrases and lignes and any(lec.valeur != pers.valeur for lec in lignes):
        autres = sorted({str(lec.valeur) for lec in lignes if lec.valeur != pers.valeur})
        notes.append(f"charges de personnel : autre montant imprimé ailleurs ({', '.join(autres)}), "
                     f"montant de la note retenu")
    tcn, notes = _unique(nature, "total des charges par nature", notes)
    if tcn is not None and pers is not None and pers.valeur > tcn.valeur:
        notes.append("charges de personnel supérieures au total des charges par nature : total écarté")
        tcn = None
    return pers, tcn, notes


def extract(text: str, exercice: int) -> Personnel:
    eff, n1 = effectif(text, exercice)
    pers, tcn, n2 = charges(text, exercice)
    return Personnel(effectif=eff, charges=pers, charges_nature=tcn, notes=n1 + n2)

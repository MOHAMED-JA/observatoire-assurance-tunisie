"""Chiffre d'affaires par branche et par société : annexe du rapport annuel de la FTUSA « Chiffres d'affaires
(primes émises) par branche et par entreprise », affaires directes et acceptations, en dinars, un exercice par
rapport.

Le tableau est lu dans la couche texte du PDF (`pdftotext -layout`). Les montants y sont souvent collés
(« 221 060 965 136 846 427 ») et beaucoup de cases sont vides : chaque montant est rangé dans sa colonne d'après la
position de son dernier chiffre, comparée aux bords droits des colonnes repérés sur l'ensemble des lignes ; quand
plusieurs découpages sont possibles, seul celui qui respecte les positions et la somme de la ligne est gardé.

Contrôles, rien n'est estimé :

* pour chaque société, la somme des branches doit égaler le total des affaires directes imprimé (à l'arrondi
  près, 5 DT) ;
* pour chaque colonne (branche et total des affaires directes), la somme des sociétés doit égaler la ligne TOTAL ;
* une valeur imprimée qui contredit à la fois la somme de sa ligne et celle de sa colonne, du même montant, est
  écartée (coquille du tableau, signalée) ;
* une seule ligne illisible peut être reconstituée par différence avec la ligne TOTAL, à condition que le total
  ainsi trouvé soit celui imprimé pour la société ; elle est marquée « déduite ».

Un exercice dont un contrôle échoue n'est pas publié : le motif est conservé."""

from __future__ import annotations

import functools
import itertools
import re
from dataclasses import dataclass, field
from typing import Any

VERSION = 2  # 2 : pages tournées et tableau transposé lus par position, espaces mal placés

TOL = 5  # écart d'arrondi admis, en dinars

# Branches, dans l'ordre des colonnes du tableau FTUSA, avec le mot de l'en-tête qui les annonce.
BRANCHES: list[tuple[str, str]] = [
    ("auto", r"Automobile"),
    ("sante", r"M ?aladie"),
    ("risques_divers", r"Divers"),
    ("incendie", r"ncendie"),
    ("transport", r"Transport"),
    ("credit", r"Cr[eé]dit"),
    ("agricole", r"Gr[eéèê]le|Agricole|Mortalit"),
    ("accidents_travail", r"Accidents"),
    ("vie", r"\bVIE\b"),
]
BRANCH_KEYS = [k for k, _ in BRANCHES]
TOTALS = ("total_directes", "acceptations", "total")

LABELS = {
    "auto": ("Automobile", "السيارات"),
    "sante": ("Groupe maladie (santé)", "المرض الجماعي (الصحة)"),
    "risques_divers": ("Risques divers", "مخاطر متنوعة"),
    "incendie": ("Incendie", "الحريق"),
    "transport": ("Transport", "النقل"),
    "credit": ("Crédit", "القرض"),
    "agricole": ("Grêle et mortalité du bétail", "البرد ونفوق الماشية"),
    "accidents_travail": ("Accidents du travail", "حوادث الشغل"),
    "vie": ("Vie", "الحياة"),
}

_TITLE = re.compile(r"(CHIFFRES? D.AFFAIRES?|PRIMES [EÉ]MISES)\s+PAR\s+BRANCHES?\s*(ET|&)\s*PAR\s+ENTREPRIS", re.I)
_LABEL = re.compile(r"\s*([A-Za-zÀ-ÿ][^\d]*?)\s+(?=-?\s?\d)")
_NUMBERS = re.compile(r"(?:-\s?)?\d+(?: \d+)*")


@dataclass
class Ligne:
    libelle: str
    cells: dict[str, int]
    methode: str = "texte"            # texte | deduit
    total_imprime: int | None = None  # total des affaires directes lu à sa place, même si le reste est illisible
    notes: list[str] = field(default_factory=list)


@dataclass
class Tableau:
    page: int
    colonnes: list[str]
    lignes: list[Ligne]               # sociétés, dans l'ordre du tableau
    total: dict[str, int]
    problems: list[str] = field(default_factory=list)
    notes: list[str] = field(default_factory=list)

    @property
    def valide(self) -> bool:
        return not self.problems


def _groups(token: str) -> list[str]:
    """« 53118460 » (montant imprimé sans espaces) → « 53 », « 118 », « 460 »."""
    neg = token.startswith("-")
    digits = token.lstrip("-")
    if len(digits) <= 3:
        return [token]
    head = len(digits) % 3 or 3
    parts = [digits[:head]] + [digits[i:i + 3] for i in range(head, len(digits), 3)]
    if neg:
        parts[0] = "-" + parts[0]
    return parts


def runs(line: str) -> list[tuple[int, list[tuple[str, int]]]]:
    """Suites de chiffres d'une ligne : (début, [(groupe, fin du groupe dans la ligne)])."""
    line = re.sub(r"(?<![\d.,])(?<!\d )0[.,]000(?!\d)", "    0", line)   # « 0.000 » : zéro écrit en dinars et millimes
    out = []
    for m in _NUMBERS.finditer(line):
        groups: list[tuple[str, int]] = []
        for g in re.finditer(r"(?:-\s?)?\d+", m.group()):
            toks = _groups(g.group().replace(" ", ""))
            end = m.start() + g.end()
            # sous-groupes d'un bloc sans espaces : même fin pour le dernier, fins fictives avant
            for i, t in enumerate(toks):
                groups.append((t, end - 3 * (len(toks) - 1 - i)))
        out.append((m.start(), groups))
    return out


def _splits(groups: list[tuple[str, int]]) -> list[list[tuple[int, int]]]:
    """Découpages possibles d'une suite de groupes en montants : [(valeur, position du dernier chiffre)]."""
    if not groups:
        return [[]]
    first = groups[0][0]
    if not re.fullmatch(r"-?\d{1,3}", first):
        return []
    res = []
    for k in range(1, len(groups) + 1):
        if any(not re.fullmatch(r"\d{3}", g) for g, _ in groups[1:k]):
            break
        value = int("".join(g for g, _ in groups[:k]))
        for rest in _splits(groups[k:]):
            res.append([(value, groups[k - 1][1]), *rest])
    return res


def _cluster(xs: list[int], tol: int = 3) -> list[tuple[int, int]]:
    cl: list[list[int]] = []
    for x in sorted(xs):
        if cl and x - cl[-1][-1] <= tol:
            cl[-1].append(x)
        else:
            cl.append([x])
    return [(round(sum(c) / len(c)), len(c)) for c in cl]


def _header(lines: list[str]) -> dict[str, float]:
    pos: dict[str, float] = {}
    for ln in lines:
        for key, rx in BRANCHES:
            m = re.search(rx, ln, re.I)
            if m and key not in pos:
                pos[key] = (m.start() + m.end()) / 2
    return pos


def _align(edges: list[int], heads: dict[str, float]) -> tuple[str, ...] | None:
    """Range chaque bord de colonne sous une branche de l'en-tête, dans l'ordre (une branche sans montant est
    sautée) ; un bord ne trouve pas de branche → None."""
    names = list(heads)

    @functools.lru_cache(None)
    def go(i: int, j: int) -> tuple[float, tuple[str, ...]]:
        if i == len(edges):
            return 0.0, ()
        if j == len(names):
            return float("inf"), ()
        skip = go(i, j + 1)
        cost, rest = go(i + 1, j + 1)
        take = (cost + abs(edges[i] - heads[names[j]] - 6), (names[j], *rest))
        return min(skip, take)

    cost, out = go(0, 0)
    return out if cost < float("inf") and len(out) == len(edges) else None


def _dt(n: int) -> str:
    return f"{n:,}".replace(",", " ")


def _consistent(d: dict[str, int]) -> bool:
    branches = sum(d.get(b, 0) for b in BRANCH_KEYS)
    td = d.get("total_directes")
    return td is None or abs(branches - td) <= TOL


def parse_page(text: str, page: int) -> Tableau | None:
    lines = text.split("\n")
    start = next((i for i, ln in enumerate(lines) if re.search(r"Automobile", ln, re.I)), None)
    if start is None:
        return None
    data: list[tuple[str, str]] = []
    first_data = None
    for i, ln in enumerate(lines[start:], start):
        m = _LABEL.match(ln)
        if not m or not runs(ln[m.end():]):
            continue
        label = re.sub(r"\s+", " ", m.group(1)).strip()
        if re.search(r"assurance tunisienne", label, re.I):
            continue
        data.append((label, ln))
        first_data = i if first_data is None else first_data
        if re.match(r"TOTAL\b", label, re.I):
            break
    if len(data) < 5 or first_data is None:
        return None
    heads = {k: v for k, v in sorted(_header(lines[max(0, start - 6):first_data]).items(), key=lambda kv: kv[1])}
    if list(heads) != [b for b in BRANCH_KEYS if b in heads]:
        return Tableau(page, [], [], {}, [f"en-tête dans un ordre inattendu : {list(heads)}"])
    ends = [end for label, ln in data for s, groups in runs(ln) if s > len(label) for _, end in groups[-1:]]
    edges = [x for x, n in _cluster(ends) if n >= 2]
    if len(edges) < 4:
        return Tableau(page, [], [], {}, ["colonnes introuvables"])
    # bords des colonnes de branche sans aucun montant : pris sous leur titre (seulement pour ranger une coquille)
    names = _align(edges[:-3], heads)
    if names is None:
        return Tableau(page, [], [], {}, ["colonnes non alignées sur l'en-tête"])
    colmap = dict(zip(edges, list(names) + list(TOTALS), strict=True))
    for key in heads:
        if key not in names:
            colmap[round(heads[key] + 6)] = key
    order = [b for b in BRANCH_KEYS if b in heads] + list(TOTALS)

    t = Tableau(page, [c for c in order if c in colmap.values()], [], {})
    bad: list[Ligne] = []
    for label, ln in data:
        options = []
        for s, groups in runs(ln):
            if s <= len(label):
                continue
            opts = []
            for sp in _splits(groups):
                cells = []
                for value, end in sp:
                    near = [x for x in colmap if abs(x - end) <= 3]
                    if not near:
                        break
                    cells.append((colmap[near[0]], value))
                else:
                    opts.append(cells)
            options.append(opts)
        td_values = {v for opts in options for cells in opts for c, v in cells if c == "total_directes"}
        valid: list[dict[str, int]] = []
        for combo in itertools.product(*options):
            cells = [c for part in combo for c in part]
            cols = [order.index(c) for c, _ in cells]
            if cols == sorted(set(cols)):
                valid.append(dict(cells))
        good = {tuple(sorted(d.items())) for d in valid if _consistent(d)}
        readings = {tuple(sorted(d.items())) for d in valid}
        respaced = False
        if not good:
            # espaces mal placés dans un montant (« 97 1347 » pour 971 347) : un bloc séparé des autres par deux
            # espaces ou plus = un montant ; gardé seulement si la somme de la ligne le confirme
            cells2: list[tuple[str, int]] = []
            lm = _LABEL.match(ln)
            base = lm.end() if lm else 0
            for m in re.finditer(r"-?\s?\d+(?: \d+)*", ln[base:]):
                end = base + m.end()
                near = [x for x in colmap if abs(x - end) <= 4]
                if not near:
                    cells2 = []
                    break
                cells2.append((colmap[near[0]], int(m.group().replace(" ", ""))))
            d2 = dict(cells2)
            cols2 = [order.index(c) for c, _ in cells2]
            if cells2 and cols2 == sorted(set(cols2)) and "total_directes" in d2 and _consistent(d2):
                good = {tuple(sorted(d2.items()))}
                respaced = True
        if len(good) == 1:
            row = Ligne(label, dict(next(iter(good))))
            if respaced:
                row.notes = ["espaces mal placés dans les montants imprimés : un montant par bloc, somme de la "
                             "ligne vérifiée"]
                t.notes.append(f"{label} : {row.notes[0]}")
        elif not good and len(readings) == 1:
            row = Ligne(label, dict(next(iter(readings))), notes=["somme de la ligne ≠ total imprimé"])
            bad.append(row)
        else:
            row = Ligne(label, {}, notes=[f"{len(readings)} lectures possibles"])
            bad.append(row)
        if len(td_values) == 1:
            row.total_imprime = next(iter(td_values))
        if re.match(r"TOTAL\b", label, re.I):
            t.total = row.cells
            if row in bad:
                t.problems.append("ligne TOTAL illisible")
                return t
        else:
            t.lignes.append(row)
    if not t.total:
        t.problems.append("ligne TOTAL absente")
        return t
    _reconcile(t, bad)
    return t


def _reconcile(t: Tableau, bad: list[Ligne]) -> None:
    checked = [c for c in t.colonnes if c in BRANCH_KEYS or c == "total_directes"]

    def gaps() -> dict[str, int]:
        return {c: t.total.get(c, 0) - sum(r.cells.get(c, 0) for r in t.lignes) for c in checked}

    # coquille : une case contredit sa ligne et sa colonne du même montant → écartée
    for row in [r for r in bad if r.cells]:
        diff = sum(row.cells.get(b, 0) for b in BRANCH_KEYS) - row.cells.get("total_directes", 0)
        gap = gaps()
        for c, v in list(row.cells.items()):
            if c in BRANCH_KEYS and v == diff and gap.get(c) == -v:
                del row.cells[c]
                row.notes = [f"valeur imprimée {_dt(v)} en « {c} » écartée (contredit la ligne et la colonne)"]
                t.notes.append(f"{row.libelle} : {row.notes[0]}")
                bad.remove(row)
                break
    if len(bad) > 1:
        t.problems.append("lignes non contrôlées : " + ", ".join(r.libelle for r in bad))
        return
    if len(bad) == 1:
        row = bad[0]
        printed = row.cells.get("total_directes", row.total_imprime)
        row.cells = {}
        derived = {c: g for c, g in gaps().items() if g != 0}
        branches = sum(v for c, v in derived.items() if c in BRANCH_KEYS)
        if printed is None or abs(branches - printed) > TOL or abs(derived.get("total_directes", 0) - printed) > TOL:
            t.problems.append(f"{row.libelle} : ligne illisible, non reconstituable")
            return
        row.cells = derived
        row.methode = "deduit"
        t.notes.append(f"{row.libelle} : ligne mal imprimée, reconstituée par différence avec la ligne TOTAL "
                       f"(total des affaires directes vérifié : {_dt(printed)})")
    for c, g in gaps().items():
        if abs(g) > TOL * 3:
            t.problems.append(f"colonne {c} : somme des sociétés ≠ total imprimé (écart {_dt(g)})")


def find_table(pages: list[str], content: bytes | None = None) -> Tableau | None:
    """Annexe « par branche et par entreprise » (pas celle des sinistres) ; la première lecture valide gagne,
    sinon la lecture la plus complète avec ses motifs d'échec. Si la couche texte ne suffit pas et que le PDF est
    fourni, la page est relue caractère par caractère (pages tournées, tableau transposé)."""
    found: list[Tableau] = []
    for i, text in enumerate(pages):
        head = re.sub(r"\s+", " ", text[:3000])
        if not _TITLE.search(head) or re.search(r"SINISTRES", head[:400], re.I):
            continue
        t = parse_page(text, i + 1)
        if t is not None and t.valide:
            return t
        if content is not None:
            for reader in (parse_transposed_pdf, parse_rotated_rows):
                alt = reader(content, i + 1)
                if alt is not None and alt.valide:
                    return alt
                if alt is not None and alt.problems and t is None:
                    t = alt
        if t is not None:
            found.append(t)
    return max(found, key=lambda t: len(t.lignes)) if found else None


# ---------------------------------------------------------------- tableau transposé (rapports 2006 et 2007)
# Les sociétés y sont en colonnes, les branches en lignes, et la page est tournée d'un quart de tour. La couche
# texte colle des montants voisins (« 22 867 339 15 681 012 ») et décale leurs positions : on lit donc chaque
# caractère avec sa position exacte (pdfplumber). Un écart de plus de 1,2 point entre deux caractères sépare deux
# montants ; chaque montant est rangé sous la colonne dont le bord droit est le plus proche. Contrôles : pour chaque
# branche, somme des sociétés = colonne TOTAL ; pour chaque société, somme des branches = ligne « TOTAL (Affaires
# Directes) » et somme des branches non-vie = ligne « TOTAL (NON VIE) ».


def _row_key(label: str) -> str | None:
    lab = re.sub(r"\s+", " ", label).strip()
    if re.match(r"TOTAL", lab, re.I):
        if re.search(r"NON\s*VIE", lab, re.I):
            return "total_non_vie"
        if re.search(r"Directes", lab, re.I):
            return "total_directes"
        return "total"
    if re.search(r"Acceptations", lab, re.I):
        return "acceptations"
    if re.search(r"\bVIE\b", lab):
        return "vie"
    for key, rx in [("auto", r"Automobile"), ("sante", r"Maladie"), ("risques_divers", r"Risques|Divers"),
                    ("incendie", r"Incendie"), ("transport", r"Transport"), ("credit", r"Cr[eé]dit"),
                    ("agricole", r"Gr[eéèê]le|Mortalit"), ("accidents_travail", r"Accidents")]:
        if re.search(rx, lab, re.I):
            return key
    return None


def _rotated_lines(chars: list[dict[str, Any]]) -> list[list[tuple[str, float, float]]]:
    """Lignes visuelles d'une page tournée : pour chaque ligne, les mots (texte, début, fin) de gauche à droite.
    Dans ces pages, la gauche visuelle correspond au « top » le plus grand."""
    by_x: dict[int, list[dict[str, Any]]] = {}
    for c in chars:
        if not c.get("upright", True):
            by_x.setdefault(round(c["x0"]), []).append(c)
    clusters: list[list[int]] = []
    for x in sorted(by_x):
        if clusters and x - clusters[-1][-1] <= 4:
            clusters[-1].append(x)
        else:
            clusters.append([x])
    out = []
    for cl in clusters:
        words: list[tuple[str, float, float]] = []
        for x in cl:
            cs = sorted(by_x[x], key=lambda c: -c["top"])
            text, start, last = "", 0.0, cs[0]["top"]
            for c in cs:
                if text and last - c["bottom"] > 1.2:
                    words.append((text, start, last))
                    text = ""
                if not text:
                    start = -float(c["bottom"])
                text += c["text"]
                last = float(c["top"])
            if text:
                words.append((text, start, last))
        # position : distance visuelle depuis la gauche = -top ; fin = -top du dernier caractère
        out.append([(t, s, -e) for t, s, e in words])
    return out


def parse_transposed_pdf(content: bytes, page: int) -> Tableau | None:
    lines = _pdf_rotated_lines(content, page)
    return None if lines is None else read_transposed_lines(lines, page)


def read_transposed_lines(lines: list[list[tuple[str, float, float]]], page: int) -> Tableau | None:
    num = re.compile(r"-?\s?\d{1,3}(?:\s+\d{3})*")
    header = next((ln for ln in lines if len(ln) >= 3 and ln[-1][0].strip() == "TOTAL"
                   and not any(num.fullmatch(w.strip()) for w, _, _ in ln)), None)
    if header is None:
        return None
    cols = [w.strip() for w, _, _ in header]
    rows: list[tuple[str, list[tuple[int, float]]]] = []
    pending = ""
    for ln in lines[lines.index(header) + 1:]:
        label = " ".join(w.strip() for w, _, _ in ln if not num.fullmatch(w.strip())).strip()
        nums = [(int(re.sub(r"\s", "", w)), e) for w, _, e in ln if num.fullmatch(w.strip())]
        if not nums:
            pending = f"{pending} {label}".strip() if label else pending
            continue
        rows.append((f"{pending} {label}".strip(), nums))
        pending = ""
    # « (Affaires Directes) » est imprimé sous la ligne TOTAL : la ligne TOTAL suivie d'un TOTAL final est celle-là
    keyed: list[tuple[str, list[tuple[int, float]]]] = []
    for i, (label, nums) in enumerate(rows):
        key = _row_key(label)
        if key == "total" and any(_row_key(lb) == "acceptations" for lb, _ in rows[i + 1:]):
            key = "total_directes"
        if key is None:
            return Tableau(page, [], [], {}, [f"tableau transposé : ligne « {label} » non reconnue"])
        keyed.append((key, nums))
    # bords droits des colonnes : moyenne, colonne par colonne, des lignes où chaque société a un montant
    full = [nums for _, nums in keyed if len(nums) == len(cols)]
    if not full:
        return Tableau(page, [], [], {}, ["tableau transposé : aucune ligne complète pour repérer les colonnes"])
    edge = [sum(n[j][1] for n in full) / len(full) for j in range(len(cols))]
    gap = min(b - a for a, b in itertools.pairwise(edge))
    if gap <= 0:
        return Tableau(page, [], [], {}, ["tableau transposé : colonnes dans le désordre"])
    grid: dict[str, dict[str, int]] = {}
    problems: list[str] = []
    for key, nums in keyed:
        d: dict[str, int] = {}
        for v, e in nums:
            j = min(range(len(edge)), key=lambda k: abs(edge[k] - e))
            if abs(edge[j] - e) > gap / 2 or cols[j] in d:
                problems.append(f"ligne « {key} » : montant {_dt(v)} hors colonne")
                continue
            d[cols[j]] = v
        if "TOTAL" not in d or abs(sum(v for c, v in d.items() if c != "TOTAL") - d["TOTAL"]) > TOL:
            problems.append(f"ligne « {key} » : somme des sociétés ≠ total imprimé")
        if key in grid:
            problems.append(f"ligne « {key} » en double")
        grid[key] = d
    if "total_directes" not in grid or "auto" not in grid:
        problems.append("tableau transposé : lignes de total introuvables")
    if problems:
        return Tableau(page, [], [], {}, problems)
    t = Tableau(page, [k for k in BRANCH_KEYS if k in grid] + [c for c in TOTALS if c in grid], [], {})
    for name in cols:
        cells = {k: grid[k][name] for k in grid if name in grid[k] and k != "total_non_vie"}
        if name == "TOTAL":
            t.total = cells
            continue
        branches = sum(cells.get(b, 0) for b in BRANCH_KEYS)
        if abs(branches - cells.get("total_directes", 0)) > TOL:
            t.problems.append(f"{name} : somme des branches ≠ total des affaires directes "
                              f"({_dt(branches)} ≠ {_dt(cells.get('total_directes', 0))})")
        nv = grid.get("total_non_vie", {}).get(name, 0)
        if "total_non_vie" in grid and abs(sum(cells.get(b, 0) for b in BRANCH_KEYS if b != "vie") - nv) > TOL:
            t.problems.append(f"{name} : somme des branches non-vie ≠ total non-vie imprimé")
        t.lignes.append(Ligne(name, cells))
    t.notes.append("tableau transposé (sociétés en colonnes, page tournée) : lu caractère par caractère avec sa "
                   "position, sommes vérifiées par ligne et par colonne")
    return t


_ROTATED_HEAD = [("auto", r"Automobile"), ("sante", r"Maladie"), ("risques_divers", r"Divers"),
                 ("incendie", r"incendie"), ("transport", r"Transport"), ("credit", r"Cr[eé]dit"),
                 ("agricole", r"Agricole|Gr[eéèê]le"), ("accidents_travail", r"Travail|Accidents"),
                 ("vie", r"\bVIE\b"), ("total_directes", r"directes"), ("acceptations", r"Acceptation\b(?!\))"),
                 ("total", r"Dir\b|Acceptation\)")]


def parse_rotated_rows(content: bytes, page: int) -> Tableau | None:
    """Page tournée, sociétés en lignes (rapport 2009) : chaque montant est lu avec sa position exacte, colonnes
    repérées sur la ligne TOTAL, mêmes contrôles que la lecture de la couche texte."""
    lines = _pdf_rotated_lines(content, page)
    return None if lines is None else read_rotated_rows_lines(lines, page)


def read_rotated_rows_lines(lines: list[list[tuple[str, float, float]]], page: int) -> Tableau | None:
    num = re.compile(r"-?\s?\d{1,3}(?:\s+\d{3})*")
    head_txt = ""
    rows: list[tuple[str, list[tuple[int, float]]]] = []
    for ln in lines:
        label = " ".join(w.strip() for w, _, _ in ln if not num.fullmatch(w.strip())).strip()
        nums = [(int(re.sub(r"\s", "", w)), e) for w, _, e in ln if num.fullmatch(w.strip())]
        if not nums:
            if not rows:
                head_txt += " " + label
            continue
        rows.append((label, nums))
    pos = [(k, m.start()) for k, rx in _ROTATED_HEAD for m in [re.search(rx, head_txt, re.I)] if m]
    total = next((nums for label, nums in rows if re.fullmatch(r"TOTAL", label, re.I)), None)
    if total is None or len(pos) != len(_ROTATED_HEAD):
        return None
    cols = [k for k, _ in _ROTATED_HEAD]
    if len(total) != len(cols):
        return Tableau(page, [], [], {}, [f"page tournée : {len(total)} montants dans la ligne TOTAL pour "
                                          f"{len(cols)} colonnes"])
    edge = [e for _, e in total]
    gap = min(b - a for a, b in itertools.pairwise(edge))
    t = Tableau(page, cols, [], {})
    for label, nums in rows:
        d: dict[str, int] = {}
        for v, e in nums:
            j = min(range(len(edge)), key=lambda k: abs(edge[k] - e))
            if abs(edge[j] - e) > gap / 2 or cols[j] in d:
                t.problems.append(f"{label} : montant {_dt(v)} hors colonne")
                return t
            d[cols[j]] = v
        if re.fullmatch(r"TOTAL", label, re.I):
            t.total = d
            continue
        if not _consistent(d):
            t.problems.append(f"{label} : somme des branches ≠ total des affaires directes")
        t.lignes.append(Ligne(label, d))
    _reconcile(t, [])
    t.notes.append("page tournée : montants lus caractère par caractère avec leur position, sommes vérifiées par "
                   "ligne et par colonne")
    return t


def _pdf_rotated_lines(content: bytes, page: int) -> list[list[tuple[str, float, float]]] | None:
    import io

    import pdfplumber
    with pdfplumber.open(io.BytesIO(content)) as pdf:
        if page < 1 or page > len(pdf.pages):
            return None
        return _rotated_lines(pdf.pages[page - 1].chars)

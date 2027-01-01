"""Lecture des états financiers annuels des assureurs (norme comptable tunisienne NCT 26) et calcul des
indicateurs d'analyse financière.

Les états publiés au CMF suivent un modèle commun dont chaque ligne porte un code : AC (actif), CP (capitaux
propres), PA (passif), PRNV/CHNV/RTNV (résultat technique non-vie), PRV/CHV/RTV (vie), PRNT/CHNT (état de
résultat). Le texte du PDF (`pdftotext -layout`) garde l'alignement des colonnes : les montants sont alignés à
droite, si bien que la position de fin de chaque nombre désigne sa colonne.

Règles, dans l'esprit du projet (aucune valeur inventée) :
- une valeur n'est retenue que si sa ligne et sa colonne sont identifiées sans ambiguïté ; sinon « non
  disponible » ;
- un en-tête sans montant vaut la somme de ses sous-postes (ex. PA3 = PA310 + … + PA361) ;
- contrôles : le total de l'actif doit égaler celui des capitaux propres et du passif, le résultat du bilan
  (CP6) celui de l'état de résultat, et les capitaux propres avant résultat la somme CP1 à CP5. Un écart
  au-delà de l'arrondi met tout le document en quarantaine ;
- l'unité (dinars ou milliers de dinars) est lue dans le document ; toutes les valeurs sont rendues en dinars.

Indicateurs : cours d'analyse financière des assurances (CTFA, séances 4 et 8), cf. docs/METHODOLOGIE.md."""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Callable
from dataclasses import dataclass, field
from decimal import Decimal

# Préfixes de codes NCT 26 ; l'ordre compte (PRNV avant PRV, etc.). Takaful (NCT 43) : PRG/CHG/RTG
# (fonds des adhérents, takaful général) et PRF/CHF/RTF (takaful familial).
# Le code peut être imprimé avec des espaces (« AC 1 », « PRV 2 1 ») : on les retire.
_CODE = re.compile(r"^(?:\s{0,24}|\s{25,40}(?=(?:AC|PA)\d{3}\s))"       # sous-postes très décalés (CARTE Vie 2025)
                   r"(AC|CP|PA|AN|PRNV|CHNV|RTNV|PRNT|CHNT|RTNT|PRV|CHV|RTV|PRG|CHG|RTG|PRF|CHF|RTF|PR|CH)"
                   r"((?: ?\d){0,4})(?=[\s\-–.:]|$)")
# lecture souple : code collé à son libellé (« AC2Actifs corporels », « PA32Provisions »)
_CODE_COLLE = re.compile(_CODE.pattern.replace("|$)", "|$|(?<=\\d)[A-Za-z][a-z])"))
_NUM = re.compile(r"(?<![\w.,/])(\(?-?\d{1,3}(?:([ .\u00a0\u202f])\d{3}(?:\2\d{3})*)?(?:,\d{1,3})?\)?)(?![\w,/]|\.\d)")
_TOL = Decimal("0.005")       # écart relatif admis entre deux totaux qui doivent être égaux (arrondis)


def _total(values: list[Decimal | None]) -> Decimal | None:
    """Somme, ou None si une valeur manque (une somme incomplète serait fausse)."""
    out = Decimal(0)
    for v in values:
        if v is None:
            return None
        out += v
    return out


def _plain(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()


@dataclass
class Token:
    value: Decimal
    end: int
    col: int | None = None
    raw: str = ""
    start: int = 0


@dataclass
class Line:
    page: int                  # 1 = première page
    code: str | None
    text: str
    tokens: list[Token]


def _number(raw: str) -> Decimal:
    neg = raw.startswith("(") or raw.startswith("-") or raw.startswith("(-")
    whole, _, frac = raw.partition(",")
    digits = re.sub(r"\D", "", whole) + ("." + re.sub(r"\D", "", frac) if frac else "")
    value = Decimal(digits)
    return -value if neg and value != 0 else value


def _tokens(text: str, start: int) -> list[Token]:
    out = []
    for m in _NUM.finditer(text, start):
        raw = m.group(1)
        if raw.count("(") != raw.count(")"):
            raw = raw.strip("()")
        out.append(Token(_number(raw), m.end(), raw=raw, start=m.start()))
    return out


_CHIFFRES_SEULS = re.compile(r"\s*[-(<\u2010-\u2013]?\d{1,3}[ \u00a0]\d{3}[\d\s()<>.,\u2010-\u2013-]*")


def _montants_au_dessus(rows: list[str]) -> list[str]:
    """Montants imprimés sur la ligne au-dessus de leur libellé, réunis sur la ligne du libellé : paire isolée par des
    lignes blanches (Lloyd Vie 2025 : « 35 006   3 » puis « PRNT2 Autres produits non techniques »), ou suite d'au
    moins deux paires montants puis libellé (GAT Vie 2024). Une ligne de chiffres seule est sinon un sous-total."""
    out = list(rows)

    def chiffres(i: int) -> bool:
        return bool(_CHIFFRES_SEULS.fullmatch(rows[i])) or (
            isolee(i) and bool(re.fullmatch(r"\s*[-()]?\d[\d\s()-]*", rows[i])))

    def isolee(i: int) -> bool:
        return 0 < i < len(rows) - 2 and not rows[i - 1].strip() and not rows[i + 2].strip()

    def libelle(i: int) -> bool:
        sans_note = re.sub(r"\bnotes?\s*[\d.]+|\s\d+\s*$", "", rows[i], flags=re.I)
        return bool(re.search(r"[A-Za-z]{3}", rows[i])) and not _tokens(sans_note, 12)

    pleines = [i for i, x in enumerate(rows) if x.strip()]
    k = 0
    while k < len(pleines) - 1:
        n = k
        while n + 1 < len(pleines) and chiffres(pleines[n]) and libelle(pleines[n + 1]):
            n += 2
        paires = [(pleines[m], pleines[m + 1]) for m in range(k, n, 2)]
        if len(paires) >= 2 or (len(paires) == 1 and paires[0][1] == paires[0][0] + 1 and isolee(paires[0][0])):
            for haut, bas in paires:
                debut = len(rows[haut]) - len(rows[haut].lstrip())
                if debut >= 12:
                    out[haut], out[bas] = "", rows[bas].rstrip()[:debut - 2].ljust(debut) + rows[haut].strip()
        k = max(n, k + 1)
    return out


def split_lines(text: str, souple: bool = False) -> list[Line]:
    """`souple` : lignes sans code, codes collés au libellé et montants imprimés au-dessus du libellé reconnus aussi
    (voir `lire`, qui ne retient une lecture souple que si les comptes se recoupent)."""
    rx_code = _CODE_COLLE if souple else _CODE
    lines: list[Line] = []
    for pno, page in enumerate(text.split("\f"), start=1):
        for raw in _montants_au_dessus(page.splitlines()) if souple else page.splitlines():
            # signe moins typographique (trait d'union conditionnel U+00AD ou U+2010, tirets, moins U+2212)
            raw = re.sub(r"[\u00ad\u2010\u2011\u2012\u2013\u2212](?=\d)", "-", raw)
            # deux rubriques collées, la seconde réimprimée plus bas avec ses montants (At-Takafulia, AC33 et AC34)
            if (d := re.match(r"^(\s*AC33\b\D+?)\s+AC34\s\D*$", raw)) and len(re.findall(r"\bAC34\b", page)) > 1:
                raw = d.group(1)
            # négatif entre chevrons « <164 990 319> » (ASTREE, UIB, GAT Vie) : lu comme « (164 990 319) »
            raw = re.sub(r"<\s?(\d[\d .\u00a0\u202f]*(?:,\d+)?)\s?>", lambda m: f"({m.group(1).strip()})", raw)
            if re.fullmatch(r"\s*[.]?[+/][-+/. ]*", raw):
                continue                    # marque de signe seule (« .+ », « /- ») d'un libellé sur trois lignes
            m = rx_code.match(raw)
            if m is None:
                # espacement de police : « C HV11 », « P RV1 » → CHV11, PRV1
                joined = re.sub(r"^(\s*)([A-Z]) ([A-Z]{1,3})(?=\s?\d|\s)", r"\1\2\3", raw, count=1)
                if joined != raw and (m2 := _CODE.match(joined)):
                    raw, m = joined, m2
            code = (m.group(1) + m.group(2).replace(" ", "")) if m else None
            if code and re.fullmatch(r"(RTNV|RTV|RTG|RTF)\d+", code):
                code = re.sub(r"\d+$", "", code)          # « RTNV6 » : coquille fréquente du sous-total
            # code coupé en deux lignes (« CHNV1 » puis « 1 » seul en dessous) : le chiffre complète le code de
            # la ligne codée juste au-dessus, si ce code est déjà apparu plus haut sur la page comme en-tête
            if code is None and re.fullmatch(r"\s*\d", raw) and (prev := _split_code_owner(lines, pno)):
                prev.code = f"{prev.code}{raw.strip()}"
                continue
            # les montants suivent le libellé : on ne lit qu'après le code (évite « PA3 », numéros de note…)
            start = m.end() if m else 0
            lines.append(Line(pno, code, raw, _tokens(raw, start)))
    if souple:
        _codes_implicites(lines)
    return lines


# Postes imprimés sans leur code NCT 26 (« Placements » pour AC3, « Résultat Technique Vie » pour RTV) : reconnus à
# leur intitulé, dans les seules pages qui portent le titre de l'état, et si le code n'est pas déjà sur la page.
_INTITULES: dict[str, list[tuple[str, str]]] = {
    "actif": [
        (r"actifs? incorporels?", "AC1"), (r"actifs? corporels? d.?exploitation", "AC2"), (r"placements?", "AC3"),
        (r"part des reassureurs dans les provisions techniques", "AC5"), (r"creances", "AC6"),
        (r"actifs representant les contrats en unites? de compte", "AC4"),
        (r"creances nees d.?operations d.?assurance directe", "AC61"),
        (r"creances nees d.?operations de reassurance", "AC62"), (r"autres creances", "AC63"),
        (r"autres elements? d.?actifs?", "AC7"), (r"avoirs? en banques?, ccp, cheques et caisse", "AC71"),
    ],
    "vie": [
        (r"primes", "PRV1"), (r"primes emises et acceptees", "PRV11"), (r"produits? de placements?", "PRV2"),
        (r"plus values non realisees sur placements?", "PRV3"), (r"autres produits techniques", "PRV4"),
        (r"charges? de sinistres?", "CHV1"), (r"montants payes", "CHV11"),
        (r"variation des autres provisions techniques", "CHV2"),
        (r"participations? aux benefices et ristournes", "CHV3"), (r"frais d.?exploitation", "CHV4"),
        (r"frais d.?acquisition", "CHV41"), (r"variation du montant des frais d.?acquisition reportes", "CHV42"),
        (r"frais d.?administration", "CHV43"), (r"commissions recues des reassureurs", "CHV44"),
        (r"autres charges techniques", "CHV5"), (r"charges? des? placements?", "CHV9"),
        (r"moins values non realisees sur placements?", "CHV10"),
        (r"produits de placements? alloues, transferes a l.?etat de resultat", "CHNT2"),
        (r"resultat technique( de l.?assurance)?( de la)? vie", "RTV"),
    ],
    "non_vie": [
        (r"primes acquises", "PRNV1"), (r"primes emises et acceptees", "PRNV11"),
        (r"produits? de placements? alloues, transferes de l.?etat de resultat", "PRNT3"),
        (r"autres produits techniques", "PRNV2"), (r"charges? de sinistres?", "CHNV1"),
        (r"montants payes", "CHNV11"), (r"variation des autres provisions techniques", "CHNV2"),
        (r"participations? aux benefices et ristournes", "CHNV3"), (r"frais d.?exploitation", "CHNV4"),
        (r"frais d.?acquisition", "CHNV41"), (r"variation du montant des frais d.?acquisition reportes", "CHNV42"),
        (r"frais d.?administration", "CHNV43"), (r"commissions recues des reassureurs", "CHNV44"),
        (r"autres charges techniques", "CHNV5"),
        (r"variation de la provision pour egalisation( (et|&) equilibrage)?", "CHNV6"),
        (r"resultat technique( de l.?assurance)? non.?vie", "RTNV"),
    ],
    "resultat": [
        (r"resultat technique( de l.?assurance)? non.?vie", "RTNV"),
        (r"resultat technique( de l.?assurance)?( de la)? vie", "RTV"),
        (r"produits? des placements assurance non vie", "PRNT1"),
        (r"charges? des placements de l.?assurance non vie", "CHNT1"),
        (r"autres produits non techniques", "PRNT2"), (r"autres charges non techniques", "CHNT3"),
        (r"impots? sur les? (resultats?|benefices?|societes?)", "CHNT4"),
        (r"gains extraordinaires", "PRNT4"), (r"pertes extraordinaires", "CHNT5"),
    ],
}


def _etat_de_la_page(lignes: list[Line]) -> str | None:
    """État que la page annonce dans son titre (dix premières lignes) ; None pour une page de notes."""
    for ln in lignes[:10]:
        t = re.sub(r"\s+", " ", _plain(ln.text)).strip()
        colle = t.replace(" ", "")
        if "etatderesultattechnique" in colle:
            return "non_vie" if re.search(r"non.?vie", colle) else ("vie" if "vie" in colle else None)
        if re.search(r"etatderesultat(?!s)", colle):
            return "resultat"
        if re.fullmatch(r"(annexe\W*n?\W*\d+\s*:?\s*)?actifs?( du bilan)?(\s.*)?", t) or re.search(r"^bilan\b", t):
            return "actif"
    return None


def _codes_implicites(lines: list[Line]) -> None:
    par_page: dict[int, list[Line]] = {}
    for ln in lines:
        par_page.setdefault(ln.page, []).append(ln)
    for page, lignes in par_page.items():
        etat = _etat_de_la_page(lignes) if page <= 16 else None
        if etat is None:
            continue
        presents = {ln.code for ln in lignes if ln.code}
        for ln in lignes:
            if (ln.code and not ln.code.isalpha()) or not ln.tokens:
                continue
            brut = re.sub(r"^\s*(AC|PA|CP)\s+(?=[A-Z])", "", ln.text)
            label = re.split(r"\s{2,}|\s\(?-?\d", re.sub(r"\s+note\b.*", "", brut.strip(), flags=re.I), maxsplit=1)[0]
            # comparés sans leurs espaces : certaines polices espacent les lettres (« te chnique »)
            t = re.sub(r"^soustotal:", "", re.sub(r"\s+", "", _plain(label))).strip(":.")
            code = next((c for rx, c in _INTITULES[etat] if re.fullmatch(rx.replace(" ", ""), t)), None)
            if code and code not in presents:
                ln.code = code
                presents.add(code)


def _split_code_owner(lines: list[Line], pno: int) -> Line | None:
    for k in (1, 2):
        if len(lines) < k or lines[-k].page != pno:
            return None
        ln = lines[-k]
        if ln.code:
            same = [x for x in lines[:-k] if x.page == pno and x.code == ln.code]
            return ln if same and not same[-1].tokens else None
    return None


def _group3(digits: str) -> str:
    s = digits.lstrip("0") or "0"
    parts: list[str] = []
    while len(s) > 3:
        parts.insert(0, s[-3:])
        s = s[:-3]
    return " ".join([s, *parts])


def respaced(text: str) -> str:
    """Couche texte aux espaces mal placés dans les nombres (« 47 50 528 », « 3304 47 5 » pour 4 750 528 et
    3 304 475) : les chiffres séparés d'un seul espace sont recollés puis regroupés par trois ; deux espaces
    séparent des colonnes. Le signe moins détaché d'un espace (« - 15 808 633 ») est rattaché. Lecture de
    secours, retenue seulement si les contrôles comptables réussissent."""
    out = []
    for ln in text.split("\n"):
        ln = re.sub(r"(?<![\w.,])\d+(?: \d+)+(?![\w,])", lambda m: _group3(m.group(0).replace(" ", "")), ln)
        # montant sans aucun espace (« -261281 », « 1994380 ») : au moins cinq chiffres, ou quatre après un signe
        ln = re.sub(r"(?<![\w.,/])\d{5,}(?![\w,/])|(?<=\s-)\d{4}(?!\d|[,/])", lambda m: _group3(m.group(0)), ln)
        out.append(re.sub(r"(?<=\s)- (?=\d)", " -", ln))
    return "\n".join(out)


def _family(code: str) -> str:
    if code.startswith("AC"):
        return "actif"
    if code.startswith(("CP", "PA", "AN")):
        return "passif"
    if code.startswith(("PRNV", "CHNV", "RTNV")):
        return "non_vie"
    if code.startswith(("PRV", "CHV", "RTV")):
        return "vie"
    if code.startswith(("PRG", "CHG", "RTG")):
        return "takaful_general"
    if code.startswith(("PRF", "CHF", "RTF")):
        return "takaful_familial"
    if re.match(r"(PR|CH)\d", code):
        return "operateur"            # état de résultat de l'opérateur takaful
    return "resultat"


def _cluster(ends: list[int], gap: int = 5) -> list[int]:
    """Centres des colonnes (positions de fin des nombres, alignés à droite)."""
    if not ends:
        return []
    ends = sorted(ends)
    groups: list[list[int]] = [[ends[0]]]
    for e in ends[1:]:
        if e - groups[-1][-1] <= gap:
            groups[-1].append(e)
        else:
            groups.append([e])
    # une colonne réelle porte plusieurs montants ; un nombre isolé ne crée pas de colonne
    return [round(sum(g) / len(g)) for g in groups if len(g) >= 2]


@dataclass
class Block:
    """Un état (actif, passif, non-vie, vie, résultat) : ses lignes et ses colonnes."""
    name: str
    lines: list[Line]
    columns: list[int]
    first: dict[str, int] = field(default_factory=dict)   # code → index de sa première ligne
    signes_relus: bool = False                            # signes moins détachés rattachés (voir signes_detaches)
    souple: bool = False                                  # lecture souple (voir `lire`)

    def __post_init__(self) -> None:
        for i, ln in enumerate(self.lines):
            if ln.code and ln.code not in self.first:
                self.first[ln.code] = i
            ln.tokens = [part for t in ln.tokens for part in self._split(t)]
            for t in ln.tokens:
                t.col = self._col(t.end)
            if self.souple and len(self.columns) >= 4 and len(ln.tokens) == len(self.columns) \
                    and any(t.col is None for t in ln.tokens):
                # une ligne complète un peu décalée (total en gras) : un montant par colonne, dans l'ordre
                for k, t in enumerate(ln.tokens):
                    t.col = k

    def signes_detaches(self) -> Block:
        """Présentation comptable d'Excel : le signe moins est collé au bord gauche de la case, loin du montant
        (« -     150 304 859      10 758 127 - 139 546 733 », COMAR 2025), et le lecteur ne le voit pas. Un tiret
        seul vaut aussi « zéro », ou sépare un code de son libellé : la relecture avec ces signes n'est donc
        retenue que si la somme des postes redonne le résultat technique imprimé, et si la lecture ordinaire ne le
        redonne pas. Sinon, l'état est rendu tel quel."""
        if len(self.columns) < 4 or self._raccorde(signee=False):
            return self
        lines = []
        for ln in self.lines:
            toks: list[Token] = []
            prev_col, prev_end = -1, 0
            for t in ln.tokens:
                # après une case vide, le tiret est ambigu (zéro ou signe) : même montant que le premier, même signe
                suite = t.col == prev_col + 1 or (toks and toks[0].value == -t.value)
                neg = t.value > 0 and t.col is not None and suite \
                    and re.search(r"(?:^|\s)-\s+$", ln.text[prev_end:t.start])
                toks.append(Token(-t.value if neg else t.value, t.end, raw=f"-{t.raw}" if neg else t.raw,
                                  start=t.start))
                prev_col, prev_end = (t.col if t.col is not None else 99), t.end
            lines.append(Line(ln.page, ln.code, ln.text, toks))
        out = Block(self.name, lines, self.columns, signes_relus=True, souple=self.souple)
        return out if out._raccorde(signee=True) else self

    def _raccorde(self, signee: bool) -> bool:
        """Colonne brute : la somme des postes de premier rang redonne-t-elle le résultat technique imprimé ?
        `signee` : charges portées en négatif ; sinon produits moins charges, ou charges déjà négatives."""
        rt = self.value("RTNV" if self.name == "non_vie" else "RTV", 0)
        produits = _total([self.value(c, 0) or Decimal(0) for c in self._premier_rang("PR")])
        charges = _total([self.value(c, 0) or Decimal(0) for c in self._premier_rang("CH")])
        if not rt or produits is None or charges is None:
            return False
        sommes = [produits + charges] if signee else [produits + charges, produits - charges]
        return any(abs(x - rt) <= max(Decimal(5), abs(rt) * Decimal("0.0005")) for x in sommes)

    def raccorde(self) -> bool:
        """Compte technique entièrement recoupé en colonne brute : produits moins charges = résultat imprimé."""
        if len(self.columns) < 4:
            return False
        rt = self.value("RTNV" if self.name == "non_vie" else "RTV", 0)
        produits = _total([self.value(c, 0) for c in self._premier_rang("PR")])
        charges = _total([self.value(c, 0) for c in self._premier_rang("CH")])
        if rt is None or not produits or not charges:
            return False
        return any(_exact(x, rt) for x in ((produits + charges,) if self.charges_negatives else (produits - charges,)))

    def raccorde_resultat(self, col: int, avant: Decimal) -> bool:
        """État de résultat recoupé : résultats techniques, produits moins charges = résultat avant impôt imprimé."""
        rt = _total([self.value(c, col) for c in ("RTNV", "RTV") if c in self.first])
        produits = _total([self.value(c, col) for c in self._premier_rang("PRNT") if c not in ("PRNT4", "PRNT5")])
        charges = _total([self.value(c, col) for c in self._premier_rang("CHNT")
                          if c not in ("CHNT4", "CHNT5", "CHNT6")])
        if rt is None or produits is None or charges is None:
            return False
        return _exact(rt + produits + (charges if self.charges_negatives else -charges), avant)

    def _premier_rang(self, prefixe: str) -> list[str]:
        """Postes de premier rang de l'état (PRNV1, CHNV4, CHV10…), même si seul un sous-poste est imprimé."""
        codes = (c for c in self.first if c.startswith(prefixe) and c != "PRNT")
        return sorted({c if c == "CHV10" else re.sub(r"(\d)\d*$", r"\1", c) for c in codes if c[-1].isdigit()})

    def _split(self, t: Token) -> list[Token]:
        """Deux montants séparés d'un seul espace (« 500 000 148 258 747 ») : on coupe là où la première partie
        finit sur une colonne. Au-delà de quatre groupes de chiffres, un montant n'est pas plausible."""
        groups = re.split(r"[ .\u00a0\u202f]", t.raw.strip("()-"))
        if len(groups) <= 4 or "," in t.raw:
            return [t]
        offset = t.start + (len(t.raw) - len(t.raw.lstrip("(-")))
        best: tuple[int, int] | None = None          # (distance à la colonne la plus proche, k)
        for k in range(1, len(groups)):
            left_end = offset + len(" ".join(groups[:k]))
            col = self._col(left_end)
            if col is None or len(groups) - k > 4 or k > 4 or col == self._col(t.end):
                continue
            dist = abs(self.columns[col] - left_end)
            if best is None or dist < best[0]:
                best = (dist, k)
        if best is None:
            return [t]
        k = best[1]
        left, right = " ".join(groups[:k]), " ".join(groups[k:])
        left_end = offset + len(left)
        return [Token(_number(left), left_end, raw=left, start=offset),
                Token(_number(right), t.end, raw=right, start=left_end + 1)]

    def _col(self, end: int) -> int | None:
        best = min(range(len(self.columns)), key=lambda k: abs(self.columns[k] - end), default=None)
        return best if best is not None and abs(self.columns[best] - end) <= 6 else None

    @property
    def pages(self) -> list[int]:
        return sorted({ln.page for ln in self.lines})

    def _children(self, code: str) -> list[str]:
        desc = [c for c in self.first if c != code and c.startswith(code) and c[len(code):].isdigit()]
        return [c for c in desc if not any(d != c and c.startswith(d) and d in desc for d in desc)]

    def value(self, code: str, col: int) -> Decimal | None:
        """Montant du poste dans la colonne `col` ; somme des sous-postes pour un en-tête sans montant."""
        i = self.first.get(code)
        if i is None:
            # en-tête absent (« PRNV1 » non imprimé) : somme de ses sous-postes s'ils sont là
            kids = self._children(code)
            vals0 = [self.value(k, col) for k in kids]
            return None if not kids else _total(vals0)
        ln = self.lines[i]
        # en-tête dont les seuls chiffres sont des zéros égarés (« CHV1 Charge de sinistres   0 », STAR 2022)
        # alors que ses sous-postes sont chiffrés : la somme des sous-postes fait foi
        if ln.tokens and all(t.value == 0 for t in ln.tokens) and (kids := self._children(code)):
            total = _total([self.value(k, col) for k in kids])
            if total is not None:
                return total
        if ln.tokens:
            hit = [t.value for t in ln.tokens if t.col == col]
            if len(hit) == 1:
                # en-tête imprimé à zéro alors que ses sous-postes sont renseignés : la somme fait foi
                if hit[0] == 0 and (kids := self._children(code)):
                    total = _total([self.value(k, col) for k in kids])
                    return total if total is not None else hit[0]
                return hit[0]
            if not hit:
                # ligne chiffrée mais case vide dans cette colonne : montant nul, sauf colonne inconnue
                return Decimal(0) if all(t.col is not None for t in ln.tokens) else None
            return None
        kids = self._children(code)
        if not kids:
            # libellé sur deux lignes : les montants sont sur la ligne sans code qui suit (ou précède)
            for j in (i + 1, i + 2, i - 1):
                if not 0 <= j < len(self.lines) or self.lines[j].code:
                    if j > i:
                        break
                    continue
                # seule une suite de libellé compte : une ligne de chiffres seuls est le sous-total du groupe
                txt = _plain(self.lines[j].text)
                # un sous-poste (PRV22) ne prend qu'une suite de libellé : la ligne de chiffres qui suit le
                # dernier sous-poste est le sous-total du groupe ; un poste de premier rang (CHV2, RTV) prend
                # aussi une ligne de chiffres seuls ou un « sous total ».
                label = bool(re.search(r"[a-z]{3}", txt)) and "total" not in txt
                # poste imprimé à zéro (« Acomptes versés   -   - ») : les lignes voisines ne sont pas à lui
                if not re.search(r"\s-(\s|$)", ln.text):
                    # numéro de note seul avant les montants (« 3.3.7  911 350 ») : suite du libellé
                    label = label or bool(re.match(r"\s*\d+(\.\d+)+\s{2,}\d", self.lines[j].text))
                    # dernier sous-poste dont les montants sont sur la ligne suivante, elle-même suivie du
                    # sous-total du groupe : la première ligne de chiffres est celle du sous-poste
                    label = label or (j == i + 1 and self._is_sub(code) and self._numbers_only(j)
                                      and self._numbers_only(j + 1))
                    # montants entre les deux moitiés du libellé (« PRG12 Variation de la provision pour primes »,
                    # chiffres, « non acquises ») : un sous-total ne serait pas suivi de la fin du libellé
                    label = label or (j == i + 1 and self._numbers_only(j) and self._label_tail(j + 1))
                if self.lines[j].tokens and (label or (j > i and not self._is_sub(code))
                                             or (j < i and not self._after_subitems(j))):
                    hit = [t.value for t in self.lines[j].tokens if t.col == col]
                    return hit[0] if len(hit) == 1 else (Decimal(0) if not hit else None)
            return Decimal(0)          # poste présent sans montant ni sous-poste
        vals = [self.value(k, col) for k in kids]
        return _total(vals)

    def _numbers_only(self, j: int) -> bool:
        if not 0 <= j < len(self.lines):
            return False
        ln = self.lines[j]
        return not ln.code and bool(ln.tokens) and not re.search(r"[a-z]", _plain(ln.text))

    def _label_tail(self, j: int) -> bool:
        """Fin d'un libellé coupé : ligne sans code ni montant, en minuscules (« non acquises », « familial »)."""
        if not 0 <= j < len(self.lines):
            return False
        ln = self.lines[j]
        txt = ln.text.strip()
        suite = re.fullmatch(r"[a-zà-ÿ'’ ]{3,}|dans des FCP islamiques", txt)
        return not ln.code and not ln.tokens and bool(suite) and "total" not in txt

    def labelled(self, pattern: str, col: int) -> Decimal | None:
        """Montant d'une ligne de total sans code (« Total de l'actif »…), lu sur la ligne ou ses voisines
        sans libellé (pdftotext décale parfois les montants d'un libellé sur deux lignes)."""
        rx = re.compile(pattern)
        # certaines polices espacent les lettres (« ré sultat prove nant de s activité s », CARTE 2022)
        colle = re.compile(pattern.replace(" ", ""))
        for i, ln in enumerate(self.lines):
            label = _plain(re.split(r"\s\(?-?\d", ln.text, maxsplit=1)[0]).strip(" :")
            # renvoi à une note entre le libellé et les montants (« Note 26 », « III.3.5 »), tiret d'une case
            if self.souple:
                label = re.sub(r"[\s:]+(notes?|[ivx]+(\.\d+)+|-)$", "", label.rstrip(" -"))
            if ln.code or not (rx.search(label) or (self.souple and colle.search(label.replace(" ", "")))):
                continue
            for j in (i, i - 1, i + 1):
                if not 0 <= j < len(self.lines):
                    continue
                other = self.lines[j]
                if j != i and (other.code or re.search(r"[a-z]{3}", _plain(other.text))):
                    continue
                # au-delà de quatre groupes de chiffres, deux montants sont collés : pas un total
                hit = [t.value for t in other.tokens if t.col == col and len(re.findall(r"\d+", t.raw)) <= 4]
                if len(hit) == 1:
                    return hit[0]
        return None

    def cp_region_total(self, total_rx: str, col: int, total: Decimal) -> str | None:
        """Capitaux propres hors modèle : rubriques sans code standard (« CPR-Réserve de réévaluation »,
        « CPTP-Titres participatifs »), code répété (deux « CP5 ») ou signe moins détaché du montant. Somme de
        toutes les lignes libellées entre CP1 et la ligne de total, avec au plus un signe corrigé ; retenue
        seulement si elle égale le total imprimé. Renvoie la correction faite, ou None."""
        start = self.first.get("CP1")
        if start is None:
            return None
        rx = re.compile(total_rx)
        amounts: list[Decimal] = []
        codes: list[str | None] = []
        for ln in self.lines[start:]:
            label = _plain(re.split(r"\s\(?-?\d", ln.text, maxsplit=1)[0]).strip(" :")
            if not ln.code and rx.search(label):
                break
            if (ln.code and not ln.code.startswith("CP")) or ln.code in {"CP6", "CP7"}:
                return None
            if not re.search(r"[a-z]{3}", _plain(ln.text)):
                continue                    # sous-total sans libellé
            hit = [t.value for t in ln.tokens if t.col == col]
            if len(hit) > 1:
                return None
            amounts.append(hit[0] if hit else Decimal(0))
            codes.append(ln.code)
        else:
            return None
        # détail répété sous un poste (« CP5 Résultats reportés » puis deux « CP5 » dont la somme lui est égale)
        k = 0
        while k < len(amounts):
            n = 0
            while k + n + 1 < len(amounts) and codes[k + n + 1] is not None and codes[k + n + 1] == codes[k]:
                n += 1
            if n >= 2 and _ok(sum(amounts[k + 1:k + n + 1], Decimal(0)), amounts[k]):
                del amounts[k + 1:k + n + 1], codes[k + 1:k + n + 1]
            k += 1
        if len(amounts) > 12:
            return None
        if _ok(sum(amounts, Decimal(0)), total):
            return "rubriques hors modèle ou répétées incluses"
        for v in amounts:
            if v and _ok(sum(amounts, Decimal(0)) - 2 * v, total):
                return "signe moins détaché d'un montant rétabli, rubriques hors modèle incluses"
        return None

    def _after_subitems(self, j: int) -> bool:
        """Vrai si la dernière ligne codée avant la ligne j est un sous-poste (CHV44, AC334) : une ligne de
        chiffres seuls à cet endroit est le sous-total de ce groupe, pas le montant du poste qui suit. Sinon
        (PRNT2 ou CHNT2 avant elle), c'est le montant du poste suivant, imprimé au-dessus de son libellé."""
        for k in range(j - 1, -1, -1):
            prev = self.lines[k].code
            if prev:
                return self._is_sub(prev)
        return False

    @staticmethod
    def _is_sub(code: str) -> bool:
        """Vrai pour un sous-poste (au moins deux chiffres : PRV22, PA361) ; CHV2 ou RTV sont de premier rang."""
        return len(re.sub(r"\D", "", code)) >= 2

    def has(self, code: str) -> bool:
        return code in self.first or bool(self._children(code))

    @property
    def charges_negatives(self) -> bool:
        """Vrai si l'état imprime les charges en négatif : sinistres payés (CHNV11, CHV11) ou charges de
        placements (CHNT1x) de signe négatif dans la première colonne."""
        for code in ("CHNV11", "CHV11", "CHG11", "CHF11", "CHNT11", "CHNT1"):
            v = self.value(code, 0) if code in self.first else None
            if v is not None and v != 0:
                return v < 0
        return False

    def page_of(self, code: str) -> int | None:
        i = self.first.get(code)
        return self.lines[i].page if i is not None else None


def blocks(lines: list[Line], souple: bool = False) -> dict[str, Block]:
    """Regroupe les pages des états : chaque page est rangée dans la famille de codes majoritaire ; seul le
    premier groupe de pages consécutives d'une famille est retenu (les notes, plus loin, répètent des codes)."""
    by_page: dict[int, list[Line]] = {}
    for ln in lines:
        by_page.setdefault(ln.page, []).append(ln)
    fam_pages: dict[str, list[int]] = {}
    for p, lns in sorted(by_page.items()):
        counts: dict[str, int] = {}
        for ln in lns:
            if ln.code:
                counts[_family(ln.code)] = counts.get(_family(ln.code), 0) + 1
        if not counts or max(counts.values()) < 4:
            continue
        fam = max(counts, key=lambda k: counts[k])
        seen = fam_pages.setdefault(fam, [])
        if not seen or p == seen[-1] + 1:
            seen.append(p)
    # les états se suivent : un groupe loin du premier état trouvé vient des notes (ex. actif scanné en image
    # dont seuls les codes des notes sont lisibles) et n'est pas retenu
    anchor = min((pages[0] for pages in fam_pages.values()), default=0)
    out: dict[str, Block] = {}
    for fam, pages in fam_pages.items():
        if pages[0] > anchor + 6:
            continue
        lns = [ln for p in pages for ln in by_page[p]]
        bloc = Block(fam, lns, _cluster([t.end for ln in lns for t in ln.tokens if abs(t.value) >= 1000]),
                     souple=souple)
        out[fam] = bloc.signes_detaches() if fam in ("non_vie", "vie") else bloc
    return out


# Colonne de l'exercice N dans chaque état. Actif : brut, amortissements, net N, net N-1 ; passif et état de
# résultat : N, N-1 ; états techniques : brut, cessions, net N, (net N-1 | brut N-1, cessions N-1, net N-1).
_TOTAL_ACTIF = r"^total (de l.?\s?|des |du |general de l.?\s?)?actifs?$|^total (du )?bilan$"


def _col_actif(b: Block) -> int | None:
    # la ligne « Total de l'actif » donne la colonne nette : brut − amortissements = net (utile quand une
    # colonne brute mal alignée en crée deux)
    for ln in b.lines:
        label = _plain(re.split(r"\s\(?-?\d", ln.text, maxsplit=1)[0]).strip(" :")
        if ln.code or not re.search(_TOTAL_ACTIF, label) or len(ln.tokens) < 3:
            continue
        brut, amort, net = ln.tokens[:3]
        if net.col is not None and brut.value > 0 and _ok(brut.value - amort.value, net.value):
            return net.col
    n = len(b.columns)
    return 2 if n >= 3 else (0 if n == 2 else None)


def _brut(b: Block, code: str, c: int) -> Decimal | None:
    """Valeur brute d'un poste de l'actif (colonnes brut, amortissements et provisions, net) : retenue seulement
    si brut − amortissements = net."""
    if c < 2 or code not in b.first:
        return None
    net, brut, amort = b.value(code, c), b.value(code, c - 2), b.value(code, c - 1)
    # amortissements imprimés en négatif « (8 384 533) » chez certaines sociétés
    if net is not None and brut is not None and brut > 0 and brut >= net and _ok(brut - abs(amort or Decimal(0)), net):
        return brut
    if net is None or net <= 0:
        return None
    # une colonne parasite (montants mal alignés, BIAT 2023) sépare le brut du net : les deux colonnes qui redonnent
    # exactement le net, si elles sont les seules
    trouves = {x for i in range(c) for j in range(i + 1, c)
               if (x := b.value(code, i)) is not None and (y := b.value(code, j)) and x > net
               and abs(x - abs(y) - net) <= 2}
    return trouves.pop() if len(trouves) == 1 else None


def _col_first(b: Block) -> int | None:
    # takaful : adhérents, actionnaires, combiné pour N puis N-1 → colonne « combiné » de N
    if len(b.columns) == 6:
        return 2
    return 0 if len(b.columns) >= 2 else None


def _net(b: Block, code: str) -> Decimal | None:
    """Montant net de réassurance d'un poste d'un état technique (colonnes brut, cessions, net) : retenu seulement
    si brut ± cessions = net (signe des cessions imprimé selon la société)."""
    if _cols_technique(b)[1] is None or not b.has(code):
        return None
    brut, ces, net = b.value(code, 0), b.value(code, 1), b.value(code, 2)
    if brut is None or net is None:
        return None
    ces = ces or Decimal(0)
    if b.signes_relus:
        # signe de la colonne nette parfois ambigu (case « cessions » vide) : donné par l'égalité elle-même
        return next((v for x in (ces, -ces) for v in (net, -net) if _ok(brut + x, v)), None)
    return net if any(_ok(brut + x, net) for x in (ces, -ces)) else None


def _cols_technique(b: Block) -> tuple[int | None, int | None]:
    if len(b.columns) == 3 and _trois_colonnes(b):
        return 0, 2
    return (0, 2) if len(b.columns) >= 4 else (None, None)


def _trois_colonnes(b: Block) -> bool:
    """Brut, cessions et net seulement (première année d'activité, colonne N-1 vide) : chaque ligne chiffrée doit
    redonner brut ± cessions = net."""
    codes = [ln.code for ln in b.lines if ln.code and len(ln.tokens) >= 3]
    for code in codes:
        x, y, z = (b.value(code, c) for c in range(3))
        if x is None or y is None or z is None or not (_ok(x + y, z) or _ok(x - y, z)):
            return False
    return len(codes) >= 4


def detect_unit(text: str) -> int | None:
    head = _plain(" ".join(text.split("\f")[:6]))
    if re.search(r"milliers? de dinars|en mille dinars|en (k|m)\s?(dt|tnd|d)\b|en md\b|\(md\)|en kdt"
                 r"|en 1000 dinars", head):
        return 1000
    if re.search(r"en dinars|arrondis en dinars|exprimes? en dinars|en dt\b|en tnd\b|\(dt\)|\(tnd\)|en dinar", head):
        return 1
    return None


# date de clôture → (jour, mois en chiffres, mois en lettres)
_FINS = {"31/12": ("31", "12", "decembre"), "30/06": ("30", "06", "juin")}


def detect_year(text: str, fin: str = "31/12") -> int | None:
    """Exercice des états : la première date de clôture `fin` (31/12, ou 30/06 pour un semestre) en tête du
    document. Pour un semestre, la colonne de comparaison « 31/12/N-1 » n'est donc pas prise pour l'exercice."""
    jour, mois, nom = _FINS[fin]
    head = _plain(" ".join(text.split("\f")[:4]))
    m = re.search(rf"{jour}\s*[/.-]\s*0?{mois.lstrip('0')}\s*[/.-]\s*((?:19|20)\d{{2}})"
                  rf"|{jour}\s+{nom}\s+((?:19|20)\d{{2}})", head)
    return int(m.group(1) or m.group(2)) if m else None


# --------------------------------------------------------------------------- postes de base

# Postes lus dans les états (en dinars), avec leur libellé et leur définition.
POSTES: dict[str, tuple[str, str, str]] = {
    "TA": ("Total de l'actif", "مجموع الأصول", "Total du bilan (actif net, ou capitaux propres et passif)."),
    "AI": ("Actifs incorporels", "الأصول غير المادية", "Poste AC1, valeur nette."),
    "PLAC": ("Placements", "التوظيفات", "Poste AC3, valeur nette."),
    "CP": ("Capitaux propres avant résultat", "الأموال الذاتية قبل النتيجة", "Postes CP1 à CP5."),
    "RN": ("Résultat net de l'exercice", "النتيجة الصافية", "Poste CP6."),
    "PT": ("Provisions techniques brutes", "المدخرات الفنية الخام", "Poste PA3."),
    "CA": ("Primes émises et acceptées", "الأقساط المصدرة والمقبولة", "PRNV11 + PRV11, opérations brutes."),
    "PA": ("Primes acquises", "الأقساط المكتسبة", "PRNV1 + PRV1, opérations brutes."),
    "CS": ("Charge de sinistres", "عبء الحوادث",
           "Sinistres et variation des autres provisions techniques, brut : CHNV1 + CHNV2 + CHV1 + CHV2."),
    "FG": ("Frais de gestion", "مصاريف التصرف",
           "Frais d'exploitation et autres charges techniques nets des autres produits techniques, brut : "
           "CHNV4 + CHNV5 − PRNV2 + CHV4 + CHV5 − PRV4."),
    "RT": ("Résultat technique", "النتيجة الفنية", "RTNV + RTV (après réassurance)."),
    "RTNV": ("Résultat technique non-vie", "النتيجة الفنية لتأمين غير الحياة",
             "Poste RTNV de l'état de résultat technique de l'assurance non-vie (après réassurance). Publié seulement "
             "si la société exerce la non-vie et si RTNV + RTV est égal au résultat technique de l'état de résultat."),
    "RTV": ("Résultat technique vie", "النتيجة الفنية لتأمين الحياة",
            "Poste RTV de l'état de résultat technique de l'assurance vie (après réassurance). Publié seulement si la "
            "société exerce la vie et si RTNV + RTV est égal au résultat technique de l'état de résultat."),
    "RPLAC": ("Résultat des placements (solde financier)", "نتيجة التوظيفات",
              "Produits de placements alloués à la non-vie (PRNT3) et produits nets de placements vie "
              "(PRV2 + PRV3 − CHV9 − CHV10), moins les participations aux bénéfices (CHNV3 + CHV3)."),
    "RNT": ("Résultat non technique", "النتيجة غير الفنية",
            "Autres produits et charges non techniques, gains et pertes extraordinaires : "
            "PRNT2 − CHNT3 + PRNT4 − CHNT5."),
    "DISP": ("Disponibilités", "السيولة المتاحة",
             "Poste AC71 : avoirs en banque, CCP, chèques et caisse. Retenu s'il est positif et, quand le poste AC7 "
             "(autres éléments d'actif) est imprimé avec ses rubriques, s'il leur est cohérent."),
    "DCT": ("Autres dettes", "ديون أخرى",
            "Poste PA6 : dettes nées d'opérations d'assurance directe et de réassurance, autres dettes (dépôts "
            "reçus, personnel, État et organismes sociaux, créditeurs divers). Retenu s'il est positif et égal à la "
            "somme de ses rubriques quand elles sont imprimées."),
    "CRE": ("Créances", "المستحقات",
            "Poste AC6 : créances nées d'opérations d'assurance directe et de réassurance, autres créances. Retenu "
            "s'il est positif et égal à la somme de ses rubriques quand elles sont imprimées."),
    "ACE": ("Actifs corporels d'exploitation", "الأصول المادية للاستغلال",
            "Poste AC2, valeur nette (installations techniques, machines, autres actifs corporels)."),
    "AIB": ("Actifs incorporels (valeur brute)", "الأصول غير المادية (القيمة الخام)",
            "Poste AC1, colonne brute de l'actif. Retenu si brut − amortissements et provisions = net."),
    "ACEB": ("Actifs corporels d'exploitation (valeur brute)", "الأصول المادية للاستغلال (القيمة الخام)",
             "Poste AC2, colonne brute de l'actif. Retenu si brut − amortissements et provisions = net."),
    "PLACB": ("Placements (valeur brute)", "التوظيفات (القيمة الخام)",
              "Poste AC3, colonne brute de l'actif. Retenu si brut − amortissements et provisions = net."),
    "PPLAC": ("Produits bruts des placements", "الإيرادات الخام للتوظيفات",
              "PRNT1 (état de résultat) + PRV2 (état technique vie), avant les charges des placements et la part "
              "revenant aux assurés."),
    "CPLAC": ("Charges des placements", "أعباء التوظيفات",
              "CHNT1 (état de résultat) + CHV9 (état technique vie) : gestion, pertes de valeur et moins-values."),
    "IS": ("Impôt sur le résultat", "الضريبة على النتيجة",
           "Poste CHNT4 de l'état de résultat. Retenu seulement si le résultat des activités ordinaires avant impôt, "
           "moins cet impôt, égale le résultat des activités ordinaires après impôt (sous-totaux imprimés)."),
    "PM": ("Provisions d'assurance vie (provisions mathématiques)", "مدخرات التأمين على الحياة (المدخرات الحسابية)",
           "Poste PA32 du passif, brut de réassurance. Retenu s'il est positif et cohérent avec le poste PA3."),
    "PMC": ("Part des réassureurs dans les provisions d'assurance vie",
            "حصة معيدي التأمين من مدخرات التأمين على الحياة",
            "Poste AC52 de l'actif. Retenu s'il est positif et cohérent avec le poste AC5."),
    "PAV": ("Primes acquises vie", "الأقساط المكتسبة للتأمين على الحياة", "PRV1, état technique vie, brut."),
    "CAV": ("Primes émises vie", "الأقساط المصدرة للتأمين على الحياة", "PRV11, état technique vie, brut."),
    "CSV": ("Charge de sinistres vie", "عبء الحوادث للتأمين على الحياة",
            "CHV1 + CHV2, état technique vie, brut (prestations et variation des provisions d'assurance vie)."),
    "PAVN": ("Primes acquises vie nettes de réassurance", "الأقساط المكتسبة للتأمين على الحياة الصافية",
             "PRV1, état technique vie, colonne « opérations nettes » (brut − cessions)."),
    "CSVN": ("Charge de sinistres vie nette de réassurance", "عبء الحوادث للتأمين على الحياة الصافي",
             "CHV1 + CHV2, état technique vie, colonne « opérations nettes »."),
    "PBV": ("Participation aux bénéfices vie", "مشاركة المؤمن لهم في أرباح الحياة",
            "CHV3, état technique vie, brut (participation aux bénéfices et ristournes)."),
    "PBVN": ("Participation aux bénéfices vie nette de réassurance", "مشاركة المؤمن لهم في أرباح الحياة الصافية",
             "CHV3, état technique vie, colonne « opérations nettes »."),
    "PANN": ("Primes acquises non vie nettes de réassurance", "الأقساط المكتسبة لغير الحياة الصافية",
             "PRNV1, état technique non vie, colonne « opérations nettes »."),
    "CSNN": ("Charge de sinistres non vie nette de réassurance", "عبء الحوادث لغير الحياة الصافي",
             "CHNV1 + CHNV2, état technique non vie, colonne « opérations nettes »."),
    "RAI": ("Résultat des activités ordinaires avant impôt", "نتيجة الأنشطة العادية قبل الضريبة",
            "Sous-total imprimé de l'état de résultat avant le poste CHNT4 ; retenu avec l'impôt sur le résultat."),
    "CAP": ("Capital social", "رأس المال الاجتماعي", "Poste CP1, net du capital souscrit non appelé."),
    "ACQ": ("Frais d'acquisition", "مصاريف الاقتناء",
            "CHNV41 + CHNV42 + CHV41 + CHV42, brut (frais d'acquisition et variation des frais reportés). Retenu si "
            "les rubriques des frais d'exploitation redonnent le total imprimé."),
    "ADM": ("Frais d'administration", "مصاريف الإدارة",
            "CHNV43 + CHV43, brut. Retenu si les rubriques des frais d'exploitation redonnent le total imprimé."),
    "COMR": ("Commissions reçues des réassureurs", "العمولات المقبوضة من معيدي التأمين",
             "CHNV4 + CHV4, colonne des cessions (CHNV44 et CHV44)."),
    "SREA": ("Solde de réassurance", "رصيد إعادة التأمين",
             "Résultat technique net − résultat technique brut (RTNV et RTV) : négatif quand la réassurance coûte à la "
             "société. Retenu si brut + cessions = net."),
    "CDI": ("Créances nées d'opérations d'assurance directe", "مستحقات عمليات التأمين المباشر",
            "Poste AC61, valeur nette. Retenu s'il est cohérent avec le poste AC6."),
    "CRR": ("Créances sur les réassureurs", "مستحقات على معيدي التأمين",
            "Poste AC62, valeur nette. Retenu s'il est cohérent avec le poste AC6."),
    "DRR": ("Dettes envers les réassureurs", "ديون تجاه معيدي التأمين",
            "Poste PA62. Retenu s'il est cohérent avec le poste PA6."),
    "PSAP": ("Provisions pour sinistres à payer", "مدخرات التعويضات تحت التسوية",
             "Poste PA33 (vie et non-vie), brut ; PA33 + PA34 pour une société takaful. Retenu s'il est cohérent "
             "avec le poste PA3."),
    "PIMM": ("Placements immobiliers", "التوظيفات العقارية",
             "Poste AC31, valeur nette. Retenu si les rubriques des placements redonnent le poste AC3."),
    "PLIE": ("Placements dans les entreprises liées", "التوظيفات في المؤسسات المرتبطة",
             "Poste AC32, valeur nette. Retenu si les rubriques des placements redonnent le poste AC3."),
    "PACT": ("Actions et autres titres à revenu variable", "الأسهم وسندات أخرى ذات مداخيل متغيرة",
             "Poste AC331, valeur nette. Retenu si les rubriques des placements redonnent le poste AC3."),
    "POBL": ("Obligations et autres titres à revenu fixe", "الرقاع وسندات أخرى ذات مداخيل قارة",
             "Poste AC332, valeur nette. Retenu si les rubriques des placements redonnent le poste AC3."),
    "PAUT": ("Autres placements (prêts, dépôts, créances sur cédantes)", "توظيفات أخرى (قروض، ودائع)",
             "Poste AC3 moins AC31, AC32, AC331 et AC332, valeur nette."),
    "TREV": ("Total des revenus", "مجموع الإيرادات",
             "Primes acquises, produits des placements (PRNT1, PRV2, PRV3) et autres produits "
             "(PRNV2, PRV4, PRNT2, PRNT4)."),
}


@dataclass
class Extraction:
    exercice: int | None
    unite: int | None
    values: dict[str, Decimal]            # poste → montant en dinars
    pages: dict[str, int]                 # poste → page du document
    problems: list[str]                   # écarts de contrôle : document en quarantaine s'il y en a
    notes: list[str]                      # informations (état absent, page image…)
    recoupes: frozenset[str] = frozenset()   # états dont les postes redonnent le total imprimé (voir `lire`)


# RTNV ou RTV manque si la catégorie (non-vie ou vie) n'est pas exercée
POSTES_COMPLEMENTAIRES = frozenset({"DISP", "DCT", "RTNV", "RTV", "CRE", "ACE", "AIB", "ACEB", "IS", "RAI", "PM",
                                    "PMC", "PAV", "CAV", "CSV", "PAVN", "CSVN", "PANN", "CSNN", "PLACB", "PPLAC",
                                    "CPLAC", "PBV", "PBVN", "CAP", "ACQ", "ADM", "COMR", "SREA", "CDI", "CRR", "DRR",
                                    "PSAP", "PIMM", "PLIE", "PACT", "POBL", "PAUT"})
POSTES_BASE = frozenset(POSTES) - POSTES_COMPLEMENTAIRES


def complete(values: dict[str, Decimal]) -> bool:
    """Lecture complète : tous les postes de base lus (les postes complémentaires peuvent manquer)."""
    return set(values) >= POSTES_BASE


def _header(b: Block, code: str, col: int) -> Decimal | None:
    """Montant imprimé sur la ligne même du poste (None s'il n'y en a pas ou s'il est ambigu)."""
    i = b.first.get(code)
    if i is None:
        return None
    hit = [t.value for t in b.lines[i].tokens if t.col == col]
    return hit[0] if len(hit) == 1 else None


def _imprime(b: Block, code: str, col: int) -> Decimal | None:
    """Montant imprimé sur la ligne même du code (un « 0 » imprimé n'est pas une case vide)."""
    return next((t.value for ln in b.lines if ln.code == code for t in ln.tokens if t.col == col), None)


def _checked_item(b: Block, code: str, parent: str | None, col: int, notes: list[str], label: str,
                  zero: bool = False) -> Decimal | None:
    """Poste complémentaire (AC71, PA6) : retenu seulement s'il est positif (ou nul imprimé, avec `zero`) et
    cohérent avec son groupe. Avec `zero`, une rubrique absente d'un groupe complet vaut zéro. Un écart l'écarte
    (avec une note) sans mettre le document en quarantaine : les postes de base restent publiés."""
    if not b.has(code):
        kids = b._children(parent) if zero and parent else []
        tete = _header(b, parent, col) if kids and parent else None
        somme = _total([b.value(k, col) for k in kids]) if kids else None
        return Decimal(0) if tete and somme is not None and _exact(somme, tete) else None
    v = b.value(code, col)
    imprime = _imprime(b, code, col) if zero else None
    if v is None or v < 0 or (v == 0 and imprime != 0):
        notes.append(f"{label} lu{'' if v is None else f' à {v}'} : non retenu")
        return None
    group = parent or code
    head = _header(b, group, col)
    kids = b._children(group)
    if head is not None and kids:
        total = _total([b.value(k, col) for k in kids])
        if total is None:
            notes.append(f"{label} : rubriques de {group} illisibles, non retenu")
            return None
        # bilan combiné takaful : adhérents + opérateur = combiné, trois montants imprimés sur la ligne du poste
        a, o = (_header(b, group, 0), _header(b, group, 1)) if len(b.columns) == 6 and col == 2 else (None, None)
        if not _ok(total, head) and not (a is not None and o is not None and a and o and _exact(a + o, head)):
            notes.append(f"{label} : rubriques de {group} ({total}) ≠ total imprimé ({head}), non retenu")
            return None
    if parent and head is not None and v > head * Decimal("1.01"):
        notes.append(f"{label} ({v}) supérieur au poste {parent} ({head}) : non retenu")
        return None
    return v


_REQUIRED = {"PRNV1", "PRNV11", "CHNV1", "CHNV4", "PRV1", "PRV11", "CHV1", "CHV4"}


def _sum_codes(b: Block, col: int, codes: list[str]) -> Decimal | None:
    """Somme des rubriques présentes (au moins deux), None si l'une d'elles est illisible."""
    present = [k for k in codes if k in b.first]
    if len(present) < 2:
        return None
    return _total([b.value(k, col) for k in present])


def _exact(a: Decimal, b: Decimal) -> bool:
    """Égalité à l'arrondi près (dix unités imprimées, ou 0,002 %) : preuve qu'aucun poste ne manque."""
    return abs(a - b) <= max(Decimal(10), abs(b) * Decimal("0.00002"))


def _ok(a: Decimal, b: Decimal) -> bool:
    return abs(a - b) <= max(Decimal(2), abs(b) * _TOL)


MAX_PLAUSIBLE = Decimal(100_000_000_000)


def _takaful(tg: Block | None, tf: Block | None, put: Callable[[str, Decimal | None, int | None], None],
             notes: list[str], op: Block | None = None) -> None:
    """États de surplus ou déficit des fonds des adhérents (takaful général PRG/CHG, familial PRF/CHF) :
    contributions et sinistres, bruts et nets. Chaque poste n'est retenu que si brut ± cessions = net ; le
    surplus ou déficit du fonds n'est pas un résultat technique d'assureur classique et n'est pas repris."""
    got: dict[str, tuple[Decimal, Decimal | None, Decimal, Decimal | None, Decimal | None, int]] = {}
    for blk, k in ((tg, "G"), (tf, "F")):
        if blk is None:
            continue
        brut, _ = _cols_technique(blk)
        if brut is None or not blk.has(f"PR{k}1") or not blk.has(f"CH{k}1"):
            notes.append(f"état takaful {'général' if k == 'G' else 'familial'} : colonnes ou postes non identifiés")
            return
        flip = blk.charges_negatives
        p1, p11 = blk.value(f"PR{k}1", brut), (blk.value(f"PR{k}11", brut) if blk.has(f"PR{k}11") else None)
        pn = _net(blk, f"PR{k}1")
        cs: Decimal = Decimal(0)
        csn: Decimal | None = Decimal(0)
        brut_sur = _surplus_recoupe(blk, k, brut)
        for c in (f"CH{k}1", f"CH{k}2"):
            if not blk.has(c):
                continue
            v, vn = blk.value(c, brut), _net(blk, c)
            if v is None or (vn is None and not brut_sur):
                notes.append(f"{c} : brut, cessions et net ne raccordent pas, état takaful non retenu")
                return
            cs += -v if flip else v
            csn = None if csn is None or vn is None else csn + (-vn if flip else vn)
        if p1 is None or (pn is None and not brut_sur) or p1 <= 0:
            notes.append(f"PR{k}1 : brut, cessions et net ne raccordent pas, état takaful non retenu")
            return
        if pn is None or csn is None:
            notes.append(f"fonds {k} : colonne nette imprimée incohérente avec brut et cessions, seuls les montants "
                         "bruts sont retenus (ils redonnent le surplus imprimé)")
        got[k] = (p1, p11, cs, pn, csn, blk.pages[0])
    page = min(v[5] for v in got.values())
    put("PA", sum((v[0] for v in got.values()), Decimal(0)), page)
    if all(v[1] is not None for v in got.values()):
        put("CA", sum((v[1] for v in got.values() if v[1] is not None), Decimal(0)), page)
    put("CS", sum((v[2] for v in got.values()), Decimal(0)), page)
    if "G" in got:
        put("PANN", got["G"][3], got["G"][5])
        put("CSNN", got["G"][4], got["G"][5])
    if "F" in got:
        f = got["F"]
        put("PAV", f[0], f[5])
        put("CAV", f[1], f[5])
        put("CSV", f[2], f[5])
        put("PAVN", f[3], f[5])
        put("CSVN", f[4], f[5])
    _takaful_operateur(tg, tf, op, put, notes)
    notes.append("états takaful : contributions et sinistres des fonds des adhérents (général PRG, familial PRF) ; "
                 "surplus ou déficit des fonds non repris comme résultat technique")


def _surplus_recoupe(b: Block, k: str, brut: int) -> bool:
    """Les rubriques brutes d'un fonds takaful redonnent-elles son surplus ou déficit brut imprimé ?"""
    surplus = b.labelled(r"et/ou retakaful (familial|general)$", brut)
    if surplus is None:
        return False
    s = 1 if b.charges_negatives else -1
    produits = [b.value(c, brut) or Decimal(0) for c in (f"PR{k}{i}" for i in range(1, 5)) if b.has(c)]
    charges = [b.value(c, brut) or Decimal(0) for c in (*(f"CH{k}{i}" for i in range(1, 6)), "CH8") if b.has(c)]
    return _ok(sum(produits, Decimal(0)) + s * sum(charges, Decimal(0)), surplus)


def _takaful_operateur(tg: Block | None, tf: Block | None, op: Block | None,
                       put: Callable[[str, Decimal | None, int | None], None], notes: list[str]) -> None:
    """Société takaful vue dans son ensemble (fonds des adhérents + opérateur). Les commissions Wakala et Moudharaba,
    que les fonds versent à l'opérateur, s'annulent : elles sont retirées des charges des fonds. Retenu seulement si
    chaque état des fonds et l'état de l'opérateur redonnent leur total imprimé."""
    if tg is None or tf is None or op is None or (c := _col_first(op)) is None:
        return

    def v(b: Block, code: str) -> Decimal:
        x = b.value(code, 0 if b is not op else c) if b.has(code) else Decimal(0)
        if code == "CH5" and x == avant:
            x = Decimal(0)         # case vide, suivie du sous-total « résultat d'exploitation avant impôt »
        if re.fullmatch(r"PR[GF]?[23]", code) and b._children(code):
            # reprises et profits (PR33, PR34, PRG23) parfois imprimés sous le sous-total des seuls revenus
            kids = _total([b.value(k, 0 if b is not op else c) for k in b._children(code)])
            x = max(x or Decimal(0), kids or Decimal(0))
        return abs(x) if x is not None and code in ("CH1", "CH3", "CH4", "CH5", "CH7") else (x or Decimal(0))

    avant = op.labelled(r"resultat d.?exploitation avant imp\w*", c)
    apres = op.labelled(r"resultat d.?exploitation apres imp\w*", c)
    if avant is None or apres is None:
        return
    produits = sum((v(op, k) for k in ("PR1", "PR2", "PR3", "PR4", "PR5")), Decimal(0))
    charges = sum((v(op, k) for k in ("CH1", "CH2", "CH3", "CH4", "CH5")), Decimal(0))
    if _ok(avant - v(op, "CH7"), apres):
        put("IS", v(op, "CH7"), op.pages[0])
        put("RAI", avant, op.pages[0])
    if not _ok(produits - charges, avant):
        notes.append(f"état de l'opérateur takaful : produits − charges ({produits - charges}) ≠ résultat avant impôt "
                     f"({avant}), frais et placements non repris")
        return
    fonds = [(b, k, -1 if b.charges_negatives else 1) for b, k in ((tg, "G"), (tf, "F"))]
    moudharaba = sum((s * v(b, f"CH{k}411") for b, k, s in fonds), Decimal(0))
    # commission payée par les fonds toutes taxes comprises, encaissée hors taxe par l'opérateur : la TVA (19 %) reste
    # une charge de l'ensemble
    if any(_ok(moudharaba, v(op, "PR2") * t) for t in (Decimal(1), Decimal("1.19"))):
        brut = sum((v(b, f"PR{k}2") for b, k, _ in fonds), Decimal(0)) + v(op, "PR3")
        ch = sum((s * v(b, f"CH{k}4") for b, k, s in fonds), Decimal(0)) - v(op, "PR2") + v(op, "CH1")
        put("PPLAC", brut, op.pages[0])
        put("CPLAC", ch, op.pages[0])
        put("RPLAC", brut - ch, op.pages[0])
    else:
        notes.append("commission Moudharaba des fonds ≠ produit de l'opérateur : produits des placements non repris")
    frais = Decimal(0)
    for b, k, s in fonds:
        kids = [f"CH{k}3{i}" for i in (1, 2, 3, 4)]
        tete, lus = v(b, f"CH{k}3"), [v(b, x) for x in kids]
        somme = sum(lus, Decimal(0))
        # variation des frais reportés et commissions reçues : signe imprimé à part (« +/- »)
        if not any(_ok(abs(tete), abs(lus[0] + i * lus[1] + lus[2] + j * lus[3])) for i in (1, -1) for j in (1, -1)):
            notes.append(f"CH{k}3 : rubriques ({somme}) ≠ total ({tete}), frais non repris")
            return
        frais += s * (tete + v(b, f"CH{k}5")) - v(b, f"PR{k}3")
    fg = frais - v(op, "PR1") + v(op, "CH3") + v(op, "CH4") + v(op, "CH5") - v(op, "PR5")
    if fg > 0:
        put("FG", fg, op.pages[0])


def _details(passif: Block | None, actif: Block | None, techniques: list[Block], vals: dict[str, Decimal],
             put: Callable[[str, Decimal | None, int | None], None]) -> None:
    """Postes de détail (capital, réassurance, frais, structure des placements), chacun contrôlé par son groupe."""
    muet: list[str] = []
    if passif is not None and "CP" in vals and (c := _col_first(passif)) is not None:
        cap = passif.value("CP1", c)
        put("CAP", cap if cap and cap > 0 else None, passif.page_of("CP1"))
        put("DRR", _checked_item(passif, "PA62", "PA6", c, muet, "", zero=True), passif.page_of("PA62"))
        takaful = len(passif.columns) == 6
        sap = [_checked_item(passif, k, "PA3", c, muet, "") for k in (("PA33", "PA34") if takaful else ("PA33",))]
        if takaful and passif.has("PA331"):    # codes à trois chiffres (Zitouna) : PA330 familial, PA331 général
            lignes = [passif.value(k, c) for k in ("PA310", "PA320", "PA330", "PA331", "PA361")]
            sap = lignes[2:4] if None not in lignes and _ok(_total(lignes) or Decimal(0),
                                                            passif.value("PA3", c) or Decimal(0)) else [None]
        if all(x is not None for x in sap):
            put("PSAP", _total(sap), passif.page_of("PA33") or passif.page_of("PA3"))
    if actif is not None and (c := _col_actif(actif)) is not None:
        put("CDI", _checked_item(actif, "AC61", "AC6", c, muet, ""), actif.page_of("AC61") or actif.page_of("AC6"))
        put("CRR", _checked_item(actif, "AC62", "AC6", c, muet, "", zero=True), actif.page_of("AC62"))
        plac = vals.get("PLAC")
        kids = actif._children("AC3") if plac else []
        som = _total([actif.value(k, c) for k in kids]) if kids else None
        if plac and som is not None and _exact(som, plac) and (actif.has("AC33") or actif.has("AC32")):
            part = {k: (actif.value(code, c) or Decimal(0)) if actif.has(code) else Decimal(0)
                    for k, code in (("PIMM", "AC31"), ("PLIE", "AC32"), ("PACT", "AC331"), ("POBL", "AC332"))}
            # rubrique AC33 imprimée sans son détail (COTUNACE) : actions et obligations inconnues, pas nulles
            detail = bool(actif._children("AC33"))
            reste = plac - sum(part.values(), Decimal(0))
            if all(x >= 0 for x in part.values()) and reste >= -10:
                for k, x in part.items():
                    if detail or k in ("PIMM", "PLIE"):
                        put(k, x, actif.page_of("AC3"))
                if detail:
                    put("PAUT", max(reste, Decimal(0)), actif.page_of("AC3"))
    acq, adm, com, solde = Decimal(0), Decimal(0), Decimal(0), Decimal(0)
    frais_ok = solde_ok = bool(techniques)
    for b in techniques:
        cat = "NV" if b.name == "non_vie" else "V"
        brut, net = _cols_technique(b)
        if brut is None or net is None:
            return
        s = -1 if b.charges_negatives else 1
        kids = [f"CH{cat}4{i}" for i in (1, 2, 3, 4)]
        lus = [b.value(k, brut) if b.has(k) else Decimal(0) for k in kids]
        tete = b.value(f"CH{cat}4", brut)
        if None in lus or tete is None or not b._children(f"CH{cat}4") or not _ok(_total(lus) or Decimal(0), tete):
            frais_ok = False
        else:
            acq += s * ((lus[0] or 0) + (lus[1] or 0))
            adm += s * (lus[2] or 0)
            com += abs(b.value(f"CH{cat}4", 1) or Decimal(0))      # part des réassureurs dans les frais
        rt = f"RT{cat}"
        rb, rc, rn = (b.value(rt, i) if rt in b.first else None for i in (brut, 1, net))
        if rb is None or rn is None or not any(_ok(rb + k, rn) for k in (rc or Decimal(0), -(rc or Decimal(0)))):
            solde_ok = False
        else:
            solde += rn - rb
    page = techniques[0].pages[0] if techniques else None
    if frais_ok and acq >= 0 and adm >= 0:
        put("ACQ", acq, page)
        put("ADM", adm, page)
        put("COMR", com, page)
    if solde_ok:
        put("SREA", solde, page)


def extract(text: str, fin: str = "31/12", strict: bool = False, souple: bool = False) -> Extraction:
    """Lit les états financiers arrêtés au `fin` (31/12 : exercice ; 30/06 : premier semestre). Les états
    semestriels suivent le même modèle, la première colonne de chiffres étant celle du semestre.

    `strict` (texte issu de l'OCR) : chaque contrôle doit pouvoir être fait et réussir. Les totaux de l'actif
    et du passif doivent être imprimés, égaux entre eux et à la somme de leurs rubriques ; le résultat net du
    bilan doit égaler celui de l'état de résultat ; le résultat technique celui des états techniques. Sinon le
    document est mis en quarantaine plutôt que publié avec un chiffre peut-être mal reconnu."""
    lines = split_lines(text, souple)
    bl = blocks(lines, souple)
    recoupes: set[str] = set()                # états dont la somme des postes redonne le total imprimé
    unit = detect_unit(text)
    year = detect_year(text, fin)
    vals: dict[str, Decimal] = {}
    pages: dict[str, int] = {}
    problems: list[str] = []
    notes: list[str] = []

    def put(key: str, v: Decimal | None, page: int | None) -> None:
        if v is not None:
            vals[key] = v
            if page:
                pages[key] = page

    passif, actif = bl.get("passif"), bl.get("actif")
    # un bilan a ses grandes rubriques : une page de notes (détail des créances AC61 à AC63 et sa ligne
    # « TOTAL ») n'est pas l'actif, même quand les états eux-mêmes sont des images
    if actif is not None and sum(actif.has(f"AC{k}") for k in range(1, 8)) < 3:
        actif = None
    if passif is not None and not passif.has("CP1") and not passif.has("PA3"):
        passif = None
    nv, vie, res = bl.get("non_vie"), bl.get("vie"), bl.get("resultat")

    # ---- passif et capitaux propres
    if passif and (c := _col_first(passif)) is not None:
        parts = [passif.value(f"CP{k}", c) if f"CP{k}" in passif.first else Decimal(0) for k in range(1, 6)]
        cp = _total(parts)
        if parts[0] == 0:
            cp = None             # capital nul : mauvaise colonne, pas une valeur
        if cp is not None and "CP1" in passif.first:
            put("CP", cp, passif.page_of("CP1"))
            total_rx = r"total.{0,30}(capitaux propres|cp) av(ant|\.)? (le )?resultat"
            total = passif.labelled(total_rx, c)
            if total is not None and not _ok(vals["CP"], total):
                fixed = passif.cp_region_total(total_rx, c, total)
                if fixed:
                    put("CP", total, passif.page_of("CP1"))
                    notes.append(f"capitaux propres avant résultat : {fixed}, somme égale au total imprimé")
                else:
                    problems.append(f"capitaux propres avant résultat : CP1 à CP5 = {vals['CP']}, total = {total}")
        put("RN", passif.value("CP6", c) if "CP6" in passif.first else None, passif.page_of("CP6"))
        put("PT", passif.value("PA3", c) if "PA3" in passif.first else None, passif.page_of("PA3"))
        put("PM", _checked_item(passif, "PA32", "PA3", c, notes, "provisions d'assurance vie (PA32)"),
            passif.page_of("PA32"))
        put("DCT", _checked_item(passif, "PA6", None, c, notes, "autres dettes (PA6)"),
            passif.page_of("PA6") or passif.page_of("PA61"))
        ta_passif = passif.labelled(r"^total.{0,30}c ?apitaux propres et (du |de |des )?passifs?$", c)
        if ta_passif is None:
            ta_passif = passif.labelled(r"^total( general)?$", c)
        sum_passif = _sum_codes(passif, c, [f"{x}{k}" for x, n in (("CP", 8), ("PA", 9), ("AN", 6))
                                            for k in range(1, n)])
    else:
        sum_passif = None
        ta_passif = None
        notes.append("bilan (passif) non lisible")

    # ---- actif
    ta_actif = None
    if actif and (c := _col_actif(actif)) is not None:
        put("AI", actif.value("AC1", c) if "AC1" in actif.first else None, actif.page_of("AC1"))
        put("PLAC", actif.value("AC3", c) if "AC3" in actif.first else None, actif.page_of("AC3"))
        put("DISP", _checked_item(actif, "AC71", "AC7", c, notes, "disponibilités (AC71)"), actif.page_of("AC71"))
        put("CRE", _checked_item(actif, "AC6", None, c, notes, "créances (AC6)"), actif.page_of("AC6"))
        put("PMC", _checked_item(actif, "AC52", "AC5", c, notes, "part des réassureurs, assurance vie (AC52)"),
            actif.page_of("AC52"))
        put("ACE", _checked_item(actif, "AC2", None, c, notes, "actifs corporels d'exploitation (AC2)"),
            actif.page_of("AC2"))
        if "PLAC" in vals:
            put("PLACB", _brut(actif, "AC3", c), actif.page_of("AC3"))
        if "AI" in vals:
            put("AIB", _brut(actif, "AC1", c), actif.page_of("AC1"))
        if "ACE" in vals:
            put("ACEB", _brut(actif, "AC2", c), actif.page_of("AC2"))
        ta_actif = actif.labelled(_TOTAL_ACTIF, c)
        if ta_actif is None:
            ta_actif = actif.labelled(r"^total( general)?$", c)
        sum_actif = _sum_codes(actif, c, [f"AC{k}" for k in range(1, 8)])
    else:
        sum_actif = None
        notes.append("bilan (actif) non lisible : placements et actifs incorporels non disponibles")
    if strict:
        if ta_actif is None or ta_passif is None:
            problems.append("OCR : total de l'actif ou du passif non lu")
        else:
            if sum_actif is None or not _ok(sum_actif, ta_actif):
                problems.append(f"OCR : somme des rubriques de l'actif {sum_actif} ≠ total {ta_actif}")
            if sum_passif is None or not _ok(sum_passif, ta_passif):
                problems.append(f"OCR : somme des rubriques du passif {sum_passif} ≠ total {ta_passif}")
    if ta_passif is not None and sum_passif is not None and _exact(sum_passif, ta_passif):
        recoupes.add("passif")
    if ta_actif is not None and sum_actif is not None and _exact(sum_actif, ta_actif) \
            and ta_passif is not None and _exact(ta_passif, ta_actif):
        recoupes.add("actif")
    if ta_actif is not None and ta_passif is not None and not _ok(ta_actif, ta_passif):
        problems.append(f"total de l'actif {ta_actif} ≠ total des capitaux propres et du passif {ta_passif}")
    ta = ta_actif if ta_actif is not None else ta_passif
    if ta is None and sum_actif is not None and sum_passif is not None and sum_actif > 0 \
            and _ok(sum_actif, sum_passif):
        # aucune ligne de total imprimée : somme des rubriques AC1 à AC7, retenue seulement si elle égale
        # la somme des capitaux propres et des rubriques du passif
        ta = sum_actif
        notes.append("total du bilan recalculé : somme des rubriques de l'actif, égale à celle du passif")
    if ta is not None:
        put("TA", ta, (actif.pages[0] if ta_actif is not None and actif else passif.pages[0] if passif else None))

    # ---- états techniques (colonne brute pour les SIG, nette pour le résultat technique)
    def tech(b: Block | None, codes: list[str]) -> tuple[dict[str, Decimal] | None, Decimal | None]:
        # produits de placements alloués à la non-vie : PRNT3 selon le modèle, PRNV3 chez certaines sociétés
        if b is not None and "PRNT3" in codes and not b.has("PRNT3") and b.has("PRNV3"):
            b.first["PRNT3"] = b.first["PRNV3"]
        if b is None:
            return {c: Decimal(0) for c in codes}, Decimal(0)     # catégorie non exercée
        brut, net = _cols_technique(b)
        if brut is None or net is None:
            return None, None
        out: dict[str, Decimal] = {}
        # postes obligatoires du modèle : leur absence signale une lecture incomplète, pas un montant nul
        if not all(b.has(c) for c in codes if c in _REQUIRED):
            return None, None
        for code in codes:
            v = b.value(code, brut) if b.has(code) else Decimal(0)
            if v is None:
                return None, None
            # charges imprimées en négatif (convention de certaines sociétés) : on les remet en positif
            out[code] = -v if code.startswith("CH") and b.charges_negatives else v
        rt_code = "RTNV" if b.name == "non_vie" else "RTV"
        return out, (b.value(rt_code, net) if rt_code in b.first else None)

    tg, tf = bl.get("takaful_general"), bl.get("takaful_familial")
    if nv is None and vie is None and tg is not None and tf is not None:
        _takaful(tg, tf, put, notes, bl.get("operateur"))
    elif nv is None and vie is None and (tg is not None or tf is not None):
        # un seul des deux états des fonds lu : les primes de la société seraient sous-estimées
        notes.append("un seul état takaful lu (général ou familial) : primes et sinistres non retenus")
    elif nv is None and vie is None:
        notes.append("états de résultat technique non lisibles")
    else:
        g_nv, rt_nv = tech(nv, ["PRNV1", "PRNV11", "PRNV2", "PRNT3", "CHNV1", "CHNV2", "CHNV3", "CHNV4",
                                "CHNV5"])
        g_v, rt_v = tech(vie, ["PRV1", "PRV11", "PRV2", "PRV3", "PRV4", "CHV1", "CHV2", "CHV3", "CHV4",
                               "CHV5", "CHV9", "CHV10"])
        page = (nv or vie).pages[0]  # type: ignore[union-attr]
        if g_nv is not None and g_v is not None:
            put("PA", g_nv["PRNV1"] + g_v["PRV1"], page)
            put("CA", g_nv["PRNV11"] + g_v["PRV11"], page)
            put("CS", g_nv["CHNV1"] + g_nv["CHNV2"] + g_v["CHV1"] + g_v["CHV2"], page)
            put("FG", g_nv["CHNV4"] + g_nv["CHNV5"] - g_nv["PRNV2"] + g_v["CHV4"] + g_v["CHV5"] - g_v["PRV4"], page)
            if vie is not None:
                # assurance vie seule (activité vie exercée) : primes et sinistres bruts de l'état technique vie
                put("PAV", g_v["PRV1"], vie.pages[0])
                put("CAV", g_v["PRV11"], vie.pages[0])
                put("CSV", g_v["CHV1"] + g_v["CHV2"], vie.pages[0])
                # participation : une ligne absente vaut zéro seulement si l'état se recoupe sans elle
                if vie.has("CHV3") or vie.raccorde():
                    put("PBV", g_v["CHV3"], vie.pages[0])
                    pb_n = _net(vie, "CHV3") if vie.has("CHV3") and g_v["CHV3"] else Decimal(0)
                    if pb_n is not None:
                        put("PBVN", -pb_n if vie.charges_negatives else pb_n, vie.pages[0])
            put("RPLAC", g_nv["PRNT3"] + g_v["PRV2"] + g_v["PRV3"] - g_v["CHV9"] - g_v["CHV10"]
                - g_nv["CHNV3"] - g_v["CHV3"], page)
            if res is not None and (c := _col_first(res)) is not None:
                flip = res.charges_negatives
                r = {k: ((-v if flip and k.startswith("CH") else v) if (v := res.value(k, c)) is not None else None)
                     if res.has(k) else Decimal(0) for k in ("PRNT1", "PRNT2", "PRNT4", "CHNT3", "CHNT5")}
                if all(v is not None for v in r.values()):
                    put("RNT", r["PRNT2"] - r["CHNT3"] + r["PRNT4"] - r["CHNT5"], res.pages[0])  # type: ignore[operator]
                    put("TREV", vals["PA"] + r["PRNT1"] + g_v["PRV2"] + g_v["PRV3"] + g_nv["PRNV2"]  # type: ignore[operator]
                        + g_v["PRV4"] + r["PRNT2"] + r["PRNT4"], page)
                    if r["PRNT1"] or g_v["PRV2"]:
                        put("PPLAC", r["PRNT1"] + g_v["PRV2"], res.pages[0])  # type: ignore[operator]
                        ch = res.value("CHNT1", c) if res.has("CHNT1") else Decimal(0)
                        if ch is not None:
                            put("CPLAC", (-ch if flip else ch) + g_v["CHV9"], res.pages[0])
            # primes et sinistres nets de réassurance (colonne « opérations nettes »), retenus seulement si
            # brut ± cessions = net pour chaque poste
            for blk, (pa_c, cs_c), (k_pa, k_cs) in ((nv, ("PRNV1", ("CHNV1", "CHNV2")), ("PANN", "CSNN")),
                                                    (vie, ("PRV1", ("CHV1", "CHV2")), ("PAVN", "CSVN"))):
                if blk is None:
                    continue
                pa_n = _net(blk, pa_c)
                cs_parts = [_net(blk, c) if blk.has(c) else Decimal(0) for c in cs_c]
                if pa_n is not None and all(v is not None for v in cs_parts):
                    cs_n = sum((v for v in cs_parts if v is not None), Decimal(0))
                    put(k_pa, pa_n, blk.pages[0])
                    put(k_cs, -cs_n if blk.charges_negatives else cs_n, blk.pages[0])
        else:
            notes.append("colonnes des états techniques non identifiées")
        if all(b is None or b.raccorde() for b in (nv, vie)):
            recoupes.add("technique")
        rt = None
        need = [k for k, b in (("RTNV", nv), ("RTV", vie)) if b is not None]
        if res is not None and (c := _col_first(res)) is not None and need and all(res.has(k) for k in need):
            parts = [res.value(k, c) for k in need]
            rt = _total(parts)
        if rt_nv is not None and rt_v is not None:
            if rt is not None and not _ok(rt, rt_nv + rt_v):
                problems.append(f"résultat technique : état de résultat {rt} ≠ états techniques {rt_nv + rt_v}")
            else:
                # vie et non-vie séparées : seulement pour une catégorie exercée (état technique présent)
                if nv is not None:
                    put("RTNV", rt_nv, nv.pages[0])
                if vie is not None:
                    put("RTV", rt_v, vie.pages[0])
                if rt is not None:
                    recoupes.add("rt")         # égal au résultat technique repris dans l'état de résultat
            rt = rt if rt is not None else rt_nv + rt_v
        elif strict:
            problems.append("OCR : résultat technique non contrôlable")
        put("RT", rt, page)

    _details(passif, actif, [b for b in (nv, vie) if b is not None], vals, put)

    # ---- contrôle du résultat net avec l'état de résultat (état de l'opérateur pour une société takaful)
    if res is None and tg is not None and tf is not None:
        res = bl.get("operateur")
    if res is not None and "RN" in vals and (c := _col_first(res)) is not None:
        rn = res.labelled(r"^\s*resultat net de l.?exercice\s*$|resultat net de l.?exercice(?! apres)", c)
        if rn is not None and not _ok(vals["RN"], rn):
            problems.append(f"résultat net : bilan (CP6) {vals['RN']} ≠ état de résultat {rn}")
        elif rn is None and strict:
            problems.append("OCR : résultat net de l'état de résultat non lu")
    elif strict:
        problems.append("OCR : résultat net non contrôlable")

    # ---- impôt sur le résultat : signe imprimé variable, retenu seulement s'il raccorde le résultat des activités
    # ordinaires avant et après impôt (lignes de sous-total imprimées de part et d'autre de CHNT4)
    if res is not None and res.has("CHNT4") and (c := _col_first(res)) is not None:
        imp = res.value("CHNT4", c)
        avant = res.labelled(r"activites ordinaires( avant imp\w*)?$", c)
        apres = res.labelled(r"(activites ordinaires|activites ord\.?) apres imp", c)
        if apres is None and not res.has("PRNT4") and not res.has("CHNT5"):
            # sous-total après impôt non imprimé, aucun élément extraordinaire : c'est le résultat net (COTUNACE)
            apres = res.labelled(r"^\s*resultat net de l.?exercice\s*$", c)
        if imp is not None and avant is not None and apres is not None:
            for cand in (abs(imp), -abs(imp)):
                if _ok(avant - cand, apres):
                    put("IS", cand, res.page_of("CHNT4"))
                    put("RAI", avant, res.page_of("CHNT4"))
                    recoupes.add("impot")
                    break
            else:
                notes.append(f"impôt sur le résultat ({imp}) : ne raccorde pas les résultats avant et après impôt, "
                             "non retenu")

    if res is not None and (c := _col_first(res)) is not None:
        avant = res.labelled(r"activites ordinaires( avant imp\w*)?$", c)
        if avant is not None and res.raccorde_resultat(c, avant):
            recoupes.add("resultat")

    # une couche texte aux montants tronqués (« 453,798) » pour « (77 617 453,798) ») donne une charge de
    # sinistres sans rapport avec les primes
    pa, cs = vals.get("PA"), vals.get("CS")
    demarrage = pa is not None and pa < 1000 and "rt" in recoupes       # première année : quelques centaines de dinars
    if pa and pa > 0 and not demarrage and cs is not None and not (Decimal("0.1") <= cs / pa <= Decimal("2")):
        problems.append(f"charge de sinistres {cs} hors de proportion avec les primes acquises {pa}")
    if (nv is not None or vie is not None) and vals.get("PA") == 0:
        problems.append("primes acquises nulles alors qu'un état technique est présent")
    for k in POSTES_COMPLEMENTAIRES:
        if k != "CAP" and k in vals and "TA" in vals and vals[k] > vals["TA"]:
            notes.append(f"{POSTES[k][0]} ({vals.pop(k)}) supérieur au total du bilan : non retenu")
            pages.pop(k, None)
    if "TA" in vals:
        # capitaux propres comparés après résultat : une perte peut les ramener sous le total du bilan
        after = {"CP": vals["CP"] + vals.get("RN", Decimal(0))} if "CP" in vals else {}
        for k in ("PT", "PLAC", "AI", "CP"):
            if k in vals and abs(after.get(k, vals[k])) > vals["TA"] * Decimal("1.01"):
                problems.append(f"{POSTES[k][0]} ({vals[k]}) supérieur au total du bilan ({vals['TA']})")

    if unit is None and "TA" in vals:
        # aucune mention de l'unité : on la déduit de l'ordre de grandeur du bilan (un assureur tunisien pèse
        # entre quelques dizaines de millions et quelques milliards de dinars), et on le signale.
        unit = 1 if abs(vals["TA"]) >= 10_000_000 else 1000
        notes.append("unité déduite de l'ordre de grandeur du bilan")
    # Un assureur a toujours des provisions techniques, des placements, un bilan et des primes : un zéro sur ces
    # postes vient d'une case lue vide, pas d'un montant publié.
    for k in ("PT", "PLAC", "TA", "CP", "PA", "CA"):
        if vals.get(k) == 0:
            del vals[k]
            notes.append(f"{POSTES[k][0]} lu à zéro : non retenu")
    if unit is None and vals:
        # ni unité imprimée ni bilan pour la déduire : on ne devine pas (dinars ou milliers de dinars)
        notes.append("unité non indiquée et non déductible du bilan : aucune valeur retenue")
        vals = {}
    if unit and unit != 1:
        vals = {k: v * unit for k, v in vals.items()}
    for k, v in vals.items():
        # le plus gros assureur tunisien pèse quelques milliards de dinars : au-delà de 100 milliards, la lecture
        # du PDF a forcément fusionné deux montants.
        if abs(v) > MAX_PLAUSIBLE:
            problems.append(f"{POSTES[k][0]} ({v}) invraisemblable : lecture du PDF à vérifier")
    return Extraction(year, unit, vals, pages, problems, notes, frozenset(recoupes))


# état d'où vient chaque poste ; un poste de la lecture souple n'est retenu que si tous ses états se recoupent
_ETATS_DU_POSTE: dict[str, tuple[str, ...]] = {
    **dict.fromkeys(("TA", "AI", "PLAC", "DISP", "CRE", "PMC", "ACE", "AIB", "ACEB", "PLACB", "CDI",
                     "CRR", "PIMM", "PLIE", "PACT", "POBL", "PAUT"), ("actif",)),
    **dict.fromkeys(("CP", "RN", "PT", "PM", "DCT", "CAP", "DRR", "PSAP"), ("passif",)),
    **dict.fromkeys(("PA", "CA", "CS", "FG", "RPLAC", "RT", "PAV", "CAV", "CSV", "PAVN", "CSVN", "PANN", "CSNN",
                     "PBV", "PBVN", "ACQ", "ADM", "COMR"), ("technique",)),
    "SREA": ("technique", "rt"),
    **dict.fromkeys(("RNT", "TREV", "PPLAC", "CPLAC"), ("technique", "resultat")),
    **dict.fromkeys(("RTNV", "RTV"), ("rt",)),
    **dict.fromkeys(("IS", "RAI"), ("impot",)),
}


def lire(text: str, fin: str = "31/12") -> Extraction:
    """Lecture ordinaire, complétée ou corrigée par la lecture souple (`split_lines(..., souple=True)`) poste par
    poste : seulement ceux des états dont la somme des postes redonne le total imprimé. Un libellé mal reconnu
    fausse cette somme : la lecture souple est alors ignorée."""
    base = extract(text, fin)
    alt = extract(text, fin, souple=True)
    if alt.problems or alt.exercice != base.exercice or (alt.unite != base.unite and base.unite is not None):
        return base
    ajouts = {k: v for k, v in alt.values.items()
              if base.values.get(k) != v and all(e in alt.recoupes for e in _ETATS_DU_POSTE[k])}
    if base.problems:
        # la lecture ordinaire est en anomalie : remplacée seulement par une lecture souple entièrement recoupée
        return alt if {"actif", "passif", "technique"} <= alt.recoupes else base
    if not ajouts:
        return base
    pages = {**base.pages, **{k: alt.pages[k] for k in ajouts if k in alt.pages}}
    notes = [n for n in alt.notes if n in base.notes or not n.startswith("impôt")]
    notes.append(f"{len(ajouts)} poste(s) reconnu(s) à leur libellé, les totaux imprimés de l'état étant retrouvés")
    return Extraction(base.exercice, base.unite or alt.unite, {**base.values, **ajouts}, pages, [], notes, alt.recoupes)


# --------------------------------------------------------------------------- ratios


@dataclass(frozen=True)
class Ratio:
    code: str
    fr: str
    ar: str
    num: tuple[str, ...]          # postes additionnés au numérateur
    den: tuple[str, ...]          # postes au dénominateur (coefficient appliqué ensuite)
    cible: str | None             # objectif indiqué par le cours
    groupe: str
    coef: Decimal = Decimal(1)    # dénominateur × coef (TMS : 20 % du chiffre d'affaires)
    moins: tuple[str, ...] = ()   # postes retranchés au numérateur


RATIOS: list[Ratio] = [
    Ratio("roe", "Rentabilité des capitaux propres (ROE)", "مردودية الأموال الذاتية", ("RN",), ("CP",), "> 9 %", "roe"),
    Ratio("taux_profit", "Taux de profit", "نسبة الربح", ("RN",), ("PA",), "> 10 %", "roe"),
    Ratio("rotation_cp", "Rotation des capitaux propres", "دوران الأموال الذاتية", ("PA",), ("CP",), "< 3 x", "roe"),
    Ratio("trt", "Taux de résultat technique", "نسبة النتيجة الفنية", ("RT",), ("PA",), None, "technique"),
    Ratio("sp", "Taux de sinistralité (S/P)", "نسبة الحوادث", ("CS",), ("PA",), "< 75 %", "technique"),
    Ratio("frais", "Taux de frais", "نسبة المصاريف", ("FG",), ("PA",), "< 20 %", "technique"),
    Ratio("combine", "Ratio combiné", "النسبة المجمعة", ("CS", "FG"), ("PA",), "< 100 %", "technique"),
    Ratio("trp", "Taux de résultat des placements", "نسبة نتيجة التوظيفات", ("RPLAC",), ("PA",), None, "placements"),
    Ratio("rendement_plac", "Rendement des placements", "مردود التوظيفات", ("RPLAC",), ("PLAC",), "> 5 %",
          "placements"),
    Ratio("levier_plac", "Levier (placements / primes)", "الرافعة", ("PLAC",), ("PA",), None, "placements"),
    Ratio("trnt", "Taux de résultat non technique", "نسبة النتيجة غير الفنية", ("RNT",), ("PA",), "> 0 %",
          "placements"),
    Ratio("roa", "Rentabilité des actifs (ROA)", "مردودية الأصول", ("RN",), ("TA",), "> 1 %", "roa"),
    Ratio("marge", "Marge de profit", "هامش الربح", ("RN",), ("TREV",), None, "roa"),
    Ratio("productivite", "Productivité des actifs", "إنتاجية الأصول", ("TREV",), ("TA",), None, "roa"),
    Ratio("levier_fin", "Levier financier (actifs / primes émises)", "الرافعة المالية", ("TA",), ("CA",), None, "roa"),
    Ratio("tms", "Taux de marge de solvabilité (simplifié)", "نسبة هامش الملاءة (مبسطة)", ("CP",), ("CA",),
          "> 100 %", "prudentiel", Decimal("0.2"), ("AI",)),
    Ratio("couverture", "Taux de couverture des provisions techniques (simplifié)", "نسبة تغطية المدخرات الفنية",
          ("PLAC",), ("PT",), "> 100 %", "prudentiel"),
    # solvabilité vue du bilan : part des fonds propres (après résultat) dans le total ; pas d'objectif publié
    Ratio("autonomie", "Autonomie financière (fonds propres après résultat / total du bilan)",
          "الاستقلالية المالية (الأموال الذاتية بعد النتيجة / مجموع الموازنة)", ("CP", "RN"), ("TA",), None,
          "prudentiel"),
    # liquidité : disponibilités face aux dettes à court terme (dettes d'assurance, de réassurance et autres
    # dettes) et part des disponibilités dans le bilan ; aucun objectif publié pour les assureurs tunisiens
    Ratio("liquidite", "Liquidité immédiate (disponibilités / autres dettes)",
          "السيولة الفورية (السيولة المتاحة / ديون أخرى)", ("DISP",), ("DCT",), None, "liquidite"),
    Ratio("part_disp", "Part des disponibilités dans le total du bilan", "نسبة السيولة المتاحة من مجموع الموازنة",
          ("DISP",), ("TA",), None, "liquidite"),
    # revue d'activité et structure (cours ANAF, séances 6-7) ; CA_1 = primes émises de l'exercice précédent,
    # ajouté par l'export quand les états de l'année N-1 ont été lus
    Ratio("croissance", "Taux de croissance des primes émises", "نسبة نمو الأقساط المصدرة", ("CA",), ("CA_1",), None,
          "structure", moins=("CA_1",)),
    Ratio("taux_marge", "Taux de solde de souscription (marge d'assurance)", "نسبة رصيد الاكتتاب (هامش التأمين)",
          ("PA",), ("PA",), None, "structure", moins=("CS",)),
    Ratio("taux_primes", "Taux de primes (primes émises / provisions techniques)",
          "نسبة الأقساط (الأقساط / المدخرات الفنية)", ("CA",), ("PT",), None, "structure"),
    Ratio("pt_primes", "Provisions techniques / primes émises", "المدخرات الفنية / الأقساط المصدرة", ("PT",), ("CA",),
          None, "structure"),
    Ratio("pt_cp", "Provisions techniques / capitaux propres (risque de provisionnement)",
          "المدخرات الفنية / الأموال الذاتية (خطر التدبير)", ("PT",), ("CP",), "< 3 x", "structure"),
    # benchmark sectoriel : fiscalité, poids des créances et des immobilisations d'exploitation
    Ratio("taux_is", "Taux effectif d'impôt (impôt / résultat avant impôt)", "النسبة الفعلية للضريبة",
          ("IS",), ("RAI",), None, "roe"),
    Ratio("creances_pe", "Créances / primes émises", "المستحقات / الأقساط المصدرة", ("CRE",), ("CA",), None,
          "structure"),
    Ratio("immo_fp", "Actifs immobilisés d'exploitation / fonds propres", "الأصول الثابتة للاستغلال / الأموال الذاتية",
          ("AI", "ACE"), ("CP", "RN"), None, "structure"),
]

# postes calculés par l'export (pas lus dans les états) : libellé et définition
POSTES_DERIVES: dict[str, tuple[str, str, str]] = {
    "CA_1": ("Primes émises de l'exercice précédent", "أقساط السنة المالية السابقة",
             "Primes émises et acceptées (CA) lues dans les états financiers de l'année N-1."),
}


def ratio_parts(r: Ratio, v: dict[str, Decimal]) -> tuple[Decimal, Decimal] | None:
    """(numérateur, dénominateur) si tous les postes sont disponibles et le dénominateur positif."""
    if any(k not in v for k in (*r.num, *r.den, *r.moins)):
        return None
    num = sum((v[k] for k in r.num), Decimal(0)) - sum((v[k] for k in r.moins), Decimal(0))
    den = sum((v[k] for k in r.den), Decimal(0)) * r.coef
    return (num, den) if den > 0 else None

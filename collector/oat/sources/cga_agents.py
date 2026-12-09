"""Rapport annuel du CGA, annexe « Distribution géographique des agents d'assurance » : nombre d'agents
généraux de chaque entreprise d'assurance, par gouvernorat.

Le tableau est imprimé en paysage sur une page en portrait : les chiffres et les noms des sociétés sont
des caractères tournés (une ligne du tableau = une colonne de caractères), les noms des gouvernorats sont
des mots en miroir. On lit donc les caractères et leurs positions (pdfplumber), sans passer par une
conversion en texte qui mélange les colonnes.

Tout est contrôlé avant enregistrement : chaque ligne doit égaler son total, chaque colonne la ligne TOTAL,
le sous-total « Grand Tunis » ses quatre gouvernorats, et le total général le nombre annoncé dans l'intitulé
quand il existe (« 1-AGENTS D'ASSURANCE : 1099 »)."""

from __future__ import annotations

import io
import re
from dataclasses import dataclass, field
from typing import Any

import pdfplumber

from oat.gouvernorats import GOUVERNORATS, GRAND_TUNIS, gouvernorat_code, squash

__all__ = ["SID", "AgentsTable", "check_pdf", "download_url", "find_table", "parse_page", "squash"]
import itertools

from oat.sources import StructureChanged

SID = "cga_agents"
_GAP = 3.2         # écart (pt) au-delà duquel deux caractères d'une même ligne appartiennent à deux cellules
_LINE_TOL = 2.5    # caractères d'une même ligne : même abscisse à ± 2,5 pt
_COL_TOL = 4.0     # une cellule appartient à une colonne si son centre est à ± 4 pt de celui de la colonne
_LABEL_TOL = 12.0  # distance maximale entre l'intitulé d'une colonne et son centre


@dataclass(frozen=True)
class Token:
    text: str
    pos: float     # position du centre le long de la ligne


@dataclass
class AgentsTable:
    page: int                                   # numéro de page dans le PDF (1 = première page)
    societes: list[tuple[str, dict[str, int]]]  # (nom publié, {code gouvernorat: nombre})
    total_societe: dict[str, int]               # total publié de chaque ligne
    total_gouvernorat: dict[str, int]           # ligne TOTAL publiée
    total: int
    total_annonce: int | None = None
    issues: list[str] = field(default_factory=list)


def _is_int(s: str) -> bool:
    return re.fullmatch(r"\d{1,5}", s) is not None


def _word(cell: list[dict[str, Any]]) -> str:
    """Texte d'une cellule : les espaces entre mots se déduisent des écarts entre caractères."""
    out = str(cell[0]["text"])
    for a, b in itertools.pairwise(cell):
        digits = a["text"].isdigit() and b["text"].isdigit()  # « 1 100 » : séparateur de milliers
        out += (" " if b["y0"] - a["y1"] > 1.0 and not digits else "") + b["text"]
    return out


def _rotated_lines(chars: list[dict[str, Any]]) -> list[list[Token]]:
    rot = sorted((c for c in chars if not c["upright"] and c["text"].strip()), key=lambda c: c["x0"])
    groups: list[list[dict[str, Any]]] = []
    for c in rot:
        if groups and abs(groups[-1][0]["x0"] - c["x0"]) < _LINE_TOL:
            groups[-1].append(c)
        else:
            groups.append([c])
    lines = []
    for g in groups:
        cs = sorted(g, key=lambda c: c["y0"])
        cells: list[list[dict[str, Any]]] = [[cs[0]]]
        for a, b in itertools.pairwise(cs):
            if b["y0"] - a["y1"] > _GAP:
                cells.append([b])
            else:
                cells[-1].append(b)
        lines.append([Token(_word(cell), (cell[0]["y0"] + cell[-1]["y1"]) / 2) for cell in cells])
    return lines


def _mirrored_words(chars: list[dict[str, Any]]) -> list[Token]:
    """Mots imprimés en miroir (matrice de texte à abscisse négative) : intitulés des gouvernorats."""
    by_top: dict[int, list[dict[str, Any]]] = {}
    for c in chars:
        if c["upright"] and c["matrix"][0] < 0 and c["text"].strip():
            by_top.setdefault(round(c["top"]), []).append(c)
    out = []
    for cs in by_top.values():
        cs.sort(key=lambda c: c["x0"], reverse=True)
        out.append(Token("".join(c["text"] for c in cs), sum((c["y0"] + c["y1"]) / 2 for c in cs) / len(cs)))
    return out


def _column_kind(label: str) -> str | None:
    sq = squash(label)
    if sq.startswith("TOTAL"):
        return "grand_tunis" if "GRAND" in sq else "total"
    return gouvernorat_code(label)


def _name_first(line: list[Token]) -> list[Token] | None:
    """Ligne de société : nom puis au moins 19 nombres. Un nom imprimé en deux blocs (« ASSURANCES » et « BIAT »,
    rapport 2023) est réuni en un seul. None si la ligne n'est pas une ligne du tableau."""
    k = 0
    while k < len(line) and not _is_int(line[k].text):
        k += 1
    nums = line[k:]
    if k == 0 or len(nums) < 19 or not all(_is_int(t.text) for t in nums):
        return None
    if k == 1:
        return line
    name = Token(" ".join(t.text for t in line[:k]), (line[0].pos + line[k - 1].pos) / 2)
    return [name, *nums]


def parse_page(chars: list[dict[str, Any]], page_no: int) -> AgentsTable | None:
    """Lit le tableau d'une page ; None si la page ne le contient pas."""
    lines = _rotated_lines(chars)
    text = squash(" ".join(t.text for line in lines for t in line))
    if "DISTRIBUTIONGEOGRAPHIQUE" not in text or "AGENTS" not in text:
        return None
    rows = [r for r in map(_name_first, lines) if r is not None]
    total_row = next((r for r in rows if squash(r[0].text) == "TOTAL"), None)
    if total_row is None:
        return None
    cols = [t.pos for t in total_row[1:]]
    labels = [t for ln in lines for t in ln if not _is_int(t.text)] + _mirrored_words(chars)
    kinds: list[str] = []
    for pos in cols:
        near = sorted((abs(t.pos - pos), t.text) for t in labels if _column_kind(t.text) is not None)
        if not near or near[0][0] > _LABEL_TOL:
            raise StructureChanged(SID, f"page {page_no} : colonne sans intitulé de gouvernorat (position {pos:.0f})")
        kinds.append(_column_kind(near[0][1]) or "")
    codes = [k for k in kinds if k.startswith("TN-")]
    if sorted(codes) != sorted(GOUVERNORATS) or kinds.count("total") != 1:
        missing = sorted(set(GOUVERNORATS) - set(codes))
        raise StructureChanged(SID, f"page {page_no} : colonnes inattendues (manquants : {missing}, lus : {kinds})")

    def values(row: list[Token]) -> dict[str, int]:
        nums = row[1:]
        if len(nums) != len(cols) or any(abs(t.pos - p) > _COL_TOL for t, p in zip(nums, cols, strict=True)):
            raise StructureChanged(SID, f"page {page_no} : ligne « {row[0].text} » mal alignée sur les colonnes")
        return {k: int(t.text) for k, t in zip(kinds, nums, strict=True)}

    table = AgentsTable(page_no, [], {}, {}, 0)
    for row in rows:
        v = values(row)
        govs = {c: v[c] for c in codes}
        name = row[0].text
        if row is total_row:
            table.total_gouvernorat, table.total = govs, v["total"]
        else:
            table.societes.append((name, govs))
            table.total_societe[name] = v["total"]
        if sum(govs.values()) != v["total"]:
            table.issues.append(f"{name} : somme des gouvernorats {sum(govs.values())} ≠ total publié {v['total']}")
        if "grand_tunis" in v and sum(govs[c] for c in GRAND_TUNIS) != v["grand_tunis"]:
            table.issues.append(f"{name} : Grand Tunis publié {v['grand_tunis']} ≠ somme des 4 gouvernorats")
    if not table.societes:
        raise StructureChanged(SID, f"page {page_no} : aucune société lue")
    for code in codes:
        s = sum(g[code] for _, g in table.societes)
        if s != table.total_gouvernorat[code]:
            table.issues.append(f"{code} : somme des sociétés {s} ≠ total publié {table.total_gouvernorat[code]}")
    raw = "".join(t.text for line in lines for t in line).upper().replace(" ", "")
    m = re.search(r"AGENTSD.ASSURANCE:(\d{3,5})", raw)
    if m:
        table.total_annonce = int(m.group(1))
        if table.total_annonce != table.total:
            table.issues.append(f"total annoncé {table.total_annonce} ≠ total du tableau {table.total}")
    return table


_DRIVE_ID = re.compile(r"https://drive\.google\.com/(?:file/d/|open\?id=|uc\?(?:export=download&)?id=)([\w-]{20,})")


def download_url(url: str) -> str | None:
    """Adresse de téléchargement du PDF d'un rapport : directe sur le site du CGA ; pour un fichier public
    Google Drive (rapports depuis 2023), le lien de téléchargement de Drive, avec la confirmation qu'il demande
    pour les fichiers trop gros pour son analyse antivirus. None si l'adresse n'est pas un PDF reconnu."""
    if re.match(r"https?://(www\.)?cga\.gov\.tn/.+\.pdf$", url, re.IGNORECASE):
        return url
    m = _DRIVE_ID.match(url)
    if m:
        return f"https://drive.usercontent.google.com/download?id={m.group(1)}&export=download&confirm=t"
    return None


def check_pdf(content: bytes, url: str) -> None:
    if not content.startswith(b"%PDF"):
        raise StructureChanged(SID, f"le document téléchargé n'est pas un PDF ({url})")


def find_table(pdf_bytes: bytes) -> AgentsTable:
    """Première page du rapport qui porte le tableau (la version française précède l'anglaise)."""
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        for i, page in enumerate(pdf.pages):
            chars = page.chars
            if sum(1 for c in chars if not c["upright"]) < 200:
                continue
            table = parse_page(chars, i + 1)
            if table is not None:
                return table
    raise StructureChanged(SID, "tableau « Distribution géographique des agents d'assurance » introuvable")

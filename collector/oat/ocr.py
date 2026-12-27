"""Reconnaissance de caractères (OCR) des PDF sans texte exploitable, avec Tesseract (logiciel libre et gratuit,
langues française et arabe), exécutée sur la machine de collecte : aucun service extérieur.

Deux usages :
- textes réglementaires numérisés (images) ou dont la police est mal encodée : le texte reconnu est publié avec
  la mention « lu par OCR », le PDF officiel faisant foi ;
- états financiers dont certaines pages sont des images : la mise en colonnes est reconstruite à partir de la
  position de chaque mot, puis les montants ne sont retenus que s'ils passent des contrôles comptables
  renforcés (voir `oat.etats_financiers.extract(..., strict=True)`). Un chiffre mal reconnu fait échouer un
  total : le document n'est alors pas publié.

Tesseract est facultatif : sans lui (`available()` faux), la collecte se poursuit comme avant."""

from __future__ import annotations

import csv
import io
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

DPI = 300
MAX_PAGES = 80          # au-delà, le document est trop long pour une collecte quotidienne
TIMEOUT = 120           # secondes par page
AR_CHAR = re.compile(r"[؀-ۿ]")


def available() -> bool:
    if not (shutil.which("tesseract") and shutil.which("pdftoppm")):
        return False
    try:
        out = subprocess.run(["tesseract", "--list-langs"], capture_output=True, timeout=30, check=False)
    except (OSError, subprocess.TimeoutExpired):
        return False
    langs = set(out.stdout.decode(errors="replace").split())
    return {"fra", "ara"} <= langs


def _render(pdf: Path, page: int, out: Path, dpi: int = DPI) -> Path | None:
    """Page `page` (1 = première) en image PNG en niveaux de gris."""
    target = out / f"p{page}"
    res = subprocess.run(["pdftoppm", "-r", str(dpi), "-gray", "-png", "-f", str(page), "-l", str(page),
                          "-singlefile", str(pdf), str(target)], capture_output=True, timeout=TIMEOUT, check=False)
    png = target.with_suffix(".png")
    return png if res.returncode == 0 and png.exists() else None


def _upscale(png: Path) -> Path:
    """Agrandit ×2 et binarise : les tableaux insérés en image basse définition sont mieux reconnus."""
    from PIL import Image

    im = Image.open(png).convert("L")
    im = im.resize((im.width * 2, im.height * 2), Image.Resampling.LANCZOS)
    im = im.point(lambda v: 255 if v > 170 else 0)
    out = png.with_name(png.stem + "x2.png")
    im.save(out)
    return out


def _tesseract(png: Path, lang: str, mode: str = "txt") -> str:
    args = ["tesseract", str(png), "-", "-l", lang, "--psm", "6" if mode in ("tsv", "lines") else "4"]
    if mode == "tsv":
        args.append("tsv")
    res = subprocess.run(args, capture_output=True, timeout=TIMEOUT, check=False)
    return res.stdout.decode("utf-8", errors="replace") if res.returncode == 0 else ""


def page_count(content: bytes) -> int:
    with tempfile.TemporaryDirectory() as d:
        pdf = Path(d) / "doc.pdf"
        pdf.write_bytes(content)
        res = subprocess.run(["pdfinfo", str(pdf)], capture_output=True, timeout=60, check=False)
    m = re.search(r"^Pages:\s+(\d+)", res.stdout.decode(errors="replace"), re.M)
    return int(m.group(1)) if m else 0


def guess_lang(text: str) -> str:
    """« ara » si le texte reconnu est surtout arabe, sinon « fra »."""
    letters = sum(1 for ch in text if ch.isalpha())
    return "ara" if letters and len(AR_CHAR.findall(text)) > letters * 0.4 else "fra"


def _colonnes(png: Path, rtl: bool) -> list[Path]:
    """Page du Journal officiel, composée sur deux colonnes : une image par colonne, dans l'ordre de lecture (la
    colonne de droite d'abord en arabe). Sans cela Tesseract lit les lignes d'un bord à l'autre et mêle les deux
    textes. La page est coupée si une bande blanche la traverse en son milieu et si ses deux moitiés sont du texte
    courant : autant d'encre, et du blanc entre les lignes (le cadre d'un tableau, lui, marque toutes les rangées)."""
    from PIL import Image

    im = Image.open(png).convert("L")
    corps = im.crop((0, round(im.height * 0.14), im.width, round(im.height * 0.86)))  # sans en-tête ni pied de page
    encre = corps.point(lambda v: 255 if v < 128 else 0)
    bandes = list(encre.resize((200, 1), Image.Resampling.BOX).tobytes())
    blanc: list[int] = []
    suite: list[int] = []
    for b in range(80, 121):
        suite = [*suite, b] if bandes[b] <= 1 else []
        blanc = max(blanc, suite, key=len)
    droite, gauche = sum(bandes[100:]) / 100, sum(bandes[:100]) / 100
    if len(blanc) < 6 or min(droite, gauche) < 5 or min(droite, gauche) < 0.6 * max(droite, gauche):
        return [png]
    x = round((blanc[0] + blanc[-1] + 1) / 2 / 200 * im.width)
    out = []
    for nom, bord in (("d", (x, im.width)), ("g", (0, x))):
        rangees = encre.crop((bord[0], 0, bord[1], corps.height)).resize((1, corps.height), Image.Resampling.BOX)
        if sum(v > 3 for v in rangees.tobytes()) > 0.85 * corps.height:
            return [png]
        f = png.with_name(f"{png.stem}{nom}.png")
        im.crop((bord[0], 0, bord[1], im.height)).save(f)
        out.append(f)
    return out if rtl else out[::-1]


# pied de page du Journal officiel, coupé en deux avec la page : « عدد 44 الرائد الرسمي للجمه » et « ورية التونسية … »
_PIED = re.compile(r"الرائد الرسمي للجمه|^\W*(?:هورية|ورية|رية|التونسية|تونسية|ونسية|نسية)\W.*\d{4}"
                   r"|Journal Officiel de la R", re.I)


def _lire(png: Path, lang: str) -> list[str]:
    """Lignes reconnues d'une page, colonne après colonne."""
    colonnes = _colonnes(png, lang == "ara")
    out: list[str] = []
    for col in colonnes:
        lignes = [" ".join(s.split()) for s in _tesseract(col, lang).splitlines() if s.strip()]
        if len(colonnes) == 2:
            lignes = lignes[:-3] + [s for s in lignes[-3:] if not _PIED.search(s)]
            col.unlink(missing_ok=True)
        out += lignes
    return out


def text_pages(content: bytes, lang: str | None = None, max_pages: int = MAX_PAGES) -> tuple[list[list[str]], str]:
    """Lignes reconnues de chaque page et langue retenue (« fra » ou « ara »). Sans langue donnée, la première
    page est lue en français et en arabe, puis la langue dominante sert pour tout le document."""
    pages: list[list[str]] = []
    with tempfile.TemporaryDirectory() as d:
        tmp = Path(d)
        pdf = tmp / "doc.pdf"
        pdf.write_bytes(content)
        n = min(page_count(content), max_pages)
        for p in range(1, n + 1):
            png = _render(pdf, p, tmp)
            if png is None:
                pages.append([])
                continue
            if lang is None:
                lang = guess_lang(_tesseract(png, "ara+fra"))
            pages.append(_lire(png, lang))
            png.unlink(missing_ok=True)
    return pages, lang or "fra"


# ------------------------------------------------------------------------------ états financiers (colonnes)

_CODE = re.compile(r"^(PRNV|CHNV|RTNV|PRNT|CHNT|RTNT|PRV|CHV|RTV|AC|CP|PA)([0-9OoIilt|SZB]{1,4})([\-–.:]?)(.*)$")
_FIX = str.maketrans({"O": "0", "o": "0", "I": "1", "i": "1", "l": "1", "t": "1", "|": "1", "S": "5", "Z": "2",
                      "B": "8"})
_NUMBER = re.compile(r"[(\-]?[\d.,]+(?: \d{3})*\)?")


def layout_from_tsv(tsv: str, char_width: float) -> str:
    """Reconstitue un texte « en colonnes » à la manière de `pdftotext -layout` : chaque mot est placé à la
    colonne de caractères correspondant à sa position, les nombres étant alignés sur leur bord droit (les
    montants des états financiers sont alignés à droite). Les groupes de chiffres séparés d'une espace
    (« 5 231 189 ») sont réunis en un seul montant ; les lettres prises pour des chiffres dans les codes
    (« AC3t » pour AC31) sont corrigées."""
    rows = list(csv.DictReader(io.StringIO(tsv), delimiter="\t", quoting=csv.QUOTE_NONE))
    lines: dict[tuple[int, int, int], list[tuple[int, int, int, str]]] = {}
    for r in rows:
        if r.get("level") != "5" or not (r.get("text") or "").strip():
            continue
        key = (int(r["block_num"]), int(r["par_num"]), int(r["line_num"]))
        lines.setdefault(key, []).append((int(r["left"]), int(r["width"]), int(r["top"]), r["text"].strip()))
    out: list[str] = []
    for key in sorted(lines, key=lambda k: min(w[2] for w in lines[k])):
        words: list[tuple[int, int, int, str]] = []
        for left, width, top, txt in sorted(lines[key]):
            if words and re.fullmatch(r"\d{3}\)?", txt) and re.fullmatch(r"[(\-]?\d{1,3}(?: \d{3})*", words[-1][3]) \
                    and left - (words[-1][0] + words[-1][1]) < 1.6 * char_width:
                pl, _, pt, ptxt = words[-1]
                words[-1] = (pl, left + width - pl, pt, f"{ptxt} {txt}")
            else:
                words.append((left, width, top, txt))
        s = ""
        for i, (left, width, _, txt) in enumerate(words):
            if i == 0 and (m := _CODE.match(txt)):
                txt = m.group(1) + m.group(2).translate(_FIX) + m.group(3) + m.group(4)
            floor = len(s) + 1 if s else 0
            if _NUMBER.fullmatch(txt):
                start = max(round((left + width) / char_width) - len(txt), floor)
            else:
                start = max(round(left / char_width), floor)
            s = s.ljust(start) + txt
        out.append(s)
    return "\n".join(out)


def layout_pages(content: bytes, pages: list[int], dpi: int = DPI) -> dict[int, str]:
    """Texte en colonnes des pages demandées (1 = première), reconnu en français."""
    out: dict[int, str] = {}
    with tempfile.TemporaryDirectory() as d:
        tmp = Path(d)
        pdf = tmp / "doc.pdf"
        pdf.write_bytes(content)
        for p in pages:
            png = _render(pdf, p, tmp, dpi)
            if png is None:
                continue
            big = _upscale(png)
            out[p] = layout_from_tsv(_tesseract(big, "fra", "tsv"), dpi / 300 * 32)
    return out


_BORDER = "|[]!{}"


def _grouped(txt: str) -> str:
    """Montant reconnu (« 106336582 », « -2.287.832 ») réécrit par groupes de trois chiffres ; « # » si les
    chiffres ne forment pas un montant (« -763969% », « 57/1373 ») : case illisible, jamais un zéro."""
    m = re.fullmatch(r"([(\-]?)(\d{1,3}(?:[.,]\d{3})+|\d+)(\)?)", txt)
    if m is None:
        return "#"
    d = re.sub(r"\D", "", m.group(2)).lstrip("0") or "0"
    groups: list[str] = []
    while len(d) > 3:
        groups.insert(0, d[-3:])
        d = d[:-3]
    return m.group(1) + " ".join([d, *groups]) + m.group(3)


def table_layout_from_tsv(tsv: str, char_width: float) -> str:
    """Comme `layout_from_tsv`, pour les tableaux d'annexes insérés en image : les bords du tableau lus comme
    caractères (« | », « ] ») sont retirés, les morceaux d'un même montant (« -97 » « 152357 ») réunis quelle que
    soit la taille des groupes, chaque montant réécrit par groupes de trois chiffres, et un mot à chiffres qui
    n'est pas un montant remplacé par « # »."""
    rows = list(csv.DictReader(io.StringIO(tsv), delimiter="\t", quoting=csv.QUOTE_NONE))
    lines: dict[tuple[int, int, int], list[tuple[int, int, int, str]]] = {}
    for r in rows:
        txt = (r.get("text") or "").strip().strip(_BORDER)
        if r.get("level") != "5" or not txt:
            continue
        key = (int(r["block_num"]), int(r["par_num"]), int(r["line_num"]))
        lines.setdefault(key, []).append((int(r["left"]), int(r["width"]), int(r["top"]), txt))
    out: list[str] = []
    for key in sorted(lines, key=lambda k: min(w[2] for w in lines[k])):
        words: list[tuple[int, int, str, bool]] = []          # gauche, largeur, texte, montant
        for left, width, _, txt in sorted(lines[key]):
            num = bool(re.fullmatch(r"[(\-]?[\d.,]+\)?", txt))
            if num and words and words[-1][3] and not words[-1][2].endswith(")") and not txt.startswith(("-", "(")) \
                    and left - (words[-1][0] + words[-1][1]) < 1.6 * char_width:
                pl, _, ptxt, _ = words[-1]
                words[-1] = (pl, left + width - pl, ptxt + txt, True)
            else:
                junk = not num and bool(re.search(r"\d", txt)) and not re.search(r"[A-Za-zÀ-ÿ]{3}", txt)
                words.append((left, width, "#" if junk else txt, num))
        s = ""
        for left, width, txt, num in words:
            floor = len(s) + 1 if s else 0
            if num:
                txt = _grouped(txt)
                start = max(round((left + width) / char_width) - len(txt), floor)
            else:
                start = max(round(left / char_width), floor)
            s = s.ljust(start) + txt
        out.append(s)
    return "\n".join(out)


def table_pages(content: bytes, pages: list[int], dpi: int = DPI) -> dict[int, str]:
    """Texte en colonnes des pages demandées (tableaux d'annexes en image), reconnu en français."""
    out: dict[int, str] = {}
    with tempfile.TemporaryDirectory() as d:
        tmp = Path(d)
        pdf = tmp / "doc.pdf"
        pdf.write_bytes(content)
        for p in pages:
            png = _render(pdf, p, tmp, dpi)
            if png is None:
                continue
            try:
                tsv = _tesseract(_upscale(png), "fra", "tsv")
            except subprocess.TimeoutExpired:
                continue
            out[p] = table_layout_from_tsv(tsv, dpi / 300 * 32)
    return out


def annex_candidates(text: str, limit: int = 8, min_chars: int = 150) -> list[int]:
    """Pages presque vides de la seconde moitié du document (annexes insérées en image), les plus proches
    d'une page qui cite une annexe 11 à 16 d'abord."""
    pages = text.split("\f")
    n = len(pages)
    low = [i + 1 for i, p in enumerate(pages) if len(p.strip()) < min_chars and i + 1 > n // 2 and i + 1 < n]
    marks = [i + 1 for i, p in enumerate(pages) if re.search(r"(?i)annexe\W{0,4}(?:n\W{0,3})?1[1-6]\b", p)]
    if marks:
        low.sort(key=lambda q: (min(abs(q - m) for m in marks), q))
    return sorted(low[:limit])


def low_text_pages(text: str, max_pages: int = 15, min_chars: int = 150) -> list[int]:
    """Pages (1 = première) presque vides dans le texte extrait : titre seul, tableau inséré en image."""
    pages = text.split("\f")
    return [i + 1 for i, p in enumerate(pages[:max_pages]) if len(p.strip()) < min_chars and i + 1 < len(pages)]


def merge_pages(text: str, ocr: dict[int, str]) -> str:
    pages = text.split("\f")
    for p, t in ocr.items():
        if 0 < p <= len(pages):
            pages[p - 1] = t
    return "\f".join(pages)

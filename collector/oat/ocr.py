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
            txt = _tesseract(png, lang)
            pages.append([" ".join(s.split()) for s in txt.splitlines() if s.strip()])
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

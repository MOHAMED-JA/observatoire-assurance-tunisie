"""Texte intégral des rapports annuels du secteur (CGA, FTUSA) : recherche plein texte et synthèse extractive.

Le texte est celui du PDF officiel (pdftotext), page par page, sans réécriture. La « synthèse » est une sélection
de phrases du rapport lui-même (méthode extractive, sans modèle d'IA ni service payant) : phrases qui donnent un
chiffre clé du secteur (primes, sinistres, résultat, placements, croissance), avec leur page."""

from __future__ import annotations

import re
import unicodedata
from typing import Any

VERSION = 1   # à augmenter quand l'extraction ou la synthèse change : les rapports sont relus

# Termes qui signalent un chiffre clé du secteur, avec leur poids
_KEYS: dict[str, int] = {
    "chiffre d'affaires": 5, "primes emises": 5, "volume des primes": 4, "primes": 2, "sinistres": 3,
    "charge de sinistres": 4, "resultat": 3, "resultat technique": 3, "benefic": 3,
    "placements": 3, "provisions techniques": 3,
    "taux de penetration": 4, "densite": 3, "marge de solvabilite": 4, "croissance": 3, "evolution": 2,
    "part de marche": 3, "assurance vie": 2, "non vie": 2, "automobile": 2, "reassurance": 1,
}
_AMOUNT = re.compile(r"\d[\d\s.,]*\s*(?:%|md\b|mdt\b|mdinars|millions? de dinars|milliards?|mille dinars|mtnd)", re.I)
# Contexte international (marché mondial, autres pays) : hors du sujet de la synthèse, le secteur tunisien
_ABROAD = re.compile(r"\busd\b|dollars?|mondia|marches? (emergents?|avances?)|economies? avancees|asie|europe|"
                     r"amerique|chine|chinois|swiss ?re|sigma|afrique|maghreb|maroc|algerie", re.I)
_LOCAL = re.compile(r"dinars?|\bm?dt\b|\bmd\b|secteur|tunisi|marche tunisien", re.I)
_EN = {"the", "and", "of", "insurance", "premiums", "which", "with", "were", "was", "increase", "compared"}


def fold(s: str) -> str:
    s = unicodedata.normalize("NFKD", s.lower().replace("’", "'"))
    return "".join(c for c in s if not unicodedata.combining(c))


def clean_pages(text: str) -> list[str]:
    """Pages du texte pdftotext (séparées par un saut de page), espaces réduits, lignes vides retirées."""
    pages = []
    for raw in text.split("\f"):
        lines = [re.sub(r"[ \t]{2,}", "  ", ln).strip() for ln in raw.splitlines()]
        pages.append("\n".join(ln for ln in lines if ln))
    while pages and not pages[-1]:
        pages.pop()
    return pages


def readable(pages: list[str]) -> bool:
    """Un PDF scanné ou sans texte n'a presque aucune lettre : rien n'est publié pour la recherche."""
    letters = sum(sum(ch.isalpha() for ch in p) for p in pages)
    return bool(pages) and letters >= 200 * max(1, len(pages) // 4)


def _sentences(page: str) -> list[str]:
    # Les paragraphes sont coupés en lignes par la mise en page : on les recolle avant de découper en phrases.
    flat = re.sub(r"-\n(?=[a-zà-ÿ])", "", page)
    flat = re.sub(r"\s*\n\s*", " ", flat)
    flat = re.sub(r"\s{2,}", " ", flat)
    return [s.strip() for s in re.split(r"(?<=[.;!?])\s+(?=[A-ZÀ-Ý«])", flat) if s.strip()]


def is_english(sentence: str) -> bool:
    words = re.findall(r"[a-z]+", sentence.lower())
    return len(words) >= 6 and sum(w in _EN for w in words) / len(words) > 0.12


def synthese(pages: list[str], max_items: int = 8) -> list[dict[str, Any]]:
    """Phrases du rapport qui donnent les chiffres clés, dans l'ordre du document, avec leur page (1 = première).
    Une phrase doit être française, de longueur raisonnable, citer un montant ou un taux et un terme du secteur."""
    scored: list[tuple[float, int, int, str]] = []
    seen: set[str] = set()
    for p, page in enumerate(pages):
        for i, s in enumerate(_sentences(page)):
            if not 60 <= len(s) <= 360 or is_english(s) or not _AMOUNT.search(s):
                continue
            if sum(ch.isdigit() for ch in s) > len(s) * 0.35:     # ligne de tableau, pas une phrase
                continue
            f = fold(s)
            if _ABROAD.search(f):
                continue
            score = sum(w for k, w in _KEYS.items() if k in f) + (4 if _LOCAL.search(f) else 0)
            if score < 8:
                continue
            key = re.sub(r"\W+", "", f)[:80]
            if key in seen:
                continue
            seen.add(key)
            # les premières pages (synthèse, faits marquants) comptent plus que les annexes
            scored.append((score * (1.6 if p < max(8, len(pages) // 5) else 1.0), p, i, s))
    best = sorted(scored, key=lambda x: (-x[0], x[1], x[2]))[:max_items]
    return [{"page": p + 1, "texte": s} for _, p, _, s in sorted(best, key=lambda x: (x[1], x[2]))]


def slug(source_id: str, annee: int) -> str:
    return f"{'cga' if source_id.startswith('cga') else 'ftusa'}-{annee}"

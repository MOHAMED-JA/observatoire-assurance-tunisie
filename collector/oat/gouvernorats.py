"""Référentiel des 24 gouvernorats (métadonnées, jamais des valeurs).

Codes ISO 3166-2:TN, identiques à ceux du fond de carte (geoBoundaries, OpenStreetMap). Les variantes
d'écriture rencontrées dans les rapports annuels du CGA (« B.AROUS », « MEDNINE », « KEBELLI », « SELIANA »)
sont des alias de lecture : chacune a été relevée dans un rapport (docs/SOURCES.md, S19)."""

from __future__ import annotations

import re
import unicodedata

# code ISO: (nom FR, nom AR, variantes d'écriture)
GOUVERNORATS: dict[str, tuple[str, str, tuple[str, ...]]] = {
    "TN-11": ("Tunis", "تونس", ()),
    "TN-12": ("Ariana", "أريانة", ()),
    "TN-13": ("Ben Arous", "بن عروس", ("B AROUS", "B.AROUS")),
    "TN-14": ("Manouba", "منوبة", ()),
    "TN-21": ("Nabeul", "نابل", ()),
    "TN-22": ("Zaghouan", "زغوان", ()),
    "TN-23": ("Bizerte", "بنزرت", ()),
    "TN-31": ("Béja", "باجة", ()),
    "TN-32": ("Jendouba", "جندوبة", ()),
    "TN-33": ("Le Kef", "الكاف", ("KEF", "EL KEF")),
    "TN-34": ("Siliana", "سليانة", ("SELIANA",)),
    "TN-41": ("Kairouan", "القيروان", ()),
    "TN-42": ("Kasserine", "القصرين", ()),
    "TN-43": ("Sidi Bouzid", "سيدي بوزيد", ()),
    "TN-51": ("Sousse", "سوسة", ()),
    "TN-52": ("Monastir", "المنستير", ()),
    "TN-53": ("Mahdia", "المهدية", ()),
    "TN-61": ("Sfax", "صفاقس", ()),
    "TN-71": ("Gafsa", "قفصة", ()),
    "TN-72": ("Tozeur", "توزر", ()),
    "TN-73": ("Kébili", "قبلي", ("KEBELLI", "KEBILLI")),
    "TN-81": ("Gabès", "قابس", ()),
    "TN-82": ("Médenine", "مدنين", ("MEDNINE", "MEDENIN")),
    "TN-83": ("Tataouine", "تطاوين", ()),
}

# Sous-total publié par le CGA pour Tunis, Ariana, Ben Arous et Manouba.
GRAND_TUNIS = ("TN-11", "TN-12", "TN-13", "TN-14")


def squash(s: str) -> str:
    s = unicodedata.normalize("NFKD", s.upper())
    return re.sub(r"[^A-Z]", "", "".join(c for c in s if not unicodedata.combining(c)))


_INDEX: dict[str, str] = {}
for _code, (_fr, _ar, _alias) in GOUVERNORATS.items():
    for _name in (_fr, *_alias):
        _INDEX[squash(_name)] = _code


def gouvernorat_code(label: str) -> str | None:
    """« B.AROUS » → « TN-13 » ; None si le libellé n'est pas un gouvernorat connu."""
    return _INDEX.get(squash(label))

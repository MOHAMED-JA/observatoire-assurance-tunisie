"""Lecture des nombres au format tunisien / français (« 1 336,5 », « 7,00000 », « -0,51 », « 31,5% »)."""

from __future__ import annotations

import re
from decimal import Decimal, InvalidOperation

_SPACES = re.compile(r"[\s  ]")
_EMPTY = {"", "-", "—", "–", "n.d.", "nd", "n.d", "..."}


def parse_fr_number(raw: str | None) -> Decimal | None:
    """Convertit un nombre écrit à la française. Renvoie None si la cellule est vide ou « - ».

    Lève ValueError si le texte n'est pas un nombre : un texte inattendu doit faire échouer
    le contrat de la source plutôt que produire une valeur fausse.
    """
    if raw is None:
        return None
    s = _SPACES.sub("", raw).strip().rstrip("%")
    if s.lower() in _EMPTY:
        return None
    if "," in s and "." in s:
        # « 1.336,5 » : le point sert de séparateur de milliers
        s = s.replace(".", "")
    s = s.replace(",", ".")
    try:
        return Decimal(s)
    except InvalidOperation as exc:
        raise ValueError(f"Nombre illisible : {raw!r}") from exc

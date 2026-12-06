"""Parseurs et collecteurs par source."""

from __future__ import annotations

import warnings

from bs4 import XMLParsedAsHTMLWarning

# Le site de la CGA sert du XHTML : le parseur HTML le lit correctement.
warnings.filterwarnings("ignore", category=XMLParsedAsHTMLWarning)


class StructureChanged(RuntimeError):
    """La structure d'une source ne correspond plus au contrat attendu : rien n'est publié, une alerte part."""

    def __init__(self, source_id: str, detail: str) -> None:
        super().__init__(f"[{source_id}] structure modifiée : {detail}")
        self.source_id = source_id
        self.detail = detail

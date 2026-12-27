"""Textes modifiés depuis la copie de la source : repères retrouvés dans le texte à jour, liste de référence complète.
Les textes fabriqués portent la mention DEMO-TEST."""

from __future__ import annotations

import json
import logging
from pathlib import Path

import pytest

from oat import textes_modifies as tm

NATURES = {"remplace", "modifie", "complete", "ajoute", "abroge"}


def _publier(dossier: Path, slug: str, *blocs: str) -> None:
    (dossier / f"{slug}.fr.json").write_text(json.dumps({"blocs": [{"t": "p", "x": b} for b in blocs]}), "utf-8")


def _reference(dossier: Path, **textes: list[dict[str, object]]) -> Path:
    f = dossier / "textes_modifies.json"
    f.write_text(json.dumps({"textes": {k.replace("_", "-"): {"statut": "modifie", "changements": v}
                                        for k, v in textes.items()}}), "utf-8")
    return f


def _changement(passage: str, **autres: object) -> dict[str, object]:
    return {"article": "5", "nature": "remplace", "acte": {"type": "arrete", "date": "2009-01-05"}, "langues": ["fr"],
            "repere": {"fr": passage}, **autres}


def test_le_changement_mene_au_bloc_du_texte_a_jour(tmp_path: Path, caplog: pytest.LogCaptureFixture) -> None:
    _publier(tmp_path, "code-assurances", "DEMO-TEST article 4", "article 5 (remplacé)", "répété", "répété")
    _publier(tmp_path, "decision-1", "DEMO-TEST", "remplace la circulaire")
    ref = _reference(tmp_path, arrete_1=[_changement("5 (remplacé)"), _changement("répété"), _changement("absent"),
                                         _changement("la circulaire", dans="decision-1")], inconnu=[])
    docs = [{"slug": "code-assurances"}, {"slug": "arrete-1"}, {"slug": "arrete-2"}]
    with caplog.at_level(logging.WARNING):
        tm.annoter(docs, tmp_path, ref)
    lus = docs[1]["modifie_depuis"]["changements"]  # type: ignore[index]
    assert [c["blocs"] for c in lus] == [{"fr": 1}, {}, {}, {"fr": 1}]
    assert [c["dans"] for c in lus] == ["code-assurances"] * 3 + ["decision-1"]
    assert "repere" not in lus[0] and "modifie_depuis" not in docs[2]
    assert len(caplog.records) == 3  # deux repères sans suite, un texte absent


def test_sans_le_code_rien_n_est_annonce(tmp_path: Path) -> None:
    docs = [{"slug": "arrete-2001-02-27-art1"}]
    tm.annoter(docs, tmp_path)
    assert docs == [{"slug": "arrete-2001-02-27-art1"}]


def test_liste_de_reference() -> None:
    textes = json.loads(tm.FICHIER.read_text(encoding="utf-8"))["textes"]
    assert len(textes) >= 11
    for slug, t in textes.items():
        assert t["statut"] in {"modifie", "abroge"} and t["changements"], slug
        for c in t["changements"]:
            assert c["nature"] in NATURES and set(c["langues"]) <= {"fr", "ar"} and c["langues"], slug
            assert c["acte"].get("numero") or c["acte"].get("date"), slug
            assert c["repere"] and all(len(p) >= 20 for p in c["repere"].values()), slug
            assert (t["statut"] == "abroge") == (c["nature"] == "abroge"), slug
            for champ in ("precision", "du"):
                assert set(c.get(champ, {})) in (set(), {"fr", "ar", "en"}), slug

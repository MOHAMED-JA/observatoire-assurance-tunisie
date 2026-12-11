"""Tests de la traduction automatique, sans modèle (traducteur simulé). Données DEMO-TEST."""
import json
from pathlib import Path

import traduire as t


class Faux:
    """Traducteur simulé : rend la phrase masquée en majuscules (les repères [i] sont conservés)."""
    def __init__(self, abime: bool = False):
        self.abime = abime
        self.appels = 0

    def __call__(self, phrases, beam=2, n=1):
        self.appels += 1
        out = []
        for p in phrases:
            h = p.upper()
            if self.abime:  # comme le modèle réel : chiffres inversés au lieu des repères
                h = h.replace("[0]", "٢٩٩١")
            out.append([h] * n)
        return out


def test_masquer_restituer_garde_les_nombres():
    m, nums = t.masquer("Loi n° 92-24 du 9 mars 1992, taux 2,5 %")
    assert nums == ["92", "24", "9", "1992", "2,5"]
    assert "92" not in m and "[3]" in m
    assert t.restituer("القانون [0]-[1] المؤرخ [2 مارس] [3] [4]", nums) == "القانون 92-24 المؤرخ 9 مارس 1992 2,5"
    assert t.restituer("القانون [0]-[1] [3] [4]", nums) is None          # repère perdu
    assert t.restituer("القانون [0]-[1] [2] [3] [4] 7", nums) is None    # chiffre inventé
    assert t.restituer("l ' assurance d &apos; Etat", []) == "l'assurance d'Etat"


def test_segments_et_coupe():
    assert t.segments("Première phrase. Deuxième ? Troisième") == ["Première phrase.", "Deuxième ?", "Troisième"]
    long = "mot " * 200
    assert all(len(s) <= t.MAX_CHARS for s in t.segments(long))
    a, b = t.couper("une partie assez longue du texte, puis une seconde partie assez longue elle aussi")
    assert a.endswith(",") and b.startswith("puis")
    assert not t.a_traduire("12 - 2019 / 3")


def test_segment_abime_garde_la_langue_source():
    st = t.Stats()
    out = t.traduire_texte("Loi 1992 DEMO-TEST.\nArticle premier", Faux(abime=True), st)
    assert out.split("\n")[0] == "⟦Loi 1992 DEMO-TEST.⟧"
    assert out.split("\n")[1] == "ARTICLE PREMIER"
    assert (st.segments, st.gardes) == (2, 1)


def test_main_ecrit_traductions_et_index(tmp_path: Path, monkeypatch):
    site, data = tmp_path / "site", tmp_path / "data"
    (site / "textes").mkdir(parents=True)
    data.mkdir()
    (site / "textes" / "demo.fr.json").write_text(json.dumps({"blocs": [{"t": "a", "num": "1", "x": "Texte DEMO-TEST du 9 mars 1992."}]}))
    (site / "textes" / "deux.fr.json").write_text(json.dumps({"blocs": []}))
    (data / "reglementation.json").write_text(json.dumps({"documents": [
        {"slug": "demo", "versions": {"fr": {"fichier": "textes/demo.fr.json"}}},
        {"slug": "deux", "versions": {"fr": {"fichier": "textes/deux.fr.json"}, "ar": {"fichier": "textes/deux.ar.json"}}},
    ]}))
    faux = Faux()
    monkeypatch.setattr(t, "Traducteur", lambda models, paire: faux)
    assert t.main(["--site", str(site), "--data", str(data), "--models", "x"]) == 0
    doc = json.loads((site / "traductions" / "demo.fr-ar.json").read_text())
    assert doc["traduction_automatique"] is True and doc["langue"] == "ar"
    assert doc["blocs"] == [{"t": "a", "num": "1", "x": "TEXTE DEMO-TEST DU 9 MARS 1992."}]
    index = json.loads((site / "traductions" / "index.json").read_text())
    assert list(index) == ["textes/demo.fr.json"]          # texte bilingue : pas de traduction
    appels = faux.appels
    t.main(["--site", str(site), "--data", str(data), "--models", "x"])
    assert faux.appels == appels                           # source inchangée : rien à refaire

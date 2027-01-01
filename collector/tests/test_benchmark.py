"""Benchmark : formules des indicateurs et estimation de la marge de solvabilité (valeurs DEMO-TEST)."""
from decimal import Decimal as D

from oat import export_benchmark as bm


def _ind(code: str) -> bm.Indicateur:
    return next(i for i in bm.INDICATEURS if i.code == code)


def test_sp_net_deduit_les_charges_cedees() -> None:
    # DEMO-TEST : charges 70, primes acquises 100, primes cédées 20, charges cédées 10
    v = {"auto.charges": D(70), "auto.pa": D(100), "auto.ced": D(20), "auto.chc": D(10)}
    assert bm.evaluer(_ind("sp_brut.auto"), v) == D("0.7")
    assert bm.evaluer(_ind("sp_net.auto"), v) == D(60) / D(80)


def test_roe_sur_capitaux_propres_moyens_avant_affectation() -> None:
    v = {"RN": D(20), "CP": D(100), "CP_1": D(80), "RN_1": D(20)}
    assert bm.evaluer(_ind("roe"), v) == D(20) / D(110)          # (120 + 100) / 2


def test_indicateur_non_disponible() -> None:
    assert bm.evaluer(_ind("roe"), {"RN": D(1), "CP": D(10)}) is None          # N-1 manquant
    assert bm.evaluer(_ind("ror"), {"RN": D(1), "PA": D(0)}) is None            # dénominateur nul


def test_solvabilite_non_vie_methode_des_primes() -> None:
    cur = {"CP": D(100), "AI": D(10), "nv.pe": D(200), "nv.ced": D(150)}
    v, info = bm._solvabilite("non_vie", cur, {2025: cur}, 2025, False)  # type: ignore[misc]
    # rétention 25 % < 50 % : plancher 50 % → 20 % × 200 × 0,5 = 20
    assert v == {"SOL.C": D(90), "SOL.E": D(20)}
    assert info["nv_sinistres"] is None


def test_solvabilite_non_vie_methode_des_sinistres_sur_trois_ans() -> None:
    years = {y: {"nv.charges": D(400), "nv.chc": D(40)} for y in (2023, 2024)}
    cur = {"CP": D(500), "AI": D(0), "nv.pe": D(500), "nv.ced": D(50), "nv.charges": D(400), "nv.chc": D(40)}
    years[2025] = cur
    v, info = bm._solvabilite("non_vie", cur, years, 2025, False)  # type: ignore[misc]
    # primes : 0,2 × 500 × 0,9 = 90 ; sinistres : 0,25 × 400 × 0,9 = 90 → 90
    assert v["SOL.E"] == D(90)
    assert info["nv_primes"] == "90" and info["nv_sinistres"] == "90"


def test_solvabilite_vie_plancher_85_pourcent_et_mixte() -> None:
    cur = {"CP": D(100), "AI": D(0), "PM": D(1000), "PMC": D(500), "nv.pe": D(100), "nv.ced": D(0)}
    v, _info = bm._solvabilite("mixte", cur, {2025: cur}, 2025, False)  # type: ignore[misc]
    # vie : 4 % × 1000 × 85 % = 34 ; non-vie : 20 % × 100 = 20
    assert v["SOL.E"] == D(54)
    assert bm._solvabilite("vie", {"CP": D(1), "AI": D(0)}, {}, 2025, False) is None   # PM manquante


def test_postes_exerces_dans_un_groupe() -> None:
    assert bm._exerce("vie", "auto.pe") is False
    assert bm._exerce("non_vie", "PAV") is False
    assert bm._exerce("mixte", "PAV") is True
    assert bm._exerce("vie", "RN") is True


def test_export_vide(store) -> None:  # type: ignore[no-untyped-def]
    out = bm.build_benchmark(store)
    assert out["entites"][-1]["type"] == "groupe"
    assert {i["code"] for i in out["indicateurs"]} >= {"sp_net.nv", "roe", "solvabilite", "part.total"}


def test_couleur_ajustee_lisible_sur_les_deux_fonds(tmp_path) -> None:  # type: ignore[no-untyped-def]
    from PIL import Image

    from oat import couleurs as co
    # DEMO-TEST : logo bleu marine sur fond blanc
    Image.new("RGB", (60, 30), (20, 40, 110)).save(tmp_path / "1.png")
    out = co.couleurs(tmp_path, [{"id": 1, "cle": "X", "logo": "logos/1.png"}])["1"]
    assert out["logo"] == "#14286E" and out["methode"] == "logo"
    assert co.contraste(co.hex_rgb(out["sombre"]), co.FOND_SOMBRE) >= 4.5
    assert co.contraste(co.hex_rgb(out["clair"]), co.FOND_CLAIR) >= 4.5
    # logo sans couleur franche : gris neutre signalé
    Image.new("RGB", (60, 30), (90, 90, 90)).save(tmp_path / "2.png")
    assert co.couleurs(tmp_path, [{"id": 2, "cle": "Y", "logo": "2.png"}])["2"]["methode"] == "neutre"


def test_couleur_secondaire_du_logo(tmp_path) -> None:  # type: ignore[no-untyped-def]
    from PIL import Image

    from oat import couleurs as co
    # DEMO-TEST : logo bleu (75 %) et rouge (25 %), comme BH Assurance
    im = Image.new("RGB", (80, 40), (255, 255, 255))
    im.paste((15, 40, 120), (0, 0, 60, 40))
    im.paste((220, 30, 30), (60, 0, 80, 40))
    im.save(tmp_path / "1.png")
    out = co.couleurs(tmp_path, [{"id": 1, "cle": "X", "logo": "1.png"}])["1"]
    assert out["logo"] == "#0F2878"
    assert out["secondaire"]["logo"] == "#DC1E1E"
    assert co.contraste(co.hex_rgb(out["secondaire"]["sombre"]), co.FOND_SOMBRE) >= 4.5
    assert co.contraste(co.hex_rgb(out["secondaire"]["clair"]), co.FOND_CLAIR) >= 4.5
    # une seule teinte, ou une teinte voisine : pas de couleur secondaire
    im = Image.new("RGB", (80, 40), (15, 40, 120))
    im.paste((30, 80, 160), (60, 0, 80, 40))
    im.save(tmp_path / "2.png")
    assert "secondaire" not in co.couleurs(tmp_path, [{"id": 2, "cle": "Y", "logo": "2.png"}])["2"]
    # trop peu de pixels de l'autre teinte (moins de 6 %) : ignorée
    im = Image.new("RGB", (100, 40), (15, 40, 120))
    im.paste((220, 30, 30), (98, 0, 100, 40))
    im.save(tmp_path / "3.png")
    assert "secondaire" not in co.couleurs(tmp_path, [{"id": 3, "cle": "Z", "logo": "3.png"}])["3"]


def test_cmf_noms_des_assureurs_reconnus() -> None:
    """DEMO-TEST : intitulés réels du filtre « société » du CMF qui n'étaient pas rattachés (CARTE, CARTE VIE,
    AL AMANAH TAKAFUL, GAT Assurances rangé sous sa raison sociale « GROUPE DES ASSURANCES DE TUNISIE »)."""
    from oat.sources import cmf_etats
    companies = {"CARTE": 15, "CARTE VIE": 18, "AL BARAKA": 23, "GAT": 10, "GAT VIE": 19}
    m = lambda n: cmf_etats.match_option(n, companies, {})  # noqa: E731
    assert m("COMPAGNIE D'ASSURANCES ET DE REASSURANCES TUNISO-EUROPEENNE - CARTE -") == 15
    assert m("COMPAGNIE D'ASSURANCES ET DE REASSURANCES TUNISO-EUROPEENNE VIE - CARTE VIE -") == 18
    assert m("AL AMANAH TAKAFUL") == 23
    assert m("GROUPE DES ASSURANCES DE TUNISIE - GAT -") == 10
    html = ('<select name="field_societesape_value"><option value="All">-</option>'
            '<option value="GROUPE DES ASSURANCES DE TUNISIE - GAT -">x</option>'
            '<option value="GROUPE DE GROUPE DES ASSURANCES DE TUNISIE - GAT -">x</option>'
            '<option value="FCP GAT VIE MODERE">x</option></select>')
    assert cmf_etats.insurer_options(html) == ["GROUPE DES ASSURANCES DE TUNISIE - GAT -"]
    doc = cmf_etats.StatementDoc(societe="x", annee=2025, periode="Etats financiers consolidés au 31/12", url="u",
                                 date_depot=None)
    assert not doc.annuel


def test_capitaux_propres_avant_affectation() -> None:
    v = {"CP": D(100), "RN": D(15)}           # DEMO-TEST
    bm._cp_avant_affectation(v)
    assert v["CPA"] == D(115)
    w = {"CP": D(100)}
    bm._cp_avant_affectation(w)
    assert "CPA" not in w                      # résultat manquant : non disponible


def test_personnel_et_actifs_bruts() -> None:
    v = {"PERS": D(20_000_000), "EFF": D(250), "CPN": D(50_000_000),
         "AIB": D(30), "ACEB": D(70), "CP": D(900), "RN": D(100)}          # DEMO-TEST
    bm._cp_avant_affectation(v)
    assert bm.evaluer(_ind("masse_salariale"), v) == D(20_000_000)
    assert bm.evaluer(_ind("cout_moyen_salarie"), v) == D(80_000)
    assert bm.evaluer(_ind("part_personnel"), v) == D("0.4")
    assert bm.evaluer(_ind("immo_brut_fp"), v) == D("0.1")
    assert bm.evaluer(_ind("cout_moyen_salarie"), {"PERS": D(1)}) is None  # effectif non publié


def test_sp_net_vie_et_global() -> None:
    v = {"PAVN": D(200), "CSVN": D(170), "PANN": D(800), "CSNN": D(560)}          # DEMO-TEST
    assert bm.evaluer(_ind("sp_net.vie"), v) == D("0.85")
    assert bm.evaluer(_ind("sp_net.global"), v) == D("0.73")
    # spécialiste vie : pas d'activité non-vie, ses montants nets non-vie valent zéro, pas « non disponible »
    assert not bm._exerce("vie", "PANN") and bm._exerce("mixte", "PANN") and bm._exerce("vie", "PAVN")
    assert bm.evaluer(_ind("sp_net.global"), {"PAVN": D(200), "CSVN": D(170)}) is None


def test_solvabilite_provisions_vie_imprimees_a_zero() -> None:
    cur = {"CP": D(100), "AI": D(0), "nv.pe": D(100), "nv.ced": D(0)}
    assert bm._solvabilite("mixte", cur, {2025: cur}, 2025, False) is None
    v, info = bm._solvabilite("mixte", cur, {2025: cur}, 2025, False, sans_pm=True)  # type: ignore[misc]
    assert v["SOL.E"] == D(20) and info["vie"] == "0"


def test_indicateurs_de_reassurance_de_poids_et_de_croissance() -> None:
    # DEMO-TEST
    v = {"auto.ced": D(40), "auto.chc": D(25), "auto.com": D(6), "auto.sr": D(-9), "auto.pa": D(100),
         "F.auto": D(120), "F.auto_1": D(100), "F.total": D(300)}
    assert bm.evaluer(_ind("sp_reass.auto"), v) == D(25) / D(40)
    assert bm.evaluer(_ind("com_reass.auto"), v) == D(6) / D(40)
    assert bm.evaluer(_ind("poids.auto"), v) == D(120) / D(300)
    assert bm.evaluer(_ind("croissance.auto"), v) == D("0.2")


def test_raison_d_une_valeur_absente() -> None:
    def raison(code: str, kind: str, v: dict[str, D], takaful: bool = False) -> str | None:
        return bm.sans_objet(_ind(code), kind, v, takaful)

    base = {"TA": D(1), "PA": D(1), "F.total": D(10)}
    assert raison("sp_brut.vie", "non_vie", base) == "activite"
    assert raison("sp_brut.auto", "vie", base) == "activite"
    assert raison("sp_brut.sante", "mixte", base) == "activite"                                # aucune prime santé
    assert raison("sp_brut.sante", "mixte", {**base, "F.sante": D(3), "nv.pa": D(9)}) == "regroupe"
    assert raison("sp_brut.sante", "mixte", {**base, "F.sante": D(3)}) is None                 # annexe non lue
    assert raison("part_personnel", "mixte", {**base, "PERS": D(1)}) == "note"
    assert raison("acquisition", "mixte", base, takaful=True) == "plan"
    assert raison("acquisition", "mixte", base) is None
    assert raison("roe", "mixte", {"F.total": D(10)}) == "comptes"
    assert raison("roe", "mixte", {**base, "RN": D(1), "CP": D(-9), "CP_1": D(-9), "RN_1": D(0)}) == "calcul"

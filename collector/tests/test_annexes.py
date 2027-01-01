"""Lecteur de l'annexe 13 (résultat technique non-vie par catégorie) — tableaux DEMO-TEST fabriqués ici."""
from decimal import Decimal

from oat import annexes, annexes_relevees

# DEMO-TEST : comptes fictifs, cohérents (ss = pa - charges ; rt = ss - cag + sf + sr)
DEMO = {
    "AUTO": dict(pe=50_000_000, vpna=-1_000_000, ppay=-30_000_000, cprov=-5_000_000, facq=-4_000_000,
                 fadm=-6_000_000, pnp=5_000_000, ced=-600_000, com=100_000, sr=-200_000),
    "INCENDIE": dict(pe=10_000_000, vpna=-500_000, ppay=-2_000_000, cprov=-500_000, facq=-1_000_000,
                     fadm=-1_500_000, pnp=800_000, ced=-6_000_000, com=1_200_000, sr=-2_000_000),
    "MALADIE": dict(pe=20_000_000, vpna=0, ppay=-18_000_000, cprov=-1_000_000, facq=-1_000_000,
                    fadm=-2_000_000, pnp=1_000_000, ced=0, com=0, sr=0),
}


def _comptes(c: dict[str, int]) -> dict[str, int]:
    out = dict(c)
    out["pa"] = c["pe"] + c["vpna"]
    out["cprest"] = c["ppay"] + c["cprov"]
    out["ss"] = out["pa"] + out["cprest"]
    out["cag"] = c["facq"] + c["fadm"]
    out["sf"] = c["pnp"]
    out["rt"] = out["ss"] + out["cag"] + out["sf"] + c["sr"]
    return out


LIGNES = [
    ("pe", "Primes émises"), ("vpna", "Variation des primes non acquises"), ("pa", "Primes acquises"),
    ("ppay", "Prestations et frais payés"), ("cprov", "Charges des provisions pour prestations diverses"),
    ("cprest", "Charges de prestations"), ("ss", "Solde de souscription"), ("facq", "Frais d'acquisition"),
    ("fadm", "Autres charges de gestion nettes"), ("cag", "Charges d'acquisition et de gestion nettes"),
    ("pnp", "Produits nets de placements"), ("sf", "Solde financier"),
    ("ced", "Part des réassureurs dans les primes acquises"),
    ("com", "Commissions reçues des réassureurs"), ("sr", "Solde de réassurance"),
    ("rt", "Résultat technique"),
]


def _fmt(v: int) -> str:
    s = f"{abs(v):,}".replace(",", " ")
    return ("-" if v < 0 else "") + s


def _table(cols: dict[str, dict[str, int]], width: int = 16, total: bool = True) -> str:
    comptes = {k: _comptes(v) for k, v in cols.items()}
    if total:
        comptes["TOTAL"] = {e: sum(c[e] for c in comptes.values()) for e in next(iter(comptes.values()))}
    noms = list(comptes)
    lab = 52
    lines = ["ANNEXE N° 13 : RESULTAT TECHNIQUE NON-VIE PAR CATEGORIE D'ASSURANCE",
             "(Exprimé en dinars)", "",
             " " * lab + "".join(n.rjust(width) for n in noms)]
    for key, libelle in LIGNES:
        lines.append(libelle.ljust(lab) + "".join(_fmt(comptes[n][key]).rjust(width) for n in noms))
    lines += ["", "ANNEXE N° 14 : TABLEAU DE RACCORDEMENT"]
    return "\n".join(lines)


def test_branche_regroupe_les_categories() -> None:
    assert annexes.branche("Automobile") == "auto"
    assert annexes.branche("INCENDIE") == "incendie"
    assert annexes.branche("Maritime corps") == "transport"
    assert annexes.branche("Groupe maladie") == "sante"
    assert annexes.branche("Accident du travail") == "rds"
    assert annexes.branche("Total") is None


def test_lecture_complete_et_controlee() -> None:
    ex = annexes.extract(_table(DEMO), 2025)
    assert ex.notes == []
    assert set(ex.branches) == {"auto", "incendie", "sante", "total"}
    auto = _comptes(DEMO["AUTO"])
    b = ex.branches["auto"]
    assert b["pe"] == Decimal(auto["pe"])
    assert b["rt"] == Decimal(auto["rt"])
    assert b["charges"] == Decimal(35_000_000)       # publié en positif
    assert b["cag"] == Decimal(10_000_000)
    assert b["facq"] == Decimal(4_000_000)
    total_rt = sum(_comptes(c)["rt"] for c in DEMO.values())
    assert ex.branches["total"]["rt"] == Decimal(total_rt)


def test_resultat_technique_different_du_compte_de_resultat_rejete() -> None:
    ex = annexes.extract(_table(DEMO), 2025, rtnv=Decimal(1))
    assert ex.branches == {}
    assert ex.notes


def test_total_absent_calcule_depuis_les_categories() -> None:
    ex = annexes.extract(_table(DEMO, total=False), 2025)
    total_pe = sum(c["pe"] for c in DEMO.values())
    assert ex.branches["total"]["pe"] == Decimal(total_pe)


def test_nombres_colles_separes_par_colonne() -> None:
    # colonnes étroites : deux montants séparés d'une seule espace (« 3 116 515 108 889 672 »)
    ex = annexes.extract(_table(DEMO, width=12), 2025)
    assert ex.branches["auto"]["rt"] == Decimal(_comptes(DEMO["AUTO"])["rt"])


def test_annexe_absente() -> None:
    ex = annexes.extract("BILAN\nActif 1 000\n", 2025)
    assert ex.branches == {}
    assert ex.notes


def _ligne(texte: str, debut: str) -> int:
    lignes = texte.split("\n")
    return next(i for i, ln in enumerate(lignes) if ln.startswith(debut))


def test_libelle_imprime_autour_des_montants() -> None:
    # « Charges d'acquisition et de » / montants sans libellé / « gestion nettes » (BH 2022)
    lignes = _table(DEMO).split("\n")
    i = _ligne("\n".join(lignes), "Charges d'acquisition")
    montants = lignes[i][52:]
    lignes[i:i + 1] = ["Charges d'acquisition et de", " " * 52 + montants, "gestion nettes"]
    ex = annexes.extract("\n".join(lignes), 2025)
    assert ex.branches["auto"]["cag"] == Decimal(10_000_000)


def test_montant_coupe_sur_deux_lignes() -> None:
    # case trop étroite : « 80 000 » au-dessus de la ligne, « 000 » au-dessous (BH 2024)
    lignes = _table(DEMO).split("\n")
    i = _ligne("\n".join(lignes), "Primes émises")
    total = _fmt(sum(c["pe"] for c in DEMO.values()))           # « 80 000 000 »
    fin = len(lignes[i])
    lignes[i] = lignes[i][: fin - len(total)].rstrip().ljust(fin)
    haut, bas = total[:-4], total[-3:]
    lignes[i:i + 1] = [haut.rjust(fin - 2), lignes[i], bas.rjust(fin)]
    ex = annexes.extract("\n".join(lignes), 2025)
    assert ex.branches["total"]["pe"] == Decimal(80_000_000)


def test_en_tetes_numerotes_et_intitule_de_rubrique() -> None:
    # « 1-AUTO … TOTAL » sur deux lignes en quinconce, puis l'intitulé « Primes acquises » sans montant (CARTE)
    lignes = _table(DEMO).split("\n")
    i = _ligne("\n".join(lignes), " " * 52)
    lignes[i:i + 1] = ["LIBELLES" + " " * 50 + "1-AUTO" + " " * 26 + "3-MALADIE",
                       " " * 74 + "2-INCENDIE" + " " * 26 + "TOTAL", "Primes acquises"]
    ex = annexes.extract("\n".join(lignes), 2025)
    assert ex.columns == ["AUTO", "INCENDIE", "MALADIE", "TOTAL"]
    assert ex.branches["auto"]["pe"] == Decimal(50_000_000)          # pas pris pour les primes acquises
    assert ex.branches["sante"]["rt"] == Decimal(_comptes(DEMO["MALADIE"])["rt"])


def test_ligne_primes_acquises_portant_les_primes_emises() -> None:
    # ASTREE 2024 : la ligne intitulée « Primes acquises » porte les primes émises ; les égalités le révèlent
    lignes = _table(DEMO).split("\n")
    del lignes[_ligne("\n".join(lignes), "Primes acquises")]
    i = _ligne("\n".join(lignes), "Primes émises")
    lignes[i] = "Primes acquises".ljust(52) + lignes[i][52:]
    ex = annexes.extract("\n".join(lignes), 2025)
    auto = _comptes(DEMO["AUTO"])
    assert ex.branches["auto"]["pa"] == Decimal(auto["pa"])
    assert ex.branches["auto"]["pe"] == Decimal(auto["pe"])


def test_colonne_total_intitulee_montant() -> None:
    assert annexes.branche("Montant") is None
    assert annexes.branche("ASSURANCE DE GR") == "sante"


def test_titre_non_vie_au_trait_d_union_typographique() -> None:
    # « Non‐Vie » écrit avec U+2010 (STAR 2022) : l'annexe n'est pas prise pour une annexe vie
    texte = _table(DEMO).replace("NON-VIE", "Non\u2010Vie")
    assert annexes.extract(texte, 2025).branches["auto"]["rt"] == Decimal(_comptes(DEMO["AUTO"])["rt"])


def test_lecture_ocr_prudente() -> None:
    # DEMO-TEST : case illisible « # » (OCR) dans la colonne INCENDIE sur la ligne des frais d'acquisition
    lignes = _table(DEMO).split("\n")
    i = _ligne("\n".join(lignes), "Frais d'acquisition")
    lignes[i] = lignes[i].replace(_fmt(DEMO["INCENDIE"]["facq"]).rjust(16), "#".rjust(16))
    texte = "\n".join(lignes)
    # lecture ordinaire : la case vide vaut zéro (borne seulement) ; par OCR elle reste non disponible
    assert annexes.extract(texte, 2025).branches["incendie"]["facq"] == Decimal(0)
    ex = annexes.extract(texte, 2025, ocr=True)
    inc = ex.branches["incendie"]
    assert "facq" not in inc and "fadm" not in inc and inc["cag"] == Decimal(2_500_000)
    # éléments recoupés gardés ; cessions et commissions jamais publiées par OCR
    auto = ex.branches["auto"]
    assert (auto["facq"], auto["fadm"]) == (Decimal(4_000_000), Decimal(6_000_000))
    assert "com" not in auto and "ced" not in auto
    assert any("OCR" in n for n in ex.notes)


def test_branche_unique_imprimee_deux_fois() -> None:
    """Société d'une seule branche : la seconde colonne, au même intitulé, est le total et ne s'additionne pas."""
    auto = DEMO["AUTO"]
    texte = _table({"CREDIT A": auto, "CREDIT B": auto}, total=False).replace("CREDIT A", " Caution").replace(
        "CREDIT B", " Caution")
    ex = annexes.extract(texte, 2025)
    assert ex.columns == ["Caution", "Total"]
    assert ex.branches["rds"]["pe"] == ex.branches["total"]["pe"] == Decimal(50_000_000)


def test_annexe_relevee_star_2025() -> None:
    from decimal import Decimal as D

    from oat import annexes_relevees as ar

    sha = "8a28435e3b5b8a8c7ff0840c888dca2d69bacec5c2abe18e68326ebc768ea549"
    r = ar.RELEVES[sha]
    assert ar.ecarts(r) == []                                  # chaque ligne et chaque colonne du tableau se recoupent
    lu = ar.lire(sha, D(13092890))
    assert lu is not None
    assert lu[1]["total"]["pa"] == D(398706394) and lu[1]["total"]["charges"] == D(295230335)
    assert lu[1]["transport"]["pa"] == D(10204652 + 5139377)   # transport et aviation
    # autre document, ou résultat technique différent de l'état de résultat : rien n'est rendu
    assert ar.lire("0" * 64, D(13092890)) is None and ar.lire(sha, D(13092990)) is None
    assert ar.lire(sha, None) is None


def test_actif_releve_bh_2023() -> None:
    from decimal import Decimal as D

    from oat import annexes_relevees as ar
    from oat import etats_financiers

    sha = "8ed718eabe5f5040d662008461d4df4de28d04cf643d1f8cb9569ce2b169cfc2"
    pages = ar.pages_actif(sha, "total du passif 502 483 569")
    v = etats_financiers.extract(pages[2]).values
    assert v["PLAC"] == D(309501874) and v["CRE"] == D(75947528) and v["TA"] == D(502483569)
    assert v["AIB"] == D(8184850) and v["ACEB"] == D(6412966)
    # total du passif absent ou différent dans le PDF : la page relevée n'est pas utilisée
    assert ar.pages_actif(sha, "502 483 570") == {} and ar.pages_actif("0" * 64, "502 483 569") == {}


def test_annexes_relevees_coherentes() -> None:
    from dataclasses import replace
    from decimal import Decimal as D

    from oat import annexes_relevees as ar

    for sha, r in ar.RELEVES.items():
        assert ar.ecarts(r) == [], r.page                      # lignes, colonnes, soldes et résultats se recoupent
        lu = ar.lire(sha, D(r.lignes["rt"][-1]))
        assert lu is not None
        comptes = lu[1]
        assert set(comptes) == {"auto", "incendie", "transport", "sante", "rds", "total"}
        # toutes les catégories sont rangées dans une branche : les cinq branches redonnent le total
        for poste in ("pa", "charges", "cag", "ced", "rt"):
            somme = sum(comptes[b][poste] for b in comptes if b != "total")
            assert abs(somme - comptes["total"][poste]) <= 20
    # un chiffre mal recopié est toujours vu
    star = ar.RELEVES["9401b0cc9ca2989cb39af95deae01fb6525852d0e3b9dd7a6fe6177c4db915da"]
    faux = replace(star, lignes={**star.lignes, "ced": (0, 0, -7906431, *star.lignes["ced"][3:])})
    assert ar.ecarts(faux) != []


def test_etats_scannes_releves_en_mode_strict() -> None:
    from decimal import Decimal as D

    from oat import annexes_relevees as ar
    from oat import etats_financiers as ef
    from oat import ocr

    attendus = {
        "9401b0cc9ca2989cb39af95deae01fb6525852d0e3b9dd7a6fe6177c4db915da":   # STAR 2023
            {"TA": 1512488187, "RN": 26967666, "CA": 388870732, "RTNV": -12722996, "RTV": 20152822, "IS": 10811500},
        "8c05b2741dabb160525eb4a6a55b635b61d3007161604824f0dcce838899e1e7":   # Lloyd Vie 2023
            {"TA": 123332836, "RN": 823025, "CA": 10368381, "RTV": 810269, "IS": 231397, "PLAC": 83298083},
    }
    for sha, valeurs in attendus.items():
        ext = ef.extract(ocr.merge_pages("\f" * 30, ar.pages_etats(sha)), strict=True)
        assert ext.problems == [] and ext.exercice == 2023
        assert {k: ext.values[k] for k in valeurs} == {k: D(v) for k, v in valeurs.items()}
    assert ar.pages_etats("0" * 64) == {}


def test_actif_releve_star_2025() -> None:
    from decimal import Decimal as D

    from oat import annexes_relevees as ar
    from oat import etats_financiers

    sha = "8a28435e3b5b8a8c7ff0840c888dca2d69bacec5c2abe18e68326ebc768ea549"
    v = etats_financiers.extract(ar.pages_actif(sha, "1 661 612 773")[2]).values
    assert v["PLAC"] == D(1169611863) and v["CRE"] == D(259015458) and v["AIB"] == D(29708051)


def test_lecture_souple_gat_vie_2024() -> None:
    """Rubriques imprimées sans code et montants au-dessus de leur libellé : lus, les totaux étant retrouvés."""
    from decimal import Decimal as D
    from pathlib import Path

    from oat import etats_financiers as ef

    texte = (Path(__file__).parent / "fixtures" / "etats_gat_vie_2024.txt").read_text(encoding="utf-8")
    assert "PLAC" not in ef.extract(texte).values              # la lecture ordinaire ne connaît que les codes
    e = ef.lire(texte)
    assert e.problems == [] and e.exercice == 2024
    attendus = {"TA": 356003787, "PLAC": 310890015, "AI": 232129, "CRE": 18051220, "CA": 72354649, "FG": 5956986,
                "RTV": 5949735, "IS": 1490811, "RAI": 6914553, "ACEB": 894059}
    assert {k: e.values[k] for k in attendus} == {k: D(v) for k, v in attendus.items()}
    # un montant faux dans un état : les totaux ne se retrouvent plus, rien n'est ajouté pour cet état
    ligne = "16 380 939          114 719      16 266 220"
    assert ligne in texte
    faux = ef.lire(texte.replace(ligne, ligne.replace("16 266 220", "16 566 220")))
    assert "PLAC" not in faux.values


def test_colonne_brute_separee_par_une_colonne_parasite() -> None:
    from decimal import Decimal as D

    from oat import etats_financiers as ef

    def bloc(net: str) -> ef.Block:
        # BIAT 2023 : un montant mal aligné crée une colonne de plus entre le brut et les amortissements
        texte = (f"AC1 Actifs incorporels      3 338 363                  2 717 080      {net}\n"
                 "AC2 Actifs corporels        5 748 936                  4 748 707    1 000 229\n"
                 "AC31 Terrains                            1 634 016\n"
                 "AC33 Autres placements                   2 634 016\n"
                 "AC5 Part des reassureurs      900 000                    100 000      800 000\n")
        return ef.blocks(ef.split_lines(texte))["actif"]

    b = bloc("  621 283")
    assert len(b.columns) == 4
    assert ef._brut(b, "AC1", 3) == D(3338363) and ef._brut(b, "AC2", 3) == D(5748936)
    assert ef._brut(bloc("  621 999"), "AC1", 3) is None         # brut − amortissements ≠ net : rien n'est retenu


def test_libelle_primes_emises_coupe() -> None:
    from oat import annexes as an

    rx = dict(an._ELEMENTS_RX)["pe"]
    assert rx.search("primes em ises") and rx.search("primes emises")        # Maghrebia 2023
    assert not rx.search("primes acquises")


def _colonne(**kw: int) -> dict[str, Decimal]:
    return {k: Decimal(v) for k, v in kw.items()}


def test_sinistres_cedes_lus_directement() -> None:
    """Sinistres cédés lus dans leurs lignes ; la variation des primes cédées s'ajoute quand elle est imprimée à part,
    et rien n'est retenu si les lignes ne redonnent pas le solde de réassurance."""
    # ASTREE 2025, incendie : primes cédées et variation imprimées sur deux lignes
    col = _colonne(ced=-24050200, cedpna=-418597, rpay=9821640, rprov=-2210260, com=5088750, sr=-11768667)
    out: dict[str, Decimal] = {}
    annexes._reassurance(col, out)
    assert out == {"ced": Decimal(24468797), "chc": Decimal(7611380)}
    # BIAT 2023, total : intérêts servis et participation aux bénéfices hors des sinistres cédés
    col = _colonne(ced=-27765042, rpay=12313920, rprov=-506173, rpb=207411, com=5132234, cint=-364347, sr=-10981997)
    out = {}
    annexes._reassurance(col, out)
    assert out == {"ced": Decimal(27765042), "chc": Decimal(11807747)}
    out = {}
    annexes._reassurance({**col, "sr": Decimal(-9000000)}, out)
    assert out == {}
    # Lloyd Tunisien et STAR : libellés propres à ces deux sociétés
    assert annexes._classify("Part des réass et/ou des rétroc dans les primes acquise", 2024) == "cedpna"
    assert annexes._classify("les charges de provi. pour prestations", 2024) == "rprov"
    assert annexes._classify("Prestations et frais payés", 2024) == "ppay"


def test_annexes_relevees_raccordees_par_branche() -> None:
    """Résultat technique = solde de souscription − frais + solde financier + solde de réassurance dans chaque branche.
    ASTREE 2023 : les frais nets de l'aviation sont un produit (+ 256 128), déduit de ceux du transport."""
    from oat import annexes_relevees as ar

    for sha, r in ar.RELEVES.items():
        lu = ar.lire(sha, Decimal(r.lignes["rt"][-1]))
        assert lu is not None
        for b, v in lu[1].items():
            assert abs(v["ss"] - v["cag"] + v["sf"] + v["sr"] - v["rt"]) <= 20, (sha[:8], b)
        if r.lignes["cag"][0] == -13952197:
            assert lu[1]["transport"]["cag"] == 2117326 - 256128


def test_fichiers_d_annexes_relevees() -> None:
    # chaque annexe relevée depuis une image respecte toutes ses égalités et porte l'empreinte de son document
    relevees = annexes_relevees.fichiers()
    assert len(relevees) >= 18
    for sha, r in relevees.items():
        assert len(sha) == 64 and not annexes_relevees.ecarts(r), sha[:8]
        assert len(r.branches) == len(r.colonnes)


def test_annexe_takaful_controlee_par_les_primes_du_fonds() -> None:
    sha, r = next((s, x) for s, x in annexes_relevees.fichiers().items() if x.takaful)
    pa = Decimal(r.poste("pa")[-1])
    lu = annexes_relevees.lire(sha, None, pa)
    assert lu is not None and lu[1]
    assert annexes_relevees.lire(sha, None, pa + 1000) is None        # primes différentes : relevé refusé
    assert annexes_relevees.lire(sha, pa, None) is None

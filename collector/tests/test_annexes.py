"""Lecteur de l'annexe 13 (résultat technique non-vie par catégorie) — tableaux DEMO-TEST fabriqués ici."""
from decimal import Decimal

from oat import annexes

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

    (sha, r), = ar.RELEVES.items()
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

    sha, = ar._ACTIFS
    pages = ar.pages_actif(sha, "total du passif 502 483 569")
    v = etats_financiers.extract(pages[2]).values
    assert v["PLAC"] == D(309501874) and v["CRE"] == D(75947528) and v["TA"] == D(502483569)
    assert v["AIB"] == D(8184850) and v["ACEB"] == D(6412966)
    # total du passif absent ou différent dans le PDF : la page relevée n'est pas utilisée
    assert ar.pages_actif(sha, "502 483 570") == {} and ar.pages_actif("0" * 64, "502 483 569") == {}

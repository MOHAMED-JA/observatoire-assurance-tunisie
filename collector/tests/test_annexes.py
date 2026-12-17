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

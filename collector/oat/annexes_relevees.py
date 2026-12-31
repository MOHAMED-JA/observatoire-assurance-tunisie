"""Tableaux insérés en image dans un état financier officiel, relevés à l'œil sur le document du CMF.

1. Annexes 13 insérées en image dans l'état financier officiel, trop peu nettes pour une reconnaissance automatique
fiable : relevées à l'œil sur le document du CMF, puis contrôlées ici par toutes les égalités du tableau.

Une ligne = un poste, une colonne = une catégorie, montants en dinars, charges et cessions au signe imprimé. La table
est rattachée à l'empreinte SHA-256 du document : une nouvelle version du PDF n'est jamais lue avec ces montants.

2. Actif du bilan : même principe ; la page relevée est rendue sous forme de texte et passe par le lecteur ordinaire.
Elle n'est utilisée que si chaque ligne et chaque colonne se recoupent et si le total de l'actif est aussi imprimé dans
la partie lisible du PDF (total des capitaux propres et du passif)."""

from __future__ import annotations

import re
from dataclasses import dataclass
from decimal import Decimal

_POSTES = ("pa", "pe", "charges", "ss", "facq", "fadm", "cag", "sf", "ced", "com", "sr", "rt")
_CHARGES = {"charges", "facq", "fadm", "cag", "ced"}          # imprimées en négatif, rendues en positif
_TOLERANCE = 5                                                 # dinars : arrondis imprimés par la société


@dataclass(frozen=True)
class Releve:
    page: int
    colonnes: tuple[str, ...]                                  # en-têtes imprimés, « Total » en dernier
    branches: tuple[str | None, ...]                           # branche du benchmark, None : hors branche détaillée
    lignes: dict[str, tuple[int, ...]]


RELEVES: dict[str, Releve] = {
    # STAR, états financiers au 31/12/2025, page 45 (image de 1 077 × 625 points)
    "8a28435e3b5b8a8c7ff0840c888dca2d69bacec5c2abe18e68326ebc768ea549": Releve(
        page=45,
        colonnes=("GROUPE", "A. TRAVAIL", "INCENDIE", "Risques divers", "TRANSPORT", "AVIATION", "AUTO",
                  "Acceptation", "Total"),
        branches=("sante", None, "incendie", "rds", "transport", "transport", "auto", None, "total"),
        lignes={
            "pa": (136725009, 0, 14119987, 24418140, 10204652, 5139377, 205734593, 2364636, 398706394),
            "pe": (136846427, 0, 14465236, 27674666, 10148234, 4542137, 221060965, 2208606, 416946271),
            "charges": (-123005185, -968409, -7292849, -21432849, -2762095, -467490, -138172041, -1129417,
                        -295230335),
            "ss": (13719824, -968409, 6827138, 2985291, 7442557, 4671887, 67562551, 1235219, 103476058),
            "facq": (-18423121, 0, -3314841, -5335822, -1698999, -346791, -40765831, -178037, -70063442),
            "fadm": (-10368028, -350632, -3912364, -5040518, -1766673, -594370, -27230419, -879556, -50142560),
            "cag": (-28791149, -350632, -7227205, -10376340, -3465672, -941161, -67996250, -1057593, -120206002),
            "sf": (429669, 715118, 1070311, 4931882, 1934644, 462004, 49875308, 360490, 59779426),
            "ced": (-229956, 0, -12132317, -12155485, -7150164, -4956758, -13375022, -399126, -50398828),
            "com": (50590, 0, 2981603, 1922637, 1670824, 418109, 5308115, 0, 12351878),
            "sr": (-147328, 6912, -5935957, -6646819, -5038262, -4577947, -7218067, -399126, -29956593),
            "rt": (-14788984, -597011, -5265713, -9105986, 873269, -385216, 42223540, 138990, 13092890),
        }),
}


def ecarts(r: Releve) -> list[str]:
    """Égalités du tableau non respectées (liste vide : relevé cohérent)."""
    out: list[str] = []
    for poste, vals in r.lignes.items():
        if abs(sum(vals[:-1]) - vals[-1]) > _TOLERANCE:
            out.append(f"{poste} : somme des catégories {sum(vals[:-1])} ≠ total {vals[-1]}")
    g = r.lignes
    for i, nom in enumerate(r.colonnes):
        for gauche, droite, quoi in (
                (g["pa"][i] + g["charges"][i], g["ss"][i], "solde de souscription"),
                (g["facq"][i] + g["fadm"][i], g["cag"][i], "charges d'acquisition et de gestion"),
                (g["ss"][i] + g["cag"][i] + g["sf"][i] + g["sr"][i], g["rt"][i], "résultat technique")):
            if abs(gauche - droite) > _TOLERANCE:
                out.append(f"{nom} : {quoi} {gauche} ≠ {droite}")
    return out


def lire(sha256: str | None, rtnv: Decimal | None) -> tuple[Releve, dict[str, dict[str, Decimal]]] | None:
    """Comptes par branche relevés pour ce document, si toutes les égalités sont respectées et si le total égale le
    résultat technique non-vie de l'état de résultat."""
    r = RELEVES.get(sha256 or "")
    if r is None or ecarts(r) or rtnv is None or abs(Decimal(r.lignes["rt"][-1]) - rtnv) > _TOLERANCE:
        return None
    out: dict[str, dict[str, Decimal]] = {}
    for i, b in enumerate(r.branches):
        if b is None:
            continue
        for poste in _POSTES:
            v = Decimal(r.lignes[poste][i])
            d = out.setdefault(b, {})
            d[poste] = d.get(poste, Decimal(0)) + (abs(v) if poste in _CHARGES else v)
    return r, out


# rubrique : brut, amortissements et provisions, net, net de l'exercice précédent
_ACTIFS: dict[str, tuple[int, list[tuple[str, int, int, int, int]]]] = {
    # BH Assurance, états financiers au 31/12/2023, page 2
    "8ed718eabe5f5040d662008461d4df4de28d04cf643d1f8cb9569ce2b169cfc2": (2, [
        ("AC1 Actifs incorporels", 8184850, 4410789, 3774061, 3569928),
        ("AC2 Actifs corporels d'exploitation", 6412966, 3919021, 2493945, 1787907),
        ("AC21 Installations techniques et machines", 5844028, 3415688, 2428340, 1720688),
        ("AC22 Autres installations, outillage et mobilier", 568938, 503333, 65605, 67219),
        ("AC3 Placements", 322621485, 13119611, 309501874, 210830870),
        ("AC5 Part des réassureurs dans les provisions techniques", 91146514, 0, 91146514, 89537434),
        ("AC510 Provisions pour primes non acquises", 11365209, 0, 11365209, 10421048),
        ("AC520 Provision d'assurance vie", 51304173, 0, 51304173, 48015953),
        ("AC530 Provision pour sinistres (vie)", 14658089, 0, 14658089, 15598465),
        ("AC531 Provision pour sinistres (non vie)", 13819043, 0, 13819043, 15501968),
        ("AC6 Créances", 89546514, 13598986, 75947528, 63428394),
        ("AC7 Autres éléments d'actif", 19619647, 0, 19619647, 74333610),
        ("AC71 Avoirs en banque, CCP, chèques et caisse", 6385598, 0, 6385598, 64444090),
        ("AC72 Charges reportées", 2891274, 0, 2891274, 2644691),
        ("AC73 Comptes de régularisation actif", 10117520, 0, 10117520, 7043238),
        ("AC75 Autres", 225255, 0, 225255, 201591),
        ("Total de l'actif", 537531976, 35048407, 502483569, 443488143),
    ]),
}


def pages_actif(sha256: str | None, texte: str) -> dict[int, str]:
    """Page d'actif relevée pour ce document, en texte à colonnes ; vide si une égalité n'est pas respectée ou si
    `texte` (couche texte du PDF) n'imprime pas le même total au passif."""
    if (sha256 or "") not in _ACTIFS:
        return {}
    page, lignes = _ACTIFS[sha256 or ""]
    rubriques = [li for li in lignes if re.match(r"AC\d ", li[0])]
    total = lignes[-1]
    if any(abs(b - a - n) > _TOLERANCE for _, b, a, n, _ in lignes) \
            or any(abs(sum(int(r[k]) for r in rubriques) - int(total[k])) > _TOLERANCE for k in range(1, 5)) \
            or f"{total[3]:,}".replace(",", " ") not in texte:
        return {}
    corps = [f"{lib:<70}" + "".join(f"{v:>18,}".replace(",", " ") for v in vals) for lib, *vals in lignes]
    return {page: "\n".join(["BILAN", "Actifs du bilan" + " " * 60 + "31/12/2023", *corps])}

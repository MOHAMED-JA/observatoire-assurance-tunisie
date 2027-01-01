"""Tableaux insérés en image dans un état financier officiel, relevés à l'œil sur le document du CMF.

1. Annexes 13 insérées en image dans l'état financier officiel, trop peu nettes pour une reconnaissance automatique
fiable : relevées à l'œil sur le document du CMF, puis contrôlées ici par toutes les égalités du tableau.

Une ligne = un poste, une colonne = une catégorie, montants en dinars, charges et cessions au signe imprimé. La table
est rattachée à l'empreinte SHA-256 du document : une nouvelle version du PDF n'est jamais lue avec ces montants.

2. Actif du bilan : même principe ; la page relevée est rendue sous forme de texte et passe par le lecteur ordinaire.
Elle n'est utilisée que si chaque ligne et chaque colonne se recoupent et si le total de l'actif est aussi imprimé dans
la partie lisible du PDF (total des capitaux propres et du passif).

3. États financiers entièrement scannés : bilan, états techniques et état de résultat relevés, rendus en texte et lus
en mode strict (`etats_financiers.extract(..., strict=True)`), qui exige que tous les contrôles comptables soient faits
et réussis : actif = passif = somme des rubriques, résultat net du bilan = état de résultat, résultat technique de
l'état de résultat = états techniques."""

from __future__ import annotations

import re
from collections.abc import Sequence
from dataclasses import dataclass
from decimal import Decimal
from functools import cache
from pathlib import Path

from oat.annexes import branche

_POSTES = ("pa", "pe", "charges", "ss", "facq", "fadm", "cag", "sf", "ced", "com", "sr", "rt")
# imprimées en négatif, rendues en positif (un produit, imprimé en positif, vient en déduction)
_CHARGES = {"charges", "facq", "fadm", "cag", "ced"}
# sous-total non imprimé : primes acquises = émises + variation ; charges = prestations payées + provisions
_COMPOSANTES = {"pa": ("pe", "vpna"), "charges": ("ppay", "cprov")}
# part des réassureurs imprimée en plusieurs lignes : primes cédées émises et variation de leur provision (ou son
# montant à la clôture et à l'ouverture), provisions pour sinistres à la clôture et à l'ouverture
_SOMMES = {"ced": ("cedem", "cedpna", "cedpnaf", "cedpnao"), "rprov": ("rprovf", "rprovo")}
_REASSURANCE = ("ced", "rpay", "rprov", "rpart", "rfrep", "cint", "com")
_DOSSIER = Path(__file__).resolve().parents[2] / "data" / "reference" / "annexes13_relevees"
_TOLERANCE = 5                                                 # dinars : arrondis imprimés par la société


@dataclass(frozen=True)
class Releve:
    page: int
    colonnes: tuple[str, ...]                                  # en-têtes imprimés, « Total » en dernier
    lignes: dict[str, tuple[int, ...]]
    # takaful : ventilation du surplus du fonds des adhérents (annexe 15), qui supporte la commission Wakala
    takaful: bool = False

    @property
    def branches(self) -> tuple[str, ...]:
        """Branche du benchmark de chaque colonne, selon la règle du lecteur ordinaire (`annexes.branche`)."""
        return tuple("" if "non réparti" in c else branche(c) or "total" for c in self.colonnes)

    def poste(self, code: str) -> tuple[int, ...]:
        """Ligne imprimée, ou somme de ses composantes imprimées quand le sous-total ne l'est pas."""
        if code in self.lignes:
            return self.lignes[code]
        if code == "rt":                                       # non imprimé avant impôt : somme des soldes
            return self._somme("ss", "cag", "sf", "sr")
        if code in _SOMMES:
            return self._somme(*(k for k in _SOMMES[code] if k in self.lignes))
        return self._somme(*_COMPOSANTES[code])

    def _somme(self, *codes: str) -> tuple[int, ...]:
        return tuple(sum(x) for x in zip(*(self.lignes[c] for c in codes), strict=True))

    def a(self, code: str) -> bool:
        return code in self.lignes or any(k in self.lignes for k in _SOMMES.get(code, ()))


def _fichier(f: Path) -> tuple[str, Releve]:
    """Un tableau relevé par fichier : `sha256`, `page`, `colonnes`, puis une ligne par poste. `imprimes_positifs`
    nomme les charges que le document imprime sans signe (elles sont rendues en négatif, comme ailleurs)."""
    sha, page, takaful = "", 0, False
    colonnes: tuple[str, ...] = ()
    positifs: set[str] = set()
    lignes: dict[str, tuple[int, ...]] = {}
    for li in f.read_text(encoding="utf-8").splitlines():
        if not li.strip() or li.startswith("#"):
            continue
        cle, *cases = (c.strip() for c in li.split("|"))
        if cle.startswith("sha256 "):
            sha = cle.split()[1]
        elif cle.startswith("page "):
            page = int(cle.split()[1])
        elif cle == "takaful":
            takaful = True
        elif cle == "imprimes_positifs":
            positifs = set(cases)
        elif cle == "colonnes":
            colonnes = tuple(cases)
        else:
            lignes[cle] = tuple(-int(c) if cle in positifs else int(c) for c in cases)
    return sha, Releve(page=page, colonnes=colonnes, lignes=lignes, takaful=takaful)


@cache
def fichiers() -> dict[str, Releve]:
    return dict(_fichier(f) for f in sorted(_DOSSIER.glob("*.txt")))


RELEVES: dict[str, Releve] = {
    # STAR, états financiers au 31/12/2025, page 45 (image de 1 077 × 625 points)
    "8a28435e3b5b8a8c7ff0840c888dca2d69bacec5c2abe18e68326ebc768ea549": Releve(
        page=45,
        colonnes=("GROUPE", "A. TRAVAIL", "INCENDIE", "Risques divers", "TRANSPORT", "AVIATION", "AUTO",
                  "Acceptation", "Total"),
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
    # STAR, états financiers au 31/12/2023, page 36 (image)
    "9401b0cc9ca2989cb39af95deae01fb6525852d0e3b9dd7a6fe6177c4db915da": Releve(
        page=36,
        colonnes=("GROUPE", "A. TRAVAIL", "INCENDIE", "Risques divers", "TRANSPORT", "AVIATION", "AUTOMOBILE",
                  "Acceptation", "Total"),
        lignes={
            "pa": (106336582, 0, 14322605, 16996287, 7910673, 7918502, 195252708, 1783881, 350521237),
            "pe": (106516130, 0, 13083364, 17522173, 7717138, 5999797, 193659320, 1779066, 346276987),
            "vpna": (-179548, 0, 1239242, -525886, 193535, 1918705, 1593388, 4815, 4244250),
            "charges": (-99890805, -594477, -9432226, -20447336, -2048393, -539581, -192578960, -1032810, -326564590),
            "ppay": (-97152357, -1165850, -4855900, -10557170, -2287832, -521888, -154356748, -962408, -271860153),
            "cprov": (-2738449, 571373, -4576326, -9890167, 239439, -17693, -38222212, -70402, -54704437),
            "ss": (6445777, -594477, 4890379, -3451050, 5862279, 7378921, 2673747, 751071, 23956647),
            "facq": (-10485954, 0, -3196837, -3176054, -1183650, -242400, -35647910, -41288, -53974091),
            "fadm": (-7639696, -172053, -2010026, -2739213, -1041497, -413691, -19780819, -735837, -34532832),
            "cag": (-18125650, -172053, -5206862, -5915267, -2225147, -656091, -55428729, -777125, -88506924),
            "sf": (-2101742, 816946, 973221, 4256533, 2408089, -1274803, 48445318, 392275, 53915836),
            "ced": (0, 0, -7906421, -9416129, -5515196, -5282882, -11158961, -48830, -39328419),
            "rpay": (0, 14004, 811103, 6674768, 1090461, 172377, 126067, 40327, 8929107),
            "rprov": (0, -20082, 2442685, 11444723, 84515, 212084, 4129793, 0, 18293718),
            "rpart": (0, 0, 222300, 794364, 11615, 0, 0, 0, 1028279),
            "com": (0, 0, 1760067, 1449939, 1086475, 70768, 4619902, 1609, 8988760),
            "sr": (0, -6078, -2670266, 10947664, -3242130, -4827653, -2283199, -6894, -2088555),
            "rt": (-13781615, 44338, -2013528, 5837881, 2803091, 620374, -6592863, 359326, -12722996),
        }),
    # ASTREE, états financiers au 31/12/2023, page 37 (image) ; colonne « Total » des affaires directes non reprise
    "5bce3c2cec824335a5260d1ee16b28dc66636c92af43db38b25cc4ec1372576c": Releve(
        page=37,
        colonnes=("Auto", "Transport", "Aviation", "Incendie", "Responsabilité Décennale", "Responsabilité Civile",
                  "Risques Agricoles", "Autres Dommages aux biens", "Assistance A.E.A", "Assurance Crédit", "Maladie",
                  "Invalidité", "Individuelle", "Loi", "Pertes Pécuniaires", "Acceptations", "Total"),
        lignes={
            "pe": (80381188, 13130528, 504112, 21524097, 337501, 7190468, 640298, 6452089, 767962, 2458327, 29239371,
                   2803876, 993919, 0, 90285, 1356167, 167870189),
            "vpna": (-3947898, -719974, -4741, -721182, 141719, 373831, 18473, -675611, -10850, -114702, 0,
                     0, -21938, 0, -87990, 205514, -5565350),
            "ppay": (-42142274, -1056412, -8664, -5226674, -12271, -903925, -645099, -2721154, -2261, -183364,
                     -31713346, -370722, -140622, -81702, -1814, -323489, -85533793),
            "cprov": (-22236792, 175097, -252, 241194, -82739, -4103737, 26724, 1607254, -636, -550268, -1397109,
                      18399, 134185, 38772, 0, 229587, -25900322),
            "ss": (12054224, 11529239, 490455, 15817434, 384210, 2556638, 40397, 4662577, 754214, 1609993, -3871083,
                   2451554, 965543, -42929, 480, 1467779, 50870725),
            "facq": (-3521102, -1280787, -6803, -2010614, -30770, -422363, -218115, -769085, -58357, -331761, -731380,
                     -90169, -112949, 0, -231, 0, -9584485),
            "fadm": (-10431095, -836539, 262932, -2632124, 19665, -528154, -269281, -818991, -43329, -501136,
                     -2026889, -197219, -231017, 0, -9682, -154085, -18396942),
            "cag": (-13952197, -2117326, 256128, -4642738, -11105, -950517, -487396, -1588076, -101686, -832896,
                    -2758268, -287388, -343966, 0, -9912, -154085, -27981428),
            "sf": (12043530, -335152, 63917, 1229980, 219380, 1540796, 45913, 668752, 8413, -169783, 207578, 5439,
                   93195, 78944, 3390, 156741, 15861033),
            "ced": (-3914787, -7837909, -494029, -17454670, -253908, -4264413, -502141, -4819342, -726488, -1872264, 0,
                    0, -422527, 0, 0, 0, -42562479),
            "rpay": (227806, 630537, 0, 4223645, 0, 39549, 499142, 2290282, 0, 123802, 0, 0, 40397, 0, 0, 0, 8075159),
            "rprov": (-765422, -539285, 168, -1738226, 75442, 4205421, -13045, -1158569, 0, 484667, 0, 0, -54704, 0, 0,
                      0, 496445),
            "com": (1427347, 1056326, 0, 4822711, 26799, 528547, 118872, 1350242, 199975, 397633, 0, 0, 94687, 0, 0,
                    0, 10023139),
            "sr": (-3025057, -6690330, -493862, -10146541, -151668, 509103, 102828, -2337386, -526513, -866163, 0, 0,
                   -342147, 0, 0, 0, -23967735),
            # Transport et Incendie sont imprimés en milliers (« 2 386 », « 2 258 ») : montants en dinars, sommes de
            # leurs quatre soldes ; le total imprimé de la ligne les confirme
            "rt": (7120500, 2386431, 316638, 2258135, 440818, 3656019, -298257, 1405867, 134429, -258849, -6421774,
                   2169605, 372625, 36014, -6042, 1470435, 14782595),
        }),
    # CARTE, états financiers au 31/12/2023, page 38 (image)
    "22d61e9b68fd74be02448ba2008534d518d880e9f206720ab4a479332879d07c": Releve(
        page=38,
        colonnes=("1-AUTO", "2-TRANSPORT", "3-INCENDIE", "4-CONSTRUCTION", "5-R.C GENERALE", "DOMMAGES AUX BIENS",
                  "CREDIT ET CAUTION", "9-ASSISTANCE", "PROTECTION JURIDIQUE", "PERTES PECUNIAIRES",
                  "ASSURANCE DE GROUPE", "ACCIDENT DE TRAVAIL", "ACCIDENTS CORPORELS", "16-ACCEPTATION", "TOTAL"),
        lignes={
            "pe": (40464909, 10800139, 17905620, 3832174, 5003350, 20876227, 4089434, 9112326, 1186776, 452562,
                   42037040, 0, 1434284, 2459240, 159654080),
            "vpna": (-953079, 2481, -97562, -160022, -597747, -29023, 8379, 164614, -17273, -25311, -239204, 0, -10227,
                     0, -1953977),
            "ppay": (-30267507, -1149893, -57171818, -683120, -1816962, -3347227, -1562690, 0, -750155, 0, -35269574,
                     -423860, -200162, -365183, -133008151),
            "cprov": (474741, -5004031, -7351194, 314554, 1143054, -2887576, -5555845, 0, -52469, 0, -933081, -2194,
                      18560, -394503, -20229982),
            "ss": (9719064, 4648696, -46714954, 3303586, 3731694, 14612400, -3020723, 9276940, 366879, 427251,
                   5595181, -426054, 1242455, 1699554, 4461970),
            "facq": (-2146754, -970341, -1949361, -161533, -1043783, -1396671, -275906, -1779075, -38799, 0, -1275674,
                     0, -304357, -157063, -11499318),
            "fadm": (-3514347, -375896, -2187157, -351170, -769999, -944926, -435139, -2682667, -83741, 0, -2412705, 0,
                     -154783, 0, -13912530),
            "cag": (-5661101, -1346236, -4136518, -512703, -1813782, -2341597, -711045, -4461742, -122540, 0, -3688379,
                    0, -459141, -157063, -25411849),
            "sf": (3316457, 6915, 1541212, 405372, 519382, -638179, 298176, 60390, 54181, 897, -1714302, 90033, 30645,
                   39522, 4010702),
            "ced": (-436431, -7822415, -13953502, -2984132, -2636773, -18594265, -3635120, -4707585, 0, -340029,
                    -218597, 0, -30759, -2304125, -57663733),
            "rpay": (154254, 537458, 54774210, 321520, 117636, 2869784, 1047851, 0, 0, 0, 222619, 0, 0, 357311,
                     60402643),
            "rprov": (-357224, 5725937, 4984595, -329048, 64788, 803637, 5222717, 0, 0, 0, 13157, 0, 0, 385000,
                      16513561),
            "com": (-128583, 385448, 1132729, 306031, 351848, 1748764, 952254, 0, 0, 0, -28755, 0, -2592, 354953,
                    5072098),
            "sr": (-767983, -1173572, 46938033, -2685628, -2102500, -13172080, 3587701, -4707585, 0, -340029, -11576,
                   0, -33351, -1206861, 24324569),
            "rt": (6606437, 2135803, -2372228, 510626, 334794, -1539455, 154109, 168002, 298520, 88119, 180924,
                   -336021, 780609, 375153, 7385392),
        }),
}


def ecarts(r: Releve) -> list[str]:
    """Égalités du tableau non respectées (liste vide : relevé cohérent)."""
    out: list[str] = []
    for poste, vals in r.lignes.items():
        if abs(sum(vals[:-1]) - vals[-1]) > _TOLERANCE:
            out.append(f"{poste} : somme des catégories {sum(vals[:-1])} ≠ total {vals[-1]}")
    g = {**r.lignes, "pa": r.poste("pa"), "charges": r.poste("charges")}
    for total, (a, b) in _COMPOSANTES.items():
        if {total, a, b} <= set(r.lignes) and any(
                abs(x + y - t) > _TOLERANCE for x, y, t in zip(r.lignes[a], r.lignes[b], r.lignes[total], strict=True)):
            out.append(f"{total} : {a} + {b} ≠ sous-total imprimé")
    for i, nom in enumerate(r.colonnes):
        controles = [(g["pa"][i] + g["charges"][i], g["ss"][i], "solde de souscription")]
        if {"facq", "fadm"} <= g.keys():
            controles.append((g["facq"][i] + g["fadm"][i], g["cag"][i], "charges d'acquisition et de gestion"))
        if "rt" in g:
            controles.append((g["ss"][i] + g["cag"][i] + g["sf"][i] + g["sr"][i], g["rt"][i], "résultat technique"))
        for gauche, droite, quoi in controles:
            if abs(gauche - droite) > _TOLERANCE:
                out.append(f"{nom} : {quoi} {gauche} ≠ {droite}")
        if "rpay" in g and r.a("com"):                         # solde de réassurance = somme de ses lignes imprimées
            sr = sum(r.poste(k)[i] for k in _REASSURANCE if r.a(k))
            if abs(sr - g["sr"][i]) > _TOLERANCE:
                out.append(f"{nom} : solde de réassurance {sr} ≠ {g['sr'][i]}")
    return out


def lire(sha256: str | None, rtnv: Decimal | None, panv: Decimal | None = None) \
        -> tuple[Releve, dict[str, dict[str, Decimal]]] | None:
    """Comptes par branche relevés pour ce document, si toutes les égalités sont respectées et si le total égale le
    résultat technique non-vie de l'état de résultat (takaful : les primes acquises non-vie `panv` de l'état du fonds
    des adhérents, dont le surplus est imprimé après impôt ou commission selon la société)."""
    r = RELEVES.get(sha256 or "") or fichiers().get(sha256 or "")
    if r is None or ecarts(r):
        return None
    temoin, total = (panv, r.poste("pa")[-1]) if r.takaful else (rtnv, r.poste("rt")[-1])
    if temoin is None or abs(Decimal(total) - temoin) > _TOLERANCE:
        return None
    out: dict[str, dict[str, Decimal]] = {}
    for i, b in enumerate(r.branches):
        if not b:                                              # colonne qui réunit deux branches : non reprise
            continue
        for poste in _POSTES:
            if poste not in r.lignes and poste not in ("pa", "charges", "ced", "rt"):
                continue
            v = Decimal(r.poste(poste)[i])
            d = out.setdefault(b, {})
            d[poste] = d.get(poste, Decimal(0)) + (-v if poste in _CHARGES else v)
        if r.a("rpay") and r.a("rprov"):                       # sinistres cédés, lus directement
            d["chc"] = d.get("chc", Decimal(0)) + r.poste("rpay")[i] + r.poste("rprov")[i]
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
        ("AC31 Terrains et constructions", 12440968, 8070619, 4370349, 4905363),
        ("AC311 Terrains et constructions d'exploitation", 4848531, 2465657, 2382874, 2559477),
        ("AC312 Terrains et constructions hors exploitation", 7592437, 5604962, 1987475, 2345886),
        ("AC32 Placements dans les entreprises liées et participations", 24479921, 566600, 23913321, 24419800),
        ("AC321 Parts dans des entreprises liées", 12332421, 566600, 11765821, 10094800),
        ("AC322 Bons et obligations émis par les entreprises liées", 12147500, 0, 12147500, 14325000),
        ("AC33 Autres placements financiers", 284927509, 4482392, 280445117, 180854152),
        ("AC331 Actions, autres titres à revenu variable", 19184883, 2312429, 16872454, 16573610),
        ("AC332 Obligations et autres titres à revenu fixe", 138366537, 500000, 137866537, 116329695),
        ("AC334 Autres prêts", 1226647, 0, 1226647, 1229147),
        ("AC335 Dépôts auprès des établissements bancaires et financiers", 96500000, 0, 96500000, 24700000),
        ("AC336 Autres", 29649442, 1669963, 27979479, 22021700),
        ("AC34 Créances pour espèces déposées auprès des entreprises cédantes", 773087, 0, 773087, 651555),
        ("AC5 Part des réassureurs dans les provisions techniques", 91146514, 0, 91146514, 89537434),
        ("AC510 Provisions pour primes non acquises", 11365209, 0, 11365209, 10421048),
        ("AC520 Provision d'assurance vie", 51304173, 0, 51304173, 48015953),
        ("AC530 Provision pour sinistres (vie)", 14658089, 0, 14658089, 15598465),
        ("AC531 Provision pour sinistres (non vie)", 13819043, 0, 13819043, 15501968),
        ("AC6 Créances", 89546514, 13598986, 75947528, 63428394),
        ("AC61 Créances nées d'opérations d'assurance directe", 80286445, 12480343, 67806102, 54837814),
        ("AC62 Créances nées d'opérations de réassurance", 6237931, 1060238, 5177693, 6547131),
        ("AC63 Autres créances", 3022138, 58405, 2963733, 2043449),
        ("AC7 Autres éléments d'actif", 19619647, 0, 19619647, 74333610),
        ("AC71 Avoirs en banque, CCP, chèques et caisse", 6385598, 0, 6385598, 64444090),
        ("AC72 Charges reportées", 2891274, 0, 2891274, 2644691),
        ("AC73 Comptes de régularisation actif", 10117520, 0, 10117520, 7043238),
        ("AC75 Autres", 225255, 0, 225255, 201591),
        ("Total de l'actif", 537531976, 35048407, 502483569, 443488143),
    ]),
    # STAR, états financiers au 31/12/2025, page 2
    "8a28435e3b5b8a8c7ff0840c888dca2d69bacec5c2abe18e68326ebc768ea549": (2, [
        ("AC1 Actifs incorporels", 29708051, 19243691, 10464360, 8844062),
        ("AC2 Actifs corporels d'exploitation", 27142124, 21271445, 5870679, 4222249),
        ("AC21 Installations techniques et machines", 23359679, 17821128, 5538551, 3815088),
        ("AC22 Autres installations, outillage et mobilier", 3782445, 3450317, 332128, 407161),
        ("AC3 Placements", 1207905821, 38293958, 1169611863, 1112770497),
        ("AC31 Terrains et constructions", 60402887, 6599138, 53803749, 54136575),
        ("AC32 Placements dans les entreprises liées et participations", 222466581, 22521566, 199945015, 169663864),
        ("AC33 Autres placements financiers", 920663933, 9173254, 911490679, 884303099),
        ("AC331 Actions, autres titres à revenu variable", 58100173, 6341966, 51758207, 35259353),
        ("AC332 Obligations et autres titres à revenu fixe", 831329502, 650502, 830679000, 824169700),
        ("AC334 Autres prêts", 15293042, 28976, 15264066, 15269348),
        ("AC336 Autres", 15941216, 2151810, 13789406, 9604698),
        ("AC34 Créances pour espèces déposées auprès des entreprises cédantes", 4372420, 0, 4372420, 4666959),
        ("AC5 Part des réassureurs dans les provisions techniques", 95417079, 0, 95417079, 94158378),
        ("AC510 Provision pour primes non acquises", 12168264, 0, 12168264, 12618499),
        ("AC530 Provision pour sinistres (vie)", 1066134, 0, 1066134, 572719),
        ("AC531 Provision pour sinistres (non vie)", 79681397, 0, 79681397, 78171670),
        ("AC541 Provision pour participation aux bénéfices (non vie)", 2501284, 0, 2501284, 2795490),
        ("AC6 Créances", 339863814, 80848356, 259015458, 253539200),
        ("AC61 Créances nées d'opérations d'assurance directe", 259130311, 71631736, 187498575, 180319541),
        ("AC62 Créances nées d'opérations de réassurance", 12178211, 6673084, 5505127, 5262253),
        ("AC63 Autres créances", 68555292, 2543536, 66011756, 67957406),
        ("AC7 Autres éléments d'actif", 122403391, 1170057, 121233334, 98300984),
        ("AC71 Avoirs en banque, CCP, chèques et caisse", 53396822, 1170057, 52226765, 27692820),
        ("AC72 Charges reportées", 25682110, 0, 25682110, 20434444),
        ("AC73 Comptes de régularisation actif", 41391396, 0, 41391396, 48195349),
        ("AC74 Écart de conversion", 1933063, 0, 1933063, 1978371),
        ("Total de l'actif", 1822440280, 160827507, 1661612773, 1571835370),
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
    return {page: "\n".join(["BILAN", "Actifs du bilan" + " " * 60 + _DATE_ACTIF[sha256 or ""], *_corps(lignes)])}


_DATE_ACTIF = {"8ed718eabe5f5040d662008461d4df4de28d04cf643d1f8cb9569ce2b169cfc2": "31/12/2023",
               "8a28435e3b5b8a8c7ff0840c888dca2d69bacec5c2abe18e68326ebc768ea549": "31/12/2025"}


def _corps(lignes: Sequence[tuple[str | int, ...]]) -> list[str]:
    return [f"{lib:<90}" + "".join(f"{v:>18,}".replace(",", " ") for v in vals) for lib, *vals in lignes]


# états financiers entièrement scannés : page → (titre, date, lignes imprimées) ; les rubriques dont le montant est
# imprimé dans une case de total sans libellé (STAR) le reçoivent sur leur propre ligne
_ETATS: dict[str, dict[int, tuple[str, list[tuple[str | int, ...]]]]] = {
    # STAR, états financiers au 31/12/2023, pages 2 à 6
    "9401b0cc9ca2989cb39af95deae01fb6525852d0e3b9dd7a6fe6177c4db915da": {
        2: ("ACTIF DU BILAN au 31/12/2023", [
            ("AC1 Actifs incorporels", 24394434, 15925319, 8469115, 6473676),
            ("AC2 Actifs corporels d'exploitation", 23690277, 18971409, 4718868, 4498074),
            ("AC21 Installations techniques et machines", 19945418, 15776562, 4168856, 3929199),
            ("AC22 Autres installations, outillage et mobilier", 3744859, 3194847, 550012, 568875),
            ("AC3 Placements", 1129852805, 40732722, 1089120083, 1044133930),
            ("AC31 Terrains et constructions", 58429436, 5965248, 52464188, 49860366),
            ("AC32 Placements dans les entreprises liées et participations", 171311642, 26698666, 144612976, 146107855),
            ("AC33 Autres placements financiers", 895280293, 8068808, 887211485, 843396510),
            ("AC331 Actions, autres titres à revenu variable", 31244694, 6417977, 24826717, 26411281),
            ("AC332 Obligations et autres titres à revenu fixe", 844440952, 650502, 843790450, 798023950),
            ("AC334 Autres prêts", 14486458, 28976, 14457482, 13860293),
            ("AC336 Autres", 5108189, 971353, 4136836, 5100986),
            ("AC34 Créances pour espèces déposées auprès des entreprises cédantes", 4831434, 0, 4831434, 4769199),
            ("AC5 Part des réassureurs dans les provisions techniques", 97088396, 0, 97088396, 80105444),
            ("AC510 Provision pour primes non acquises", 12864135, 0, 12864135, 14283946),
            ("AC530 Provision pour sinistres (vie)", 683122, 0, 683122, 1596686),
            ("AC531 Provision pour sinistres (non vie)", 79904166, 0, 79904166, 61610448),
            ("AC541 Provision pour participation aux bénéfices (non vie)", 3636973, 0, 3636973, 2614364),
            ("AC6 Créances", 308443994, 75858469, 232585525, 219471499),
            ("AC61 Créances nées d'opérations d'assurance directe", 224605493, 66253964, 158351529, 156623077),
            ("AC62 Créances nées d'opérations de réassurance", 21152367, 7786533, 13365834, 12911703),
            ("AC63 Autres créances", 62686134, 1817972, 60868162, 49936719),
            ("AC7 Autres éléments d'actif", 80707292, 201092, 80506200, 73922641),
            ("AC71 Avoirs en banque, CCP, chèques et caisse", 8147274, 201092, 7946182, 5914209),
            ("AC72 Charges reportées", 19414944, 0, 19414944, 18340473),
            ("AC73 Comptes de régularisation Actif", 51125966, 0, 51125966, 47730165),
            ("AC74 Ecart de conversion", 2019108, 0, 2019108, 1937794),
            ("Total de l'actif", 1664177198, 151689011, 1512488187, 1428605264),
        ]),
        3: ("CAPITAUX PROPRES ET LE PASSIF au 31/12/2023", [
            ("CP1 Capital social ou fonds équivalent", 23076930, 23076930),
            ("CP2 Réserves et primes liées au capital", 171869110, 171156210),
            ("CP3 Rachat d'actions propres", 0, 0),
            ("CP4 Autres capitaux propres", 1926258, 1926258),
            ("CP5 Résultat reporté", 191351866, 174801145),
            ("Total capitaux propres avant résultat de l'exercice", 388224164, 370960543),
            ("CP6 Résultat de l'exercice", 26967666, 31904572),
            ("Total capitaux propres avant affectation", 415191830, 402865115),
            ("PA2 Provisions pour autres risques et charges", 16227091, 10882975),
            ("PA23 Autres provisions", 16227091, 10882975),
            ("PA3 Provisions techniques brutes", 944630673, 884714205),
            ("PA310 Provision pour primes non acquises", 107904789, 112149039),
            ("PA320 Provision d'assurance vie", 90108553, 77149646),
            ("PA330 Provision pour sinistres (vie)", 25445900, 30162491),
            ("PA331 Provision pour sinistres (non vie)", 685673614, 634989124),
            ("PA340 Provisions pour participations aux bénéfices et ristournes (vie)", 1268275, 600328),
            ("PA341 Provisions pour participations aux bénéfices et ristournes (non vie)", 11444786, 10898769),
            ("PA361 Autres provisions techniques (non vie)", 22784756, 18764808),
            ("PA5 Dettes pour dépôts en espèces reçus des cessionnaires", 33597035, 27388503),
            ("PA6 Autres dettes", 68847267, 68907852),
            ("PA61 Dettes nées d'opérations d'assurance directe", 25845954, 23146486),
            ("PA62 Dettes nées d'opérations de réassurance", 9617398, 10179227),
            ("PA63 Autres dettes", 33383915, 35582138),
            ("PA7 Autres passifs", 33994291, 33846614),
            ("PA71 Comptes de régularisation Passif", 30431435, 30338881),
            ("PA72 Ecart de conversion", 3562856, 3507733),
            ("Total du Passif", 1097296357, 1025740150),
            ("TOTAL DES CAPITAUX PROPRES ET DU PASSIF", 1512488187, 1428605264),
        ]),
        4: ("L'état de résultat technique de l'assurance non-vie arrêté au 31/12/2023", [
            ("PRNV1 Primes acquises", 350521237, 39328419, 311192818, 307422708),
            ("PRNV11 Primes émises et acceptées", 346276987, 37908608, 308368379, 308629230),
            ("PRNV12 Variation de la provision pour primes non acquises", 4244250, 1419811, 2824439, -1206523),
            ("PRNT3 Produits de placements alloués, transférés de l'état de résultat", 63701113, 0, 63701113,
             63033596),
            ("PRNV2 Autres produits techniques", 459081, 0, 459081, 544752),
            ("CHNV1 Charge de sinistres", 322544643, -27222825, 295321818, 291388155),
            ("CHNV11 Montants payés", 271860153, -8929107, 262931046, 275796756),
            ("CHNV12 Variation de la provision pour sinistres", 50684490, -18293718, 32390772, 15591399),
            ("CHNV2 Variation des autres provisions techniques", 4019947, 0, 4019947, 3488519),
            ("CHNV3 Participation aux bénéfices et ristournes", 9785277, 1028279, 8756999, 7021467),
            ("CHNV4 Frais d'exploitation", 77323096, 8988760, 68334336, 65215375),
            ("CHNV41 Frais d'acquisition", 55048563, 0, 55048563, 51378191),
            ("CHNV42 Variation du montant des frais d'acquisition reportés", -1074472, 0, -1074472, -378230),
            ("CHNV43 Frais d'administration", 23349005, 0, 23349005, 20656999),
            ("CHNV44 Commissions reçues des réassureurs", 0, 8988760, 8988760, 6441585),
            ("CHNV5 Autres charges techniques", 11642908, 0, 11642908, 13043114),
            ("CHNV6 Variation de la provision pour égalisation et équilibrage", 0, 0, 0, 0),
            ("RTNV résultat technique de l'assurance et/ou de la réassurance non vie", -10634440, 2088555, -12722996,
             -9155574),
        ]),
        5: ("L'état de résultat technique de l'assurance vie arrêté au 31/12/2023", [
            ("PRV1 Primes", 42593745, 1787088, 40806657, 36130858),
            ("PRV11 Primes émises et acceptées", 42593745, 1787088, 40806657, 36130858),
            ("PRV2 Produits de placements", 10267613, 0, 10267613, 8395123),
            ("PRV21 Revenus des placements", 10046862, 0, 10046862, 8158721),
            ("PRV24 Profits provenant de la réalisation des placements et de change", 220751, 0, 220751, 236402),
            ("PRV4 Autres produits techniques", 1247, 0, 1247, 1773),
            ("CHV1 Charge de sinistres", 9907202, -1117837, 8789365, 13429738),
            ("CHV11 Montants payés", 14623793, -2031401, 12592392, 12454375),
            ("CHV12 Variation de la provision pour sinistres", -4716591, 913564, -3803027, 975362),
            ("CHV2 Variation des autres provisions techniques", 12958907, 0, 12958907, 8893880),
            ("CHV21 Provision d'assurance vie", 12958907, 0, 12958907, 8893880),
            ("CHV3 Participation aux bénéfices et ristournes", 667948, 0, 667948, 356740),
            ("CHV4 Frais d'exploitation", 7687958, 0, 7687958, 7187922),
            ("CHV41 Frais d'acquisition", 6663049, 0, 6663049, 6867938),
            ("CHV43 Frais d'administration", 1024909, 0, 1024909, 320362),
            ("CHV5 Autres charges techniques", 763340, 0, 763340, 609958),
            ("CHV9 Charges de placements", 55177, 0, 55177, 53057),
            ("RTV Sous total (résultat technique de l'assurance et/ou de la réassurance vie)", 20822073, 669251,
             20152822, 13996459),
        ]),
        6: ("L'état de résultat arrêté au 31/12/2023", [
            ("RTNV Résultat technique de l'assurance et/ou de la réassurance non vie", -12722996, -9155574),
            ("RTV Résultat technique de l'assurance et/ou de la réassurance vie", 20152822, 13996459),
            ("PRNT1 Produits des placements (assurance et/ou réassurance non vie)", 100491184, 118739799),
            ("PRNT11 Revenus des placements", 88688975, 84743974),
            ("PRNT13 Reprise de corrections de valeur sur placements", 559703, 26356820),
            ("PRNT14 Profits provenant de la réalisation des placements", 11242506, 7639005),
            ("CHNT1 Charges des placements (assurance et/ou réassurance non vie)", 6915614, 25604601),
            ("CHNT11 Charges de gestion des placements, y compris les charges d'intérêt", 1950759, 1546468),
            ("CHNT12 Correction de valeur sur placements", 4130483, 23084552),
            ("CHNT13 Pertes provenant de la réalisation des placements", 834372, 973582),
            ("CHNT2 Produits des placements alloués, transférés à l'état technique non vie", 63701113, 63033596),
            ("PRNT2 Autres produits non techniques", 14253346, 2466513),
            ("CHNT3 Autres charges non techniques", 12542858, 4684460),
            ("Résultat provenant des activités ordinaires", 39014771, 32724539),
            ("CHNT4 Impôts sur le résultat", 10811500, 819467),
            ("Résultat provenant des activités ordinaires après impôts", 28203271, 31905072),
            ("CHNT5 Pertes extraordinaires", 1235605, 500),
            ("Résultat extraordinaire", -1235605, -500),
            ("Résultat net de l'exercice", 26967666, 31904572),
        ]),
    },
    # Lloyd Vie, états financiers au 31/12/2023, pages 2 à 5
    "8c05b2741dabb160525eb4a6a55b635b61d3007161604824f0dcce838899e1e7": {
        2: ("BILAN - ACTIFS Au 31/12/2023", [
            ("AC1 Actifs incorporels", 224086, 156567, 67519, 119893),
            ("AC12 Concessions, brevets, licences, marques", 224086, 156567, 67519, 119893),
            ("AC2 Actifs corporels d'exploitation", 1101057, 683108, 417949, 424476),
            ("AC21 Installations techniques et machines", 1075793, 659176, 416617, 420999),
            ("AC22 Autres installations, outillage et mobilier", 25264, 23931, 1333, 3477),
            ("AC3 Placements", 83298083, 0, 83298083, 71199753),
            ("AC31 Terrains et constructions", 2500042, 0, 2500042, 0),
            ("AC33 Autres placements", 80798042, 0, 80798042, 71199753),
            ("AC5 Part des réassureurs dans les provisions techniques", 29512627, 0, 29512627, 30615027),
            ("AC510 Provision pour primes non acquises et primes à annuler", 122109, 0, 122109, 282219),
            ("AC520 Provision d'assurance vie", 24934297, 0, 24934297, 24707333),
            ("AC530 Provision pour sinistres (Vie)", 4456221, 0, 4456221, 5625474),
            ("AC6 Créances", 8206073, 311129, 7894944, 16671370),
            ("AC61 Créances nées d'opérations d'assurance directe", 3958695, 311129, 3647566, 2823254),
            ("AC62 Créances nées d'opérations de réassurance", 559498, 0, 559498, 5386787),
            ("AC63 Autres créances", 3687880, 0, 3687880, 8461330),
            ("AC7 Autres éléments d'actif", 2223234, 81521, 2141713, 1721201),
            ("AC71 Avoirs Banques, CCP, Chèques, Caisse", 768862, 81521, 687341, 525157),
            ("AC73 Comptes de régularisation Actif", 1454371, 0, 1454371, 1196044),
            ("Total", 124565160, 1232325, 123332836, 120751720),
        ]),
        3: ("BILAN - CAPITAUX PROPRES & PASSIFS 31/12/2023", [
            ("CP1 Capital social", 6000000, 6000000),
            ("CP2 Réserves & Primes liées Capital Social", 0, 0),
            ("CP3 Rachat d'actions propres", 0, 0),
            ("CP4 Autres capitaux propres", 0, 0),
            ("CP5 Résultats reportés", -33965, -1882837),
            ("Total capitaux propres avant résultat de l'exercice", 5966035, 4117163),
            ("CP6 Résultat Exercice", 823025, 1848872),
            ("Total capitaux propres avant affectation", 6789060, 5966035),
            ("PA3 Provisions techniques brutes", 79399382, 74698528),
            ("PA320 Provision d'assurances vie", 72537214, 67812102),
            ("PA330 Provision pour sinistres (Vie)", 5467402, 5831519),
            ("PA340 Provision pour participation aux bénéfices et ristournes (Vie)", 1394766, 1057907),
            ("PA5 Dettes pour dépôts en espèces reçus des cessionnaires", 29338208, 31564044),
            ("PA6 Autres dettes", 7806107, 7156863),
            ("PA61 Dettes Opérations Assurance Directe", 2329502, 1014647),
            ("PA62 Dettes Opérations Réassurance", 3417821, 74748),
            ("PA63 Autres dettes", 2058784, 6067467),
            ("PA7 Autres passifs", 79, 1366250),
            ("PA71 Comptes Régularisations Passif", 0, 1366222),
            ("PA73 Concours Bancaires & Autres Passifs Fin.", 79, 28),
            ("Total des capitaux propres et du passif", 123332836, 120751720),
        ]),
        4: ("Etat de résultat technique vie au 31/12/2023", [
            ("PRV1 Primes", 10368381, 5363683, 5004698, 2802935),
            ("PRV11 Primes Emises & Acceptées", 10368381, 5363683, 5004698, 2802935),
            ("PRV2 Produits de Placements", 6831141, 0, 6831141, 6374905),
            ("PRV21 Revenus des Placements", 6831141, 0, 6831141, 6374905),
            ("CHV1 Charge de sinistres", -4176108, 583983, -4760091, -4813961),
            ("CHV11 Montants payés", -4540225, -585270, -3954955, -4959056),
            ("CHV12 Var. Prov. Sinistres", 364118, 1169253, -805135, 145095),
            ("CHV2 Variation des Autres Provisions", -5064971, -226964, -4838007, -988313),
            ("CHV21 Provisions d'assurance Vie", -5064971, -226964, -4838007, -988313),
            ("CHV3 Part. Bénéfices & Ristournes", -19666, 0, -19666, -312214),
            ("CHV4 Frais d'exploitation", -2979770, -2676657, -303113, 69234),
            ("CHV41 Frais d'acquisition", -2697480, 0, -2697480, -2825978),
            ("CHV43 Frais d'administration", -282290, 0, -282290, -259089),
            ("CHV44 Commissions Reçues Réassureurs", 0, -2676657, 2676657, 3154301),
            ("CHV5 Autres Charges techniques", -261223, 0, -261223, -265217),
            ("CHV9 Charges de placements", -843470, 0, -843470, -750290),
            ("RTV Résultat Technique Vie", 3854314, 3044045, 810269, 2117080),
        ]),
        5: ("Etat de résultat au 31/12/2023", [
            ("RTV Résultat Technique de l'assurance et/ou de la réassurance vie", 810269, 2117080),
            ("PRNT1 Produits des Placements", 460718, 351366),
            ("PRNT11 Revenus des placements", 460718, 351366),
            ("CHNT1 Charges des Placements", 139072, 41354),
            ("PRNT2 Autres produits non techniques", 0, 1),
            ("CHNT3 Autres charges non techniques", 77494, 9551),
            ("Résultat provenant des activités ordinaires", 1054422, 2417543),
            ("CHNT4 Impôts sur le résultat", 231397, 568670),
            ("Résultat Provenant des activités ordinaires après impôts", 823025, 1848872),
            ("Résultat net de l'exercice", 823025, 1848872),
        ]),
    },
}


DOSSIER = Path(__file__).resolve().parents[2] / "data" / "reference" / "etats_releves"
Pages = dict[int, tuple[str, list[tuple[str | int, ...]]]]


@cache
def etats_fichiers(dossier: Path = DOSSIER) -> dict[str, Pages]:
    """États relevés rangés dans `data/reference/etats_releves/`, un fichier par document : empreinte, puis pour chaque
    page `== page | titre` et une ligne `code libellé | montant | …` par poste imprimé. Un montant imprimé sur une ligne
    de total sans libellé est mis sur la ligne de sa rubrique ; une case vide vaut 0, un libellé sans montant est
    omis."""
    out: dict[str, Pages] = {}
    for f in sorted(dossier.glob("*.txt")):
        pages: Pages = {}
        sha = ""
        for ligne in f.read_text(encoding="utf-8").splitlines():
            if ligne.startswith("sha256 "):
                sha = ligne.split()[1]
            elif ligne.startswith("== "):
                no, titre = ligne[3:].split(" | ", 1)
                pages[int(no)] = (titre, [])
            elif ligne and not ligne.startswith("#"):
                lib, *vals = ligne.split(" | ")
                pages[max(pages)][1].append((lib, *(int(v) for v in vals)))
        out[sha] = pages
    return out


def charges_personnel(sha256: str | None) -> tuple[int, Decimal] | None:
    """Page et montant (positif) de la ligne « Charges de personnel » des états relevés de ce document."""
    for p, (_, lignes) in etats_fichiers().get(sha256 or "", {}).items():
        for lib, *vals in lignes:
            if str(lib).endswith("Charges de personnel") and vals and int(vals[0]):
                return p, Decimal(abs(int(vals[0])))
    return None


def pages_etats(sha256: str | None) -> dict[int, str]:
    """États scannés relevés pour ce document, en texte à colonnes ; vide si une ligne à quatre colonnes ne respecte
    pas l'égalité brut, amortissements ou cessions, net. Les autres contrôles sont ceux du lecteur strict."""
    pages = _ETATS.get(sha256 or "") or etats_fichiers().get(sha256 or "", {})
    for titre, lignes in pages.values():
        for lib, *vals in lignes:
            if len(vals) == 4:
                b, a, n = (int(v) for v in vals[:3])
                if min(abs(b - a - n), abs(b + a - n), abs(a - n) if b == 0 else 10**12) > _TOLERANCE:
                    raise ValueError(f"relevé incohérent, {titre} : {lib}")
    return {p: "\n".join([titre, *_corps(lignes)]) for p, (titre, lignes) in pages.items()}

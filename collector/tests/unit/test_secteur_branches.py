"""Annexe FTUSA « chiffre d'affaires par branche et par entreprise » : lecture par positions et contrôles.
Tableaux fabriqués pour le test (DEMO-TEST), mis en page comme la sortie de `pdftotext -layout`."""

from __future__ import annotations

from oat import secteur_branches as sb

COLS = ["auto", "sante", "risques_divers", "incendie", "transport", "credit", "agricole", "accidents_travail",
        "vie", "total_directes", "acceptations", "total"]
WIDTHS = [10] * 9 + [13, 13, 13]   # branches étroites : deux montants de 9 caractères se touchent (« collés »)
LABEL = 20
EDGES = [LABEL + sum(WIDTHS[: i + 1]) for i in range(len(WIDTHS))]


def fmt(v: int | None) -> str:
    return "" if v is None else f"{v:,}".replace(",", " ")


def row(label: str, values: list[int | None]) -> str:
    """Montants alignés à droite sur le bord de leur colonne, comme dans le PDF."""
    line = label.ljust(LABEL)
    for edge, v in zip(EDGES, values, strict=True):
        text = fmt(v)
        line = line.ljust(edge - len(text)) + text
    return line


def header() -> list[str]:
    words = ["Automobile", "Maladie", "Divers", "Incendie", "Transport", "Credit", "Gréle", "Accidents", "ASS.VIE",
             "TOTAL", "ACCEPTATIONS", "TOTAL"]
    line = " " * LABEL
    for i, w in enumerate(words):
        centre = EDGES[i] - 6
        line = line.ljust(centre - len(w) // 2) + w
    return ["CHIFFRES D'AFFAIRES PAR BRANCHE & PAR ENTREPRISE", "EXERCICE 2030 (DEMO-TEST)", "", line, ""]


def company(branches: list[int | None], acc: int | None = None) -> list[int | None]:
    td = sum(v or 0 for v in branches)
    return [*branches, td, acc, td + (acc or 0)]


A = company([2_210_965, 1_368_427, 249_554, 144_236, 146_371, None, 27_112, None, 658_795], 22_086)
B = company([454_989, 317_306, 117_552, 137_491, 45_827, 1_163, None, None, 2_084_161])
C = company([None, None, None, None, None, None, None, None, 1_430_441])
D = company([686_707, 109_345, 84_181, 46_739, 26_138, None, 249, None, 616_947], 1_381)
E = company([352_874, 47_589, 20_790, 21_248, 12_717, 145_796, None, None, 293_152])


def total(*rows: list[int | None]) -> list[int | None]:
    out: list[int | None] = []
    for i in range(len(COLS)):
        vals = [r[i] for r in rows if r[i] is not None]
        out.append(sum(vals) if vals else None)
    return out


def page(rows: list[tuple[str, list[int | None]]], raw: dict[str, str] | None = None) -> str:
    lines = header()
    for label, values in rows:
        lines.append((raw or {}).get(label) or row(label, values))
    return "\n".join(lines)


ROWS = [("SOC A", A), ("SOC B", B), ("SOC C VIE", C), ("SOC D", D), ("SOC E", E)]


def test_reads_a_clean_table_with_glued_amounts() -> None:
    text = page([*ROWS, ("TOTAL", total(A, B, C, D, E))])
    assert "2 210 965 1 368 427" in text and "3 705 535 1 842 667" in text   # montants collés
    t = sb.parse_page(text, 82)
    assert t is not None and t.valide, t and t.problems
    assert [r.libelle for r in t.lignes] == ["SOC A", "SOC B", "SOC C VIE", "SOC D", "SOC E"]
    a = t.lignes[0].cells
    assert a["auto"] == 2_210_965 and a["sante"] == 1_368_427 and "credit" not in a and a["agricole"] == 27_112
    assert a["total_directes"] == sum(v or 0 for v in A[:9])
    assert t.lignes[2].cells == {"vie": 1_430_441, "total_directes": 1_430_441, "total": 1_430_441}
    assert t.total["auto"] == sum(r[0] or 0 for r in (A, B, D, E))


def test_column_mismatch_blocks_the_year() -> None:
    bad_total = total(A, B, C, D, E)
    bad_total[3] = (bad_total[3] or 0) + 1_000
    bad_total[9] = (bad_total[9] or 0) + 1_000
    bad_total[11] = (bad_total[11] or 0) + 1_000
    t = sb.parse_page(page([*ROWS, ("TOTAL", bad_total)]), 82)
    assert t is not None and not t.valide
    assert any("colonne incendie" in p for p in t.problems)


def test_misprinted_cell_is_dropped_when_row_and_column_agree() -> None:
    c_bad = list(C)
    c_bad[7] = 4_065          # accidents du travail imprimé, absent du total de la ligne et de la colonne
    t = sb.parse_page(page([*ROWS[:2], ("SOC C VIE", c_bad), *ROWS[3:], ("TOTAL", total(A, B, C, D, E))]), 82)
    assert t is not None and t.valide, t and t.problems
    assert "accidents_travail" not in t.lignes[2].cells
    assert any("4 065" in n for n in t.notes)


def test_single_garbled_row_is_rebuilt_from_total_and_checked() -> None:
    garbled = row("SOC B", B).replace("   454 989", "  1454 989")    # chiffre parasite collé au montant
    good = page([*ROWS, ("TOTAL", total(A, B, C, D, E))], raw={"SOC B": garbled})
    t = sb.parse_page(good, 82)
    assert t is not None and t.valide, t and t.problems
    b = t.lignes[1]
    assert b.methode == "deduit"
    assert b.cells["auto"] == 454_989 and b.cells["total_directes"] == B[9]
    # deux lignes illisibles : l'exercice n'est pas publié
    two = page([*ROWS, ("TOTAL", total(A, B, C, D, E))],
               raw={"SOC B": garbled, "SOC D": row("SOC D", D).replace("   686 707", "  1686 707")})
    t2 = sb.parse_page(two, 82)
    assert t2 is not None and not t2.valide


def test_groups_and_zero_written_with_millimes() -> None:
    assert sb._groups("53118460") == ["53", "118", "460"]
    assert sb._groups("-1347") == ["-1", "347"]
    (_start, groups), = sb.runs("TOTAL      0.000")
    assert groups == [("0", 16)]


def test_find_table_skips_claims_annex() -> None:
    table = page([*ROWS, ("TOTAL", total(A, B, C, D, E))])
    claims = table.replace("CHIFFRES D'AFFAIRES", "SINISTRES REGLES")
    t = sb.find_table(["intro", claims, table])
    assert t is not None and t.page == 3 and t.valide
    assert sb.find_table(["rien ici"]) is None


def test_misplaced_spaces_read_one_amount_per_block_when_row_sum_agrees() -> None:
    # « 45 4989 » pour 454 989 : chiffres justes, espaces mal placés (rapport 2014) ; deux lignes touchées
    raw = {"SOC B": row("SOC B", B).replace("454 989", "45 4989"),
           "SOC D": row("SOC D", D).replace("686 707", "68 6707")}
    t = sb.parse_page(page([*ROWS, ("TOTAL", total(A, B, C, D, E))], raw=raw), 82)
    assert t is not None and t.valide, t and t.problems
    assert t.lignes[1].cells["auto"] == 454_989 and t.lignes[3].cells["auto"] == 686_707
    assert sum("espaces mal placés" in n for n in t.notes) == 2
    # un chiffre faux dans deux lignes, et non un simple espace : les sommes ne collent pas, rien n'est publié
    wrong = {"SOC B": row("SOC B", B).replace("454 989", "45 5989"),
             "SOC D": row("SOC D", D).replace("686 707", "68 7707")}
    t2 = sb.parse_page(page([*ROWS, ("TOTAL", total(A, B, C, D, E))], raw=wrong), 82)
    assert t2 is not None and not t2.valide


def _words(label: str, cells: list[int | None], step: float = 40.0) -> list[tuple[str, float, float]]:
    out: list[tuple[str, float, float]] = [(label, 0.0, 30.0)] if label else []
    for i, v in enumerate(cells):
        if v is not None:
            end = 100 + step * i
            out.append((fmt(v), end - 30, end + 0.4 * (i % 2)))   # légère dérive de position
    return out


def test_transposed_table_companies_in_columns() -> None:
    # DEMO-TEST : sociétés en colonnes (rapports 2006 et 2007) ; une ligne par branche, colonne TOTAL à droite
    lines = [
        [("SOC A", 0, 100), ("SOC B", 0, 140), ("SOC C", 0, 180), ("TOTAL", 0, 220)],
        _words("Assurance Automobile", [900, 1_500, None, 2_400]),
        _words("Assurance Groupe Maladie", [None, 2_000_000, None, 2_000_000]),
        _words("TOTAL (NON VIE)", [900, 2_001_500, None, 2_002_400]),
        _words("Assurance VIE", [100, None, 4_000, 4_100]),
        _words("TOTAL", [1_000, 2_001_500, 4_000, 2_006_500]),
        [("(Affaires Directes)", 0, 30)],
        _words("Acceptations", [5, None, None, 5]),
        _words("TOTAL", [1_005, 2_001_500, 4_000, 2_006_505]),
    ]
    t = sb.read_transposed_lines(lines, 89)
    assert t is not None and t.valide, t and t.problems
    assert [r.libelle for r in t.lignes] == ["SOC A", "SOC B", "SOC C"]
    assert t.lignes[1].cells == {"auto": 1_500, "sante": 2_000_000, "total_directes": 2_001_500,
                                 "total": 2_001_500}
    assert t.lignes[0].cells["acceptations"] == 5 and t.total["total_directes"] == 2_006_500
    # un montant rangé sous la mauvaise société : la ligne tient, mais pas la somme par société → refusé
    moved = list(lines)
    moved[1] = _words("Assurance Automobile", [None, 2_400, None, 2_400])
    t2 = sb.read_transposed_lines(moved, 89)
    assert t2 is not None and not t2.valide


def test_rotated_rows_and_character_lines() -> None:
    # DEMO-TEST : page tournée, sociétés en lignes (rapport 2009)
    head = [[("Assurance Automobile", 0, 1)], [("Ass. Groupe Maladie Tech. et Divers incendie Transport Credit "
                                                "Agricole DU Travail ASS.VIE TOTAL (affaires directes) "
                                                "Acceptation TOTAL (Aff, Dir & Acceptation)", 0, 1)]]
    a = company([2_210_965, 1_368_427, 249_554, 144_236, 146_371, 5_000, 27_112, -40, 658_795], 22_086)
    c = company([None, None, None, None, None, None, None, None, 1_430_441])
    lines = [*head, _words("SOC A", a), _words("SOC C VIE", c), _words("TOTAL", total(a, c))]
    t = sb.read_rotated_rows_lines(lines, 92)
    assert t is not None and t.valide, t and t.problems
    assert t.lignes[0].cells["auto"] == 2_210_965 and t.lignes[1].cells["vie"] == 1_430_441
    # caractères d'une page tournée : la gauche visuelle a le « top » le plus grand ; un écart sépare les montants
    chars = [{"text": ch, "x0": 228.0, "upright": False, "top": 600 - 5 * i, "bottom": 605 - 5 * i}
             for i, ch in enumerate("12 3")]
    chars += [{"text": ch, "x0": 229.0, "upright": False, "top": 500 - 5 * i, "bottom": 505 - 5 * i}
              for i, ch in enumerate("45")]
    (line,) = sb._rotated_lines(chars)
    assert [w for w, _, _ in line] == ["12 3", "45"]

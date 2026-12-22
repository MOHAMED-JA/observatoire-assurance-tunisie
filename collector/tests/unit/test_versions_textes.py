"""Comparaison de deux versions d'un texte (textes DEMO-TEST, inventés pour les tests)."""

from __future__ import annotations

from oat.versions_textes import articles, comparer, differences, forme, mentions


def a(num: str, x: str) -> dict[str, str]:
    return {"t": "a", "num": num, "x": x}


def test_only_the_body_of_the_code_is_compared() -> None:
    blocs = [a("1", "Promulgation."), a("2", "Délai."), a("1", "Contrat."), a("2", "Forme."), a("3", "Durée."),
             a("1", "Texte d'application.")]
    assert [(x.num, x.bloc) for x in articles(blocs, "fr")] == [("1", 2), ("2", 3), ("3", 4)]


def test_headers_lost_by_the_extraction_are_found() -> None:
    fr = [a("1", "Un.\nArticle 1 bis (Ajouté par la loi n° 2008-8 du 13 février 2008).- Un bis."),
          {"t": "p", "x": "Article 2 (1).- Deux."}, {"t": "p", "x": "Suite de deux."},
          a("3", "Voir l'article 9 : rien."),
          {"t": "p", "x": "Articles 4 à 5 (abrogés par la loi n° 2005-106)."}]
    got = {x.num: x.texte for x in articles(fr, "fr")}
    assert list(got) == ["1", "1 bis", "2", "3", "4", "5"] and got["2"].endswith("Suite de deux.")
    ar = [a("1", "نص أول\n: الفصل 2لا يجوز ذلك"), a("3", "نص ثالث الفصل 4 : نص رابع")]
    assert [x.num for x in articles(ar, "ar")] == ["1", "2", "3", "4"]
    perdu = [a("100", "x"), a("10", "y"), a("102", "z")]
    assert [x.num for x in articles(perdu, "fr")] == ["100", "101", "102"]


def test_layout_is_not_a_change() -> None:
    assert forme("L’œuvre, déjà ") == forme("l'oeuvre deja") and forme("التأمِين") == forme("التامين")
    assert differences("l’assureur doit payer : a) la prime", "1) L'assureur doitpayer a) la prime")[1] == "identique"
    assert differences("prime (1)", "« prime »(2)")[1] == "identique"


def test_status_of_a_difference() -> None:
    assert differences("les dattes de paiement", "les dates de paiement")[1] == "graphie"
    assert differences("un délai de 3 mois", "un délai de 4 mois")[1] == "modifie"
    assert differences("il peut par écrit", "il peut pas écrit")[1] == "modifie"
    segs, statut = differences("le ministre décide", "le comité décide")
    assert statut == "modifie" and segs == [[0, "le"], [-1, "ministre"], [1, "comité"], [0, "décide"]]


def test_passage_moved_by_the_extraction_is_not_removed() -> None:
    passage = "les entreprises communiquent chaque trimestre leurs états"
    assert differences(f"Texte. {passage}", "Texte.", "", passage)[1] == "identique"


def test_mentions_are_quoted_not_compared() -> None:
    x = ("(Modifié par l'article 1 de la loi n° 2008-8 du 13 février 2008) Texte. L'expression est remplacée par "
         "art. 2 de la loi n°2008-8 du 13 février 2008.")
    assert differences("Texte.", x) == ([[0, "Texte."]], "identique") and len(mentions(x)) == 2
    assert mentions("(نقح بالقانون عدد 8 لسنة 2008 المؤرخ في 13 فيفري 2008( نص") == \
        ["نقح بالقانون عدد 8 لسنة 2008 المؤرخ في 13 فيفري 2008"]


def test_comparer_statuses() -> None:
    long = "Une commission donne son avis sur les tarifs proposés par les entreprises du secteur."
    old = [a("1", "Le contrat est écrit."), a("2", "L'amende est de 100 dinars."),
           a("3", long), a("4", "Le fonds paie.")]
    new = [a("1", "Le contrat est écrit."),
           a("2", "(Modifié par la loi n° 2008-8 du 13 février 2008) L'amende est de 500 dinars."),
           a("2 bis", "Le recouvrement suit un état de liquidation."),
           a("3", "(Abrogé par la loi n° 2008-8 du 13 février 2008)"),
           a("5", "Le comité contrôle les intermédiaires.")]
    got = {x["num"]: x for x in comparer(old, new, "fr")}
    assert {k: v["statut"] for k, v in got.items()} == {
        "1": "identique", "2": "modifie", "2 bis": "ajoute", "3": "abroge", "4": "absent", "5": "apres_fin"}
    assert got["2"]["actes"] == [{"type": "loi", "annee": 2008, "numero": 8}] and got["4"]["bloc"] is None


def test_text_found_without_its_number_gets_no_verdict() -> None:
    corps = "Le fonds est financé par une contribution des entreprises et des assurés."
    old = [a("1", "Un."), {"t": "p", "x": corps}, a("3", "Trois.")]
    got = {x["num"]: x["statut"] for x in comparer(old, [a("1", "Un."), a("2", corps), a("3", "Trois.")], "fr")}
    assert got == {"1": "identique", "2": "non_repere", "3": "identique"}

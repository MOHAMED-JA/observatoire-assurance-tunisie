"""Anciennes dénominations : AMI → BNA Assurances, SALIM → BH Assurance, etc. Données DEMO-TEST."""

import json

from oat.db import Store
from oat.referentiel import company_key, plain_key
from oat.sources import cmf_emetteurs


def test_keys() -> None:
    assert company_key("ASSURANCE AMI") == company_key("BNA Assurances") == "BNA"
    assert company_key("ASSURANCE SALIM") == "BH" and company_key("EL AMANA TAKAFUL") == "AL BARAKA"
    assert company_key("LLOYD") == "LLOYD TUNISIEN" and company_key("LLOYD VIE") == "LLOYD VIE"
    assert plain_key("ASSURANCE AMI") == "AMI"


def test_cmf_names() -> None:
    keys = {"BNA": 8, "LLOYD TUNISIEN": 12, "AL BARAKA": 23, "BH": 4}
    assert cmf_emetteurs.match_company("ASSURANCE AMI", keys, {}) == 8
    assert cmf_emetteurs.match_company("LLOYD", keys, {}) == 12               # nom court du CMF
    assert cmf_emetteurs.match_company("EL AMANA TAKAFUL", keys, {}) == 23
    assert cmf_emetteurs.match_company("AL BARAKA", keys, {}) is None          # la banque, pas l'assureur
    base = "https://www.cmf.tn/sites/default/files/pdfs/emetteurs/informations/rapports-societes/"
    assert cmf_emetteurs.misfiled(base + "rapport_annuel_attijari_bank_2017.pdf")
    assert cmf_emetteurs.misfiled(base + "rapport_annuel_unifactor_2017.pdf")
    assert not cmf_emetteurs.misfiled(base + "rapport_lloyd_2023.pdf")


def test_merge_ami_into_bna() -> None:
    store = Store(":memory:")
    c = store.conn
    # DEMO-TEST : AMI enregistrée avant la règle, puis BNA Assurances
    c.execute("INSERT INTO companies(id, nom, cle, alias) VALUES (6, 'AMI Assurances', 'AMI', '[\"AMI Assurances\"]')")
    c.execute("INSERT INTO companies(id, nom, cle, alias) VALUES (8, 'BNA Assurances', 'BNA', '[\"BNA Assurances\"]')")
    c.execute("INSERT INTO news(titre, source_id, url, date, categorie, langue, date_collecte, company_id) "
              "VALUES ('Rapport annuel 2023 – AMI Assurances', 'cmf_rapports', 'https://x/ami.pdf', NULL, "
              "'publication', 'fr', '2026-12-07', 6)")
    ind = store.ensure_indicator("primes_emises", "total")
    for cid, pub, val in ((6, "2024-07-20", "100"), (8, "2025-01-20", "101")):
        c.execute("INSERT INTO observations(indicator_id, company_id, periode, periode_debut, periode_fin, valeur, "
                  "source_id, url_document, date_publication, date_collecte, hash_brut, version, est_courante) "
                  "VALUES (?, ?, '2024-T2', '2024-04-01', '2024-06-30', ?, 'cmf_indic_trim', 'https://x', ?, "
                  "'2026-12-07', 'h', 1, 1)",
                  (ind, cid, val, pub))
    c.commit()
    assert store.apply_former_names() == [(6, 8)]
    assert c.execute("SELECT COUNT(*) FROM companies WHERE id=6").fetchone()[0] == 0
    assert c.execute("SELECT company_id FROM news").fetchone()[0] == 8
    rows = c.execute("SELECT valeur, est_courante, remplace_par FROM observations ORDER BY id").fetchall()
    assert [tuple(r) for r in rows] == [("100", 0, 2), ("101", 1, None)]   # la plus récente reste courante
    alias = json.loads(c.execute("SELECT alias FROM companies WHERE id=8").fetchone()[0])
    assert "AMI Assurances" in alias
    assert c.execute("SELECT operation FROM audit_log WHERE table_name='companies'").fetchone()[0] == "RENAME"
    assert store.apply_former_names() == []                                    # idempotent


def test_amina_devient_gat_vie() -> None:
    """Rapport CGA 2014 : « Amina » a changé son nom commercial pour devenir « GAT VIE ». Données DEMO-TEST."""
    assert company_key("AMINA") == company_key("ASSURANCES AMINA") == "GAT VIE"
    assert company_key("GAT") == "GAT"
    store = Store(":memory:")
    c = store.conn
    c.execute("INSERT INTO companies(id, nom, cle, alias) VALUES (19, 'GAT VIE', 'GAT VIE', '[\"GAT VIE\"]')")
    url = "https://example.test/rapport.pdf"
    for annee, cle in ((2010, "AMINA"), (2011, "GAT VIE"), (2011, "AMINA")):
        c.execute("INSERT INTO secteur_valeurs(indicateur, annee, cle, libelle, valeur, url, rapport_annee) "
                  "VALUES ('primes_societe', ?, ?, ?, '1', ?, 2012)", (annee, cle, cle, url))
    c.execute("INSERT INTO secteur_branches(annee, cle, branche, libelle, valeur, url, rapport_annee) "
              "VALUES (2012, 'AMINA', 'vie', 'AMINA', '1', ?, 2012)", (url,))
    store.apply_former_names()
    rows = c.execute("SELECT annee, cle, company_id FROM secteur_valeurs ORDER BY annee, cle").fetchall()
    # 2010 passe sous GAT VIE ; 2011 existe déjà sous GAT VIE : la ligne AMINA reste, rien n'est écrasé
    assert [tuple(r) for r in rows] == [(2010, "GAT VIE", 19), (2011, "AMINA", None), (2011, "GAT VIE", None)]
    assert tuple(c.execute("SELECT cle, company_id FROM secteur_branches").fetchone()) == ("GAT VIE", 19)

from datetime import date
from decimal import Decimal

from oat.sources import ins
from tests.conftest import FIX, read_bytes


def test_find_publication_and_xlsx() -> None:
    home = (FIX / "ins/accueil_2026-12-06.html").read_text(encoding="utf-8")
    assert ins.find_latest_publication(home).endswith("indice-des-prix-la-consommation-novembre-2026")
    pub = (FIX / "ins/ipc_publication_2026-11.html").read_text(encoding="utf-8")
    assert ins.find_xlsx(pub).endswith("Novembre_2026.xlsx")
    assert ins.parse_publication_date(pub) == date(2026, 12, 5)


def test_parse_ipc_real_file() -> None:
    r = ins.parse_ipc_xlsx(read_bytes("ins/ipc_2026-11.xlsx"))
    assert r.periode == date(2026, 11, 1)
    # Le communiqué de l'INS annonce 5,6 % : cohérent avec la valeur du fichier
    assert r.glissement_annuel == Decimal("5.64")
    assert r.variation_mensuelle == Decimal("0.05")


def test_no_publication_date() -> None:
    assert ins.parse_publication_date("<html><body>rien</body></html>") is None

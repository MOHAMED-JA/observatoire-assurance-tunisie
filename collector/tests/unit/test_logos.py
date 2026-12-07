"""Logos : liste des sociétés de la CGA (vraie page du 07/12/2026) et choix du logo sur un site.
Les extraits HTML de site et l'image sont fabriqués pour le test (DEMO-TEST) : ils ne portent aucune donnée."""

from __future__ import annotations

from oat.sources import logos
from tests.conftest import FIX, read_bytes

KEYS = {"STAR": 5, "GAT": 10, "GAT VIE": 19, "LLOYD TUNISIEN": 12, "LLOYD VIE": 20, "TUNIS RE": 3, "BNA": 8}


def test_parse_cga_sites_real_page() -> None:
    rows = logos.parse_cga_sites((FIX / "cga/societes_2026-12-07.html").read_text(encoding="utf-8"))
    sites = {r.nom: r.site for r in rows}
    assert sites["Société tunisienne d’assurances et de réassurances STAR"] == "https://www.star.com.tn/"
    assert sites["BH Assurance"] == "https://bh-assurance.com/"
    assert sites["Société d’assurance et de capitalisation LLOYD Vie"] is None   # « _ » : pas de site indiqué
    assert len([r for r in rows if r.site]) >= 20


def test_match_cga_name() -> None:
    assert logos.match_cga_name("Société tunisienne d’assurances et de réassurances STAR", KEYS) == 5
    assert logos.match_cga_name("Groupe des assurances de Tunis GAT", KEYS) == 10
    assert logos.match_cga_name("Compagnie d’assurances et de capitalisation GAT Vie", KEYS) == 19
    assert logos.match_cga_name("La société tunisienne d’assurances et de réassurances LLOYD", KEYS) == 12
    assert logos.match_cga_name("Société tunisienne de réassurances TUNIS RE", KEYS) == 3
    assert logos.match_cga_name("Assurances BNA", KEYS) == 8
    assert logos.match_cga_name("Assurance Directe", KEYS) is None
    assert logos.match_cga_name("Compagnie d’assurances et de capitalisation GAT Vie", {"GAT": 10}) is None


def test_logo_candidates_prefers_home_link_and_skips_badges() -> None:
    # DEMO-TEST : structure d'en-tête typique, sans contenu réel
    html = """<header><a href="https://client.example.org/"><img src="/espace-client-logo.png"></a>
      <a href="/"><img class="site-logo" src="/img/logo.png" alt="logo"></a></header>
      <img src="/img/logo-white.png"><img src="/app-store-logo.png"><img src="data:image/png;base64,xx" class="logo">
      <img src="/_next/image?url=%2Fstatic%2Flogo-2.png&amp;w=640" alt="logo">"""
    c = logos.logo_candidates(html, "https://www.example.tn/")
    assert c[0] == "https://www.example.tn/img/logo.png"
    assert "https://www.example.tn/static/logo-2.png" in c
    assert not any("white" in u or "app-store" in u or "espace-client" in u for u in c)


def test_image_ext_checks_signature_and_size() -> None:
    png = b"\x89PNG\r\n\x1a\n" + b"\0" * 300       # DEMO-TEST
    assert logos.image_ext("image/png", png) == "png"
    assert logos.image_ext("image/jpeg", png) is None          # type déclaré ≠ signature
    assert logos.image_ext("text/html", b"<html>" + b" " * 300) is None
    assert logos.image_ext("image/svg+xml", b"<svg xmlns='x'>" + b" " * 300 + b"</svg>") == "svg"
    assert logos.image_ext("image/webp", b"RIFF\0\0\0\0WEBP" + b"\0" * 300) == "webp"
    assert logos.image_ext("image/jpeg", b"\xff\xd8" + b"\0" * 300) == "jpg"
    assert logos.image_ext("image/png", b"\x89PNG") is None    # trop petit pour être un logo


def test_ftusa_partners() -> None:
    items = logos.parse_ftusa_partners(read_bytes("ftusa/accueil_2026-12-07.html").decode())
    assert len(items) == 24
    names = [i.nom for i in items]
    assert "GAT Assurances" in names and "MAE" in names          # « G A T », « M A E » recollés
    bna = next(i for i in items if i.nom == "BNA Assurances")
    assert bna.image == "https://www.ftusanet.org/wp-content/uploads/2025/02/logo-bna-assurances.png"
    assert logos.parse_ftusa_partners("<html></html>") == []


def test_gif_accepted() -> None:
    assert logos.image_ext("image/gif", b"GIF89a" + b"\0" * 300) == "gif"  # DEMO-TEST


def test_shrink_heavy_logo() -> None:
    import io

    from PIL import Image

    big = Image.effect_noise((1800, 900), 80).convert("RGB")      # DEMO-TEST : image lourde générée
    raw = io.BytesIO()
    big.save(raw, "JPEG", quality=100)
    content, ext = logos.shrink(raw.getvalue(), "jpg")
    assert ext == "jpg" and len(content) < len(raw.getvalue())
    with Image.open(io.BytesIO(content)) as im:
        assert im.size == (480, 240)
    assert logos.shrink(b"GIF89a" + b"\0" * 300_000, "gif")[1] == "gif"   # DEMO-TEST : GIF non modifié
    small = b"\x89PNG" + b"\0" * 500                                       # DEMO-TEST
    assert logos.shrink(small, "png") == (small, "png")


def test_ftusa_links_used_as_site_only_when_consistent() -> None:
    items = {i.nom: i for i in logos.parse_ftusa_partners(
        (FIX / "ftusa" / "accueil_2026-12-07.html").read_text("utf-8"))}
    assert items["UIB Assurances"].site == "https://www.uibassurances.com.tn/"
    cga = {"MAGHREBIA": "https://www.maghrebia.com.tn/", "LLOYD TUNISIEN": "https://www.lloyd.com.tn/",
           "AMI": "https://www.assurancesami.com/"}
    # le domaine porte le nom de la société, ou c'est le site CGA d'une société du même groupe
    assert logos.accept_ftusa_site("UIB", "https://www.uibassurances.com.tn/", cga)
    assert logos.accept_ftusa_site("MAGHREBIA VIE", "http://www.maghrebia.com.tn/", cga)
    assert logos.accept_ftusa_site("LLOYD VIE", "https://www.lloyd.com.tn/", cga)
    # lien vers le site d'une autre société : écarté
    assert not logos.accept_ftusa_site("BNA", "https://www.assurancesami.com/", cga)
    assert not logos.accept_ftusa_site("GAT VIE", "not a url", cga)

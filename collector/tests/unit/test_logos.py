"""Logos : liste des sociétés de la CGA (vraie page du 07/12/2026) et choix du logo sur un site.
Les extraits HTML de site et l'image sont fabriqués pour le test (DEMO-TEST) : ils ne portent aucune donnée."""

from __future__ import annotations

from oat.sources import logos
from tests.conftest import FIX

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

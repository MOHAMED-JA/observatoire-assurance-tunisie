"""Couleurs (principale et secondaire) de chaque compagnie, tirées de son logo officiel (déjà archivé pour le site).

Méthode : pixels opaques et colorés (on écarte le blanc, le noir et les gris), regroupés par teinte ; la teinte la
plus représentée donne la couleur de marque. Une couleur secondaire est retenue quand le logo en porte une
deuxième, de teinte nettement différente (au moins 45° sur le cercle chromatique) et couvrant au moins 6 % des
pixels colorés (par exemple le rouge de BH Assurance à côté de son bleu). Chaque couleur est ensuite ajustée
pour rester lisible : une version pour fond sombre et une pour fond clair, chacune avec un contraste d'au moins
4,5:1 (WCAG AA) sur le fond du site. Une couleur peut être fixée à la main (`CORRECTIONS`) quand le logo trompe
la mesure ; c'est alors signalé."""

from __future__ import annotations

import colorsys
from pathlib import Path
from typing import Any

from PIL import Image

# fonds du site (thème sombre et clair) : la couleur ajustée doit y être lisible
FOND_SOMBRE = (11, 15, 25)
FOND_CLAIR = (255, 255, 255)
CONTRASTE_MIN = 4.5

# couleur fixée à la main : clé de la compagnie → (couleur, motif)
CORRECTIONS: dict[str, tuple[str, str]] = {}

_NEUTRE = "#64748B"


def _lum(rgb: tuple[float, float, float]) -> float:
    def ch(c: float) -> float:
        c = c / 255
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = rgb
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def contraste(a: tuple[float, float, float], b: tuple[float, float, float]) -> float:
    la, lb = sorted((_lum(a), _lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def hex_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def rgb_hex(rgb: tuple[float, float, float]) -> str:
    return "#" + "".join(f"{max(0, min(255, round(c))):02X}" for c in rgb)


def _groupes(path: Path) -> tuple[int, dict[int, list[tuple[float, float, float, float]]]]:
    """Pixels opaques et colorés du logo regroupés par teinte (24 secteurs de 15°)."""
    with Image.open(path) as src:
        im = src.convert("RGBA")
    im.thumbnail((160, 160))
    px = list(im.getdata())
    buckets: dict[int, list[tuple[float, float, float, float]]] = {}
    for r, g, b, a in px:
        if a < 200:
            continue
        h, lum, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
        if s < 0.25 or lum < 0.12 or lum > 0.92:
            continue                                   # blanc, noir, gris
        buckets.setdefault(int(h * 24) % 24, []).append((r, g, b, s))
    return len(px), buckets


def _moyenne(groupe: list[tuple[float, float, float, float]]) -> tuple[int, int, int]:
    # couleur la plus saturée du groupe (évite les bords anticrénelés plus pâles)
    top = sorted(groupe, key=lambda p: p[3], reverse=True)[: max(1, len(groupe) // 3)]
    return (round(sum(p[0] for p in top) / len(top)), round(sum(p[1] for p in top) / len(top)),
            round(sum(p[2] for p in top) / len(top)))


ECART_TEINTE = 3        # secteurs de 15° : 45° au moins entre couleur principale et secondaire
PART_SECONDAIRE = 0.06  # part minimale des pixels colorés


def palette_logo(path: Path) -> tuple[tuple[int, int, int] | None, tuple[int, int, int] | None]:
    """(couleur principale, couleur secondaire) du logo ; None quand il n'y en a pas."""
    n, buckets = _groupes(path)
    if not buckets:
        return None, None
    total = sum(len(v) for v in buckets.values())
    ordre = sorted(buckets, key=lambda k: (-len(buckets[k]), k))
    best = ordre[0]
    if len(buckets[best]) < 0.02 * n and total < 0.03 * n:
        return None, None                              # quelques pixels colorés seulement (anticrénelage)
    sec = None
    for k in ordre[1:]:
        ecart = min((k - best) % 24, (best - k) % 24)
        if ecart >= ECART_TEINTE and len(buckets[k]) >= PART_SECONDAIRE * total:
            sec = _moyenne(buckets[k])
            break
    return _moyenne(buckets[best]), sec


def dominante(path: Path) -> tuple[int, int, int] | None:
    """Couleur de marque du logo, ou None s'il n'a pas de couleur franche (logo noir, gris ou blanc)."""
    return palette_logo(path)[0]


def secondaire(path: Path) -> tuple[int, int, int] | None:
    """Deuxième couleur du logo (teinte nettement différente), ou None."""
    return palette_logo(path)[1]


def ajuster(rgb: tuple[float, float, float], fond: tuple[int, int, int]) -> tuple[int, int, int]:
    """Même teinte, luminosité déplacée jusqu'au contraste minimal sur le fond (éclaircie sur fond sombre,
    assombrie sur fond clair)."""
    h, lum, s = colorsys.rgb_to_hls(*(c / 255 for c in rgb))
    sombre = _lum(fond) < 0.5
    for _ in range(100):
        r, g, b = (c * 255 for c in colorsys.hls_to_rgb(h, lum, s))
        if contraste((r, g, b), fond) >= CONTRASTE_MIN:
            return round(r), round(g), round(b)
        lum = min(1.0, lum + 0.01) if sombre else max(0.0, lum - 0.01)
    return (255, 255, 255) if sombre else (0, 0, 0)


def couleurs(logos_dir: Path, companies: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    for c in companies:
        cle, logo = c["cle"], c.get("logo")
        motif: str | None
        sec: tuple[int, int, int] | None = None
        if cle in CORRECTIONS:
            base, motif = hex_rgb(CORRECTIONS[cle][0]), CORRECTIONS[cle][1]
            methode = "manuelle"
        else:
            p = logos_dir / Path(logo).name if logo else None
            dom, sec = palette_logo(p) if p and p.exists() else (None, None)
            base, motif, methode = (dom, None, "logo") if dom else (hex_rgb(_NEUTRE), "logo sans couleur franche",
                                                                    "neutre")
        out[str(c["id"])] = {
            "logo": rgb_hex(base),
            "sombre": rgb_hex(ajuster(base, FOND_SOMBRE)),
            "clair": rgb_hex(ajuster(base, FOND_CLAIR)),
            "methode": methode,
            **({"motif": motif} if motif else {}),
            **({"secondaire": {"logo": rgb_hex(sec), "sombre": rgb_hex(ajuster(sec, FOND_SOMBRE)),
                               "clair": rgb_hex(ajuster(sec, FOND_CLAIR))}} if sec else {}),
        }
    return out

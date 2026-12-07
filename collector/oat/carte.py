"""Fond de carte des gouvernorats pour le site : tracés SVG légers tirés de geoBoundaries (OpenStreetMap,
licence ODbL), fichier conservé dans data/geo/ avec ses métadonnées. `oat carte` régénère
web/lib/tunisia-map.json ; aucune valeur statistique n'est contenue dans ce fichier."""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

from oat import config
from oat.gouvernorats import GOUVERNORATS, GRAND_TUNIS

GEO_FILE = config.PROJECT_ROOT / "data" / "geo" / "geoBoundaries-TUN-ADM1_simplified.geojson"
OUT_FILE = config.PROJECT_ROOT / "web" / "lib" / "tunisia-map.json"
WIDTH = 360.0                # largeur du dessin, en unités SVG
_KX = math.cos(math.radians(34))  # projection équirectangulaire centrée sur la latitude moyenne du pays

Point = tuple[float, float]


def _simplify(pts: list[Point], tol: float) -> list[Point]:
    """Douglas-Peucker, itératif."""
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = x2 - x1, y2 - y1
        norm = math.hypot(dx, dy) or 1e-12
        best, idx = 0.0, -1
        for i in range(a + 1, b):
            x, y = pts[i]
            d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / norm
            if d > best:
                best, idx = d, i
        if best > tol and idx > 0:
            keep[idx] = True
            stack += [(a, idx), (idx, b)]
    return [p for p, k in zip(pts, keep, strict=True) if k]


def _simplify_ring(ring: list[Point], tol: float) -> list[Point]:
    """Contour fermé : coupé en deux au point le plus éloigné du départ, chaque moitié simplifiée."""
    pts = ring[:-1] if ring[0] == ring[-1] else ring
    far = max(range(len(pts)), key=lambda i: math.dist(pts[0], pts[i]))
    return _simplify(pts[: far + 1], tol)[:-1] + _simplify([*pts[far:], pts[0]], tol)[:-1]


def _area(ring: list[Point]) -> float:
    return abs(sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1], strict=True))) / 2


def _centroid(ring: list[Point]) -> Point:
    a = cx = cy = 0.0
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1], strict=True):
        f = x1 * y2 - x2 * y1
        a += f
        cx += (x1 + x2) * f
        cy += (y1 + y2) * f
    return (cx / (3 * a), cy / (3 * a)) if a else ring[0]


def _rings(geom: dict[str, Any]) -> list[list[list[float]]]:
    polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
    return [poly[0] for poly in polys]  # contours extérieurs ; les gouvernorats n'ont pas d'enclave


def _project(features: list[dict[str, Any]], width: float, tol: float, min_area: float) -> dict[str, Any]:
    lon = [p[0] for f in features for r in _rings(f["geometry"]) for p in r]
    lat = [p[1] for f in features for r in _rings(f["geometry"]) for p in r]
    x0, y1 = min(lon) * _KX, max(lat)
    scale = width / (max(lon) * _KX - x0)
    height = (y1 - min(lat)) * scale

    def xy(p: list[float]) -> Point:
        return ((p[0] * _KX - x0) * scale, (y1 - p[1]) * scale)

    shapes = []
    for f in features:
        rings = [[xy(p) for p in r] for r in _rings(f["geometry"])]
        rings = [r for r in rings if _area(r) >= min_area] or [max(rings, key=_area)]
        main = max(rings, key=_area)
        paths = []
        for r in rings:
            s = _simplify_ring(r, tol)
            if len(s) >= 3:
                paths.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in s) + "Z")
        cx, cy = _centroid(main)
        shapes.append({"code": f["properties"]["shapeISO"], "d": "".join(paths), "x": round(cx, 1), "y": round(cy, 1)})
    shapes.sort(key=lambda s: s["code"])
    return {"width": round(width, 1), "height": round(height, 1), "shapes": shapes}


def build_map(geo_file: Path = GEO_FILE) -> dict[str, Any]:
    data = json.loads(geo_file.read_text(encoding="utf-8"))
    features = data["features"]
    codes = sorted(f["properties"]["shapeISO"] for f in features)
    if codes != sorted(GOUVERNORATS):
        raise ValueError(f"fond de carte : codes inattendus {codes}")
    grand_tunis = [f for f in features if f["properties"]["shapeISO"] in GRAND_TUNIS]
    return {
        "source": "geoBoundaries TUN ADM1 (OpenStreetMap, ODbL 1.0)",
        "pays": _project(features, WIDTH, tol=0.45, min_area=1.5),
        "grand_tunis": _project(grand_tunis, 150.0, tol=0.35, min_area=4.0),
    }


def write_map(out: Path = OUT_FILE) -> Path:
    out.write_text(json.dumps(build_map(), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    return out

"""Export de la rubrique « Cadre législatif et réglementaire ».

Un même texte peut être publié par plusieurs sources (CGA, FTUSA, jibaya.tn) et en deux langues. Les documents
sont rapprochés par leur référence officielle (type, numéro, année ou date ; intitulé pour un code). Dans une même
langue, une seule version est gardée : la plus à jour d'après les textes modificatifs qu'elle intègre, puis celle
dont le texte est lisible, puis celle du CGA (autorité de contrôle). Les versions écartées restent citées."""

from __future__ import annotations

import hashlib
import json
import re
import unicodedata
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from oat import textes
from oat.db import Store
from oat.sources import reglementation as rg

SOURCE_RANK = {rg.SID_CGA: 0, rg.SID_JIBAYA: 1, rg.SID_FTUSA: 2}
TYPE_THEME = {"norme": "normes_comptables", "note_commune": "fiscalite"}
_AVENANT = re.compile(r"^\s*(?:avenant|additif)\b|^\s*ملحق", re.I)
_MAJ_FR = re.compile(r"mis[e]?\s+[àa]\s+jour\s+(?:le\s+|au\s+|du\s+)?(\d{1,2})\s+([a-zéû]+)\s+(\d{4})", re.I)


def _slugify(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:70]


def _reference(row: dict[str, Any], blocs: list[dict[str, Any]]) -> textes.Reference:
    titre = str(row["titre"])
    langue = str(row["langue"])
    code = textes.detect_code(titre)
    if code is None and row["theme"] == "code_assurances" and len(blocs) > 150:
        code = "assurances"
    if code is None and row["source_id"] == rg.SID_JIBAYA and re.search(r"irpp|ضريبة على دخل", titre, re.I):
        code = "irpp_is"
    if code is not None:
        return textes.Reference(type="code", code=code)
    body = "\n".join(str(b["x"]) for b in blocs[:12])
    ref = textes.parse_reference(titre, langue, body)
    if _AVENANT.search(titre) and ref.type:
        return textes.Reference(type="avenant", numero=ref.numero, annee=ref.annee, date=ref.date)
    return ref


def _version(row: dict[str, Any], ref: textes.Reference, modifs: list[dict[str, Any]]) -> dict[str, Any]:
    """Date de la version : mise à jour annoncée par la source, sinon dernier texte modificatif intégré, sinon
    année du texte lui-même."""
    m = _MAJ_FR.search(str(row["titre"])) or _MAJ_FR.search(str(row["url"]).replace("_", " "))
    if m:
        month = textes.MOIS_FR.get(m.group(2).lower())
        if month:
            return {"annee": int(m.group(3)), "date": f"{int(m.group(3)):04d}-{month:02d}-{int(m.group(1)):02d}",
                    "base": "source"}
    years = [int(x["annee"]) for x in modifs if x.get("annee")]
    if years:
        return {"annee": max(years), "date": None, "base": "modificatifs"}
    if ref.annee:
        return {"annee": ref.annee, "date": ref.date, "base": "texte"}
    if row.get("date_source"):
        return {"annee": int(str(row["date_source"])[:4]), "date": row["date_source"], "base": "source"}
    return {"annee": None, "date": None, "base": None}


def _rank(v: dict[str, Any]) -> tuple[int, int, int, int]:
    return (-(v["version"]["annee"] or 0), 0 if v["lisible"] else 1, SOURCE_RANK.get(v["source_id"], 9),
            -v["nb_blocs"])


def _slug(key: str | None, titre: str, url: str, used: set[str]) -> str:
    if key and not key.startswith("url:"):
        base = _slugify(key.replace(":", "-"))
    else:
        base = _slugify(titre) or "texte"
        base = f"{base[:50]}-{hashlib.sha1(url.encode()).hexdigest()[:6]}"
    slug, n = base, 2
    while slug in used:
        slug, n = f"{base}-{n}", n + 1
    used.add(slug)
    return slug


def build_reglementation(store: Store, textes_dir: Path, now: datetime | None = None) -> dict[str, Any]:
    now = now or datetime.now(UTC)
    groups: dict[str, list[dict[str, Any]]] = {}
    for row in store.reg_rows():
        contenu = row.get("contenu") or {}
        blocs = list(contenu.get("blocs") or [])
        modifs = list(contenu.get("modificatifs") or [])
        ref = _reference(row, blocs)
        key = ref.cle or f"url:{row['url']}"
        groups.setdefault(key, []).append({
            "row": row, "ref": ref, "blocs": blocs, "source_id": row["source_id"], "url": row["url"],
            "langue": row["langue"], "lisible": bool(row["lisible"] and blocs), "nb_blocs": len(blocs),
            "modificatifs": modifs, "version": _version(row, ref, modifs),
        })

    textes_dir.mkdir(parents=True, exist_ok=True)
    written: set[str] = set()
    used: set[str] = set()
    docs: list[dict[str, Any]] = []
    for key in sorted(groups):
        members = groups[key]
        ref = members[0]["ref"]
        by_lang: dict[str, list[dict[str, Any]]] = {}
        for m in members:
            by_lang.setdefault(m["langue"], []).append(m)
        first = sorted(members, key=_rank)[0]
        slug = _slug(key, str(first["row"]["titre"]), first["url"], used)
        versions: dict[str, Any] = {}
        doublons: list[dict[str, Any]] = []
        titres: dict[str, str] = {}
        for langue, ms in sorted(by_lang.items()):
            best, *others = sorted(ms, key=_rank)
            row = best["row"]
            fichier = None
            if best["lisible"]:
                fichier = f"textes/{slug}.{langue}.json"
                payload = {"blocs": best["blocs"]}
                (textes_dir / f"{slug}.{langue}.json").write_text(
                    json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
                written.add(f"{slug}.{langue}.json")
            titres[langue] = (textes.CODE_TITLES[ref.code][0 if langue == "fr" else 1] if ref.code
                              else str(row["titre"]))
            versions[langue] = {
                "source_id": best["source_id"], "url": best["url"], "page": row["page_url"],
                "lisible": best["lisible"], "motif": None if best["lisible"] else (row["motif"] or "vide"),
                "pages": row["pages"], "nb_articles": sum(1 for b in best["blocs"] if b.get("t") == "a"),
                "nb_caracteres": sum(len(str(b.get("x", ""))) for b in best["blocs"]),
                "version": best["version"], "modificatifs": best["modificatifs"],
                "date_collecte": row["date_collecte"], "fichier": fichier,
            }
            for o in others:
                doublons.append({
                    "langue": langue, "source_id": o["source_id"], "url": o["url"],
                    "version_annee": o["version"]["annee"],
                    "raison": "version_plus_ancienne" if (o["version"]["annee"] or 0) < (best["version"]["annee"] or 0)
                    else ("texte_illisible" if not o["lisible"] and best["lisible"] else "meme_version"),
                })
        theme = TYPE_THEME.get(ref.type or "", "") or str(first["row"]["theme"])
        if ref.code == "irpp_is":
            theme = "fiscalite"
        docs.append({
            "slug": slug, "cle": None if key.startswith("url:") else key, "type": ref.type or "autre",
            "numero": ref.numero, "annee": ref.annee, "date": ref.date, "code": ref.code, "theme": theme,
            "titres": titres, "versions": versions, "doublons": doublons,
        })
    for f in textes_dir.glob("*.json"):
        if f.name not in written:
            f.unlink()

    def order(d: dict[str, Any]) -> tuple[int, int, str]:
        return (0 if d["type"] == "code" else 1, -(d["annee"] or 0), d["slug"])

    docs.sort(key=order)
    present = {d["code"] for d in docs if d["code"]}
    return {
        "date_export": now.isoformat(timespec="seconds"),
        "themes": {k: {"fr": v[0], "ar": v[1]} for k, v in rg.THEMES.items()},
        "documents": docs,
        "codes_manquants": [{"code": c, "fr": t[0], "ar": t[1]} for c, t in textes.CODE_TITLES.items()
                            if c not in present],
        "nb_doublons": sum(len(d["doublons"]) for d in docs),
    }


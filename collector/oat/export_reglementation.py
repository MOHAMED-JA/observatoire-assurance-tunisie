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
from collections import Counter
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from urllib.parse import unquote

from oat import relectures, textes, versions_textes
from oat.db import Store
from oat.sources import reglementation as rg

SOURCE_RANK = {rg.SID_CGA: 0, rg.SID_FINANCES: 1, rg.SID_JIBAYA: 1, rg.SID_TRANSPORT: 1, rg.SID_FTUSA: 2, rg.SID_BNA: 3,
               rg.SID_JORT_LAPRESSE: 3}
TYPE_THEME = {"norme": "normes_comptables", "note_commune": "fiscalite"}
_AVENANT = re.compile(r"^\s*(?:avenant|additif)\b|^\s*ملحق", re.I)
_MAJ_FR = re.compile(r"mis[e]?\s+[àa]\s+jour\s+(?:le\s+|au\s+|du\s+)?(\d{1,2})\s+([a-zéû]+)\s+(\d{4})", re.I)

# Le lien de la source n'a pour intitulé qu'un nom de fichier : intitulé lu en tête du document.
TITRES_LUS = {"https://www.ftusanet.org/wp-content/uploads/2023/10/Bonus-Malus-8-5-2019.pdf":
              "مقرر يتعلق بضبط نظام \"التخفيض والترفيع\" في تعريفة تأمين المسؤولية المدنية "
              "لأصحاب العربات البرية ذات محرك"}


def _slugify(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:70]


_NC_TITLE = re.compile(r"note\s+commune\s+(?:n\s*[°º]?\s*|num[ée]ro\s*)(\d{1,3})", re.I)
_NC_URL = re.compile(r"/nc(\d{1,3})_(\d{4})_|note-?commune-?n?[°º]?-?(\d{1,3})(?:-|\.pdf)", re.I)


def _note_commune(row: dict[str, Any]) -> textes.Reference | None:
    """Note commune de la direction générale des impôts : son numéro (intitulé ou nom du fichier) et la loi qu'elle
    commente. Deux notes qui commentent la même loi restent distinctes ; l'année n'est retenue que si la source la
    donne (nom du fichier `nc10_2008`)."""
    titre, url = str(row["titre"]), unquote(str(row["url"]))
    t, u = _NC_TITLE.search(titre), _NC_URL.search(url)
    if not t and not (u and row["theme"] == "fiscalite"):
        return None
    num = int(t.group(1)) if t else int(u.group(1) or u.group(3)) if u else None
    if num is None:
        return None
    year = int(u.group(2)) if u and u.group(2) else None
    commented = _NC_TITLE.sub(" ", titre)  # la loi commentée, pas la note elle-même
    commented = re.sub(r"^\W*(?:note\s+commune)?\W*", "", commented, flags=re.I)
    law = textes.parse_reference(commented, str(row["langue"]))
    key = f"note_commune:{num}:{law.cle}" if law.cle else (f"note_commune:{year}:{num}" if year else None)
    return textes.Reference(type="note_commune", numero=num, annee=year, cle_force=key)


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
    nc = _note_commune(row)
    if nc is not None:
        return nc
    ref = textes.parse_reference(titre, langue)
    if ref.cle is None:
        # Référence lue au début du texte : souvent celle de la loi dont le document reprend un article (loi de
        # finances), commune à plusieurs textes. Pour ne pas fusionner des textes différents, la clé inclut le
        # premier article repris ; sans article, le document n'est rapproché d'aucun autre.
        body = "\n".join(str(b["x"]) for b in blocs[:12])
        ref = textes.parse_reference("", langue, body)
        first = next((str(b.get("num")) for b in blocs if b.get("t") == "a"), None)
        if ref.cle:
            ref = textes.Reference(type=ref.type, numero=ref.numero, annee=ref.annee, date=ref.date,
                                   cle_force=f"{ref.cle}:art{first}" if first else f"url:{row['url']}")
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
    if row.get("date_source") and ref.type == "code":  # pour un autre texte, c'est la date de mise en ligne
        return {"annee": int(str(row["date_source"])[:4]), "date": row["date_source"], "base": "source"}
    return {"annee": None, "date": None, "base": None}


def _rank(v: dict[str, Any]) -> tuple[int, int, int, int, int]:
    # un document injoignable (lien mort) ne l'emporte jamais sur une copie lue
    return (1 if v["row"].get("motif") == "erreur" else 0, -(v["version"]["annee"] or 0),
            (1 if v["row"].get("motif") == "ocr" else 0) if v["lisible"] else 2, SOURCE_RANK.get(v["source_id"], 9),
            -v["nb_blocs"])


def _disposition(d: rg.Disposition, langue: str, blocs: list[dict[str, Any]]) -> dict[str, Any]:
    """Article signalé : position du bloc de l'article dans le texte publié (`bloc`, None si le découpage ne l'a
    pas trouvé : le résumé et le lien vers le PDF restent affichés)."""
    bloc = next((i for i, b in enumerate(blocs) if b.get("t") == "a" and str(b.get("num")) == d.num
                 and str(b.get("x", "")).lstrip().startswith(d.debut)), None)
    return {"langue": langue, "num": d.num, "bloc": bloc, "etiquette": {"fr": d.etiquette_fr, "ar": d.etiquette_ar},
            "resume": {"fr": d.fr, "ar": d.ar},
            "publication": {"fr": d.publication_fr, "ar": d.publication_ar}}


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


def _separer(members: list[dict[str, Any]]) -> list[list[dict[str, Any]]]:
    """Documents rapprochés par une référence lue dans leur corps : cette référence peut être celle d'un texte qu'ils
    citent tous (la loi du code des assurances, par exemple). Dans une même langue, deux documents qui ne partagent
    pas l'essentiel de leurs mots sont des textes différents et sont séparés. Un document d'une autre langue rejoint
    le texte dont il partage le plus de nombres (articles, numéros et années des textes cités)."""
    groupes: list[list[dict[str, Any]]] = []
    par_langue = Counter(m["langue"] for m in members)  # la langue qui a le plus de documents fixe les groupes
    for m in sorted(members, key=lambda m: (-par_langue[m["langue"]], m["langue"], _rank(m))):
        memes = [g for g in groupes for o in g if o["langue"] == m["langue"] and _meme_texte(o, m)]
        libres = [g for g in groupes if all(o["langue"] != m["langue"] for o in g)]
        if memes:
            memes[0].append(m)
        elif not libres:
            groupes.append([m])
        else:
            max(libres, key=lambda g: max(_nombres_communs(o, m) for o in g)).append(m)
    return sorted(groupes, key=lambda g: -len({m["langue"] for m in g}))  # l'adresse reste au texte bilingue


def _texte(m: dict[str, Any]) -> str:
    return " ".join(str(b.get("x") or "") for b in m["blocs"])


def _meme_texte(a: dict[str, Any], b: dict[str, Any]) -> bool:
    if not a["lisible"] or not b["lisible"]:
        return True  # rien ne permet de les distinguer : la référence commune fait foi
    fa, fb = versions_textes.forme(_texte(a)), versions_textes.forme(_texte(b))
    court, long = sorted((fa, fb), key=len)
    return versions_textes.couverture(court, long) >= 0.35


def _nombres_communs(a: dict[str, Any], b: dict[str, Any]) -> float:
    na, nb = (set(re.findall(r"\d{2,}", _texte(x))) for x in (a, b))
    return len(na & nb) / max(1, len(na | nb))


def _comparaisons(slug: str, langue: str, best: dict[str, Any], others: list[dict[str, Any]],
                  archives: list[dict[str, Any]], dossier: Path) -> list[dict[str, Any]]:
    """Comparaison article par article de la version retenue avec chaque version plus ancienne du même texte : copie
    d'une autre source, ou version que la source a remplacée à la même adresse."""
    anciennes = [{"blocs": o["blocs"], "source_id": o["source_id"], "url": o["url"], "annee": o["version"]["annee"],
                  "lue_le": o["row"]["date_collecte"], "remplacee_le": None}
                 for o in others if o["lisible"] and (o["version"]["annee"] or 0) < (best["version"]["annee"] or 0)]
    anciennes += [{"blocs": list(a["contenu"].get("blocs") or []), "source_id": best["source_id"], "url": a["url"],
                   "annee": None, "lue_le": a["date_collecte"], "remplacee_le": a["remplace_le"]} for a in archives]
    out: list[dict[str, Any]] = []
    for a in anciennes:
        arts = versions_textes.comparer(a.pop("blocs"), best["blocs"], langue)
        stats = Counter(x["statut"] for x in arts)
        if len(arts) < 2 or set(stats) <= {"identique", "graphie", "non_repere"}:
            continue
        nom = f"{slug}.{langue}{f'.{len(out) + 1}' if out else ''}.json"
        dossier.mkdir(parents=True, exist_ok=True)
        (dossier / nom).write_text(json.dumps({"articles": arts}, ensure_ascii=False, separators=(",", ":")),
                                   encoding="utf-8")
        out.append({"langue": langue, "fichier": f"textes/{dossier.name}/{nom}", "ancienne": a,
                    "recente": {"source_id": best["source_id"], "url": best["url"], "annee": best["version"]["annee"],
                                "lue_le": best["row"]["date_collecte"]},
                    "nb_articles": len(arts), "statuts": dict(sorted(stats.items()))})
    return out


def build_reglementation(store: Store, textes_dir: Path, now: datetime | None = None) -> dict[str, Any]:
    now = now or datetime.now(UTC)
    groups: dict[str, list[dict[str, Any]]] = {}
    for row in store.reg_rows():
        contenu = row.get("contenu") or {}
        modifs = list(contenu.get("modificatifs") or [])
        blocs, relu_le = relectures.appliquer(list(contenu.get("blocs") or []), str(row["url"]), row.get("sha256"))
        ref = _reference(row, blocs)
        key = ref.cle or f"url:{row['url']}"
        groups.setdefault(key, []).append({
            "row": row, "ref": ref, "blocs": blocs, "source_id": row["source_id"], "url": row["url"],
            "langue": row["langue"], "lisible": bool(row["lisible"] and blocs), "nb_blocs": len(blocs),
            "modificatifs": modifs, "version": _version(row, ref, modifs), "relu_le": relu_le,
        })
    for key in [k for k, g in groups.items() if len(g) > 1 and k.split(":")[-1].startswith("art")]:
        separes = _separer(groups[key])
        for n, g in enumerate(separes, 1):
            cle = key if n == 1 else f"{key}:texte{n}"
            groups[cle] = g
            if len(separes) > 1 and g[0]["ref"].type == "loi":
                # deux textes différents : la loi lue dans leur corps est une loi qu'ils citent, pas leur référence
                for m in g:
                    m["ref"] = textes.Reference(cle_force=cle)
                    m["version"] = _version(m["row"], m["ref"], m["modificatifs"])
    archives = store.reg_versions()
    comparaisons_dir = textes_dir / "comparaisons"
    for f in comparaisons_dir.glob("*.json"):
        f.unlink()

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
        dispositions: list[dict[str, Any]] = []
        comparaisons: list[dict[str, Any]] = []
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
                              else TITRES_LUS.get(best["url"], str(row["titre"])))
            versions[langue] = {
                "source_id": best["source_id"], "url": best["url"], "page": row["page_url"],
                "lisible": best["lisible"], "motif": None if best["lisible"] else (row["motif"] or "vide"),
                # texte reconnu par OCR (document numérisé) : erreurs de reconnaissance possibles, le PDF fait foi
                "ocr": bool(best["lisible"] and row["motif"] == "ocr"),
                # passages relus à l'œil sur l'image du PDF (data/reference/relectures.json)
                **({"relu_le": best["relu_le"]} if best["lisible"] and best["relu_le"] else {}),
                "pages": row["pages"], "nb_articles": sum(1 for b in best["blocs"] if b.get("t") == "a"),
                "nb_caracteres": sum(len(str(b.get("x", ""))) for b in best["blocs"]),
                "version": best["version"], "modificatifs": best["modificatifs"],
                "date_collecte": row["date_collecte"], "fichier": fichier,
            }
            disp = rg.DISPOSITIONS.get(best["url"])
            if disp is not None:
                dispositions.append(_disposition(disp, langue, best["blocs"] if best["lisible"] else []))
            if best["lisible"]:
                comparaisons += _comparaisons(slug, langue, best, others, archives.get(best["url"], []),
                                              comparaisons_dir)
            for o in others:
                doublons.append({
                    "langue": langue, "source_id": o["source_id"], "url": o["url"],
                    "version_annee": o["version"]["annee"],
                    "raison": "lien_mort" if o["row"].get("motif") == "erreur"
                    else "version_plus_ancienne" if (o["version"]["annee"] or 0) < (best["version"]["annee"] or 0)
                    else ("texte_illisible" if not o["lisible"] and best["lisible"] else "meme_version"),
                })
        theme = TYPE_THEME.get(ref.type or "", "") or str(first["row"]["theme"])
        if ref.code == "irpp_is":
            theme = "fiscalite"
        docs.append({
            "slug": slug, "cle": None if key.startswith("url:") else key, "type": ref.type or "autre",
            "numero": ref.numero, "annee": ref.annee, "date": ref.date, "code": ref.code, "theme": theme,
            "titres": titres, "versions": versions, "doublons": doublons,
            **({"dispositions": dispositions} if dispositions else {}),
            **({"comparaisons": comparaisons} if comparaisons else {}),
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


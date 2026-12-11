"""Traduction automatique FR <-> AR des textes réglementaires (modèles libres OPUS-MT, Helsinki-NLP, Apache 2.0).

Lancé par la collecte (GitHub Actions) : seuls les textes publiés dans une seule langue sont traduits.
Chaque traduction est étiquetée « traduction automatique » et rattachée à l'empreinte du texte source :
si le texte source change, la traduction est refaite. Le travail reprend là où il s'est arrêté
(budget de temps par passage).

Usage : python traduire.py --site ../../web/public --data ../../data/public --models models --minutes 15
"""
from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import sys
import time
from datetime import UTC, datetime
from pathlib import Path

MODELES = {"fr-ar": "Helsinki-NLP/opus-mt-fr-ar", "ar-fr": "Helsinki-NLP/opus-mt-ar-fr"}
MAX_CHARS = 380  # longueur maximale d'un segment envoyé au modèle
_SENT = re.compile(r"(?<=[.!?؟;:])\s+|\n+")


def segments(text: str) -> list[str]:
    """Découpe un paragraphe en phrases, elles-mêmes coupées en morceaux de MAX_CHARS au plus (sur les espaces)."""
    out: list[str] = []
    for s in _SENT.split(text):
        s = s.strip()
        while len(s) > MAX_CHARS:
            cut = s.rfind(" ", 0, MAX_CHARS)
            cut = cut if cut > MAX_CHARS // 2 else MAX_CHARS
            out.append(s[:cut].strip())
            s = s[cut:].strip()
        if s:
            out.append(s)
    return out


def a_traduire(text: str) -> bool:
    """Numéros, dates ou ponctuation seuls : recopiés tels quels."""
    return bool(re.search(r"[^\W\d_]{2,}", text))


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def candidats(data: Path) -> list[tuple[str, str, str]]:
    """(slug, langue source, fichier source) des textes publiés dans une seule langue."""
    reg = json.loads((data / "reglementation.json").read_text(encoding="utf-8"))
    out = []
    for doc in reg["documents"]:
        fichiers = {lang: v["fichier"] for lang, v in doc["versions"].items() if v.get("fichier")}
        if len(fichiers) == 1:
            (lang, fichier), = fichiers.items()
            out.append((doc["slug"], lang, fichier))
    return out


class Traducteur:
    def __init__(self, models: Path, paire: str):
        import ctranslate2
        import sentencepiece as spm

        d = models / f"opus-mt-{paire}"
        self.tr = ctranslate2.Translator(str(d), device="cpu", compute_type="int8")
        self.src = spm.SentencePieceProcessor(model_file=str(d / "source.spm"))
        self.tgt = spm.SentencePieceProcessor(model_file=str(d / "target.spm"))

    def __call__(self, phrases: list[str], beam: int = 2, n: int = 1) -> list[list[str]]:
        """n meilleures traductions de chaque phrase."""
        toks = [self.src.encode(p, out_type=str) + ["</s>"] for p in phrases]
        res = self.tr.translate_batch(toks, beam_size=max(beam, n), num_hypotheses=n, max_batch_size=32,
                                      max_decoding_length=400, repetition_penalty=1.2, no_repeat_ngram_size=4)
        return [[html.unescape(self.tgt.decode([w for w in h if w != "</s>"])).strip() for h in r.hypotheses] for r in res]


_NUM = re.compile(r"\d+(?:[.,]\d+)*")
_MARK = re.compile(r"\[\s*(\d+)\s*\]?")


def masquer(seg: str) -> tuple[str, list[str]]:
    """Remplace chaque nombre par un repère [i] : le modèle déforme les chiffres (ordre inversé, chiffres indiens)."""
    nums: list[str] = []

    def rep(m: re.Match[str]) -> str:
        nums.append(m.group(0))
        return f"[{len(nums) - 1}]"

    return _NUM.sub(rep, seg.replace("[", "(").replace("]", ")")), nums


def restituer(trad: str, nums: list[str]) -> str | None:
    """Remet les nombres d'origine ; None si un repère manque, est en double ou si un chiffre est apparu."""
    vus: list[int] = []

    def rep(m: re.Match[str]) -> str:
        i = int(m.group(1))
        vus.append(i)
        if i >= len(nums):
            return m.group(0)
        # crochet fermant avalé par le modèle (« [2 mars] ») : garder l'espace après le nombre
        return nums[i] + ("" if m.group(0).endswith("]") else " ")

    out = re.sub(r" {2,}", " ", _MARK.sub(rep, trad).replace("]", "").replace("[", ""))
    if sorted(vus) != list(range(len(nums))):
        return None
    if sorted(_NUM.findall(out)) != sorted(nums):
        return None
    out = re.sub(r"&apos;?", "'", out)
    return re.sub(r"\s+'\s+", "'", out).strip()  # « l ' assurance » -> « l'assurance »


class Stats:
    def __init__(self) -> None:
        self.segments = 0
        self.gardes = 0


def couper(seg: str) -> tuple[str, str] | None:
    """Coupe un segment en deux, de préférence sur une virgule ou un tiret proche du milieu."""
    mid = len(seg) // 2
    for sep in (", ", "، ", " — ", " - ", " "):
        cands = [m.start() for m in re.finditer(re.escape(sep), seg)]
        if cands:
            k = min(cands, key=lambda c: abs(c - mid))
            if 20 < k < len(seg) - 20:
                return seg[:k + len(sep)].strip(), seg[k + len(sep):].strip()
    return None


def traduire_segment(seg: str, tr, st: Stats, essai: list[str] | None = None) -> str:
    m, nums = masquer(seg)
    hyps = essai if essai is not None else tr([m])[0]
    r = restituer(hyps[0], nums)
    if r is None:  # second essai : d'autres hypothèses du modèle
        r = next((x for x in (restituer(h, nums) for h in tr([m], beam=6, n=6)[0]) if x is not None), None)
    if r is None and len(seg) > 80 and (parts := couper(seg)):  # troisième essai : morceaux plus courts
        return " ".join(traduire_segment(p, tr, st) if a_traduire(p) else p for p in parts)
    if r is None:
        st.gardes += 1
        return f"⟦{seg}⟧"
    return r


def traduire_texte(texte: str, tr, stats: Stats | None = None) -> str:
    """Traduit un bloc ; les alinéas (\n) sont conservés. Un segment dont les nombres ne sont pas
    restitués à l'identique est laissé dans sa langue d'origine, entre « ⟦ ⟧ »."""
    st = stats or Stats()
    lignes = []
    for ligne in texte.split("\n"):
        segs = segments(ligne)
        idx = [i for i, s in enumerate(segs) if a_traduire(s)]
        premiers = tr([masquer(segs[i])[0] for i in idx]) if idx else []
        for i, hyps in zip(idx, premiers):
            st.segments += 1
            segs[i] = traduire_segment(segs[i], tr, st, hyps)
        lignes.append(" ".join(segs))
    return "\n".join(lignes)


def traduire_document(blocs: list[dict], tr, stats: Stats | None = None) -> list[dict]:
    out = []
    for b in blocs:
        nb = {k: v for k, v in b.items() if k != "x"}
        nb["x"] = traduire_texte(b.get("x", ""), tr, stats)
        out.append(nb)
    return out


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--site", type=Path, required=True)
    ap.add_argument("--data", type=Path, required=True)
    ap.add_argument("--models", type=Path, required=True)
    ap.add_argument("--minutes", type=float, default=15)
    ap.add_argument("--max", type=int, default=0, help="nombre maximal de textes (0 = sans limite)")
    a = ap.parse_args(argv)

    out_dir = a.site / "traductions"
    out_dir.mkdir(parents=True, exist_ok=True)
    fin = time.monotonic() + a.minutes * 60
    traducteurs: dict[str, Traducteur] = {}
    faits = restants = 0
    voulus: set[str] = set()
    for slug, src, fichier in sorted(candidats(a.data), key=lambda c: (a.site / c[2]).stat().st_size):
        cible = "ar" if src == "fr" else "fr"
        nom = f"{slug}.{src}-{cible}.json"
        voulus.add(nom)
        source = a.site / fichier
        empreinte = sha256(source)
        dest = out_dir / nom
        if dest.exists() and json.loads(dest.read_text(encoding="utf-8")).get("source_sha256") == empreinte:
            continue
        if time.monotonic() > fin or (a.max and faits >= a.max):
            restants += 1
            continue
        paire = f"{src}-{cible}"
        if paire not in traducteurs:
            traducteurs[paire] = Traducteur(a.models, paire)
        t0 = time.monotonic()
        blocs = json.loads(source.read_text(encoding="utf-8"))["blocs"]
        st = Stats()
        trad = traduire_document(blocs, traducteurs[paire], st)
        doc = {
            "traduction_automatique": True,
            "source": fichier, "source_sha256": empreinte,
            "langue_source": src, "langue": cible,
            "modele": MODELES[paire], "moteur": "CTranslate2 (int8)",
            "genere_le": datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "segments": st.segments, "segments_non_traduits": st.gardes,
            "blocs": trad,
        }
        dest.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        faits += 1
        print(f"{nom} : {len(blocs)} blocs, {st.gardes}/{st.segments} segments gardés, en {time.monotonic() - t0:.0f} s", flush=True)
    # traductions devenues inutiles (le texte officiel existe maintenant dans les deux langues)
    for f in out_dir.glob("*.json"):
        if f.name != "index.json" and f.name not in voulus:
            f.unlink()
    index = {}
    for f in sorted(out_dir.glob("*.json")):
        if f.name == "index.json":
            continue
        j = json.loads(f.read_text(encoding="utf-8"))
        index[j["source"]] = {"fichier": f"traductions/{f.name}", "langue": j["langue"], "modele": j["modele"], "genere_le": j["genere_le"],
                             "segments_non_traduits": j.get("segments_non_traduits", 0), "segments": j.get("segments", 0)}
    (out_dir / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{faits} texte(s) traduit(s), {restants} restant(s), {len(index)} traduction(s) publiée(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())

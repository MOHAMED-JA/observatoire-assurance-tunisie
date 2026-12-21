"""Assurance vie d'après le rapport annuel de la FTUSA (« Analyse par branche, L'assurance vie »).

Même principe que `auto_ftusa` : chaque édition donne trois exercices, la plus récente est retenue, sans réseau.

Contrôles :
- l'évolution imprimée après un montant doit correspondre au calcul entre deux valeurs lues ;
- compte d'exploitation de l'exercice : résultat = solde de souscription − frais de gestion + solde financier + solde
  de réassurance (à 0,05 MDT près), et les montants de la prose doivent égaler ceux du compte ; tout écart est
  noté. Les soldes de souscription et de réassurance ne servent qu'à ce contrôle : seule la première édition les
  imprime, ils ne suivent donc pas les révisions.
Rien n'est estimé : une valeur illisible reste non disponible."""

from __future__ import annotations

import re
import unicodedata
from pathlib import Path
from typing import Any

from oat.auto_ftusa import EV, Edition, _evolutions, assembler, editions

MD = r"\d{1,3}(?: ?\d{3})*[.,]\d{3}"            # « 1 148.186 », « 4199,404 »
CHAMPS = ("primes_emises", "prestations_payees", "variation_provision", "provision_mathematique", "frais_gestion",
          "solde_financier", "resultat_technique")


def _md(s: str) -> float:
    return float(s.replace(" ", "").replace(",", "."))


# Première valeur suivie ou non de son évolution, selon les éditions.
_LIGNE = rf"\s+({MD})(?:\s+{EV})?\s+({MD})\s+({EV})\s+({MD})\s+({EV})(?![\d,])"
LIGNES = {
    "prestations_payees": re.compile(r"Sinistres\s+payés\s+net\s+de\s+recours" + _LIGNE),
    "variation_provision": re.compile(r"provision\s+pour(?:\s+sinistres\s+à\s+payer)?" + _LIGNE, re.I),
    "provision_mathematique": re.compile(r"Provision mathématique" + _LIGNE),
}
_SUITE = (rf"\s+({MD}) ?MD(?: en (\d{{4}}))?,?\s+contre\s+({MD}) ?MD\s+en\s+(\d{{4}})\s+et\s+(?:de\s+)?({MD}) ?MD\s+"
          r"en\s+(\d{4})")
PHRASES = {
    "primes_emises": re.compile(r"primes émises de la branche assurance vie s'élève à" + _SUITE),
    "prestations_payees": re.compile(r"capitaux échus en \d{4} ont atteint le montant de" + _SUITE),
    "frais_gestion": re.compile(r"de la branche vie s'élèvent à" + _SUITE),
    "solde_financier": re.compile(r"solde financier dégage un résultat de" + _SUITE),
    "resultat_technique": re.compile(r"résultat technique(?: net)? est excédentaire de" + _SUITE),
}
COMPTE = {
    "solde_souscription": r"SOLDE DE SOUSCRIPTION",
    "frais_gestion": r"(?:SOLDE|CHARGE) DE GESTION",
    "solde_financier": r"SOLDE FINANCIERE?",
    "solde_reassurance": r"SOLDE DE R[ÉE]ASSURANCE \([^)]*\)",
    "resultat_technique": r"R[ÉE]SULTAT TECHNIQUE(?: NET)?",
}
TITRE = re.compile(r"primes émises de la branche assurance vie s'élève")


def _compte(page: str) -> dict[str, float]:
    out = {}
    for champ, rx in COMPTE.items():
        m = re.search(rx + r"\s+(-? ?\d{1,3}(?: \d{3}){1,3})(?!\d)", page)
        if m:
            out[champ] = float(m.group(1).replace(" ", "")) / 1e6
    return out


def lire(pages: list[str], annee: int) -> Edition:
    ed = Edition(annee)
    pages = [unicodedata.normalize("NFKC", p).replace("’", "'") for p in pages]
    debut = next((i for i, p in enumerate(pages) if TITRE.search(re.sub(r"\s+", " ", p))), None)
    if debut is None:
        return ed
    for i in range(debut, min(debut + 6, len(pages))):
        p, plat, no = pages[i], re.sub(r"\s+", " ", pages[i]), i + 1
        for champ, rx in PHRASES.items():
            m = rx.search(plat)
            if not m or (champ, annee) in ed.valeurs:
                continue
            # coquilles d'année (rapport 2012 : « 43,937 MD en 2010 et 34,667 MD en 2010 ») : l'ordre fait foi
            if [int(m.group(4)), int(m.group(6))] != [annee - 1, annee - 2]:
                ed.problemes.append(f"{champ} : exercices imprimés {m.group(4)} et {m.group(6)} au lieu de "
                                    f"{annee - 1} et {annee - 2} (p. {no})")
            for k, y in ((1, annee), (3, annee - 1), (5, annee - 2)):
                ed.valeurs[champ, y] = (_md(m.group(k)), no)
        for champ, rx in LIGNES.items():
            m = rx.search(p)
            if not m:
                continue
            vals = [_md(m.group(k)) for k in (1, 2, 4)]
            evs = [0.0] + [_md(m.group(k)) for k in (3, 5)]
            for k, bon in enumerate(_evolutions(vals, evs, champ, ed)):
                cle = (champ, annee - 2 + k)
                if not bon:
                    continue
                if cle in ed.valeurs and abs(ed.valeurs[cle][0] - vals[k]) > 0.002:
                    ed.problemes.append(f"{champ} {cle[1]} : {ed.valeurs[cle][0]} dans le texte, {vals[k]} au tableau")
                ed.valeurs[cle] = (vals[k], no)
        c = _compte(p)
        if len(c) == len(COMPTE):
            _controle_compte(ed, c, no)
    return ed


def _controle_compte(ed: Edition, c: dict[str, float], no: int) -> None:
    y = ed.rapport_annee
    prose = ed.valeurs.get(("frais_gestion", y))
    frais = prose[0] if prose else -c["frais_gestion"]
    if abs(frais + c["frais_gestion"]) > 0.05:
        ed.problemes.append(f"frais de gestion {y} : {frais} dans le texte, "
                            f"{-c['frais_gestion']:.3f} au compte (p. {no})")
    ecart = c["solde_souscription"] - frais + c["solde_financier"] + c["solde_reassurance"] - c["resultat_technique"]
    if abs(ecart) > 0.05:
        ed.problemes.append(f"compte d'exploitation {y} : écart de {ecart:.3f} MDT (p. {no})")
    for champ in ("solde_financier", "resultat_technique"):
        prose = ed.valeurs.get((champ, y))
        if prose is None:
            ed.valeurs[champ, y] = (c[champ], no)
        elif abs(prose[0] - c[champ]) > 0.05:
            ed.problemes.append(f"{champ} {y} : {prose[0]} dans le texte, {c[champ]:.3f} au compte (p. {no})")


def build(rapports_dir: Path) -> dict[str, Any]:
    """Bloc `vie` de market.json."""
    eds = editions(rapports_dir, lire)
    return {
        "source_id": "ftusa_secteur",
        "methode": ("Rapport annuel de la FTUSA, chapitre « L'assurance vie » : chaque édition donne trois exercices, "
                    "la plus récente est retenue. Les évolutions imprimées et le compte d'exploitation sont "
                    "recalculés ; une valeur en échec est écartée. Montants en millions de dinars."),
        "annees": assembler(eds, CHAMPS),
        "rapports": {str(e.rapport_annee): e.url for e in eds},
        "problemes": [{"rapport": e.rapport_annee, "message": m} for e in eds for m in e.problemes],
    }

"""Collecte des publications périodiques : CMF (trimestriel, par société) et CGA (annuel, marché)."""

from __future__ import annotations

import hashlib
import json
import logging
import re
from collections.abc import Mapping
from dataclasses import dataclass, replace
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from functools import cached_property, partial
from pathlib import Path
from typing import Any

from oat import (
    acaps,
    algerie_cna,
    algerie_societes,
    annexes,
    annexes_relevees,
    config,
    etats_financiers,
    lois_finances,
    ocr,
    personnel,
    rapports_texte,
    secteur,
    secteur_branches,
    takaful_ar,
    textes,
)
from oat.catalog import RELECTURE_JOURS
from oat.collect import Collector, SourceOutcome
from oat.db import now_iso
from oat.http import FetchError, FetchResult
from oat.referentiel import bourse_indicator_def, company_key, ef_indicator_def, ef_note_indicator_def
from oat.sources import (
    StructureChanged,
    bourse_tunis,
    cga,
    cga_actualites,
    cga_agents,
    cmf,
    cmf_emetteurs,
    cmf_etats,
    ftusa,
    logos,
    reglementation,
    sites_rapports,
)
from oat.sources import actualites as actus
from oat.sources.cmf import Publication
from oat.sources.cmf_etats import StatementDoc
from oat.sources.reglementation import Candidat
from oat.sources.sites_rapports import SiteReport

log = logging.getLogger("oat")

# À incrémenter quand le parseur CMF progresse : les documents refusés seront relus automatiquement.
CMF_PARSER_VERSION = 2
# Idem pour la lecture des états financiers annuels (documents en échec, partiels ou en quarantaine relus).
EF_PARSER_VERSION = 19  # 5 : capitaux propres hors modèle, codes coupés, colonne nette de l'actif, espaces des nombres
#                        6 : disponibilités (AC71) et autres dettes (PA6), ratio de liquidité ; documents relus
#                            depuis la copie archivée, sans nouveau téléchargement
#                        7 : résultats techniques non-vie (RTNV) et vie (RTV) publiés séparément
#                        8 : créances (AC6), actifs corporels d'exploitation (AC2), impôt sur le résultat (CHNT4)
#                        9 : provisions d'assurance vie (PA32) et part des réassureurs (AC52)
#                        10 : primes et sinistres de l'assurance vie (PRV1, PRV11, CHV1 + CHV2)
#                        11 : valeurs brutes des actifs incorporels et corporels (AC1, AC2) ; notes : effectif,
#                             charges de personnel, total des charges par nature (`oat.personnel`)
#                        12 : primes acquises et charges de sinistres nettes de réassurance, vie et non-vie
#                             (colonne « opérations nettes », contrôlée par brut ± cessions = net) ; négatifs
#                             entre chevrons « <…> » (ASTREE, UIB, GAT Vie) ; en-têtes imprimés « 0 » au-dessus de
#                             sous-postes chiffrés (somme des sous-postes)
#                        13 : états de surplus ou déficit takaful (PRG/CHG général, PRF/CHF familial :
#                             contributions et sinistres, bruts et nets) ; montants imprimés entre les deux moitiés
#                             d'un libellé coupé (« PRG12 … primes », chiffres, « non acquises »)
#                        14 : signes moins imprimés au bord gauche de la case (COMAR 2025), sous contrôle du
#                             résultat technique imprimé
#                        15 : actif du bilan inséré en image, relevé et contrôlé (BH 2023, `oat.annexes_relevees`)
#                        16 : lignes sans code du modèle reconnues par leur libellé dans l'état dont la page porte le
#                             titre (GAT, ASTREE, Lloyd), code collé au libellé, montants imprimés au-dessus de leur
#                             libellé, renvois de note en fin de libellé ; états entièrement scannés relevés et
#                             contrôlés (STAR 2023, Lloyd Vie 2023) ; les PDF trop lourds pour être archivés sont
#                             retéléchargés pour être relus
#                        17 : placements bruts (AC3), produits bruts des placements (PRNT1 + PRV2), participation
#                             aux bénéfices vie (CHV3), pour le choix de la formule du benchmark
#                        18 : charges des placements (CHNT1 + CHV9)
#                        19 : états en image relevés (BNA, COTUNACE, UIB, Al Baraka) ; état de l'opérateur takaful
#                             (impôt, frais, placements) ; postes de détail (capital, frais d'acquisition et
#                             d'administration, solde de réassurance, créances et dettes des réassureurs, provisions
#                             pour sinistres, structure des placements)
EF_COMPLEMENT_VERSION = 19  # documents déjà lus (« ok ») relus une fois pour les postes complémentaires
ANNEXE_VERSION = 8  # 1 : lecteur de l'annexe 13 ; 2 : case vide placée par primes acquises = émises + variation ;
# 3 : montants coupés sur deux lignes, libellés autour des montants, en-têtes numérotés (CARTE), tirets-zéros
# 4 : titre « Non‐Vie » au trait d'union typographique (STAR 2022) ; annexe en image lue par OCR (STAR 2023)
# 5 : annexe en image trop peu nette pour l'OCR (STAR 2025) : relevé contrôlé (`oat.annexes_relevees`)
# 6 : part des réassureurs dans les primes acquises (libellés STAR, GAT, Maghrebia), émises et non acquises ;
#     relevés STAR 2023, ASTREE 2023, CARTE 2023
# 8 : relevés BNA 2022-2024, ASTREE 2022, Lloyd 2022 ; annexe 15 des compagnies takaful (2022-2025)
RELECTURE_TELECHARGEMENTS = 15  # états financiers sans copie archivée (PDF trop lourds) retéléchargés par passage
ANNEXE_OCR_PAR_PASSAGE = 10  # annexes en image lues par OCR par passage (quelques secondes par page, 8 pages au plus)
ANNEXE_DEPUIS = 2021  # exercices dont l'annexe 13 est lue (benchmark dès 2023 : N-1 et charge moyenne sur 3 ans)


def _with_respaced(text: str, ext: etats_financiers.Extraction, fin: str = "31/12") -> etats_financiers.Extraction:
    """Lecture de secours d'une couche texte aux espaces mal placés dans les nombres : retenue seulement si elle
    passe tous les contrôles, donne le total du bilan et apporte plus de postes que la lecture normale."""
    entier = bool(ext.values) and not ext.problems and etats_financiers.complete(ext.values)
    if entier and "IS" in ext.values:
        return ext
    alt = etats_financiers.lire(etats_financiers.respaced(text), fin=fin)
    if entier:
        # seul l'impôt manque : repris de l'autre lecture si elle est sans anomalie et donne les mêmes montants
        communs = set(ext.values) & set(alt.values)
        if "IS" in alt.values and not alt.problems and len(communs) >= len(ext.values) - 1 \
                and all(ext.values[k] == alt.values[k] for k in communs):
            for k in ("IS", "RAI"):
                ext.values[k] = alt.values[k]
                if k in alt.pages:
                    ext.pages[k] = alt.pages[k]
            ext.notes = [n for n in ext.notes if not n.startswith("impôt sur le résultat")]
            ext.notes.append("impôt sur le résultat : espace mal placé dans la couche texte du PDF, chiffres recollés, "
                             "égalité résultat avant impôt, impôt, résultat après impôt vérifiée")
        return ext
    if alt.values and not alt.problems and "TA" in alt.values and _nb_base(alt) > _nb_base(ext):
        alt.notes.append("nombres aux espaces mal placés dans la couche texte du PDF : chiffres recollés, "
                         "contrôles comptables réussis")
        return alt
    return ext


def _nb_base(ext: etats_financiers.Extraction) -> int:
    """Nombre de postes de base lus : c'est lui qui départage deux lectures (les postes complémentaires non)."""
    return len(etats_financiers.POSTES_BASE & set(ext.values))


def interim_plausibility(s1: dict[str, Decimal], annuel: dict[str, Decimal]) -> list[str]:
    """Vraisemblance des chiffres d'un semestre : une colonne mal lue (exercice précédent, autre état) donne des
    montants hors de proportion. Primes du semestre entre 20 % et 120 % de celles du dernier exercice publié,
    total du bilan entre la moitié et le double, charge de sinistres entre 10 % et 200 % des primes acquises."""
    out = []
    ca, ca_n1 = s1.get("CA"), annuel.get("CA")
    if ca is not None and ca_n1 and ca_n1 > 0 and not (Decimal("0.2") <= ca / ca_n1 <= Decimal("1.2")):
        out.append(f"primes du semestre {ca} hors de proportion avec celles du dernier exercice {ca_n1}")
    ta, ta_n1 = s1.get("TA"), annuel.get("TA")
    if ta is not None and ta_n1 and ta_n1 > 0 and not (Decimal("0.5") <= ta / ta_n1 <= Decimal("2")):
        out.append(f"total du bilan {ta} hors de proportion avec celui du dernier exercice {ta_n1}")
    cs, pa = s1.get("CS"), s1.get("PA")
    if cs is not None and pa and pa > 0 and not (Decimal("0.1") <= cs / pa <= Decimal("2")):
        out.append(f"charge de sinistres {cs} hors de proportion avec les primes acquises {pa}")
    return out
# Pages de liste lues au plus par société lors du balayage mensuel des états financiers.
SWEEP_MAX_PAGES = 10


# Textes réglementaires illisibles relus par OCR à chaque passage du lundi, par source (une à deux minutes chacun).
REG_OCR_PAR_PASSAGE = 10


@dataclass
class PeriodicCollector(Collector):
    @cached_property
    def ocr_enabled(self) -> bool:
        """Tesseract (français et arabe) installé : les pages-images sont alors lues par OCR."""
        return ocr.available()

    # ------------------------------------------------------------------ CMF
    def cmf(self, pages: range = range(1), since_year: int | None = None,
            max_docs: int | None = 12) -> SourceOutcome:
        sid = "cmf_indic_trim"
        store = self.store

        def job(run_id: int) -> tuple[int, int, str | None]:
            pubs: list[Publication] = []
            for page in pages:
                listing = self._fetch(sid, cmf.list_page_url(page), conditional=False)
                found = cmf.parse_listing(listing.text())
                if not found:
                    break
                pubs.extend(p for p in found if since_year is None or p.annee >= since_year)
                if since_year is not None and all(p.annee < since_year for p in found):
                    break
            pubs = list({p.url_pdf: p for p in pubs}.values())  # la liste du CMF répète parfois un PDF
            # La liste filtrée « assurance » du CMF contient aussi des émetteurs d'autres secteurs (ELECTROSTAR,
            # 2006 à 2010) : ils sont écartés, et signalés.
            hors = sorted({p.societe for p in pubs if not cmf.is_insurer(p.societe)})
            if hors:
                self.alerts.add("info", sid, "publications ignorées (émetteurs hors assurance) : " + ", ".join(hors))
                pubs = [p for p in pubs if cmf.is_insurer(p.societe)]
            todo = []
            for p in pubs:
                known = store.cmf_document(p.url_pdf)
                if known is None or (known["statut"] == "echec" and known["parser_version"] < CMF_PARSER_VERSION):
                    todo.append(p)
            # les plus récents d'abord quand le nombre est limité, puis traitement chronologique
            todo.sort(key=lambda p: (p.date_publication, p.annee, p.trimestre))
            if max_docs is not None:
                todo = todo[-max_docs:] if max_docs else []
            added = quarantined = 0
            for pub in todo:
                a, q = self._cmf_document(pub, run_id)
                added += a
                quarantined += q
            latest = max((p.date_publication for p in pubs), default=None)
            return added, quarantined, latest.isoformat() if latest else None

        return self._run(sid, job)

    def _pdf_illisible(self, sid: str, label: str, exc: FetchError) -> None:
        """Un PDF du CMF n'a pas pu être téléchargé. Un fichier absent du site (HTTP 404 ou 410, souvent un ancien
        dépôt dont le lien est cassé) n'est pas une panne de la collecte : simple information, pour que les vraies
        erreurs restent visibles. Dans les deux cas, nouvel essai au prochain passage."""
        if exc.reason in ("HTTP 404", "HTTP 410"):
            self.alerts.add("info", sid, f"{label} : PDF absent du site du CMF ({exc.reason}), nouvel essai au "
                                         "prochain passage")
        else:
            self.alerts.add("erreur", sid, f"{label} : PDF illisible ({exc.reason}), nouvel essai au prochain passage")

    def _cmf_document(self, pub: Publication, run_id: int) -> tuple[int, int]:
        sid = "cmf_indic_trim"
        store = self.store
        label = f"{pub.societe} T{pub.trimestre} {pub.annee}"
        try:
            res = self._fetch(sid, pub.url_pdf, conditional=False)
        except FetchError as exc:
            self._pdf_illisible(sid, label, exc)
            return 0, 0
        raw_id = store.store_raw(sid, res, pub.date_publication.isoformat())
        company_id = store.ensure_company(pub.societe)

        def record(statut: str, message: str | None, nb_valeurs: int) -> None:
            store.record_cmf_document(
                url=pub.url_pdf, societe=pub.societe, company_id=company_id, trimestre=pub.trimestre,
                annee=pub.annee, date_publication=pub.date_publication.isoformat(), sha256=res.sha256,
                parser_version=CMF_PARSER_VERSION, statut=statut, message=message, nb_valeurs=nb_valeurs)

        try:
            report = cmf.parse_report(cmf.pdf_to_text(res.content), pub.annee, pub.trimestre)
        except StructureChanged as exc:
            record("echec", exc.detail, 0)
            self.alerts.add("structure", sid, f"{label} : document non reconnu ({exc.detail}) — {pub.url_pdf}")
            return 0, 0

        added = quarantined = 0
        for ind, motif in report.sections_suspectes.items():
            payload: dict[str, object] = {"document": pub.url_pdf, "societe": pub.societe, "indicateur": ind,
                                          "periode": f"{pub.annee}-T{pub.trimestre}"}
            if store.add_quarantine("observations", payload, "somme_branches", {"detail": motif}, sid, run_id):
                quarantined += 1
                self.alerts.add("anomalie", sid, f"{label} : « {ind} » mis en quarantaine ({motif})")
        for cell in report.cells:
            if cell.indicateur in report.sections_suspectes:
                continue
            ind_id = store.ensure_indicator(cell.indicateur, cell.branche)
            outcome = store.upsert_observation(
                indicator_id=ind_id, company_id=company_id, periode=cell.periode, debut=cell.debut, fin=cell.fin,
                valeur=cell.valeur, source_id=sid, url_document=pub.url_pdf, hash_brut=res.sha256,
                raw_document_id=raw_id, page=cell.page, date_publication=pub.date_publication.isoformat(),
                run_id=run_id)
            if outcome in ("inserted", "revised"):
                added += 1
        store.commit()
        statut = "partiel" if report.sections_suspectes else "ok"
        msg = "; ".join(report.avertissements[:5]) or None
        record(statut, msg, len(report.cells))
        log.info("CMF %s : %d valeurs, %d nouvelles", label, len(report.cells), added)
        return added, quarantined

    # ------------------------------------------------------------------ CGA
    def cga(self) -> SourceOutcome:
        sid = "cga_stats"
        store = self.store

        def job(run_id: int) -> tuple[int, int, str | None]:
            added = quarantined = 0
            last_year = 0
            for page_id in cga.BRANCH_PAGES:
                url = cga.CGA_BASE.format(id=page_id)
                res = self._fetch(sid, url, conditional=False)
                raw_id = store.store_raw(sid, res)
                values, issues = cga.parse_branch_page(res.text(), page_id)
                bad = set()
                for issue in issues:
                    year, branch = issue.cle.split("/")
                    bad.add((int(year), branch))
                    payload: dict[str, object] = {"page": url, "cle": issue.cle, "total_publie": str(issue.total)}
                    if store.add_quarantine("observations", payload, "somme_branches",
                                            {"somme": str(issue.somme)}, sid, run_id):
                        quarantined += 1
                        self.alerts.add("anomalie", sid, f"CGA id={page_id} {issue.cle} : total publié "
                                                         f"{issue.total} ≠ somme {issue.somme}")
                for v in values:
                    last_year = max(last_year, v.annee)
                    if (v.annee, v.branche) in bad:
                        continue
                    ind_id = store.ensure_indicator(v.indicateur, v.branche)
                    if store.upsert_observation(
                            indicator_id=ind_id, company_id=None, periode=str(v.annee), debut=date(v.annee, 1, 1),
                            fin=date(v.annee, 12, 31), valeur=v.valeur, source_id=sid, url_document=res.url,
                            hash_brut=res.sha256, raw_document_id=raw_id, page=None, date_publication=None,
                            run_id=run_id) != "unchanged":
                        added += 1
                store.commit()

            url = cga.CGA_BASE.format(id=cga.COMPANY_PAGE)
            res = self._fetch(sid, url, conditional=False)
            raw_id = store.store_raw(sid, res)
            companies, _totals, issues = cga.parse_company_page(res.text())
            for issue in issues:
                payload = {"page": url, "cle": issue.cle, "total_publie": str(issue.total)}
                if store.add_quarantine("observations", payload, "somme_branches", {"somme": str(issue.somme)},
                                        sid, run_id):
                    quarantined += 1
                    self.alerts.add("anomalie", sid, f"CGA primes par société, {issue.cle} : total publié "
                                                     f"{issue.total} ≠ somme des sociétés {issue.somme} "
                                                     "(total non repris ; valeurs par société publiées)")
            ind_id = store.ensure_indicator("primes_nettes_societe", "total")
            for c in companies:
                company_id = store.ensure_company(c.societe, type_=cga.company_kind(c.specialite))
                if store.upsert_observation(
                        indicator_id=ind_id, company_id=company_id, periode=str(c.annee), debut=date(c.annee, 1, 1),
                        fin=date(c.annee, 12, 31), valeur=c.valeur, source_id=sid, url_document=res.url,
                        hash_brut=res.sha256, raw_document_id=raw_id, page=None, date_publication=None,
                        run_id=run_id) != "unchanged":
                    added += 1
            store.commit()
            return added, quarantined, f"{last_year}-12-31" if last_year else None

        return self._run(sid, job)

    # ------------------------------------------------------------------ FTUSA (veille)
    def ftusa(self) -> SourceOutcome:
        sid = "ftusa_rapport"
        store = self.store

        def job(run_id: int) -> tuple[int, int, str | None]:
            res = self._fetch(sid, ftusa.FTUSA_URL)
            if res.not_modified:
                return 0, 0, None
            reports = ftusa.parse_reports(res.text())
            known = store.conn.execute("SELECT COUNT(*) FROM news WHERE source_id=?", (sid,)).fetchone()[0]
            added = 0
            for r in reports:
                if store.add_news(titre=f"Rapport annuel de la FTUSA – exercice {r.annee}", source_id=sid,
                                  url=r.url, date_=None, categorie="publication"):
                    added += 1
                    if known:  # au premier passage, tout l'historique est nouveau : pas d'annonce
                        self.alerts.add("info", sid, f"nouveau rapport annuel FTUSA ({r.annee}) : {r.url}")
            return added, 0, f"{reports[-1].annee}-12-31"

        return self._run(sid, job)

    # ------------------------------------------------------------------ CMF : émetteurs
    def _report_news(self, sid: str, reports: list[cmf_emetteurs.AnnualReport], announce: bool) -> int:
        store = self.store
        keys, names = store.company_index()
        display = {int(r["id"]): str(r["nom"]) for r in store.conn.execute("SELECT id, nom FROM companies")}
        added = 0
        for r in reports:
            cid = cmf_emetteurs.match_company(r.societe, keys, names)
            if cid is None or cmf_emetteurs.misfiled(r.url):
                continue  # autre secteur, nom ambigu (banque homonyme) ou document mal classé : écarté
            exercice = str(r.annee) if r.annee else "(exercice non indiqué)"
            titre = f"Rapport annuel {exercice} – {display[cid]}"
            if store.add_news(titre=titre, source_id=sid, url=r.url, date_=None, categorie="publication",
                              company_id=cid):
                added += 1
                if announce:
                    self.alerts.add("info", sid, f"nouveau rapport annuel publié au CMF : {titre} — {r.url}")
        return added

    def cmf_emetteurs(self, pages: range = range(2)) -> list[SourceOutcome]:
        """Rapports annuels des assureurs (CMF) et statut « cotée » lu dans la liste APE du CMF."""
        store = self.store
        first_page: dict[str, str] = {}

        def reports_job(run_id: int) -> tuple[int, int, str | None]:
            sid = "cmf_rapports"
            known = store.conn.execute("SELECT COUNT(*) FROM news WHERE source_id=?", (sid,)).fetchone()[0]
            reports: list[cmf_emetteurs.AnnualReport] = []
            for page in pages:
                res = self._fetch(sid, cmf_emetteurs.list_page_url(page), conditional=False)
                if page == 0:
                    first_page["html"] = res.text()
                reports.extend(cmf_emetteurs.parse_reports(res.text()))
            added = self._report_news(sid, reports, announce=bool(known))
            latest = max((r.annee for r in reports if r.annee), default=None)
            return added, 0, f"{latest}-12-31" if latest else None

        def ape_job(run_id: int) -> tuple[int, int, str | None]:
            sid = "cmf_ape"
            html = first_page.get("html")
            if html is None:
                html = self._fetch(sid, cmf_emetteurs.RAPPORTS_URL, conditional=False).text()
            link = cmf_emetteurs.find_ape_link(html)
            if link is None:
                raise StructureChanged(sid, "lien « Sociétés et organismes faisant APE » introuvable (site du CMF)")
            if store.has_raw_url(link):
                return 0, 0, None  # liste déjà lue : le CMF change d'adresse à chaque mise à jour
            res = self._fetch(sid, link, conditional=False)
            store.store_raw(sid, res)
            ape = cmf_emetteurs.parse_ape(cmf.pdf_to_text(res.content))
            keys, _names = store.company_index()
            statuses, conflicts = cmf_emetteurs.listing_statuses(ape, keys)
            for name in conflicts:
                self.alerts.add("anomalie", sid, f"« {name} » figure dans les deux sections de la liste APE : "
                                                 "statut coté non modifié")
            changed = 0
            verifiee = ape.mise_a_jour.isoformat()
            for st in statuses:
                if store.set_listing(st.company_id, cotee=st.cotee, source_id=sid, verifiee_le=verifiee):
                    changed += 1
            listed = sorted(st.nom_cmf for st in statuses if st.cotee)
            log.info("CMF liste APE du %s : %d assureurs cotés (%s)", verifiee, len(listed), ", ".join(listed))
            return changed, 0, verifiee

        return [self._run("cmf_rapports", reports_job), self._run("cmf_ape", ape_job)]

    def cmf_rapports_backfill(self) -> SourceOutcome:
        """Historique des rapports annuels : une liste filtrée par société, pour chaque assureur reconnu."""
        store = self.store
        sid = "cmf_rapports"

        def job(run_id: int) -> tuple[int, int, str | None]:
            keys, names = store.company_index()
            html = self._fetch(sid, cmf_emetteurs.RAPPORTS_URL, conditional=False).text()
            options = [o for o in cmf_emetteurs.company_options(html)
                       if cmf_emetteurs.match_company(o, keys, names) is not None]
            reports: list[cmf_emetteurs.AnnualReport] = []
            for o in options:
                reports.extend(cmf_emetteurs.parse_reports(
                    self._fetch(sid, cmf_emetteurs.company_filter_url(o), conditional=False).text()))
            added = self._report_news(sid, reports, announce=False)
            latest = max((r.annee for r in reports if r.annee), default=None)
            return added, 0, f"{latest}-12-31" if latest else None

        return self._run(sid, job)

    # ------------------------------------------------------------------ CGA : rapports annuels (veille)
    def cga_rapports(self, archives: bool = False) -> SourceOutcome:
        store = self.store
        sid = "cga_rapports"

        def job(run_id: int) -> tuple[int, int, str | None]:
            known = store.conn.execute("SELECT COUNT(*) FROM news WHERE source_id=?", (sid,)).fetchone()[0]
            res = self._fetch(sid, cga_actualites.NEWS_URL, conditional=False)
            links = cga_actualites.parse_news_list(res.text())
            if archives:
                arch = self._fetch(sid, cga_actualites.ARCHIVE_URL, conditional=False).text()
                links += cga_actualites.parse_news_list(arch)
                for url in cga_actualites.archive_pages(arch):
                    links += cga_actualites.parse_news_list(self._fetch(sid, url, conditional=False).text())
            added, latest = 0, None
            for link in {n.news_id: n for n in links if cga_actualites.is_report_title(n.titre)}.values():
                if store.has_raw_url(link.url):
                    continue  # fiche déjà lue
                page = self._fetch(sid, link.url, conditional=False)
                store.store_raw(sid, page)
                rep = cga_actualites.parse_report_page(page.text(), link)
                titre = f"CGA – {rep.titre}"
                paru = rep.date_publication.isoformat() if rep.date_publication else None
                # rapport déjà relevé, sans date, sur la page « Rapports annuels » : l'annonce lui donne sa date
                if paru and store.conn.execute(
                        "UPDATE news SET date=? WHERE source_id=? AND titre=? AND date IS NULL",
                        (paru, sid, titre)).rowcount:
                    store.conn.commit()
                elif store.add_news(titre=titre, source_id=sid, url=rep.url_document,
                                  date_=paru, categorie="publication"):
                    added += 1
                    if known:
                        self.alerts.add("info", sid, f"nouveau rapport annuel du CGA : {rep.titre} — "
                                                     f"{rep.url_document}")
                if rep.date_publication and (latest is None or rep.date_publication > latest):
                    latest = rep.date_publication
            # page « Rapports annuels » (id=96) : tous les exercices ; un exercice déjà connu (par son
            # actualité, qui porte la date de publication) n'est pas ajouté une seconde fois
            listing = self._fetch(sid, cga_actualites.REPORTS_URL)
            if not listing.not_modified:
                store.store_raw(sid, listing)
                titles = [r[0] for r in store.conn.execute("SELECT titre FROM news WHERE source_id=?", (sid,))]
                years = {int(m.group(0)) for t in titles if (m := re.search(r"\b(?:19|20)\d{2}\b", t))}
                for lr in cga_actualites.parse_reports_list(listing.text()):
                    if lr.annee in years:
                        continue
                    if store.add_news(titre=f"CGA – {lr.titre}", source_id=sid, url=lr.url_document,
                                      date_=None, categorie="publication"):
                        added += 1
                        years.add(lr.annee)
                        if known:
                            self.alerts.add("info", sid, f"nouveau rapport annuel du CGA : {lr.titre} — "
                                                         f"{lr.url_document}")
            return added, 0, latest.isoformat() if latest else None

        return self._run(sid, job)

    # ------------------------------------------------------------------ actualités de la FTUSA et du CGA
    def actualites(self, out_dir: Path | None = None) -> list[SourceOutcome]:
        """Nouveaux articles seulement : titre, court extrait, photo réduite. Un article déjà lu n'est pas relu."""
        return [self._run(actus.SID_FTUSA, lambda _: self._actualites_ftusa(out_dir or config.ACTUALITES_DIR)),
                self._run(actus.SID_CGA, lambda _: self._actualites_cga(out_dir or config.ACTUALITES_DIR)),
                self._run(actus.SID_CMF, lambda _: self._communiques_cmf(out_dir or config.ACTUALITES_DIR))]

    def _actualites_nouvelles(self, sid: str, lues: list[actus.Actualite]) -> list[actus.Actualite]:
        connues = [(str(r["cle"]), str(r["titre"]), r["date"]) for r in self.store.conn.execute(
            "SELECT cle, titre, date FROM actualites WHERE source_id=?", (sid,))]
        cles = {c for c, _, _ in connues}
        out: list[actus.Actualite] = []
        for a in sorted(lues, key=lambda x: x.image is None):  # version avec photo d'abord
            if a.cle in cles or a.date is None or a.date < actus.DEPUIS:
                continue
            jour = a.date.isoformat()
            # au CMF, deux sociétés peuvent publier le même jour sous des titres presque identiques
            if sid != actus.SID_CMF and any(actus.meme_nouvelle(a.titre, jour, t, d) for _, t, d in connues):
                continue
            connues.append((a.cle, a.titre, jour))
            cles.add(a.cle)
            out.append(a)
        return out

    def _actualites_ftusa(self, target: Path) -> tuple[int, int, str | None]:
        sid = actus.SID_FTUSA
        lues = actus.parse_ftusa_list(self._fetch(sid, actus.FTUSA_LIST_URL, conditional=False).text())
        nouvelles = self._actualites_nouvelles(sid, lues)
        gardees = 0
        for a in nouvelles:
            fiche = self._fiche_actualite(sid, a.url)
            if fiche is None:
                continue
            extrait, photo = actus.parse_ftusa_article(fiche)
            self._garder_actualite(sid, a, extrait, None, [photo, a.image], target)
            gardees += 1
        return gardees, 0, max((a.date.isoformat() for a in lues if a.date), default=None)

    def _actualites_cga(self, target: Path) -> tuple[int, int, str | None]:
        sid = actus.SID_CGA

        def listes(urls: tuple[str, ...]) -> list[actus.Actualite]:
            return [a for u in urls
                    for a in actus.parse_cga_list(self._fetch(sid, u, conditional=False).text())]

        lues = listes(actus.CGA_LISTS_FR)
        nouvelles = self._actualites_nouvelles(sid, lues)
        arabe = {a.cle: a.titre for a in listes(actus.CGA_LISTS_AR)} if nouvelles else {}
        gardees = 0
        for a in nouvelles:
            fiche = self._fiche_actualite(sid, a.url)
            if fiche is None:
                continue
            try:
                extrait, photo = actus.parse_cga_article(fiche)
            except StructureChanged:  # fiche hors modèle : le titre et la vignette de la liste suffisent
                extrait = photo = None
            gardees += 1
            a = replace(a, titre=actus.titre_complet(a.titre, fiche))
            ar = arabe.get(a.cle)
            self._garder_actualite(sid, a, extrait, ar if ar and actus.langue(ar) == "ar" else None,
                                   [photo, a.image], target)
        return gardees, 0, max((a.date.isoformat() for a in lues if a.date), default=None)

    def _communiques_cmf(self, target: Path) -> tuple[int, int, str | None]:
        """Communiqués des assureurs, depuis le 1er janvier 2026 à la première lecture, puis la première page."""
        sid = actus.SID_CMF
        lus: list[actus.CommuniqueCmf] = []
        premiere = self.store.conn.execute("SELECT 1 FROM actualites WHERE source_id=?", (sid,)).fetchone() is None
        for n in range(actus.CMF_PAGES_MAX if premiere else 1):
            lus += actus.parse_cmf_list(self._fetch(sid, actus.cmf_list_url(n), conditional=False).text())
            if lus[-1].actu.date and lus[-1].actu.date < actus.CMF_DEPUIS:
                break
        index, noms = self.store.company_index()
        societes = {c.actu.cle: cid for c in lus
                    if (cid := cmf_emetteurs.match_company(c.societe, index, noms)) is not None}
        gardes = [c.actu for c in lus if c.actu.cle in societes and c.actu.date and c.actu.date >= actus.CMF_DEPUIS]
        ajoutes = 0
        for a in self._actualites_nouvelles(sid, gardes):
            fiche = self._fiche_actualite(sid, a.url)
            pdf = actus.parse_cmf_fiche(fiche) if fiche else None
            if pdf is None:
                continue
            try:
                texte = cmf.pdf_to_text(self._fetch(sid, pdf, conditional=False).content)
            except FetchError as exc:
                log.info("Communiqué %s non lu (%s), nouvel essai au prochain passage", pdf, exc.reason)
                continue
            intitule, extrait = actus.lire_communique(texte)
            self._garder_actualite(sid, replace(a, titre=intitule or a.titre, url=pdf), extrait, None, [], target,
                                   societes[a.cle])
            ajoutes += 1
        return ajoutes, 0, max((a.date.isoformat() for a in gardes if a.date), default=None)

    def _fiche_actualite(self, sid: str, url: str) -> str | None:
        """Page d'un article ; illisible aujourd'hui, elle est laissée au passage suivant sans bloquer les autres."""
        try:
            return self._fetch(sid, url, conditional=False).text()
        except FetchError as exc:
            log.info("Article %s non lu (%s), nouvel essai au prochain passage", url, exc.reason)
            return None

    def _garder_actualite(self, sid: str, a: actus.Actualite, extrait: str | None, titre_ar: str | None,
                          photos: list[str | None], target: Path, company_id: int | None = None) -> None:
        nom = adresse = None
        dims: tuple[int | None, int | None] = (None, None)
        for url in dict.fromkeys(p for p in photos if p):
            try:
                contenu = actus.reduire_photo(self._fetch(sid, url, conditional=False).content)
            except FetchError as exc:
                log.info("Photo %s non lue (%s)", url, exc.reason)
                continue
            if contenu:
                target.mkdir(parents=True, exist_ok=True)
                fichier = f"{sid.split('_')[0]}-{hashlib.sha256(a.cle.encode()).hexdigest()[:12]}.webp"
                (target / fichier).write_bytes(contenu)
                nom, adresse, dims = f"actualites/{fichier}", url, actus.taille(contenu)
                break
        self.store.conn.execute(
            """INSERT INTO actualites(source_id, cle, titre, titre_ar, langue, date, extrait, url, image, image_url,
                                      largeur, hauteur, avis, company_id, date_collecte)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(source_id, cle) DO NOTHING""",
            (sid, a.cle, a.titre, titre_ar, actus.langue(a.titre), a.date.isoformat() if a.date else None, extrait,
             a.url, nom, adresse, *dims, int(actus.est_avis(a.titre)), company_id, now_iso()))
        self.store.conn.commit()

    # ------------------------------------------------------------------ CGA : agents par gouvernorat
    def cga_agents(self, local: tuple[bytes, int, str] | None = None) -> SourceOutcome:
        """Annexe « Distribution géographique des agents d'assurance » des rapports annuels du CGA.

        Les rapports sont ceux de la veille `cga_rapports` (site du CGA ou fichier public Google Drive, selon
        l'année). Un rapport par passage : d'abord un exercice plus récent que le dernier lu, sinon un exercice
        manquant entre deux exercices lus (rapport 2023, par exemple), sauf s'il a déjà été mis en quarantaine.
        `local` = (contenu du PDF, exercice, adresse publique) permet de charger un rapport déjà téléchargé."""
        store = self.store
        sid = cga_agents.SID

        def job(run_id: int) -> tuple[int, int, str | None]:
            done = store.agents_years()
            if local is not None:
                content, annee, url = local
                res = FetchResult(url=url, status=200, content=content, content_type="application/pdf",
                                  fetched_at=datetime.now(UTC))
                return self._store_agents(sid, run_id, res, annee)
            reports = []
            for r in store.conn.execute("SELECT titre, url FROM news WHERE source_id='cga_rapports'"):
                y = re.search(r"(?:19|20)\d{2}", r["titre"])
                if y:
                    reports.append((int(y.group(0)), r["url"]))
            # en quarantaine : ne pas retélécharger chaque jour un tableau déjà refusé
            refused = {json.loads(r["payload"]).get("annee") for r in store.conn.execute(
                "SELECT payload FROM quarantine WHERE source_id=? AND cible='agents_repartition'", (sid,))}
            for annee, url in sorted(set(reports), reverse=True):
                # un exercice plus récent que le dernier lu, ou un exercice manquant entre deux exercices lus
                newer = not done or annee > max(done)
                gap = bool(done) and min(done) < annee < max(done) and annee not in done and annee not in refused
                if not (newer or gap):
                    continue
                dl = cga_agents.download_url(url)
                if dl is None:
                    self.alerts.add("info", sid, f"rapport {annee} du CGA : adresse non reconnue ({url})")
                    continue
                res = self._fetch(sid, dl, conditional=False)
                cga_agents.check_pdf(res.content, url)
                # La source citée est l'adresse publiée par le CGA, pas le lien technique de téléchargement.
                return self._store_agents(sid, run_id, replace(res, url=url), annee)
            return 0, 0, None

        return self._run(sid, job)

    def rapports_texte(self, max_docs: int | None = 2, out_dir: Path | None = None) -> SourceOutcome:
        """Texte intégral des rapports annuels du CGA et de la FTUSA (veille `cga_rapports`, `ftusa_rapport`) :
        chaque rapport est lu une fois (le plus récent d'abord), puis relu seulement si son adresse change."""
        sid = "rapports_texte"
        store = self.store
        target = out_dir or config.RAPPORTS_DIR

        def job(_run_id: int) -> tuple[int, int, str | None]:
            known = {r["url"] for r in store.conn.execute(
                "SELECT url FROM rapports_texte WHERE version >= ?", (rapports_texte.VERSION,))}
            todo = []
            for r in store.conn.execute(
                    "SELECT titre, url, source_id FROM news WHERE source_id IN ('cga_rapports', 'ftusa_rapport')"):
                y = re.search(r"(?:19|20)\d{2}", r["titre"])
                if y and r["url"] not in known:
                    todo.append((int(y.group(0)), r["source_id"], r["titre"], r["url"]))
            # un même exercice annoncé deux fois (liste et actualité) : une seule lecture
            seen: set[str] = set()
            items = []
            for annee, src, titre, url in sorted(todo, reverse=True):
                key = rapports_texte.slug(src, annee)
                if key not in seen and store.conn.execute(
                        "SELECT 1 FROM rapports_texte WHERE slug=? AND version >= ?",
                        (key, rapports_texte.VERSION)).fetchone() is None:
                    seen.add(key)
                    items.append((annee, src, titre, url))
            added = 0
            for annee, src, titre, url in items[:max_docs] if max_docs is not None else items:
                added += self._rapport_texte(sid, annee, src, titre, url, target)
            return added, 0, None

        return self._run(sid, job)

    def _rapport_texte(self, sid: str, annee: int, src: str, titre: str, url: str, target: Path) -> int:
        store = self.store
        key = rapports_texte.slug(src, annee)
        dl = cga_agents.download_url(url) or url
        try:
            res = self._fetch(sid, dl, conditional=False)
            cga_agents.check_pdf(res.content, url)
            pages = rapports_texte.clean_pages(cmf.pdf_to_text(res.content))
        except (FetchError, StructureChanged) as exc:
            self.alerts.add("info", sid, f"{titre} : texte non extrait ({exc}), nouvel essai au prochain passage")
            return 0
        ok = rapports_texte.readable(pages)
        summary = rapports_texte.synthese(pages) if ok else []
        if ok:
            target.mkdir(parents=True, exist_ok=True)
            (target / f"{key}.json").write_text(json.dumps(
                {"slug": key, "titre": titre, "annee": annee, "source_id": src, "url": url, "pages": pages},
                ensure_ascii=False, separators=(",", ":")), "utf-8")
        store.conn.execute(
            """INSERT INTO rapports_texte(url, slug, source_id, titre, annee, sha256, nb_pages, lisible, synthese,
               message, version, traite_le) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
               ON CONFLICT(slug) DO UPDATE SET url=excluded.url, sha256=excluded.sha256, nb_pages=excluded.nb_pages,
               lisible=excluded.lisible, synthese=excluded.synthese, message=excluded.message,
               version=excluded.version, traite_le=excluded.traite_le, titre=excluded.titre""",
            (url, key, src, titre, annee, res.sha256, len(pages), int(ok), json.dumps(summary, ensure_ascii=False),
             None if ok else "PDF sans texte (scanné) : recherche impossible", rapports_texte.VERSION,
             datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")))
        store.conn.commit()
        log.info("Rapport %s : %d pages, lisible=%s, %d phrases de synthèse", key, len(pages), ok, len(summary))
        return 1

    def secteur(self, max_docs: int | None = 2, cache_dir: Path | None = None) -> SourceOutcome:
        """Primes par société, taux de pénétration et prime par habitant tirés des rapports annuels de la FTUSA
        (déjà repérés par la veille et lus par `rapports_texte`) ; chaque rapport est lu une fois par version."""
        sid = "ftusa_secteur"
        store = self.store

        def job(_run_id: int) -> tuple[int, int, str | None]:
            done = {r["url"] for r in store.conn.execute(
                "SELECT url FROM secteur_rapports WHERE version >= ?", (secteur.VERSION,))}
            todo = [(r["annee"], r["slug"], r["url"]) for r in store.conn.execute(
                "SELECT annee, slug, url FROM rapports_texte WHERE source_id = 'ftusa_rapport' ORDER BY annee DESC")
                if r["url"] not in done]
            added = 0
            for annee, slug, url in todo[:max_docs] if max_docs is not None else todo:
                cached = cache_dir / f"{slug}.pdf" if cache_dir else None
                try:
                    if cached and cached.exists():
                        content = cached.read_bytes()
                    else:
                        res = self._fetch(sid, url, conditional=False)
                        cga_agents.check_pdf(res.content, url)
                        content = res.content
                    added += self._secteur_rapport(annee, url, content)
                except (FetchError, StructureChanged) as exc:
                    self.alerts.add("info", sid, f"Rapport FTUSA {annee} : non lu ({exc}), nouvel essai plus tard")
            return added, 0, None

        return self._run(sid, job)

    def _secteur_rapport(self, annee: int, url: str, content: bytes) -> int:
        store = self.store
        keys, _ = store.company_index()
        known = keys.keys()
        pages = secteur.layout_pages(content)
        rows: list[tuple[Any, ...]] = []
        message = None
        table = secteur.find_table(pages, annee)
        ocr_rows: set[int] = set()
        if table is None:
            message = "tableau des primes par société introuvable"
        else:
            missing = {i for i, r in enumerate(table.rows) if r.libelle is None}
            if missing and self.ocr_enabled:
                secteur.fill_names(table, secteur.ocr_lines(content, table.page),
                                   lambda n: secteur.label_key(n, company_key) in known)
                ocr_rows = {i for i in missing if table.rows[i].libelle is not None}
            secteur.check(table)
            message = "; ".join(table.problems) or None
            for year, col in table.columns.items():
                for i, (row, val) in enumerate(zip(table.rows, col, strict=True)):
                    if val <= 0:
                        continue
                    key = secteur.label_key(row.libelle or "", company_key)
                    rows.append(("primes_societe", year, key, row.libelle, keys.get(key), row.rang, str(val),
                                 "ocr" if i in ocr_rows else "texte", table.page))
        for code, found in (("penetration", secteur.penetration(pages)),
                            ("primes_par_habitant", secteur.densite(pages)),
                            ("primes_totales_md", secteur.chiffre_affaires(pages))):
            for year, (amount, page) in found.items():
                rows.append((code, year, "", None, None, None, str(amount), "texte", page))
        n = 0
        for year in (table.columns if table else {}):
            # un exercice du tableau par société vient en entier d'un même rapport : le plus récent qui le valide
            newer = store.conn.execute(
                "SELECT MAX(rapport_annee) FROM secteur_valeurs WHERE indicateur='primes_societe' AND annee=?",
                (year,)).fetchone()[0]
            if newer is not None and newer > annee:
                rows = [r for r in rows if not (r[0] == "primes_societe" and r[1] == year)]
            else:
                store.conn.execute("DELETE FROM secteur_valeurs WHERE indicateur='primes_societe' AND annee=?",
                                   (year,))
        for code, year, key, libelle, cid, rang, val, methode, page in rows:
            cur = store.conn.execute(
                """INSERT INTO secteur_valeurs(indicateur, annee, cle, libelle, company_id, rang, valeur, methode, url,
                   page, rapport_annee) VALUES (?,?,?,?,?,?,?,?,?,?,?)
                   ON CONFLICT(indicateur, annee, cle) DO UPDATE SET libelle=excluded.libelle,
                   company_id=excluded.company_id, rang=excluded.rang, valeur=excluded.valeur, methode=excluded.methode,
                   url=excluded.url, page=excluded.page, rapport_annee=excluded.rapport_annee
                   WHERE excluded.rapport_annee >= secteur_valeurs.rapport_annee""",
                (code, year, key, libelle, cid, rang, val, methode, url, page, annee))
            n += cur.rowcount
        branches = self._secteur_branches(annee, url, pages, keys, content)
        n += int(branches.pop("n"))
        store.conn.execute(
            """INSERT INTO secteur_rapports(url, rapport_annee, version, annees_parts, message, branches, traite_le)
               VALUES (?,?,?,?,?,?,?) ON CONFLICT(url) DO UPDATE SET version=excluded.version,
               annees_parts=excluded.annees_parts, message=excluded.message, branches=excluded.branches,
               traite_le=excluded.traite_le""",
            (url, annee, secteur.VERSION, json.dumps(sorted(table.columns) if table else []), message,
             json.dumps(branches, ensure_ascii=False), datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")))
        store.conn.commit()
        log.info("FTUSA %d : parts %s, %s", annee, sorted(table.columns) if table else [], message or "contrôles OK")
        return n

    def _secteur_branches(self, annee: int, url: str, pages: list[str], keys: dict[str, int],
                          content: bytes | None = None) -> dict[str, Any]:
        """Annexe « chiffre d'affaires par branche et par entreprise » : l'exercice du rapport, enregistré en entier
        seulement s'il passe les contrôles et si aucun rapport plus récent ne l'a déjà donné."""
        store = self.store
        t = secteur_branches.find_table(pages, content)
        info: dict[str, Any] = {"annee": annee, "page": t.page if t else None, "valide": bool(t and t.valide),
                                "problemes": t.problems if t else ["annexe par branche introuvable"],
                                "notes": t.notes if t else [], "n": 0}
        if t is None or not t.valide:
            return info
        newer = store.conn.execute("SELECT MAX(rapport_annee) FROM secteur_branches WHERE annee=?",
                                   (annee,)).fetchone()[0]
        if newer is not None and newer > annee:
            return info
        store.conn.execute("DELETE FROM secteur_branches WHERE annee=?", (annee,))
        lignes = [(secteur.label_key(r.libelle, company_key), r) for r in t.lignes]
        lignes.append(("_total", secteur_branches.Ligne("TOTAL", t.total)))
        for key, row in lignes:
            for branche, val in row.cells.items():
                if branche not in secteur_branches.BRANCH_KEYS and branche != "total_directes":
                    continue
                store.conn.execute(
                    """INSERT INTO secteur_branches(annee, cle, branche, libelle, company_id, valeur, methode, url,
                       page, rapport_annee) VALUES (?,?,?,?,?,?,?,?,?,?)""",
                    (annee, key, branche, row.libelle, keys.get(key), str(val), row.methode, url, t.page, annee))
                info["n"] += 1
        return info

    def _store_agents(self, sid: str, run_id: int, res: FetchResult, annee: int) -> tuple[int, int, str | None]:
        store = self.store
        raw_id = store.store_raw(sid, res)
        table = cga_agents.find_table(res.content)
        if table.issues:
            payload: dict[str, object] = {"url": res.url, "annee": annee, "page": table.page}
            store.add_quarantine("agents_repartition", payload, "somme_totaux", {"ecarts": table.issues}, sid, run_id)
            self.alerts.add("anomalie", sid,
                            f"agents {annee} (p. {table.page}) non repris : " + "; ".join(table.issues))
            return 0, 1, None
        keys, _ = store.company_index()
        by_squash = {cga_agents.squash(k): cid for k, cid in keys.items()}
        rows: list[tuple[str, int | None, str, int]] = []
        for name, govs in table.societes:
            cid = keys.get(company_key(name)) or by_squash.get(cga_agents.squash(company_key(name)))
            if cid is None:
                self.alerts.add("info", sid, f"agents {annee} : société « {name} » non reliée au référentiel")
            rows.extend((name, cid, code, n) for code, n in govs.items())
        added = store.replace_agents(annee=annee, rows=rows, total=table.total, source_id=sid, url_document=res.url,
                                     page=table.page, hash_brut=res.sha256, raw_document_id=raw_id)
        return added, 0, f"{annee}-12-31"

    # ------------------------------------------------------------------ cadre législatif et réglementaire
    def reglementation(self, *, max_docs: int | None = 40, cache_dir: Path | None = None,
                       recheck_days: int = 60, sids: tuple[str, ...] | None = None) -> list[SourceOutcome]:
        """Textes du CGA, de la FTUSA, de jibaya.tn, du ministère du Transport et du ministère des Finances (lois
        de finances) : pages de rubrique lues à chaque passage, documents nouveaux téléchargés et extraits ; les
        documents connus sont revérifiés (requête conditionnelle) après `recheck_days` jours. `max_docs` borne le
        nombre de téléchargements par source et par passage. `sids` : sources à lire (toutes par défaut).
        `cache_dir` : dossier de PDF déjà téléchargés (nom de fichier = dernier segment de l'adresse)."""
        rg = reglementation
        outs: list[SourceOutcome] = []
        for sid in sids or (rg.SID_CGA, rg.SID_FTUSA, rg.SID_JIBAYA, rg.SID_TRANSPORT, rg.SID_BNA, rg.SID_FINANCES,
                            rg.SID_JORT_LAPRESSE):
            job = partial(self._reg_job, sid, max_docs=max_docs, cache_dir=cache_dir, recheck_days=recheck_days)
            outs.append(self._run(sid, job))
        return outs

    def _reg_job(self, sid: str, _run_id: int, *, max_docs: int | None, cache_dir: Path | None,
                 recheck_days: int) -> tuple[int, int, str | None]:
        return self._reglementation_source(sid, max_docs=max_docs, cache_dir=cache_dir, recheck_days=recheck_days)

    def _reg_candidates(self, sid: str) -> tuple[list[Candidat], int]:
        rg = reglementation
        found: list[Candidat] = []
        failures = 0
        pages = 0
        fixed = [Candidat(s, rg.PAGES_FIXES.get(url, url), theme, langue, titre, url)
                 for s, url, langue, theme, titre in rg.DOCUMENTS_FIXES if s == sid]
        if sid == rg.SID_JORT_LAPRESSE:
            return fixed + self._presse_lf(), 0
        if sid == rg.SID_JIBAYA:
            for query, theme in rg.JIBAYA_SEARCHES:
                for langue in ("fr", "ar"):
                    pages += 1
                    try:
                        res = self._fetch(sid, rg.jibaya_api(langue, query), conditional=False)
                    except FetchError as exc:
                        failures += 1
                        self.alerts.add("info", sid, f"recherche « {query} » ({langue}) : {exc.reason}")
                        continue
                    found.extend(rg.parse_jibaya(res.text("utf-8"), langue, query, theme))
        else:
            for rub in (r for r in rg.RUBRIQUES if r.source_id == sid):
                pages += 1
                try:
                    res = self._fetch(sid, rub.url, conditional=False)
                except FetchError as exc:
                    failures += 1
                    self.alerts.add("info", sid, f"page {rub.url} : {exc.reason}")
                    continue
                parse = {rg.SID_CGA: rg.parse_cga, rg.SID_TRANSPORT: rg.parse_transport,
                         rg.SID_FINANCES: rg.parse_finances}.get(sid, rg.parse_ftusa)
                items = parse(res.text("utf-8"), rub)
                found.extend(items)
                self.store.reg_mark_absent(rub.url, {c.url for c in items})
        if pages and failures == pages and not fixed:
            raise FetchError(sid, "aucune page de rubrique n'a pu être lue")
        # documents à adresse fixe en tête : prioritaires sur une même adresse trouvée dans une rubrique
        return fixed + found, failures

    def _presse_lf(self) -> list[Candidat]:
        """PDF des lois de finances mis en ligne par La Presse (articles des 48 dernières heures). Une page
        illisible est signalée sans faire échouer la source : la copie déjà enregistrée reste publiée."""
        rg = reglementation
        sid = rg.SID_JORT_LAPRESSE
        try:
            articles = rg.parse_presse_sitemap(self._fetch(sid, rg.PRESSE_SITEMAP, conditional=False).text("utf-8"))
        except (FetchError, StructureChanged) as exc:
            why = exc.reason if isinstance(exc, FetchError) else exc.detail
            self.alerts.add("info", sid, f"plan des articles récents : {why}")
            return []
        found: list[Candidat] = []
        for url, _titre, annee in articles:
            try:
                res = self._fetch(sid, url, conditional=False)
            except FetchError as exc:
                self.alerts.add("info", sid, f"article {url} : {exc.reason}")
                continue
            found.extend(rg.parse_presse_article(res.text("utf-8"), url, annee))
        return found

    def _reglementation_source(self, sid: str, *, max_docs: int | None, cache_dir: Path | None,
                               recheck_days: int) -> tuple[int, int, str | None]:
        store = self.store
        candidates, _ = self._reg_candidates(sid)
        known = store.reg_known()
        changed = 0
        # un même document peut être lié depuis plusieurs pages : la première occurrence suffit
        unique: dict[str, Candidat] = {}
        for c in candidates:
            unique.setdefault(c.url, c)
        today = datetime.now(UTC)
        todo: list[tuple[int, str, Candidat]] = []
        for c in unique.values():
            if c.inline:
                ext = textes.Extraction(langue=c.langue, blocs=textes.structure(c.items or [], c.langue))
                changed += store.reg_upsert(**self._reg_payload(c, ext, None))
                continue
            row = known.get(c.url)
            if row is None:
                todo.append((0, "", c))
                continue
            age = (today - datetime.fromisoformat(row["date_collecte"])).days
            if self._reg_stale(row):
                todo.append((1, "", c))  # lu par une version antérieure de l'extraction (ou sans OCR) : à relire
            elif age >= recheck_days:
                todo.append((1, row["date_collecte"], c))
            else:
                store.reg_seen(c.url, titre=c.titre, theme=c.theme, page_url=c.page_url)
        todo.sort(key=lambda t: (t[0], t[1]))
        ocr_left = REG_OCR_PAR_PASSAGE
        for n, (_, _, c) in enumerate(todo):
            row = known.get(c.url)
            stale = row is not None and self._reg_stale(row)
            # Relire un scan par OCR prend une à deux minutes : nombre borné par passage (sauf reprise sans limite).
            heavy = stale and row is not None and (not row["lisible"] or row["motif"] == "ocr") and max_docs is not None
            if (max_docs is not None and n >= max_docs) or (heavy and ocr_left <= 0):
                store.reg_seen(c.url, titre=c.titre, theme=c.theme, page_url=c.page_url) if c.url in known else None
                continue
            if heavy:
                ocr_left -= 1
            content, sha = self._reg_download(sid, c, cache_dir, conditional=not stale)
            if content is None:
                if c.url in known:
                    store.reg_seen(c.url, titre=c.titre, theme=c.theme, page_url=c.page_url, checked=True)
                else:
                    changed += store.reg_upsert(**self._reg_payload(c, None, None, motif="erreur"))
                continue
            if row is not None and row["sha256"] == sha and not stale:
                store.reg_seen(c.url, titre=c.titre, theme=c.theme, page_url=c.page_url, checked=True)
                continue
            try:
                ext = textes.extract_pdf(content, use_ocr=self.ocr_enabled, titre=c.titre)
            except Exception as exc:  # PDF corrompu ou non pris en charge : listé avec son lien
                log.warning("lecture impossible de %s : %s", c.url, exc)
                ext = textes.Extraction(langue=c.langue, lisible=False, motif="erreur")
            if "annee" in c.extra and not self._presse_ok(c, ext):
                continue
            payload = self._reg_payload(c, ext, sha)
            if c.theme == "lois_finances" and payload["contenu"] is not None:
                payload["contenu"]["lf"] = self._lf_articles(c.url, content)
            changed += store.reg_upsert(**payload)
        return changed, 0, None

    def _presse_ok(self, c: Candidat, ext: textes.Extraction) -> bool:
        """Un PDF trouvé dans un article de presse n'est gardé que s'il s'agit d'un numéro du JORT contenant la loi
        de finances annoncée par l'article (et non d'un résumé, d'un projet de loi ou d'un autre texte)."""
        annee = reglementation.jort_lf_year("\n".join(b.x for b in ext.blocs))
        if annee == c.extra["annee"]:
            self.alerts.add("info", c.source_id, f"loi de finances {annee} trouvée dans {c.page_url} "
                                                 "(JORT, copie non officielle)")
            return True
        log.info("PDF écarté (pas un numéro du JORT contenant la loi de finances %s) : %s", c.extra["annee"], c.url)
        return False

    @staticmethod
    def _lf_articles(url: str, content: bytes) -> dict[str, Any]:
        """Articles d'une loi de finances (oat.lois_finances) ; liste vide si le découpage échoue."""
        try:
            arts = lois_finances.decouper(content)
        except Exception as exc:  # le texte reste publié ; seul le découpage manque
            log.warning("découpage impossible de %s : %s", url, exc)
            arts = []
        return {"version": lois_finances.LF_VERSION, "articles": [a.as_json() for a in arts]}

    def _reg_stale(self, row: Any) -> bool:
        """À relire : lu par une version antérieure de l'extraction, ou illisible alors que l'OCR est disponible
        (PDF numérisé, police non standard, ou lecture interrompue d'un PDF bien téléchargé). Une loi de finances
        lisible est aussi relue tant que ses articles n'ont pas été découpés par la version courante."""
        if (row["extracteur"] or 1) < textes.EXTRACTEUR:
            return True
        if row["theme"] == "lois_finances" and row["lisible"] and \
                self.store.reg_lf_version(row["url"]) < lois_finances.LF_VERSION:
            return True
        if not self.ocr_enabled or row["lisible"]:
            return False
        return row["motif"] in ("scan", "police") or (row["motif"] == "erreur" and bool(row["sha256"]))

    def _reg_download(self, sid: str, c: Candidat, cache_dir: Path | None, conditional: bool = True
                      ) -> tuple[bytes | None, str | None]:
        dl = reglementation.download_url(c.url)
        if dl is None:
            return None, None
        # une copie écrite ici porte l'empreinte de l'adresse : deux documents de même nom (note n° 6 de 2025 et de
        # 2026) ne se remplacent pas ; un fichier posé à la main garde le nom de la fin de l'adresse
        name = reglementation.cache_name(c.url)
        own = cache_dir / f"{hashlib.sha256(c.url.encode()).hexdigest()[:12]}-{name}" if cache_dir else None
        local = next((p for p in (own, cache_dir / name if cache_dir else None) if p and p.exists()), None)
        if local is not None:
            data = local.read_bytes()
            return (data, hashlib.sha256(data).hexdigest()) if data.startswith(b"%PDF") else (None, None)
        try:
            res = self._fetch(sid, dl, conditional=conditional)
        except FetchError as exc:
            self.alerts.add("info", sid, f"document {c.url} : {exc.reason}")
            return None, None
        if res.not_modified or not res.content.startswith(b"%PDF"):
            return None, None
        if own is not None:  # copie locale (dossier de travail), pour relire sans retélécharger
            own.parent.mkdir(parents=True, exist_ok=True)
            own.write_bytes(res.content)
        return res.content, res.sha256

    @staticmethod
    def _reg_payload(c: Candidat, ext: textes.Extraction | None, sha: str | None,
                     motif: str | None = None) -> dict[str, Any]:
        contenu: dict[str, object] | None = None
        if ext is not None and ext.lisible and ext.blocs:
            contenu = {
                "blocs": [b.as_json() for b in ext.blocs],
                "modificatifs": textes.amendments(ext.blocs, ext.langue),
            }
        if sha is None and ext is not None and ext.blocs:
            sha = hashlib.sha256(json.dumps(contenu, ensure_ascii=False, sort_keys=True).encode()).hexdigest()
        return {
            "url": c.url, "source_id": c.source_id, "page_url": c.page_url, "theme": c.theme,
            "langue": ext.langue if ext is not None and ext.blocs else c.langue, "titre": c.titre,
            "date_source": c.date_source, "sha256": sha, "pages": ext.pages if ext is not None else None,
            "lisible": bool(contenu), "extracteur": textes.EXTRACTEUR,
            "motif": motif or (ext.motif if ext is not None else None) or
            (None if contenu else "vide"), "contenu": contenu,
        }

    # ------------------------------------------------------------------ passes
    # ------------------------------------------------------------------ CGA : sites officiels et logos
    def logos(self, out_dir: Path | None = None) -> SourceOutcome:
        """Site officiel de chaque société (liste de la CGA), puis son logo pris sur ce site."""
        store = self.store
        sid = "cga_societes"
        target = out_dir or config.LOGOS_DIR

        def job(run_id: int) -> tuple[int, int, str | None]:
            res = self._fetch(sid, logos.CGA_SOCIETES_URL, conditional=False)
            rows = logos.parse_cga_sites(res.text())
            if len(rows) < 5:
                raise StructureChanged(sid, f"liste des sociétés de la CGA : {len(rows)} ligne(s) reconnue(s)")
            store.store_raw(sid, res, None)
            keys, _ = store.company_index()
            today = date.today().isoformat()
            found = 0
            target.mkdir(parents=True, exist_ok=True)
            for row in rows:
                cid = logos.match_cga_name(row.nom, keys)
                if cid is None:
                    log.info("CGA %s : société non rattachée au référentiel", row.nom)
                    continue
                store.set_company_site(cid, row.site)
                fichier = url = None
                if row.site:
                    fichier, url = self._logo(cid, row.site, target)
                store.set_company_logo(cid, fichier=fichier, url=url, verifie_le=today)
                found += fichier is not None
            store.conn.commit()
            found += self._ftusa_logos(keys, target, today)
            return found, 0, None

        return self._run(sid, job)

    def _ftusa_logos(self, keys: dict[str, int], target: Path, today: str) -> int:
        """Second recours : le carrousel des membres de la FTUSA, pour les sociétés encore sans logo ou sans
        site officiel (lien de la vignette, retenu seulement s'il est cohérent avec la société)."""
        rows = list(self.store.conn.execute("SELECT id, cle, site_web, logo FROM companies"))
        missing = {r["id"] for r in rows if r["logo"] is None}
        no_site = {r["id"]: r["cle"] for r in rows if not r["site_web"]}
        cga_sites = {r["cle"]: r["site_web"] for r in rows if r["site_web"]}
        if not missing and not no_site:
            return 0
        try:
            home = self._fetch("cga_societes", logos.FTUSA_HOME_URL, conditional=False)
        except FetchError as exc:
            log.info("FTUSA inaccessible (%s) : pas de second recours pour les logos", exc.reason)
            return 0
        self.store.store_raw("cga_societes", home, None)
        found = 0
        for item in logos.parse_ftusa_partners(home.text()):
            cid = logos.match_cga_name(item.nom, keys)
            if cid is None:
                continue
            if cid in no_site and item.site and logos.accept_ftusa_site(no_site[cid], item.site, cga_sites):
                self.store.set_company_site(cid, item.site.replace("http://", "https://", 1))
                del no_site[cid]
            if cid not in missing:
                continue
            fichier, url = self._save_logo(cid, [item.image], target)
            if fichier:
                self.store.set_company_logo(cid, fichier=fichier, url=url, verifie_le=today)
                missing.discard(cid)
                found += 1
        self.store.conn.commit()
        return found

    def _save_logo(self, cid: int, urls: list[str], target: Path) -> tuple[str | None, str | None]:
        for url in urls:
            try:
                img = self._fetch("cga_societes", url, conditional=False)
            except FetchError:
                continue
            ext = logos.image_ext(img.content_type, img.content)
            if ext is None:
                continue
            content, ext = logos.shrink(img.content, ext)
            name = f"{cid}.{ext}"
            for old in target.glob(f"{cid}.*"):
                if old.name != name:
                    old.unlink()
            (target / name).write_bytes(content)
            return f"logos/{name}", img.url
        return None, None

    def _logo(self, cid: int, site: str, target: Path) -> tuple[str | None, str | None]:
        try:
            home = self._fetch("cga_societes", site, conditional=False)
        except FetchError as exc:
            log.info("Site %s inaccessible (%s) : monogramme", site, exc.reason)
            return None, None
        fichier, url = self._save_logo(cid, logos.logo_candidates(home.text(), home.url)[:3], target)
        if fichier:
            return fichier, url
        log.info("Site %s : aucun logo reconnu, monogramme", site)
        return None, None

    # ------------------------------------------------------------------ sites officiels : rapports
    def sites_rapports(self) -> SourceOutcome:
        """Rapports annuels et états financiers publiés sur le site officiel de chaque société (liste CGA).
        Sur un site commun à deux sociétés, un rapport va à la société vie seulement si son fichier la nomme.
        Un rapport annuel déjà connu (même société, même exercice, par exemple déposé au CMF) n'est pas répété."""
        store = self.store
        sid = "sites_rapports"

        def job(run_id: int) -> tuple[int, int, str | None]:
            known = store.conn.execute("SELECT COUNT(*) FROM news WHERE source_id=?", (sid,)).fetchone()[0]
            this_year = date.today().year
            added, latest = 0, 0
            sites: dict[str, list[Any]] = {}  # un site peut servir à deux sociétés (Maghrebia et Maghrebia Vie)
            for row in store.conn.execute("SELECT id, nom, site_web, type FROM companies WHERE site_web IS NOT NULL "
                                          "ORDER BY id").fetchall():
                sites.setdefault(str(row["site_web"]), []).append(row)
            for site, societes in sites.items():
                for rep in self._site_reports(site, this_year):
                    vie = sites_rapports.parle_de_vie(rep.url)
                    co = next((s for s in societes if (s["type"] == "vie") == vie), societes[0])
                    # attribution d'un passage précédent à l'autre société du même site : retirée
                    store.conn.execute("DELETE FROM news WHERE source_id=? AND url=? AND company_id<>?",
                                       (sid, rep.url, co["id"]))
                    prefix = f"{rep.kind} {rep.annee} –"
                    dup = store.conn.execute("SELECT 1 FROM news WHERE company_id=? AND titre LIKE ?",
                                             (co["id"], prefix + "%")).fetchone()
                    if dup:
                        continue
                    titre = f"{prefix} {co['nom']}"
                    if store.add_news(titre=titre, source_id=sid, url=rep.url, date_=None, categorie="publication",
                                      company_id=int(co["id"])):
                        added += 1
                        latest = max(latest, rep.annee)
                        if known:
                            self.alerts.add("info", sid, f"nouveau document sur le site de la société : {titre} — "
                                                         f"{rep.url}")
            return added, 0, f"{latest}-12-31" if latest else None

        return self._run(sid, job)

    def _site_reports(self, site: str, this_year: int) -> list[SiteReport]:
        sid = "sites_rapports"
        try:
            home = self._fetch(sid, site, conditional=False)
        except FetchError as exc:
            log.info("Site %s inaccessible (%s) : rapports non lus", site, exc.reason)
            return []
        sitemap: list[str] = []
        try:
            sm = self._fetch(sid, site.rstrip("/") + "/sitemap.xml", conditional=False)
            sitemap = sites_rapports.sitemap_urls(sm.text())
        except FetchError:
            pass  # pas de plan du site : on se contente des liens de la page d'accueil
        found: dict[tuple[str, int, bool], SiteReport] = {}
        for page in sites_rapports.candidate_pages(home.text(), home.url, sitemap):
            try:
                res = self._fetch(sid, page, conditional=False)
            except FetchError:
                continue
            reps = sites_rapports.report_links(res.text(), res.url, this_year)
            if reps:
                self.store.store_raw(sid, res, None)
            for r in reps:
                found.setdefault((r.kind, r.annee, sites_rapports.parle_de_vie(r.url)), r)
        return list(found.values())

    # ------------------------------------------------------------------ CMF : états financiers annuels
    def cmf_etats(self, sweep: bool = False, max_docs: int | None = 20) -> SourceOutcome:
        """Chaque jour : la page d'accueil de la liste (dépôts les plus récents, toutes sociétés). Avec `sweep`
        (le 1er du mois et à la demande) : la liste filtrée de chaque assureur, pour l'historique."""
        sid = "cmf_etats"
        store = self.store

        def job(run_id: int) -> tuple[int, int, str | None]:
            home = self._fetch(sid, cmf_etats.LISTING_URL, conditional=False).text()
            companies, aliases = store.company_index()
            options = cmf_etats.insurer_options(home)
            docs = cmf_etats.parse_listing(home)
            # sans balayage complet, on parcourt quand même la liste des assureurs reconnus dont l'historique récent
            # est incomplet (nom nouvellement rattaché, ex. CARTE ou GAT Assurances) : un exercice manquant entre
            # ANNEXE_DEPUIS et N-2 suffit
            attendus = date.today().year - 1 - ANNEXE_DEPUIS   # exercices ANNEXE_DEPUIS à N-2 (N-1 peut manquer)
            complets = {int(r[0]) for r in store.conn.execute(
                """SELECT company_id FROM ef_documents WHERE company_id IS NOT NULL AND annee >= ?
                   GROUP BY company_id HAVING COUNT(DISTINCT annee) >= ?""", (ANNEXE_DEPUIS, attendus))}
            # … et celle des assureurs dont un document non archivé attend une relecture (nouvelle version du lecteur :
            # le PDF est retéléchargé, sans attendre le balayage mensuel)
            a_relire = {int(r[0]) for r in store.conn.execute(
                """SELECT DISTINCT company_id FROM ef_documents WHERE company_id IS NOT NULL AND parser_version < ?
                   AND statut != 'ok'""", (EF_PARSER_VERSION,))}
            a_lister = [o for o in options if (c := cmf_etats.match_option(o, companies, aliases)) is not None
                        and (sweep or c not in complets or c in a_relire)]
            if a_lister:
                for opt in a_lister:
                    for page in range(SWEEP_MAX_PAGES):  # liste paginée quand une société a beaucoup de dépôts
                        html = self._fetch(sid, cmf_etats.filter_url(opt, page), conditional=False).text()
                        docs += cmf_etats.parse_listing(html)
                        if not cmf_etats.has_next_page(html):
                            break
            insurers = set(options)
            todo: dict[str, tuple[int, StatementDoc]] = {}
            for d in docs:
                cid = cmf_etats.match_option(d.societe, companies, aliases) if d.societe in insurers else None
                if cid is None:
                    continue
                if not d.annuel:
                    # états intermédiaires : recensés pour la veille (lien officiel) ; ceux du 30/06 sont lus,
                    # leurs chiffres restent à part des séries annuelles
                    store.record_ef_interim(url=d.url, societe=d.societe, company_id=cid, annee=d.annee,
                                            periode=d.periode,
                                            date_publication=d.date_depot.isoformat() if d.date_depot else None)
                    seen = store.ef_interim(d.url)
                    if d.semestriel and (seen is None or seen["statut"] is None or (
                            seen["statut"] != "ok" and (seen["parser_version"] or 0) < EF_PARSER_VERSION)):
                        todo[d.url] = (cid, d)
                    continue
                known = store.ef_document(d.url)
                if known is None or (known["parser_version"] < EF_PARSER_VERSION and (
                        known["statut"] != "ok" or known["parser_version"] < EF_COMPLEMENT_VERSION)):
                    todo[d.url] = (cid, d)
                elif known["statut"] in ("ok", "partiel") and (d.annee or 0) >= ANNEXE_DEPUIS \
                        and (store.ef_branches_version(d.url) or 0) < ANNEXE_VERSION:
                    todo[d.url] = (cid, d)      # annexe 13 pas encore lue
            store.commit()
            # les exercices complets d'abord (ils alimentent l'analyse), puis les semestres ; les plus récents
            # d'abord : une reprise interrompue a déjà lu les derniers documents
            items = sorted(todo.values(), key=lambda x: (x[1].annuel, x[1].date_depot or date.min, x[1].annee or 0),
                           reverse=True)
            if max_docs is not None:
                items = items[:max_docs]
            added = quarantined = 0
            for cid, d in items:
                a, q = self._ef_document(cid, d, run_id) if d.annuel else self._ef_interim_document(cid, d, run_id)
                added += a
                quarantined += q
            latest = max((d.date_depot for _, d in todo.values() if d.date_depot), default=None)
            return added, quarantined, latest.isoformat() if latest else None

        return self._run(sid, job)

    def cmf_etats_relecture(self) -> SourceOutcome:
        """Relit les états financiers annuels lus par une version antérieure du lecteur, depuis leur copie archivée.
        Les PDF trop lourds pour être archivés sont retéléchargés, quelques-uns par passage, les plus récents d'abord :
        sans cela, un progrès du lecteur ne profiterait jamais à ces documents.
        Une relecture moins complète ne remplace rien (voir `_ef_document`)."""
        sid = "cmf_etats"
        store = self.store

        def job(run_id: int) -> tuple[int, int, str | None]:
            # tous les documents lus par une version antérieure (y compris en échec : leurs notes peuvent être
            # lisibles même quand les états ne le sont pas), depuis leur copie archivée
            rows = store.conn.execute(
                """SELECT url, societe, company_id, annee, date_publication, sha256, methode FROM ef_documents
                   WHERE parser_version < ? AND company_id IS NOT NULL AND sha256 IS NOT NULL
                   ORDER BY annee DESC, url""", (EF_COMPLEMENT_VERSION,)).fetchall()
            # deux dépôts pour un même exercice (états provisoires « EFP » puis définitifs « EFD ») : les
            # définitifs sont relus en dernier, leurs chiffres font foi
            rows = sorted(rows, key=lambda r: (-(r["annee"] or 0), r["company_id"], "efd" in r["url"].lower(),
                                               r["url"]))
            added = quarantined = relus = telecharges = 0
            ocr_enabled = self.ocr_enabled
            for r in rows:
                if store.raw_content(r["sha256"]) is None:
                    if telecharges >= RELECTURE_TELECHARGEMENTS:
                        continue       # quota du passage atteint : relu au prochain passage
                    telecharges += 1
                doc = StatementDoc(societe=r["societe"], annee=r["annee"], periode="31/12", url=r["url"],
                                   date_depot=date.fromisoformat(r["date_publication"][:10])
                                   if r["date_publication"] else None)
                # l'OCR, long, ne sert qu'aux documents déjà lus par OCR (même texte qu'à la lecture précédente)
                self.ocr_enabled = ocr_enabled and r["methode"] == "ocr"
                try:
                    a, q = self._ef_document(int(r["company_id"]), doc, run_id, quiet=True)
                finally:
                    self.ocr_enabled = ocr_enabled
                added += a
                quarantined += q
                relus += 1
            if relus:
                self.alerts.add("info", sid, f"{relus} état(s) financier(s) relu(s) avec le lecteur à jour : "
                                f"{added} valeur(s) ajoutée(s) (postes complémentaires, notes sur le personnel)")
            return added, quarantined, None

        return self._run(sid, job)

    def _ef_document(self, cid: int, doc: StatementDoc, run_id: int, quiet: bool = False) -> tuple[int, int]:
        """Lit un état financier annuel. `quiet` (relecture d'une copie archivée) : pas d'alerte par document, la
        relecture est résumée en une seule alerte."""
        sid = "cmf_etats"
        store = self.store
        label = f"{doc.societe} {doc.annee or ''}".strip()
        known = store.ef_document(doc.url)
        # document déjà lu sans écart : relu depuis la copie archivée (même empreinte), pour les postes ajoutés
        relire = known is not None and known["statut"] == "ok"
        archived = store.raw_content(known["sha256"]) if known is not None and known["sha256"] else None
        if archived is not None:
            res = FetchResult(url=doc.url, status=200, content=archived, content_type="application/pdf",
                              fetched_at=datetime.now(UTC))
        else:
            try:
                res = self._fetch(sid, doc.url, conditional=False)
            except FetchError as exc:
                self._pdf_illisible(sid, label, exc)
                return 0, 0
        pub = doc.date_depot.isoformat() if doc.date_depot else None
        raw_id = store.store_raw(sid, res, pub)

        def record(statut: str, annee: int | None, message: str | None, nb: int, methode: str = "texte") -> None:
            store.record_ef_document(url=doc.url, societe=doc.societe, company_id=cid, annee=annee,
                                     date_publication=pub, sha256=res.sha256, statut=statut, message=message,
                                     nb_valeurs=nb, parser_version=EF_PARSER_VERSION, methode=methode)

        try:
            text = cmf.pdf_to_text(res.content)
            ext = etats_financiers.lire(text)
        except StructureChanged as exc:
            record("echec", doc.annee, exc.detail, 0)
            return 0, 0
        ocr_note = None
        if not ext.values and takaful_ar.is_arabic_statement(text):
            # états takaful publiés en arabe seulement : lignes réécrites au modèle codé (أصل = AC, خصوم = PA…),
            # retenues seulement si tous les contrôles comptables réussissent
            alt = etats_financiers.extract(takaful_ar.convert(text))
            if alt.values and not alt.problems:
                alt.notes.append("états publiés en arabe : postes lus d'après leurs codes (أصل, خصوم, أرعو…), "
                                 "contrôles comptables réussis")
                ext = alt
        if not etats_financiers.complete(ext.values) and (releve := annexes_relevees.pages_actif(res.sha256, text)):
            alt = etats_financiers.extract(ocr.merge_pages(text, releve))
            if alt.values and not alt.problems and _nb_base(alt) > _nb_base(ext):
                ext = alt
                ext.notes.append(f"actif du bilan inséré en image (page {', '.join(map(str, releve))}) : relevé sur le "
                                 "document, contrôles comptables réussis")
        if (ext.problems or not etats_financiers.complete(ext.values)) \
                and (releve := annexes_relevees.pages_etats(res.sha256)):
            alt = etats_financiers.extract(ocr.merge_pages(text, releve), strict=True)
            if alt.values and not alt.problems:
                ext = alt
                ext.notes.append(f"états insérés en image (pages {', '.join(map(str, releve))}) : relevés sur le "
                                 "document, contrôles comptables réussis")
        if (ext.problems or not etats_financiers.complete(ext.values)) and self.ocr_enabled:
            # pages presque vides (tableaux insérés en image) : lecture par OCR, retenue seulement si tous les
            # contrôles comptables renforcés réussissent et si elle apporte plus de postes
            low = ocr.low_text_pages(text)
            if low:
                alt = etats_financiers.extract(ocr.merge_pages(text, ocr.layout_pages(res.content, low)), strict=True)
                if alt.values and not alt.problems and _nb_base(alt) > _nb_base(ext):
                    ext = alt
                    ocr_note = f"lu par OCR (pages {', '.join(map(str, low))}), contrôles comptables réussis"
        if ocr_note is None:
            ext = _with_respaced(text, ext)
        annee = ext.exercice or doc.annee
        problems = list(ext.problems)
        if ext.exercice and doc.annee and ext.exercice != doc.annee:
            problems.append(f"exercice du document {ext.exercice} ≠ exercice annoncé par le CMF {doc.annee}")
        if annee is None:
            problems.append("exercice introuvable")
        if annee is not None and annee >= ANNEXE_DEPUIS and not any("exercice" in p for p in problems):
            self._ef_branches(cid, doc.url, annee, text, res.sha256,
                              None if problems else ext.values.get("RTNV"), res.content,
                              None if problems else ext.values)
        # notes (effectif, charges de personnel) : contrôlées à part, publiées même si les états ne sont pas lisibles
        notes_codes: set[str] = set()
        if annee is not None and not any("exercice" in p for p in problems):
            notes_codes = self._ef_notes(cid, doc.url, annee, text, res.sha256, raw_id, pub, run_id)
        if relire and (problems or not etats_financiers.complete(ext.values)):
            # une relecture moins bonne que la lecture publiée (OCR indisponible, par exemple) ne remplace rien :
            # les chiffres déjà contrôlés restent, le document n'est plus relu
            store.set_ef_parser_version(doc.url, EF_PARSER_VERSION)
            store.commit()
            log.info("États financiers %s : relecture moins complète, lecture précédente conservée", label)
            return 0, 0
        if problems:
            payload: dict[str, object] = {"document": doc.url, "societe": doc.societe, "exercice": annee,
                                          "valeurs": {k: str(v) for k, v in ext.values.items()}}
            new = store.add_quarantine("observations", payload, "controle_etats_financiers",
                                       {"problemes": problems}, sid, run_id)
            store.retire_document_values(sid, doc.url, notes_codes)
            record("quarantaine", annee, "; ".join(problems)[:500], 0)
            if new and not quiet:
                self.alerts.add("anomalie", sid, f"{label} : états financiers en quarantaine ({problems[0]})")
            return 0, 1 if new else 0
        if not ext.values:
            # PDF sans texte (états scannés) ou modèle non reconnu : rien n'est publié pour ce document
            store.retire_document_values(sid, doc.url, notes_codes)
            store.commit()
            record("echec", annee, "; ".join(ext.notes) or "aucun poste lisible", 0)
            return 0, 0
        assert annee is not None
        added = 0
        for poste, valeur in ext.values.items():
            ind = store.ensure_indicator_def(ef_indicator_def(poste))
            outcome = store.upsert_observation(
                indicator_id=ind, company_id=cid, periode=str(annee), debut=date(annee, 1, 1),
                fin=date(annee, 12, 31), valeur=valeur, source_id=sid, url_document=doc.url, hash_brut=res.sha256,
                raw_document_id=raw_id, page=ext.pages.get(poste), date_publication=pub, run_id=run_id)
            if outcome in ("inserted", "revised"):
                added += 1
        store.retire_document_values(sid, doc.url, {ef_indicator_def(p).code for p in ext.values} | notes_codes)
        store.commit()
        complete = etats_financiers.complete(ext.values)
        record("ok" if complete else "partiel", annee, "; ".join(([ocr_note] if ocr_note else []) + ext.notes) or None,
               len(ext.values), "ocr" if ocr_note else "texte")
        if added and not relire and not quiet:  # une relecture est résumée en une seule alerte (cmf_etats_relecture)
            self.alerts.add("info", sid, f"{label} : {len(ext.values)} postes des états financiers lus"
                            + (" par OCR" if ocr_note else ""))
        log.info("États financiers %s : %d postes, %d nouveaux", label, len(ext.values), added)
        return added, 0

    def _ef_notes(self, cid: int, url: str, annee: int, text: str, sha256: str, raw_id: int | None,
                  pub: str | None, run_id: int) -> set[str]:
        """Effectif, charges de personnel et total des charges par nature imprimés dans les notes (voir
        `oat.personnel`). Renvoie les codes publiés pour ce document (les autres cessent d'être courants)."""
        store = self.store
        lec = personnel.extract(text, annee)
        if lec.charges is None and (releve := annexes_relevees.charges_personnel(sha256)) is not None:
            # état de résultat en image (takaful) : ligne « Charges de personnel » du relevé contrôlé
            lec.charges = personnel.Lecture(releve[1], releve[0], "relevé")
        codes: set[str] = set()
        for poste, x in (("EFF", lec.effectif), ("PERS", lec.charges), ("CPN", lec.charges_nature)):
            if x is None:
                continue
            ind = store.ensure_indicator_def(ef_note_indicator_def(poste))
            store.upsert_observation(
                indicator_id=ind, company_id=cid, periode=str(annee), debut=date(annee, 1, 1),
                fin=date(annee, 12, 31), valeur=x.valeur, source_id="cmf_etats", url_document=url, hash_brut=sha256,
                raw_document_id=raw_id, page=x.page, date_publication=pub, run_id=run_id)
            codes.add(ef_note_indicator_def(poste).code)
        if lec.notes:
            log.info("Notes %s %s : %s", cid, annee, "; ".join(lec.notes))
        return codes

    def _ef_branches(self, cid: int, url: str, annee: int, text: str, sha256: str | None,
                     rtnv: Decimal | None, content: bytes | None = None,
                     lus: Mapping[str, Decimal] | None = None) -> bool:
        """Lit l'annexe 13 (résultat technique non-vie par catégorie). Le total est contrôlé contre le résultat
        technique non-vie de l'état de résultat (lu dans ce document, sinon la valeur publiée de l'exercice).
        Annexe insérée en image (aucune lecture dans la couche texte) : pages presque vides des annexes lues par
        OCR, avec des contrôles plus stricts (`annexes._check`)."""
        store = self.store
        if rtnv is None:
            row = store.conn.execute(
                """SELECT o.valeur FROM observations o JOIN indicators i ON i.id = o.indicator_id
                   WHERE o.company_id=? AND o.periode=? AND o.source_id='cmf_etats' AND o.est_courante=1
                     AND i.code='ef.RTNV'""", (cid, str(annee))).fetchone()
            rtnv = Decimal(str(row["valeur"])) if row else None
        # annexe en image trop peu nette pour l'OCR, ou annexe 15 du takaful (autre plan) : relevé contrôlé, rattaché
        # à l'empreinte du document
        pa = {k: lus[k] for k in ("PA", "PAV") if k in lus} if lus else {
            r["code"][3:]: Decimal(str(r["valeur"])) for r in store.conn.execute(
                """SELECT i.code, o.valeur FROM observations o JOIN indicators i ON i.id = o.indicator_id
                   WHERE o.company_id=? AND o.periode=? AND o.source_id='cmf_etats' AND o.est_courante=1
                     AND i.code IN ('ef.PA', 'ef.PAV')""", (cid, str(annee)))}
        panv = pa["PA"] - pa["PAV"] if len(pa) == 2 else None
        if (releve := annexes_relevees.lire(sha256, rtnv, panv)) is not None:
            r, comptes = releve
            store.record_ef_branches(
                url=url, company_id=cid, annee=annee, sha256=sha256, statut="ok", page=r.page, values=comptes,
                message="annexe relevée sur le document et contrôlée par les égalités du tableau",
                colonnes=json.dumps({"lues": r.colonnes, "retenues": r.colonnes}, ensure_ascii=False),
                version=ANNEXE_VERSION)
            log.info("Annexe 13 %s %s : relevé contrôlé (%d branches)", cid, annee, len(comptes))
            return True
        ex = annexes.extract(text, annee, rtnv)
        kind = store.conn.execute("SELECT type FROM companies WHERE id=?", (cid,)).fetchone()
        if not any(ex.branches.values()) and content is not None and self.ocr_enabled \
                and kind is not None and kind["type"] in ("mixte", "non_vie") \
                and (pages := ocr.annex_candidates(text)):
            if self.__dict__.get("_annexes_ocr", 0) >= ANNEXE_OCR_PAR_PASSAGE:
                return False                   # quota du passage atteint : relu au prochain passage
            self.__dict__["_annexes_ocr"] = self.__dict__.get("_annexes_ocr", 0) + 1
            lu = annexes.extract(ocr.merge_pages(text, ocr.table_pages(content, pages)), annee, rtnv, ocr=True)
            if any(lu.branches.values()):
                ex = lu
        values = {b: v for b, v in ex.branches.items() if v}
        if values and rtnv is None and "total" in values:
            ex.notes.append("résultat technique non-vie de l'état de résultat non disponible : total non contrôlé")
        statut = "absent" if not values else ("ok" if "total" in values and rtnv is not None else "partiel")
        colonnes = json.dumps({"lues": ex.columns, "retenues": list(ex.values)}, ensure_ascii=False) \
            if ex.columns else None
        store.record_ef_branches(url=url, company_id=cid, annee=annee, sha256=sha256, statut=statut,
                                 message="; ".join(ex.notes)[:500] or None, colonnes=colonnes, page=ex.page,
                                 values=values, version=ANNEXE_VERSION)
        log.info("Annexe 13 %s %s : %s (%d branches)", cid, annee, statut, len(values))
        return True

    def cmf_annexes_relecture(self) -> SourceOutcome:
        """Lit l'annexe 13 des états financiers annuels déjà archivés (sans téléchargement) quand elle ne l'a pas
        été par la version actuelle du lecteur, y compris dans les documents dont les états principaux sont
        illisibles (l'annexe, contrôlée par ses propres égalités, peut l'être ; son total n'est alors pas recoupé).
        Les autres documents sont lus au prochain balayage du CMF."""
        sid = "cmf_etats"
        store = self.store

        def job(run_id: int) -> tuple[int, int, str | None]:
            rows = store.conn.execute(
                """SELECT e.url, e.company_id, e.annee, e.sha256 FROM ef_documents e
                   LEFT JOIN ef_branches_documents b ON b.url = e.url
                   WHERE e.statut IN ('ok', 'partiel', 'echec') AND e.annee >= ? AND e.company_id IS NOT NULL
                     AND e.sha256 IS NOT NULL AND (b.version IS NULL OR b.version < ?)
                   ORDER BY e.annee DESC, e.url""", (ANNEXE_DEPUIS, ANNEXE_VERSION)).fetchall()
            lus = 0
            for r in rows:
                content = store.raw_content(r["sha256"])
                if content is None and r["sha256"] not in annexes_relevees.fichiers():
                    continue
                # PDF trop lourd pour être archivé mais annexe déjà relevée et contrôlée : pas besoin du fichier
                try:
                    text = cmf.pdf_to_text(content) if content is not None else ""
                except StructureChanged:
                    continue
                if self._ef_branches(int(r["company_id"]), r["url"], int(r["annee"]), text, r["sha256"], None,
                                     content):
                    lus += 1
            n = store.conn.execute("SELECT COUNT(*) FROM ef_branches_documents WHERE statut != 'absent'").fetchone()[0]
            if lus:
                self.alerts.add("info", sid, f"annexe 13 (résultat technique par catégorie) lue dans {lus} état(s) "
                                f"financier(s) archivé(s) ; {n} document(s) au total avec des comptes par branche")
            return lus, 0, None

        return self._run(sid, job)

    def _ef_interim_document(self, cid: int, doc: StatementDoc, run_id: int) -> tuple[int, int]:
        """Lit un état financier semestriel (30/06). Mêmes contrôles que pour l'exercice, plus une vraisemblance
        face au dernier exercice publié ; les chiffres sont gardés à part des séries annuelles."""
        sid = "cmf_etats"
        store = self.store
        label = f"{doc.societe} S1 {doc.annee or ''}".strip()
        try:
            res = self._fetch(sid, doc.url, conditional=False)
        except FetchError as exc:
            self._pdf_illisible(sid, label, exc)
            return 0, 0
        store.store_raw(sid, res, doc.date_depot.isoformat() if doc.date_depot else None)

        def record(statut: str, message: str | None, values: dict[str, tuple[Decimal, int | None]]) -> None:
            store.record_ef_interim_reading(url=doc.url, sha256=res.sha256, statut=statut, message=message,
                                            values=values, parser_version=EF_PARSER_VERSION)

        try:
            text = cmf.pdf_to_text(res.content)
            ext = _with_respaced(text, etats_financiers.lire(text, fin="30/06"), fin="30/06")
        except StructureChanged as exc:
            record("echec", exc.detail, {})
            return 0, 0
        problems = list(ext.problems)
        if ext.exercice is None:
            problems.append("date du semestre (30/06) introuvable")
        elif doc.annee and ext.exercice != doc.annee:
            problems.append(f"semestre du document {ext.exercice} ≠ année annoncée par le CMF {doc.annee}")
        problems += interim_plausibility(ext.values, self._annual_values(cid, (doc.annee or 0) - 1))
        if problems:
            payload: dict[str, object] = {"document": doc.url, "societe": doc.societe, "semestre": doc.annee,
                                          "valeurs": {k: str(v) for k, v in ext.values.items()}}
            new = store.add_quarantine("ef_interim_values", payload, "controle_etats_financiers",
                                       {"problemes": problems}, sid, run_id)
            record("quarantaine", "; ".join(problems)[:500], {})
            if new:
                self.alerts.add("anomalie", sid, f"{label} : états intermédiaires en quarantaine ({problems[0]})")
            return 0, 1 if new else 0
        if not ext.values:
            record("echec", "; ".join(ext.notes) or "aucun poste lisible", {})
            return 0, 0
        complete = etats_financiers.complete(ext.values)
        record("ok" if complete else "partiel", "; ".join(ext.notes) or None,
               {k: (v, ext.pages.get(k)) for k, v in ext.values.items()})
        log.info("États intermédiaires %s : %d postes", label, len(ext.values))
        return len(ext.values), 0

    def _annual_values(self, cid: int, annee: int) -> dict[str, Decimal]:
        rows = self.store.conn.execute(
            """SELECT i.code, o.valeur FROM observations o JOIN indicators i ON i.id = o.indicator_id
               WHERE o.company_id=? AND o.periode=? AND o.source_id='cmf_etats' AND o.est_courante=1
                 AND i.code IN ('ef.CA', 'ef.TA')""", (cid, str(annee))).fetchall()
        return {r["code"][3:]: Decimal(str(r["valeur"])) for r in rows}

    # ------------------------------------------------------------------ Bourse de Tunis
    def bourse(self, max_pages: int = 8) -> SourceOutcome:
        """Fiches des sociétés d'assurance cotées : profil boursier, chiffres clés et ratios publiés."""
        sid = "bvmt"
        store = self.store

        def job(run_id: int) -> tuple[int, int, str | None]:
            companies, _ = store.company_index()
            links: list[bourse_tunis.IssuerLink] = []
            for page in range(max_pages):
                found, more = bourse_tunis.parse_issuers(self._fetch(sid, bourse_tunis.list_url(page),
                                                                     conditional=False).text())
                links += found
                if not more:
                    break
            today = date.today().isoformat()
            added = 0
            for link in links:
                cid = companies.get(company_key(link.nom))
                if cid is None:
                    continue
                try:
                    res = self._fetch(sid, link.url, conditional=False)
                except FetchError as exc:
                    self.alerts.add("erreur", sid, f"{link.nom} : fiche illisible ({exc.reason})")
                    continue
                sheet = bourse_tunis.parse_sheet(res.text(), link.url)
                if not sheet.assurance:
                    continue
                raw_id = store.store_raw(sid, res)
                store.set_stock_profile(cid, isin=sheet.isin, mnemonique=sheet.mnemonique, marche=sheet.marche,
                                        compartiment=sheet.compartiment, mode_cotation=sheet.mode_cotation,
                                        url=link.url, verifie_le=today)
                for (key, annee), valeur in {**sheet.chiffres, **sheet.ratios}.items():
                    ind = store.ensure_indicator_def(bourse_indicator_def(key))
                    outcome = store.upsert_observation(
                        indicator_id=ind, company_id=cid, periode=str(annee), debut=date(annee, 1, 1),
                        fin=date(annee, 12, 31), valeur=valeur, source_id=sid, url_document=link.url,
                        hash_brut=res.sha256, raw_document_id=raw_id, page=None, date_publication=None,
                        run_id=run_id)
                    if outcome in ("inserted", "revised"):
                        added += 1
                store.commit()
            return added, 0, None

        return self._run(sid, job)

    # ------------------------------------------------------------------ ACAPS (Maroc)
    def maroc(self, cache_dir: Path | None = None) -> SourceOutcome:
        """Indicateurs du marché marocain publiés par l'ACAPS, pour la comparaison Tunisie-Maroc. Les pages de liste
        sont relues une fois par jour ; chaque PDF n'est lu qu'une fois par version du lecteur (ou s'il change)."""
        sid = "acaps_maroc"
        store = self.store

        def job(_run_id: int) -> tuple[int, int, str | None]:
            docs: set[tuple[str, str, int]] = set()
            for page in acaps.PUBLICATIONS_URLS:
                try:
                    docs.update(acaps.discover(self._fetch(sid, page, conditional=False).text()))
                except FetchError as exc:
                    self.alerts.add("info", sid, f"liste {page} illisible ({exc.reason}) : documents connus seuls")
            for url in acaps.KNOWN_URLS:
                docs.update(acaps.discover(f'href="{url}"'))
            # un seul document de chaque type : le plus récent (il reprend et révise les exercices précédents)
            latest: dict[str, tuple[str, str, int]] = {}
            for d in sorted(docs, key=lambda d: d[2]):
                latest[d[0]] = d
            added = 0
            for kind, url, annee in latest.values():
                row = store.conn.execute("SELECT version FROM maroc_documents WHERE url=?", (url,)).fetchone()
                if row and row["version"] >= acaps.VERSION:
                    continue
                cached = cache_dir / url.rsplit("/", 1)[-1].replace("%20", " ") if cache_dir else None
                try:
                    if cached and cached.exists():
                        content = cached.read_bytes()
                    else:
                        content = self._fetch(sid, url, conditional=False).content
                        if not content.startswith(b"%PDF"):
                            raise FetchError(url, "réponse qui n'est pas un PDF")
                except FetchError as exc:
                    self.alerts.add("info", sid, f"ACAPS {kind} {annee} : non téléchargé ({exc}), nouvel essai demain")
                    continue
                added += self._maroc_document(kind, annee, url, content)
            return added, 0, None

        return self._run(sid, job)

    def _maroc_document(self, kind: str, annee: int, url: str, content: bytes) -> int:
        store = self.store
        pages = acaps.layout_pages(content)
        rows: list[tuple[str, int, str, str | None, str, str, int | None, bool]] = []
        problems: list[str] = []

        def attempt(label: str, fn: Any) -> None:
            try:
                fn()
            except acaps.StructureChanged as exc:
                problems.append(f"{label} : {exc}")

        if kind == "decennal":
            def branches() -> None:
                b = acaps.parse_branches(pages)
                for code, vals in b.valeurs.items():
                    for y, v in vals.items():
                        rows.append(("primes_branche", y, code, b.libelles[code], str(v), "MDH", b.page,
                                     b.controle[y]))
                for y, v in b.total.items():
                    rows.append(("primes_total", y, "", "TOTAL", str(v), "MDH", b.page, True))
                    vie = sum(b.valeurs.get(c, {}).get(y, 0) for c in acaps.VIE)
                    rows.append(("primes_vie", y, "", "Vie (épargne, décès, acceptations vie)", str(vie), "MDH",
                                 b.page, b.controle[y]))

            def penetration() -> None:
                page, vals = acaps.parse_penetration(pages)
                rows.extend(("penetration", y, "", None, str(v), "%", page, True) for y, v in vals.items())

            def densite() -> None:
                page, vals = acaps.parse_densite(content, pages)
                rows.extend(("densite", y, "", None, str(v), "DH", page, True) for y, v in vals.items())

            def takaful() -> None:
                page, vals = acaps.parse_takaful(content, pages)
                for y, (tot, vie, nonvie) in vals.items():
                    rows.append(("takaful", y, "", "Total", str(tot), "KDH", page, True))
                    rows.append(("takaful", y, "vie", "Vie et investissement Takaful", str(vie), "KDH", page, True))
                    rows.append(("takaful", y, "non_vie", "Non-vie Takaful", str(nonvie), "KDH", page, True))

            def micro() -> None:
                page, vals = acaps.parse_micro(pages)
                rows.extend(("micro_contrats", y, "", None, str(v), "millions", page, True) for y, v in vals.items())

            def single(code: str) -> Any:
                def run() -> None:
                    page, vals = acaps.parse_single(code, content, pages)
                    rows.extend((code, y, "", None, str(v), "MDH", page, True) for y, v in vals.items())
                return run

            def roe() -> None:
                page, vals = acaps.parse_roe(content, pages)
                rows.extend(("roe", y, "", None, str(v), "%", page, True) for y, v in vals.items())

            def placements() -> None:
                page, vals = acaps.parse_placements(content, pages)
                for y, (vr, vi) in vals.items():
                    rows.append(("placements", y, "realisation", "Valeur de réalisation", str(vr), "MDH", page, True))
                    rows.append(("placements", y, "inventaire", "Valeur d'inventaire", str(vi), "MDH", page, True))

            def rendement() -> None:
                page, vals = acaps.parse_rendement(content, pages)
                for y, (aff, prod) in vals.items():
                    rows.append(("placements", y, "affectes", "Placements affectés", str(aff), "MDH", page, True))
                    rows.append(("placements", y, "produits", "Produits nets des placements", str(prod), "MDH", page,
                                 True))

            def prestations() -> None:
                page, vals = acaps.parse_prestations(content, pages)
                for y, (tot, nonvie, vie) in vals.items():
                    rows.append(("prestations", y, "", "Total", str(tot), "MDH", page, True))
                    rows.append(("prestations", y, "non_vie", "Non-vie", str(nonvie), "MDH", page, True))
                    rows.append(("prestations", y, "vie", "Vie", str(vie), "MDH", page, True))

            def operateurs() -> None:
                page, vals = acaps.parse_operateurs(pages)
                rows.extend(("operateurs", y, "", None, str(v), "nombre", page, True) for y, v in vals.items())

            def distribution() -> None:
                page, y, vals = acaps.parse_distribution(content, pages)
                rows.extend(("distribution", y, k, None, str(v), "nombre", page, True) for k, v in vals.items())

            for label, fn in (("branches", branches), ("pénétration", penetration), ("densité", densite),
                              ("Takaful", takaful), ("micro-assurance", micro),
                              *((code, single(code)) for code in acaps.SINGLE), ("ROE", roe),
                              ("placements", placements), ("rendement des placements", rendement),
                              ("prestations", prestations), ("opérateurs", operateurs),
                              ("distribution", distribution)):
                attempt(label, fn)
        else:
            def societes() -> None:
                s = acaps.parse_societes(pages, annee)
                if not s.controle:
                    raise acaps.StructureChanged("somme des sociétés différente du total publié")
                store.conn.execute("DELETE FROM maroc_valeurs WHERE indicateur='primes_societe' AND annee=?", (annee,))
                for i, (nom, v) in enumerate(s.lignes):
                    rows.append(("primes_societe", annee, f"{i:02d}", nom, str(v), "MDH", s.page, True))
                rows.append(("primes_societe_total", annee, "", "TOTAL ASSUREURS", str(s.total), "MDH", s.page, True))

            attempt("primes par société", societes)
        n = 0
        for ind, y, cle, lib, val, unite, page, ok in rows:
            cur = store.conn.execute(
                """INSERT INTO maroc_valeurs(indicateur, annee, cle, libelle, valeur, unite, url, page, controle)
                   VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(indicateur, annee, cle) DO UPDATE SET
                   libelle=excluded.libelle, valeur=excluded.valeur, unite=excluded.unite, url=excluded.url,
                   page=excluded.page, controle=excluded.controle""",
                (ind, y, cle, lib, val, unite, url, page, int(ok)))
            n += cur.rowcount
        store.conn.execute(
            """INSERT INTO maroc_documents(url, type, annee, sha256, version, message, traite_le)
               VALUES (?,?,?,?,?,?,?) ON CONFLICT(url) DO UPDATE SET sha256=excluded.sha256, version=excluded.version,
               message=excluded.message, traite_le=excluded.traite_le""",
            (url, kind, annee, hashlib.sha256(content).hexdigest(), acaps.VERSION, "; ".join(problems) or None,
             datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")))
        store.conn.commit()
        for p in problems:
            self.alerts.add("structure", "acaps_maroc", f"ACAPS {kind} {annee} : {p}")
        log.info("ACAPS %s %d : %d valeur(s), %d série(s) non lue(s)", kind, annee, len(rows), len(problems))
        return n

    def algerie(self, cache_dir: Path | None = None) -> SourceOutcome:
        """Marché algérien (CNA) : la page des notes de conjoncture et la page « Analyse du marché » sont relues ; les
        fichiers de référence ne sont refaits (toutes les notes, ou toutes les éditions du rapport annuel) que si un
        document nouveau y paraît. Le PIB de l'ONS, aux éditions fixées dans le code, n'est pas relu ici."""
        sid = "cna_algerie"

        def job(_run_id: int) -> tuple[int, int, str | None]:
            def page(url: str) -> str:
                return self._fetch(sid, url, conditional=False).text()

            notes = algerie_cna.lire_liens(page, algerie_cna.CNA_NOTES, algerie_cna.t4_notes)
            if not notes:
                raise StructureChanged(sid, "aucune note du 4e trimestre sur la page des notes de conjoncture")
            eds = algerie_cna.lire_liens(page, algerie_societes.ANALYSE, algerie_societes.editions)
            if not eds:
                raise StructureChanged(sid, "aucune édition de « L'assurance algérienne en chiffres » listée")
            added = 0
            if algerie_cna.a_relire(notes, algerie_cna.load()):
                ref = algerie_cna.refresh(self.client, cache_dir=cache_dir)
                added += len(ref["valeurs"])
                self.alerts.add("info", sid, f"notes de conjoncture relues : exercices {min(ref['valeurs'])} "
                                             f"à {max(ref['valeurs'])}")
            if algerie_societes.a_relire(eds, algerie_societes.load()):
                soc = algerie_societes.refresh(self.client, cache_dir=cache_dir)
                added += len(soc["exercices"])
                self.alerts.add("info", sid, f"« L'assurance algérienne en chiffres » relu : {len(soc['exercices'])} "
                                             f"exercice(s) gardé(s), {len(soc['ecartes'])} section(s) écartée(s)")
            return added, 0, None

        return self._run(sid, job)

    def a_relire(self, sid: str, now: datetime | None = None) -> bool:
        """Vrai si la dernière lecture réussie remonte au délai prévu (à une demi-journée près, l'écart entre deux
        passages), ou s'il n'y en a jamais eu ; après un échec, la source est donc reprise au passage suivant."""
        last = self.store.source_status(sid)["dernier_succes"]
        if not last:
            return True
        age = (now or datetime.now(UTC)) - datetime.fromisoformat(str(last).replace("Z", "+00:00"))
        return age >= timedelta(days=RELECTURE_JOURS[sid]) - timedelta(hours=12)

    def run_daily(self, relire: tuple[str, ...] = ()) -> list[SourceOutcome]:
        """`relire` : sources à relecture espacée à lire tout de suite, sans attendre leur délai."""
        super().run_daily()
        self.bourse()
        self.cmf_etats_relecture()  # sans réseau ; avant la liste du jour, qui fixe l'état de la source
        self.cmf_annexes_relecture()  # sans réseau : annexe 13 des copies archivées
        self.cmf_etats(sweep=date.today().day == 1)
        self.cga()
        self.cmf()
        self.cmf_emetteurs()
        self.ftusa()
        self.cga_rapports()
        self.actualites()
        self.cga_agents()
        self.rapports_texte()
        self.secteur()
        self.maroc()
        # une note par trimestre, un rapport par an : listes relues chaque semaine
        if "cna_algerie" in relire or self.a_relire("cna_algerie"):
            self.algerie()
        if date.today().weekday() == 0:  # textes réglementaires : une fois par semaine (le lundi)
            self.reglementation(max_docs=25)
        else:  # loi de finances de l'année suivante : cherchée chaque jour sur le site du ministère des Finances
            self.reglementation(max_docs=5, sids=(reglementation.SID_FINANCES,))
        # logos et rapports des sites changent rarement : une fois par mois
        if "cga_societes" in relire or self.a_relire("cga_societes"):
            self.logos()
        if "sites_rapports" in relire or self.a_relire("sites_rapports"):
            self.sites_rapports()
        return self.outcomes

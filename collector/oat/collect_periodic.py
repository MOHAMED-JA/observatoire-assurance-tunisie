"""Collecte des publications périodiques : CMF (trimestriel, par société) et CGA (annuel, marché)."""

from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import date

from oat.collect import Collector, SourceOutcome
from oat.http import FetchError
from oat.sources import StructureChanged, cga, cmf, ftusa
from oat.sources.cmf import Publication

log = logging.getLogger("oat")

# À incrémenter quand le parseur CMF progresse : les documents refusés seront relus automatiquement.
CMF_PARSER_VERSION = 2


@dataclass
class PeriodicCollector(Collector):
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

    def _cmf_document(self, pub: Publication, run_id: int) -> tuple[int, int]:
        sid = "cmf_indic_trim"
        store = self.store
        label = f"{pub.societe} T{pub.trimestre} {pub.annee}"
        try:
            res = self._fetch(sid, pub.url_pdf, conditional=False)
        except FetchError as exc:
            self.alerts.add("erreur", sid, f"{label} : PDF illisible ({exc.reason}), nouvel essai au prochain passage")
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

    # ------------------------------------------------------------------ passes
    def run_daily(self) -> list[SourceOutcome]:
        super().run_daily()
        self.cga()
        self.cmf()
        self.ftusa()
        return self.outcomes

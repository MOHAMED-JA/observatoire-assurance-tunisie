"""Collecte des publications périodiques : CMF (trimestriel, par société) et CGA (annuel, marché)."""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from datetime import date
from pathlib import Path

from oat import config
from oat.collect import Collector, SourceOutcome
from oat.http import FetchError
from oat.sources import StructureChanged, cga, cga_actualites, cmf, cmf_emetteurs, ftusa, logos, sites_rapports
from oat.sources.cmf import Publication
from oat.sources.sites_rapports import SiteReport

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
                if store.add_news(titre=titre, source_id=sid, url=rep.url_document,
                                  date_=rep.date_publication.isoformat() if rep.date_publication else None,
                                  categorie="publication"):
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
        """Second recours : le carrousel des membres de la FTUSA, pour les sociétés encore sans logo."""
        missing = {r[0] for r in self.store.conn.execute("SELECT id FROM companies WHERE logo IS NULL")}
        if not missing:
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
            if cid is None or cid not in missing:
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
        Un rapport annuel déjà connu (même société, même exercice, par exemple déposé au CMF) n'est pas répété."""
        store = self.store
        sid = "sites_rapports"

        def job(run_id: int) -> tuple[int, int, str | None]:
            known = store.conn.execute("SELECT COUNT(*) FROM news WHERE source_id=?", (sid,)).fetchone()[0]
            this_year = date.today().year
            added, latest = 0, 0
            for co in store.conn.execute("SELECT id, nom, site_web FROM companies WHERE site_web IS NOT NULL "
                                         "ORDER BY id").fetchall():
                for rep in self._site_reports(str(co["site_web"]), this_year):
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
        found: dict[tuple[str, int], SiteReport] = {}
        for page in sites_rapports.candidate_pages(home.text(), home.url, sitemap):
            try:
                res = self._fetch(sid, page, conditional=False)
            except FetchError:
                continue
            reps = sites_rapports.report_links(res.text(), res.url, this_year)
            if reps:
                self.store.store_raw(sid, res, None)
            for r in reps:
                found.setdefault((r.kind, r.annee), r)
        return list(found.values())

    def run_daily(self) -> list[SourceOutcome]:
        super().run_daily()
        self.cga()
        self.cmf()
        self.cmf_emetteurs()
        self.ftusa()
        self.cga_rapports()
        if date.today().day == 1:  # logos et rapports des sites changent rarement : une fois par mois
            self.logos()
            self.sites_rapports()
        return self.outcomes

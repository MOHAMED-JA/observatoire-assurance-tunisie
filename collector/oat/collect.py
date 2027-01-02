"""Orchestration de la collecte : lecture polie, archivage du brut, parsing, contrôles, enregistrement."""

from __future__ import annotations

import logging
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import date, timedelta
from decimal import Decimal
from urllib.parse import urlsplit

from oat.alerts import Alerts, Level
from oat.catalog import SOURCES_BY_ID
from oat.db import Store
from oat.http import FetchError, FetchResult, PoliteClient
from oat.models import RATE_SPECS, RateObservation
from oat.quality import check_cross_source, check_rate
from oat.sources import StructureChanged, bct, ins

log = logging.getLogger("oat")

# taux lus à chaque collecte, dans cet ordre ; ce sont aussi ceux que le rattrapage relit après une panne
TAUX = ("bct_indicateurs", "bct_cours", "bct_tmm", "bct_taux_directeur", "ins_ipc")


@dataclass
class SourceOutcome:
    source_id: str
    statut: str
    added: int = 0
    quarantined: int = 0
    errors: list[str] = field(default_factory=list)


@dataclass
class Collector:
    store: Store
    client: PoliteClient
    alerts: Alerts = field(default_factory=Alerts)
    outcomes: list[SourceOutcome] = field(default_factory=list)
    _fx_cross: dict[str, dict[str, tuple[date, Decimal]]] = field(default_factory=dict)

    # ------------------------------------------------------------------ outils communs
    def _fetch(self, source_id: str, url: str, *, conditional: bool = True) -> FetchResult:
        cache = self.store.get_cache(url) if conditional else None
        result = self.client.fetch(url, etag=cache.etag if cache else None,
                                   last_modified=cache.last_modified if cache else None)
        if not result.not_modified:
            self.store.put_cache(result)
        return result

    def _ingest(self, source_id: str, run_id: int, result: FetchResult, rates: list[bct.ParsedRate],
                published: date | None = None) -> tuple[int, int]:
        added = quarantined = 0
        for r in sorted(rates, key=lambda x: x.date):
            spec = RATE_SPECS[r.code]
            obs = RateObservation(code=r.code, date=r.date, valeur=r.valeur, unite=spec.unite,
                                  source_id=source_id, url_document=result.url, hash_brut=result.sha256,
                                  date_publication=published)
            issues = check_rate(obs, self.store.previous_rate(r.code, r.date))
            if issues:
                for issue in issues:
                    if self.store.add_quarantine("rates", obs.model_dump(mode="json"), issue.motif,
                                                 issue.details, source_id, run_id):
                        quarantined += 1
                        self.alerts.add("anomalie", source_id,
                                        f"{r.code} au {r.date} mis en quarantaine ({issue.motif}) : {issue.details}")
                continue
            outcome = self.store.upsert_rate(obs, run_id)
            if outcome != "unchanged":
                added += 1
            if outcome == "revised":
                self.alerts.add("info", source_id, f"{r.code} au {r.date} révisé par la source → {r.valeur}")
        return added, quarantined

    def _run(self, source_id: str, job: Callable[[int], tuple[int, int, str | None]]) -> SourceOutcome:
        run_id = self.store.start_run(source_id)
        try:
            added, quarantined, published = job(run_id)
        except StructureChanged as exc:
            self.store.mark_source(source_id, ok=False, message=exc.detail, structure_changed=True)
            self.alerts.add("structure", source_id, exc.detail)
            out = SourceOutcome(source_id, "echec", errors=[str(exc)])
        except FetchError as exc:
            self.store.mark_source(source_id, ok=False, message=exc.reason, blocked=exc.blocked)
            level: Level = "info" if source_id == "bvmt" and exc.blocked else "erreur"
            self.alerts.add(level, source_id, f"lecture impossible : {exc.reason}")
            out = SourceOutcome(source_id, "echec", errors=[str(exc)])
        except Exception as exc:  # erreur imprévue : on l'enregistre, on continue avec les autres sources
            log.exception("Erreur inattendue sur %s", source_id)
            self.store.mark_source(source_id, ok=False, message=f"{type(exc).__name__}: {exc}")
            self.alerts.add("erreur", source_id, f"erreur inattendue : {type(exc).__name__}: {exc}")
            out = SourceOutcome(source_id, "echec", errors=[repr(exc)])
        else:
            self.store.mark_source(source_id, ok=True, published=published)
            statut = "succes" if added or quarantined else "rien_de_neuf"
            if quarantined and not added:
                statut = "partiel"
            out = SourceOutcome(source_id, statut, added, quarantined)
        self.store.finish_run(run_id, out.statut, out.added, out.quarantined, out.errors)
        self.outcomes.append(out)
        return out

    # ------------------------------------------------------------------ BCT
    def bct_indicateurs(self) -> SourceOutcome:
        sid = "bct_indicateurs"

        def job(run_id: int) -> tuple[int, int, str | None]:
            res = self._fetch(sid, SOURCES_BY_ID[sid].url, conditional=False)
            updated, parsed = bct.parse_indicateurs(res.text())
            self.store.store_raw(sid, res, updated.isoformat())
            kept = [p for p in parsed if p.code in ("TAUX_DIRECTEUR", "TM_JOUR")]
            for p in parsed:
                if p.code.startswith("FX_"):
                    self._fx_cross.setdefault(p.code, {})[sid] = (p.date, p.valeur)
            a, q = self._ingest(sid, run_id, res, kept, updated)
            return a, q, updated.isoformat()

        return self._run(sid, job)

    def bct_cours(self) -> SourceOutcome:
        sid = "bct_cours"

        def job(run_id: int) -> tuple[int, int, str | None]:
            res = self._fetch(sid, SOURCES_BY_ID[sid].url, conditional=False)
            parsed = bct.parse_cours(res.text())
            day = parsed[0].date
            self.store.store_raw(sid, res, day.isoformat())
            for p in parsed:
                self._fx_cross.setdefault(p.code, {})[sid] = (p.date, p.valeur)
            a, q = self._ingest(sid, run_id, res, parsed, day)
            return a, q, day.isoformat()

        return self._run(sid, job)

    def bct_monthly(self, sid: str, code: str, needle: str) -> SourceOutcome:
        def job(run_id: int) -> tuple[int, int, str | None]:
            res = self._fetch(sid, SOURCES_BY_ID[sid].url, conditional=False)
            parsed = bct.parse_monthly_table(res.text(), code, needle)
            last = max(p.date for p in parsed)
            self.store.store_raw(sid, res, last.isoformat())
            a, q = self._ingest(sid, run_id, res, parsed, None)
            return a, q, last.isoformat()

        return self._run(sid, job)

    def check_fx_coherence(self) -> None:
        """L'EUR et l'USD paraissent sur deux pages BCT : ils doivent concorder à 0,001 TND près."""
        for code, by_source in self._fx_cross.items():
            if {"bct_cours", "bct_indicateurs"} <= set(by_source):
                (d1, v1), (d2, v2) = by_source["bct_cours"], by_source["bct_indicateurs"]
                if d1 == d2:
                    issue = check_cross_source(code, v1, v2, Decimal("0.001"))
                    if issue:
                        self.alerts.add("anomalie", "bct_cours", f"écart entre pages BCT : {issue.details}")

    # ------------------------------------------------------------------ INS
    def ins_ipc(self) -> SourceOutcome:
        sid = "ins_ipc"

        def job(run_id: int) -> tuple[int, int, str | None]:
            home = self._fetch(sid, ins.INS_BASE, conditional=False)
            pub_url = ins.find_latest_publication(home.text())
            pub = self._fetch(sid, pub_url, conditional=False)
            published = ins.parse_publication_date(pub.text())
            xlsx_url = ins.find_xlsx(pub.text())
            cache = self.store.get_cache(xlsx_url)
            res = self._fetch(sid, xlsx_url)
            if res.not_modified:
                return 0, 0, published.isoformat() if published else None
            if cache and cache.sha256 == res.sha256:
                return 0, 0, published.isoformat() if published else None
            ipc = ins.parse_ipc_xlsx(res.content)
            self.store.store_raw(sid, res, published.isoformat() if published else None)
            rates = [bct.ParsedRate("IPC_GLISSEMENT", ipc.periode, ipc.glissement_annuel),
                     bct.ParsedRate("IPC_MENSUEL", ipc.periode, ipc.variation_mensuelle)]
            a, q = self._ingest(sid, run_id, res, rates, published)
            return a, q, published.isoformat() if published else None

        return self._run(sid, job)

    # ------------------------------------------------------------------ passes
    def a_rattraper(self, today: date) -> list[str]:
        """Taux à relire sans attendre la collecte suivante : dernière lecture en échec, ou TMM du mois écoulé
        pas encore enregistré."""
        due = [sid for sid in TAUX if self.store.source_status(sid)["statut"] not in ("ok", "inconnu")]
        mois_ecoule = today.replace(day=1) - timedelta(days=1)
        dernier = self.store.conn.execute("SELECT MAX(date) FROM rates WHERE code='TMM'").fetchone()[0]
        if "bct_tmm" not in due and (dernier is None or dernier < mois_ecoule.isoformat()):
            due.append("bct_tmm")
        return due

    def run_rattrapage(self, today: date) -> list[SourceOutcome]:
        """Passage léger entre deux collectes. Une seule requête d'essai par site : s'il ne répond toujours pas,
        on n'insiste pas et rien n'est écrit (la collecte quotidienne a déjà noté la panne)."""
        due = self.a_rattraper(today)
        joignable: dict[str, bool] = {}
        for sid in due:
            url = SOURCES_BY_ID[sid].url
            host = urlsplit(url).netloc
            if host not in joignable:
                try:
                    self.client.fetch(url, tries=1)
                    joignable[host] = True
                except FetchError as exc:
                    log.info("Rattrapage : %s", exc)
                    joignable[host] = False
            if joignable[host]:
                self._read_rate(sid)
        if {"bct_indicateurs", "bct_cours"} <= set(due):
            self.check_fx_coherence()
        return self.outcomes

    def _read_rate(self, sid: str) -> SourceOutcome:
        if sid == "bct_indicateurs":
            return self.bct_indicateurs()
        if sid == "bct_cours":
            return self.bct_cours()
        if sid == "bct_tmm":
            return self.bct_monthly(sid, "TMM", "Taux moyen du marché monétaire")
        if sid == "bct_taux_directeur":
            return self.bct_monthly(sid, "TAUX_DIRECTEUR", "Taux d'intérêt directeur")
        return self.ins_ipc()

    def run_daily(self) -> list[SourceOutcome]:
        for sid in TAUX:
            self._read_rate(sid)
            if sid == "bct_cours":
                self.check_fx_coherence()
        return self.outcomes

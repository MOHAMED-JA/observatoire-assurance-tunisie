"""Orchestration de la collecte : lecture polie, archivage du brut, parsing, contrôles, enregistrement."""

from __future__ import annotations

import logging
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal

from oat.alerts import Alerts, Level
from oat.catalog import SOURCES_BY_ID
from oat.db import Store
from oat.http import FetchError, FetchResult, PoliteClient
from oat.models import RATE_SPECS, RateObservation
from oat.quality import check_cross_source, check_rate
from oat.sources import StructureChanged, bct, ins

log = logging.getLogger("oat")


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

    # ------------------------------------------------------------------ BVMT (sonde)
    def bvmt_probe(self) -> SourceOutcome:
        """Teste chaque jour l'accès à la BVMT. Si le site devient accessible depuis le runner, l'alerte
        l'annonce et la page est archivée pour écrire le parseur."""
        sid = "bvmt"

        def job(run_id: int) -> tuple[int, int, str | None]:
            saved = self.client.max_retries
            self.client.max_retries = 1
            try:
                res = self._fetch(sid, SOURCES_BY_ID[sid].url, conditional=False)
            finally:
                self.client.max_retries = saved
            self.store.store_raw(sid, res)
            self.alerts.add("info", sid, "BVMT accessible depuis ce serveur : page archivée pour le parseur")
            return 0, 0, None

        return self._run(sid, job)

    # ------------------------------------------------------------------ passes
    def run_daily(self) -> list[SourceOutcome]:
        self.bct_indicateurs()
        self.bct_cours()
        self.check_fx_coherence()
        self.bct_monthly("bct_tmm", "TMM", "Taux moyen du marché monétaire")
        self.bct_monthly("bct_taux_directeur", "TAUX_DIRECTEUR", "Taux d'intérêt directeur")
        self.ins_ipc()
        self.bvmt_probe()
        return self.outcomes

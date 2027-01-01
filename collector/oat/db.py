"""Accès à la base SQLite : exécutions, documents bruts, taux, quarantaine, statut des sources."""

from __future__ import annotations

import gzip
import json
import sqlite3
import zlib
from dataclasses import dataclass
from datetime import UTC, date, datetime
from decimal import Decimal
from importlib import resources
from pathlib import Path
from typing import Any, Literal

from oat import __version__, config
from oat.catalog import SOURCES
from oat.http import FetchResult
from oat.models import RATE_SPECS, RateObservation
from oat.referentiel import IndicatorDef

UpsertOutcome = Literal["inserted", "unchanged", "revised", "obsolete"]


def now_iso() -> str:
    return datetime.now(UTC).replace(microsecond=0).isoformat().replace("+00:00", "Z")


@dataclass(frozen=True)
class CacheEntry:
    etag: str | None
    last_modified: str | None
    sha256: str | None


class _BaseStore:
    def __init__(self, db_path: Path | str = config.DB_PATH, raw_dir: Path = config.RAW_DIR) -> None:
        self.db_path = Path(db_path)
        self.raw_dir = raw_dir
        if str(db_path) != ":memory:":
            self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.conn = sqlite3.connect(str(db_path))
        self.conn.row_factory = sqlite3.Row
        self.conn.execute("PRAGMA foreign_keys = ON")
        self.init()

    # ------------------------------------------------------------------ schéma et référentiels
    def init(self) -> None:
        ddl = resources.files("oat").joinpath("schema_sqlite.sql").read_text(encoding="utf-8")
        self.conn.executescript(ddl)
        for s in SOURCES:
            self.conn.execute(
                """INSERT INTO sources(id, nom, url, type, frequence, notes) VALUES (?,?,?,?,?,?)
                   ON CONFLICT(id) DO UPDATE SET nom=excluded.nom, url=excluded.url, type=excluded.type,
                   frequence=excluded.frequence, notes=excluded.notes""",
                (s.id, s.nom, s.url, s.type, s.frequence, s.notes or None),
            )
        for spec in RATE_SPECS.values():
            self.conn.execute(
                """INSERT INTO indicators(code, libelle_fr, libelle_ar, unite, frequence, famille, definition,
                   borne_min, borne_max, variation_max) VALUES (?,?,?,?,?,?,?,?,?,?)
                   ON CONFLICT(code) DO UPDATE SET libelle_fr=excluded.libelle_fr, libelle_ar=excluded.libelle_ar,
                   unite=excluded.unite, frequence=excluded.frequence, definition=excluded.definition,
                   borne_min=excluded.borne_min, borne_max=excluded.borne_max,
                   variation_max=excluded.variation_max""",
                (spec.code, spec.libelle_fr, spec.libelle_ar, spec.unite, spec.frequence,
                 "macro" if spec.code.startswith("IPC") else "taux", spec.definition,
                 float(spec.borne_min), float(spec.borne_max), float(spec.variation_max)),
            )
        self.conn.commit()

    def close(self) -> None:
        self.conn.close()

    # ------------------------------------------------------------------ exécutions
    def start_run(self, source_id: str) -> int:
        cur = self.conn.execute(
            "INSERT INTO collection_runs(source_id, debut, statut, version_collecteur) VALUES (?,?,?,?)",
            (source_id, now_iso(), "en_cours", __version__),
        )
        self.conn.commit()
        assert cur.lastrowid is not None
        return cur.lastrowid

    def finish_run(self, run_id: int, statut: str, added: int = 0, quarantined: int = 0,
                   errors: list[str] | None = None) -> None:
        self.conn.execute(
            """UPDATE collection_runs SET fin=?, statut=?, lignes_ajoutees=?, lignes_quarantaine=?, erreurs=?
               WHERE id=?""",
            (now_iso(), statut, added, quarantined, json.dumps(errors or [], ensure_ascii=False), run_id),
        )
        self.conn.commit()

    # ------------------------------------------------------------------ statut des sources
    def mark_source(self, source_id: str, *, ok: bool, message: str = "", blocked: bool = False,
                    structure_changed: bool = False, published: str | None = None) -> None:
        ts = now_iso()
        if ok:
            self.conn.execute(
                """UPDATE sources SET statut='ok', derniere_verification=?, dernier_succes=?,
                   echecs_consecutifs=0, dernier_message=?,
                   derniere_publication=COALESCE(?, derniere_publication) WHERE id=?""",
                (ts, ts, message or None, published, source_id),
            )
        else:
            row = self.conn.execute("SELECT echecs_consecutifs FROM sources WHERE id=?", (source_id,)).fetchone()
            fails = (row["echecs_consecutifs"] if row else 0) + 1
            if blocked:
                statut = "bloquee"
            elif structure_changed or fails >= 3:
                statut = "en_panne"
            else:
                statut = "degrade"
            self.conn.execute(
                """UPDATE sources SET statut=?, derniere_verification=?, echecs_consecutifs=?,
                   dernier_message=? WHERE id=?""",
                (statut, ts, fails, message, source_id),
            )
        self.conn.commit()

    def source_status(self, source_id: str) -> sqlite3.Row:
        row: sqlite3.Row | None = self.conn.execute("SELECT * FROM sources WHERE id=?", (source_id,)).fetchone()
        assert row is not None
        return row

    # ------------------------------------------------------------------ cache HTTP
    def get_cache(self, url: str) -> CacheEntry | None:
        row = self.conn.execute("SELECT etag, last_modified, sha256 FROM http_cache WHERE url=?", (url,)).fetchone()
        return CacheEntry(row["etag"], row["last_modified"], row["sha256"]) if row else None

    def put_cache(self, result: FetchResult) -> None:
        self.conn.execute(
            """INSERT INTO http_cache(url, etag, last_modified, sha256, maj_le) VALUES (?,?,?,?,?)
               ON CONFLICT(url) DO UPDATE SET etag=excluded.etag, last_modified=excluded.last_modified,
               sha256=excluded.sha256, maj_le=excluded.maj_le""",
            (result.url, result.etag, result.last_modified, result.sha256, now_iso()),
        )
        self.conn.commit()

    # ------------------------------------------------------------------ documents bruts
    def store_raw(self, source_id: str, result: FetchResult, date_publication: str | None = None) -> int:
        sha = result.sha256
        row = self.conn.execute("SELECT id FROM raw_documents WHERE sha256=?", (sha,)).fetchone()
        if row:
            return int(row["id"])
        packed = gzip.compress(result.content, mtime=0)
        chemin: str | None = None
        if len(packed) <= config.RAW_MAX_BYTES:
            target = self.raw_dir / source_id / f"{sha}.gz"
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(packed)
            chemin = str(target.relative_to(self.raw_dir.parent)) if self.raw_dir.parent in target.parents \
                else str(target)
        cur = self.conn.execute(
            """INSERT INTO raw_documents(source_id, url, sha256, content_type, taille_octets, chemin_stockage,
               date_publication, date_collecte) VALUES (?,?,?,?,?,?,?,?)""",
            (source_id, result.url, sha, result.content_type, len(result.content), chemin,
             date_publication, now_iso()),
        )
        self.conn.commit()
        assert cur.lastrowid is not None
        return cur.lastrowid

    # ------------------------------------------------------------------ taux
    def previous_rate(self, code: str, before: date) -> Decimal | None:
        row = self.conn.execute(
            """SELECT valeur FROM rates WHERE code=? AND date<? AND est_courante=1
               ORDER BY date DESC LIMIT 1""",
            (code, before.isoformat()),
        ).fetchone()
        return Decimal(row["valeur"]) if row else None

    def upsert_rate(self, obs: RateObservation, run_id: int | None) -> UpsertOutcome:
        current = self.conn.execute(
            "SELECT id, valeur, version FROM rates WHERE code=? AND date=? AND source_id=? AND est_courante=1",
            (obs.code, obs.date.isoformat(), obs.source_id),
        ).fetchone()
        if current and Decimal(current["valeur"]) == obs.valeur:
            return "unchanged"
        version = (current["version"] + 1) if current else 1
        if current:
            # Révision par la source : l'ancienne valeur est conservée, marquée non courante.
            self.conn.execute("UPDATE rates SET est_courante=0 WHERE id=?", (current["id"],))
        cur = self.conn.execute(
            """INSERT INTO rates(code, date, valeur, unite, source_id, url_document, date_publication,
               date_collecte, hash_brut, run_id, version) VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
            (obs.code, obs.date.isoformat(), str(obs.valeur), obs.unite, obs.source_id, obs.url_document,
             obs.date_publication.isoformat() if obs.date_publication else None, now_iso(), obs.hash_brut,
             run_id, version),
        )
        if current:
            self.conn.execute("UPDATE rates SET remplace_par=? WHERE id=?", (cur.lastrowid, current["id"]))
        self.conn.commit()
        return "revised" if current else "inserted"

    # ------------------------------------------------------------------ quarantaine
    def add_quarantine(self, cible: str, payload: dict[str, object], motif: str, details: dict[str, object],
                       source_id: str, run_id: int | None) -> bool:
        """Renvoie True si la valeur est nouvelle en quarantaine (False si déjà en attente)."""
        cur = self.conn.execute(
            """INSERT OR IGNORE INTO quarantine(cible, payload, motif, details, source_id, run_id, cree_le)
               VALUES (?,?,?,?,?,?,?)""",
            (cible, json.dumps(payload, ensure_ascii=False, sort_keys=True, default=str), motif,
             json.dumps(details, ensure_ascii=False, default=str), source_id, run_id, now_iso()),
        )
        self.conn.commit()
        return cur.rowcount == 1


# ---------------------------------------------------------------------- phase 3 : sociétés et observations

def _migrate(conn: sqlite3.Connection) -> None:
    cols = {r[1] for r in conn.execute("PRAGMA table_info(companies)")}
    if "cle" not in cols:
        conn.execute("ALTER TABLE companies ADD COLUMN cle TEXT")
        conn.execute("CREATE UNIQUE INDEX IF NOT EXISTS companies_cle_uq ON companies(cle)")
    for col in ("site_web", "logo", "logo_url", "logo_verifie_le"):
        if col not in cols:
            conn.execute(f"ALTER TABLE companies ADD COLUMN {col} TEXT")
    reg_cols = {r[1] for r in conn.execute("PRAGMA table_info(reg_textes)")}
    if reg_cols and "extracteur" not in reg_cols:
        conn.execute("ALTER TABLE reg_textes ADD COLUMN extracteur INTEGER NOT NULL DEFAULT 1")
    interim_cols = {r[1] for r in conn.execute("PRAGMA table_info(ef_interim_documents)")}
    for col, decl in (("sha256", "TEXT"), ("statut", "TEXT CHECK (statut IN ('ok','partiel','echec','quarantaine'))"),
                      ("message", "TEXT"), ("nb_valeurs", "INTEGER NOT NULL DEFAULT 0"),
                      ("parser_version", "INTEGER"), ("traite_le", "TEXT")):
        if interim_cols and col not in interim_cols:
            conn.execute(f"ALTER TABLE ef_interim_documents ADD COLUMN {col} {decl}")
    ef_cols = {r[1] for r in conn.execute("PRAGMA table_info(ef_documents)")}
    if ef_cols and "methode" not in ef_cols:  # « texte » (PDF) ou « ocr » (pages-images reconnues)
        conn.execute("ALTER TABLE ef_documents ADD COLUMN methode TEXT NOT NULL DEFAULT 'texte'")
    sr_cols = {r[1] for r in conn.execute("PRAGMA table_info(secteur_rapports)")}
    if sr_cols and "branches" not in sr_cols:
        conn.execute("ALTER TABLE secteur_rapports ADD COLUMN branches TEXT")
    news_cols = {r[1] for r in conn.execute("PRAGMA table_info(news)")}
    if news_cols and "company_id" not in news_cols:
        conn.execute("ALTER TABLE news ADD COLUMN company_id INTEGER REFERENCES companies(id)")
    actu_cols = {r[1] for r in conn.execute("PRAGMA table_info(actualites)")}
    if actu_cols and "company_id" not in actu_cols:
        conn.execute("ALTER TABLE actualites ADD COLUMN company_id INTEGER REFERENCES companies(id)")


class Store(_BaseStore):
    """Extension du Store pour les données d'activité et de marché."""

    def init(self) -> None:
        _migrate_if_needed(self.conn)
        super().init()
        self.apply_former_names()

    def apply_former_names(self) -> list[tuple[int, int]]:
        """Réunit une société enregistrée sous une ancienne dénomination (voir `FORMER_NAMES`) avec la société
        actuelle. Rien n'est effacé : les observations des deux noms pour une même période restent, la plus
        récemment publiée étant la valeur courante, l'autre une version remplacée. Chaque fusion est journalisée."""
        from oat.referentiel import FORMER_NAMES
        merged: list[tuple[int, int]] = []
        for old_key, new_key in FORMER_NAMES.items():
            old = self.conn.execute("SELECT * FROM companies WHERE cle=?", (old_key,)).fetchone()
            if old is None:
                continue
            new = self.conn.execute("SELECT * FROM companies WHERE cle=?", (new_key,)).fetchone()
            if new is None:  # seule l'ancienne existe : elle prend la clé actuelle
                self.conn.execute("UPDATE companies SET cle=? WHERE id=?", (new_key, old["id"]))
                self._log_merge(dict(old), {"cle": new_key})
                continue
            self._merge_company(int(old["id"]), int(new["id"]))
            merged.append((int(old["id"]), int(new["id"])))
        self._rekey_secteur(FORMER_NAMES)
        self.conn.commit()
        return merged

    def _rekey_secteur(self, former: dict[str, str]) -> None:
        """Tableaux des rapports annuels (primes par société, chiffre d'affaires par branche) : une ligne lue sous
        une ancienne dénomination passe sous la clé actuelle. Si l'exercice existe déjà sous la clé actuelle, la
        ligne ancienne reste telle quelle (aucune valeur n'est écrasée)."""
        c = self.conn
        for old_key, new_key in former.items():
            row = c.execute("SELECT id FROM companies WHERE cle=?", (new_key,)).fetchone()
            cid = int(row["id"]) if row else None
            for table in ("secteur_valeurs", "secteur_branches"):
                n = c.execute(f"UPDATE OR IGNORE {table} SET cle=?, company_id=? WHERE cle=?",
                              (new_key, cid, old_key)).rowcount
                if n:
                    self._log_merge({"table": table, "cle": old_key}, {"cle": new_key, "company_id": cid, "lignes": n})

    def _merge_company(self, old_id: int, new_id: int) -> None:
        c = self.conn
        # 1. observations en double (même indicateur, période et source) : la plus récente reste courante
        dups = c.execute(
            """SELECT a.id AS a_id, b.id AS b_id, IFNULL(a.date_publication,'') AS a_pub,
                      IFNULL(b.date_publication,'') AS b_pub
               FROM observations a JOIN observations b
                 ON a.indicator_id=b.indicator_id AND a.periode=b.periode AND a.source_id=b.source_id
               WHERE a.company_id=? AND b.company_id=? AND a.est_courante=1 AND b.est_courante=1""",
            (old_id, new_id)).fetchall()
        for d in dups:
            keep, drop = (d["a_id"], d["b_id"]) if d["a_pub"] > d["b_pub"] else (d["b_id"], d["a_id"])
            c.execute("UPDATE observations SET est_courante=0, remplace_par=? WHERE id=?", (keep, drop))
        # 2. rattachement de tout le reste à la société actuelle
        for table in ("observations", "cmf_documents", "ef_documents", "news"):
            c.execute(f"UPDATE {table} SET company_id=? WHERE company_id=?", (new_id, old_id))
        c.execute("UPDATE OR IGNORE stock_quotes SET company_id=? WHERE company_id=?", (new_id, old_id))
        c.execute("UPDATE OR IGNORE stock_profiles SET company_id=? WHERE company_id=?", (new_id, old_id))
        # 3. noms connus réunis, puis l'ancienne fiche disparaît (elle n'a plus aucune donnée rattachée)
        old = c.execute("SELECT * FROM companies WHERE id=?", (old_id,)).fetchone()
        new = c.execute("SELECT * FROM companies WHERE id=?", (new_id,)).fetchone()
        alias = sorted({*json.loads(new["alias"]), *json.loads(old["alias"]), old["nom"]})
        c.execute("UPDATE companies SET alias=? WHERE id=?", (json.dumps(alias, ensure_ascii=False), new_id))
        if c.execute("SELECT 1 FROM stock_quotes WHERE company_id=?", (old_id,)).fetchone() is None:
            c.execute("DELETE FROM companies WHERE id=?", (old_id,))
        self._log_merge(dict(old), {"fusionnee_dans": new_id, "nom": new["nom"], "doublons": len(dups)})

    def _log_merge(self, avant: dict[str, object], apres: dict[str, object]) -> None:
        self.conn.execute(
            "INSERT INTO audit_log(table_name, operation, row_id, avant, apres) VALUES ('companies','RENAME',?,?,?)",
            (avant.get("id"), json.dumps(avant, ensure_ascii=False, default=str),
             json.dumps(apres, ensure_ascii=False)))

    def ensure_company(self, nom: str, *, type_: str | None = None) -> int:
        from oat.referentiel import company_key
        cle = company_key(nom)
        row = self.conn.execute("SELECT id, alias, type FROM companies WHERE cle=?", (cle,)).fetchone()
        if row:
            alias = set(json.loads(row["alias"]))
            if nom not in alias:
                alias.add(nom)
                self.conn.execute("UPDATE companies SET alias=? WHERE id=?",
                                  (json.dumps(sorted(alias), ensure_ascii=False), row["id"]))
            if type_ and not row["type"]:
                self.conn.execute("UPDATE companies SET type=? WHERE id=?", (type_, row["id"]))
            self.conn.commit()
            return int(row["id"])
        cur = self.conn.execute(
            "INSERT INTO companies(nom, cle, type, alias) VALUES (?,?,?,?)",
            (nom, cle, type_, json.dumps([nom], ensure_ascii=False)),
        )
        self.conn.commit()
        assert cur.lastrowid is not None
        return cur.lastrowid

    def ensure_indicator(self, base: str, branche: str) -> int:
        from oat.referentiel import indicator_def
        return self.ensure_indicator_def(indicator_def(base, branche))

    def ensure_indicator_def(self, d: IndicatorDef) -> int:
        self.conn.execute(
            """INSERT INTO indicators(code, libelle_fr, libelle_ar, unite, frequence, famille, branche, definition)
               VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(code) DO UPDATE SET libelle_fr=excluded.libelle_fr,
               libelle_ar=excluded.libelle_ar, unite=excluded.unite, definition=excluded.definition""",
            (d.code, d.libelle_fr, d.libelle_ar, d.unite, d.frequence, d.famille, d.branche, d.definition),
        )
        row = self.conn.execute("SELECT id FROM indicators WHERE code=?", (d.code,)).fetchone()
        return int(row["id"])

    def upsert_observation(self, *, indicator_id: int, company_id: int | None, periode: str, debut: date,
                           fin: date, valeur: Decimal, source_id: str, url_document: str, hash_brut: str,
                           raw_document_id: int | None, page: int | None, date_publication: str | None,
                           run_id: int | None) -> UpsertOutcome:
        current = self.conn.execute(
            """SELECT id, valeur, version, date_publication FROM observations WHERE indicator_id=?
               AND IFNULL(company_id,0)=? AND periode=? AND source_id=? AND est_courante=1""",
            (indicator_id, company_id or 0, periode, source_id),
        ).fetchone()
        if current and Decimal(current["valeur"]) == valeur:
            return "unchanged"
        if current and current["date_publication"] and date_publication \
                and date_publication < current["date_publication"]:
            return "obsolete"  # document plus ancien que la valeur courante : il ne la remplace pas
        if current:
            self.conn.execute("UPDATE observations SET est_courante=0 WHERE id=?", (current["id"],))
        cur = self.conn.execute(
            """INSERT INTO observations(indicator_id, company_id, periode, periode_debut, periode_fin, valeur,
               source_id, raw_document_id, url_document, page_document, date_publication, date_collecte,
               hash_brut, run_id, version) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (indicator_id, company_id, periode, debut.isoformat(), fin.isoformat(), str(valeur), source_id,
             raw_document_id, url_document, page, date_publication, now_iso(), hash_brut, run_id,
             (current["version"] + 1) if current else 1),
        )
        if current:
            self.conn.execute("UPDATE observations SET remplace_par=? WHERE id=?", (cur.lastrowid, current["id"]))
        return "revised" if current else "inserted"

    def commit(self) -> None:
        self.conn.commit()

    # -------------------------------------------------------------- documents CMF
    def cmf_document(self, url: str) -> sqlite3.Row | None:
        row: sqlite3.Row | None = self.conn.execute("SELECT * FROM cmf_documents WHERE url=?", (url,)).fetchone()
        return row

    def record_cmf_document(self, *, url: str, societe: str, company_id: int | None, trimestre: int, annee: int,
                            date_publication: str, sha256: str | None, statut: str, message: str | None,
                            nb_valeurs: int, parser_version: int) -> None:
        self.conn.execute(
            """INSERT INTO cmf_documents(url, societe, company_id, trimestre, annee, date_publication, sha256,
               statut, message, nb_valeurs, parser_version, traite_le) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
               ON CONFLICT(url) DO UPDATE SET sha256=excluded.sha256, statut=excluded.statut,
               message=excluded.message, nb_valeurs=excluded.nb_valeurs, parser_version=excluded.parser_version,
               traite_le=excluded.traite_le, company_id=excluded.company_id""",
            (url, societe, company_id, trimestre, annee, date_publication, sha256, statut, message, nb_valeurs,
             parser_version, now_iso()),
        )
        self.conn.commit()

    def ef_document(self, url: str) -> sqlite3.Row | None:
        row: sqlite3.Row | None = self.conn.execute("SELECT * FROM ef_documents WHERE url=?", (url,)).fetchone()
        return row

    def record_ef_document(self, *, url: str, societe: str, company_id: int | None, annee: int | None,
                           date_publication: str | None, sha256: str | None, statut: str, message: str | None,
                           nb_valeurs: int, parser_version: int, methode: str = "texte") -> None:
        self.conn.execute(
            """INSERT INTO ef_documents(url, societe, company_id, annee, date_publication, sha256, statut, message,
               nb_valeurs, parser_version, traite_le, methode) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
               ON CONFLICT(url) DO UPDATE SET sha256=excluded.sha256, statut=excluded.statut, annee=excluded.annee,
               message=excluded.message, nb_valeurs=excluded.nb_valeurs, parser_version=excluded.parser_version,
               traite_le=excluded.traite_le, company_id=excluded.company_id, methode=excluded.methode""",
            (url, societe, company_id, annee, date_publication, sha256, statut, message, nb_valeurs,
             parser_version, now_iso(), methode),
        )
        self.conn.commit()

    def set_ef_parser_version(self, url: str, version: int) -> None:
        self.conn.execute("UPDATE ef_documents SET parser_version=? WHERE url=?", (version, url))
        self.conn.commit()

    def record_ef_interim(self, *, url: str, societe: str, company_id: int, annee: int | None, periode: str,
                          date_publication: str | None) -> bool:
        """Recense un état financier intermédiaire. Renvoie True s'il est nouveau."""
        cur = self.conn.execute(
            """INSERT INTO ef_interim_documents(url, societe, company_id, annee, periode, date_publication, vu_le)
               VALUES (?,?,?,?,?,?,?) ON CONFLICT(url) DO NOTHING""",
            (url, societe, company_id, annee, periode, date_publication, now_iso()))
        return cur.rowcount > 0

    def ef_interim(self, url: str) -> sqlite3.Row | None:
        row: sqlite3.Row | None = self.conn.execute(
            "SELECT * FROM ef_interim_documents WHERE url=?", (url,)).fetchone()
        return row

    def record_ef_interim_reading(self, *, url: str, sha256: str | None, statut: str, message: str | None,
                                  values: dict[str, tuple[Decimal, int | None]], parser_version: int) -> None:
        """Résultat de la lecture d'un état intermédiaire : remplace les chiffres de la lecture précédente (aucun
        chiffre n'est gardé pour un document en échec ou en quarantaine)."""
        self.conn.execute("DELETE FROM ef_interim_values WHERE url=?", (url,))
        self.conn.executemany(
            "INSERT INTO ef_interim_values(url, poste, valeur, page) VALUES (?,?,?,?)",
            [(url, poste, str(v), page) for poste, (v, page) in values.items()])
        self.conn.execute(
            """UPDATE ef_interim_documents SET sha256=?, statut=?, message=?, nb_valeurs=?, parser_version=?,
               traite_le=? WHERE url=?""",
            (sha256, statut, message, len(values), parser_version, now_iso(), url))
        self.conn.commit()

    def record_ef_branches(self, *, url: str, company_id: int | None, annee: int | None, sha256: str | None,
                           statut: str, message: str | None, colonnes: str | None, page: int | None,
                           values: dict[str, dict[str, Decimal]], version: int) -> None:
        """Lecture de l'annexe 13 d'un état financier annuel : remplace celle d'avant (aucun chiffre gardé si la
        lecture n'a rien retenu)."""
        self.conn.execute("DELETE FROM ef_branches WHERE url=?", (url,))
        self.conn.execute(
            """INSERT INTO ef_branches_documents(url, company_id, annee, sha256, statut, message, colonnes, page,
               version, traite_le) VALUES (?,?,?,?,?,?,?,?,?,?)
               ON CONFLICT(url) DO UPDATE SET company_id=excluded.company_id, annee=excluded.annee,
               sha256=excluded.sha256, statut=excluded.statut, message=excluded.message, colonnes=excluded.colonnes,
               page=excluded.page, version=excluded.version, traite_le=excluded.traite_le""",
            (url, company_id, annee, sha256, statut, message, colonnes, page, version, now_iso()))
        self.conn.executemany(
            "INSERT INTO ef_branches(url, branche, element, valeur) VALUES (?,?,?,?)",
            [(url, b, e, str(v)) for b, vals in values.items() for e, v in vals.items()])
        self.conn.commit()

    def ef_branches_version(self, url: str) -> int | None:
        row = self.conn.execute("SELECT version FROM ef_branches_documents WHERE url=?", (url,)).fetchone()
        return int(row["version"]) if row else None

    def retire_document_values(self, source_id: str, url_document: str, keep: set[str]) -> int:
        """Une nouvelle lecture d'un document ne retrouve plus certains postes : leurs valeurs cessent d'être
        courantes (elles restent dans l'historique, la modification est tracée par le journal d'audit)."""
        rows = self.conn.execute(
            """SELECT o.id, i.code FROM observations o JOIN indicators i ON i.id = o.indicator_id
               WHERE o.source_id=? AND o.url_document=? AND o.est_courante=1""", (source_id, url_document)).fetchall()
        ids = [r["id"] for r in rows if r["code"] not in keep]
        self.conn.executemany("UPDATE observations SET est_courante=0 WHERE id=?", [(i,) for i in ids])
        return len(ids)

    def set_stock_profile(self, company_id: int, *, isin: str | None, mnemonique: str | None,
                          marche: str | None, compartiment: str | None, mode_cotation: str | None,
                          url: str, verifie_le: str) -> None:
        self.conn.execute(
            """INSERT INTO stock_profiles(company_id, isin, mnemonique, marche, compartiment, mode_cotation, url,
               verifie_le) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(company_id) DO UPDATE SET isin=excluded.isin,
               mnemonique=excluded.mnemonique, marche=excluded.marche, compartiment=excluded.compartiment,
               mode_cotation=excluded.mode_cotation, url=excluded.url, verifie_le=excluded.verifie_le""",
            (company_id, isin, mnemonique, marche, compartiment, mode_cotation, url, verifie_le))
        if mnemonique:
            self.conn.execute("UPDATE companies SET code_bvmt=? WHERE id=?", (mnemonique, company_id))
        self.conn.commit()

    def set_listing(self, company_id: int, *, cotee: bool, source_id: str, verifiee_le: str) -> bool:
        """Statut « cotée » d'une société ; retourne True s'il a changé."""
        row = self.conn.execute("SELECT cotee FROM companies WHERE id=?", (company_id,)).fetchone()
        changed = row is not None and row["cotee"] != int(cotee)
        self.conn.execute("UPDATE companies SET cotee=?, cotee_source_id=?, cotee_verifiee_le=? WHERE id=?",
                          (int(cotee), source_id, verifiee_le, company_id))
        self.conn.commit()
        return changed

    def set_company_site(self, company_id: int, site: str | None) -> None:
        self.conn.execute("UPDATE companies SET site_web=? WHERE id=?", (site, company_id))

    def set_company_logo(self, company_id: int, *, fichier: str | None, url: str | None, verifie_le: str) -> None:
        self.conn.execute("UPDATE companies SET logo=?, logo_url=?, logo_verifie_le=? WHERE id=?",
                          (fichier, url, verifie_le, company_id))

    def company_index(self) -> tuple[dict[str, int], dict[int, set[str]]]:
        """Clés normalisées → id, et noms connus de chaque société (nom + alias)."""
        keys: dict[str, int] = {}
        names: dict[int, set[str]] = {}
        for r in self.conn.execute("SELECT id, nom, cle, alias FROM companies"):
            keys[r["cle"]] = int(r["id"])
            names[int(r["id"])] = {r["nom"], *json.loads(r["alias"])}
        return keys, names

    def has_raw_url(self, url: str) -> bool:
        return self.conn.execute("SELECT 1 FROM raw_documents WHERE url=?", (url,)).fetchone() is not None

    # -------------------------------------------------------------- veille
    def add_news(self, *, titre: str, source_id: str, url: str, date_: str | None, categorie: str,
                 langue: str = "fr", company_id: int | None = None) -> bool:
        """Ajoute une publication ; retourne True si elle est nouvelle. Une publication déjà connue reçoit
        seulement la société à laquelle elle se rapporte, si elle n'en avait pas."""
        cur = self.conn.execute(
            """INSERT INTO news(titre, source_id, url, date, categorie, langue, date_collecte, company_id)
               VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(url) DO NOTHING""",
            (titre, source_id, url, date_, categorie, langue, now_iso(), company_id))
        new = cur.rowcount > 0
        if not new and company_id is not None:
            self.conn.execute("UPDATE news SET company_id=? WHERE url=? AND company_id IS NULL", (company_id, url))
        self.conn.commit()
        return new

    # -------------------------------------------------------------- agents d'assurance (CGA)
    def agents_years(self) -> set[int]:
        return {int(r[0]) for r in self.conn.execute("SELECT DISTINCT annee FROM agents_repartition")}

    def replace_agents(self, *, annee: int, rows: list[tuple[str, int | None, str, int]], total: int,
                       source_id: str, url_document: str, page: int, hash_brut: str,
                       raw_document_id: int | None) -> int:
        """Remplace le tableau d'un exercice (relecture du même rapport ou rapport corrigé) ; renvoie le
        nombre de cellules nouvelles ou modifiées."""
        before = {(r["societe"], r["gouvernorat"]): r["nombre"] for r in self.conn.execute(
            "SELECT societe, gouvernorat, nombre FROM agents_repartition WHERE annee=?", (annee,))}
        changed = sum(1 for societe, _cid, gouv, n in rows if before.get((societe, gouv)) != n)
        if changed or len(before) != len(rows):
            if before:
                self.conn.execute(
                    "INSERT INTO audit_log(table_name, operation, avant, apres) VALUES ('agents_repartition',"
                    " 'remplacement', ?, ?)", (json.dumps({"annee": annee, "cellules": len(before)}),
                                                json.dumps({"annee": annee, "cellules": len(rows),
                                                            "url": url_document})))
            self.conn.execute("DELETE FROM agents_repartition WHERE annee=?", (annee,))
            now = now_iso()
            self.conn.executemany(
                """INSERT INTO agents_repartition(annee, societe, company_id, gouvernorat, nombre, total_publie,
                   source_id, url_document, page_document, hash_brut, raw_document_id, date_collecte)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
                [(annee, societe, cid, gouv, n, total, source_id, url_document, page, hash_brut, raw_document_id,
                  now) for societe, cid, gouv, n in rows])
        self.conn.commit()
        return changed

    # -------------------------------------------------------------- cadre législatif et réglementaire
    def reg_known(self) -> dict[str, sqlite3.Row]:
        return {r["url"]: r for r in self.conn.execute(
            "SELECT url, sha256, date_collecte, lisible, motif, titre, langue, theme, extracteur FROM reg_textes")}

    def reg_lf_version(self, url: str) -> int:
        """Version du découpage en articles d'une loi de finances enregistrée (0 : jamais découpée)."""
        row = self.conn.execute("SELECT contenu FROM reg_textes WHERE url=?", (url,)).fetchone()
        if not row or not row["contenu"]:
            return 0
        lf = json.loads(zlib.decompress(row["contenu"]).decode("utf-8")).get("lf") or {}
        return int(lf.get("version") or 0)

    def reg_upsert(self, *, url: str, source_id: str, page_url: str, theme: str, langue: str, titre: str,
                   date_source: str | None, sha256: str | None, pages: int | None, lisible: bool,
                   motif: str | None, contenu: dict[str, object] | None, extracteur: int = 1) -> bool:
        """Enregistre un document lu ; renvoie True s'il est nouveau ou si son contenu a changé."""
        packed = zlib.compress(json.dumps(contenu, ensure_ascii=False).encode("utf-8"), 9) if contenu else None
        old = self.conn.execute("SELECT sha256, contenu, lisible, titre, date_source, date_collecte FROM reg_textes "
                                "WHERE url=?", (url,)).fetchone()
        changed = old is None or old["sha256"] != sha256 or (old["contenu"] or b"") != (packed or b"")
        now = now_iso()
        if old is not None and old["lisible"] and old["contenu"] and old["sha256"] and sha256 \
                and old["sha256"] != sha256:  # le document a changé à la même adresse : la version lue est gardée
            self.conn.execute(
                "INSERT OR REPLACE INTO reg_versions(url, sha256, titre, date_source, contenu, date_collecte, "
                "remplace_le) VALUES (?,?,?,?,?,?,?)",
                (url, old["sha256"], old["titre"], old["date_source"], old["contenu"], old["date_collecte"], now))
        self.conn.execute(
            """INSERT INTO reg_textes(url, source_id, page_url, theme, langue, titre, date_source, sha256, pages,
               lisible, motif, contenu, extracteur, present, date_collecte, date_verification)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?)
               ON CONFLICT(url) DO UPDATE SET source_id=excluded.source_id, page_url=excluded.page_url,
               theme=excluded.theme, langue=excluded.langue, titre=excluded.titre, date_source=excluded.date_source,
               sha256=excluded.sha256, pages=excluded.pages, lisible=excluded.lisible, motif=excluded.motif,
               contenu=excluded.contenu, extracteur=excluded.extracteur, present=1,
               date_collecte=excluded.date_collecte,
               date_verification=excluded.date_verification""",
            (url, source_id, page_url, theme, langue, titre, date_source, sha256, pages, int(lisible), motif, packed,
             extracteur, now, now))
        if changed and old is not None:
            self.conn.execute(
                "INSERT INTO audit_log(table_name, operation, avant, apres) VALUES ('reg_textes', 'mise_a_jour', ?, ?)",
                (json.dumps({"url": url, "sha256": old["sha256"]}), json.dumps({"url": url, "sha256": sha256})))
        self.conn.commit()
        return changed

    def reg_seen(self, url: str, *, titre: str, theme: str, page_url: str, checked: bool = False) -> None:
        """Document toujours listé par la source ; `checked` : relu (inchangé) à ce passage."""
        now = now_iso()
        self.conn.execute("UPDATE reg_textes SET present=1, titre=?, theme=?, page_url=?, date_verification=?, "
                          "date_collecte=CASE WHEN ? THEN ? ELSE date_collecte END WHERE url=?",
                          (titre, theme, page_url, now, int(checked), now, url))
        self.conn.commit()

    def reg_mark_absent(self, page_url: str, keep: set[str]) -> int:
        """Documents d'une page de rubrique lue avec succès qui n'y figurent plus."""
        rows = [r["url"] for r in self.conn.execute(
            "SELECT url FROM reg_textes WHERE page_url=? AND present=1", (page_url,)) if r["url"] not in keep]
        self.conn.executemany("UPDATE reg_textes SET present=0 WHERE url=?", [(u,) for u in rows])
        self.conn.commit()
        return len(rows)

    def reg_rows(self) -> list[dict[str, Any]]:
        out: list[dict[str, Any]] = []
        for r in self.conn.execute("SELECT * FROM reg_textes WHERE present=1 ORDER BY url"):
            d = dict(r)
            blob = d.pop("contenu")
            d["contenu"] = json.loads(zlib.decompress(blob).decode("utf-8")) if blob else None
            out.append(d)
        return out

    def reg_versions(self) -> dict[str, list[dict[str, Any]]]:
        """Versions remplacées, par adresse, de la plus récente à la plus ancienne."""
        out: dict[str, list[dict[str, Any]]] = {}
        for r in self.conn.execute("SELECT * FROM reg_versions ORDER BY url, remplace_le DESC"):
            d = dict(r)
            d["contenu"] = json.loads(zlib.decompress(d["contenu"]).decode("utf-8"))
            out.setdefault(d["url"], []).append(d)
        return out

    def raw_content(self, sha256: str) -> bytes | None:
        row = self.conn.execute("SELECT chemin_stockage FROM raw_documents WHERE sha256=?", (sha256,)).fetchone()
        if not row or not row["chemin_stockage"]:
            return None
        p = Path(row["chemin_stockage"])
        if not p.is_absolute():
            p = self.raw_dir.parent / p
        return gzip.decompress(p.read_bytes()) if p.exists() else None


def _migrate_if_needed(conn: sqlite3.Connection) -> None:
    exists = conn.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='companies'").fetchone()
    if exists:
        _migrate(conn)

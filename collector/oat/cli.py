"""Ligne de commande : `oat collect daily`, `oat export`, `oat status`."""

from __future__ import annotations

import argparse
import logging
import os
import sys
from datetime import date
from pathlib import Path

from oat import config
from oat.alerts import Alerts
from oat.catalog import RELECTURE_JOURS
from oat.collect_periodic import PeriodicCollector
from oat.db import Store
from oat.export import export_public
from oat.http import PoliteClient


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="oat", description="Observatoire Assurance Tunisie : collecteur")
    sub = parser.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("collect", help="lancer une collecte")
    c.add_argument("passe", choices=["daily", "rattrapage"],
                   help="rattrapage : relire les taux dont la dernière lecture a échoué, ou le TMM du mois écoulé")
    c.add_argument("--relire", nargs="*", default=[], choices=sorted(RELECTURE_JOURS), metavar="SOURCE",
                   help="sources à relecture espacée à lire tout de suite : " + ", ".join(sorted(RELECTURE_JOURS)))
    b = sub.add_parser("backfill", help="reprise de l'historique (CMF, rapports annuels, états financiers)")
    b.add_argument("source", choices=["cmf", "rapports", "etats", "etats-relecture", "annexes-relecture",
                                      "textes-rapports"])
    b.add_argument("--depuis", type=int, default=2021, help="première année reprise")
    b.add_argument("--pages", type=int, default=13, help="nombre de pages de liste à parcourir")
    a = sub.add_parser("agents", help="agents d'assurance par gouvernorat (rapport annuel du CGA)")
    a.add_argument("--pdf", help="rapport annuel déjà téléchargé (PDF), pour un rapport hébergé hors du site du CGA")
    a.add_argument("--annee", type=int, help="exercice du rapport (avec --pdf)")
    a.add_argument("--url", help="adresse publique du rapport, citée comme source (avec --pdf)")
    r = sub.add_parser("reglementation",
                       help="cadre législatif et réglementaire (CGA, FTUSA, jibaya.tn, ministères)")
    r.add_argument("--max", type=int, default=40, help="téléchargements au plus par source (0 = sans limite)")
    r.add_argument("--cache-dir", help="dossier de PDF déjà téléchargés (nom de fichier = fin de l'adresse)")
    r.add_argument("--source", action="append", help="source à lire seulement (ex. finances_lois), répétable")
    se = sub.add_parser("secteur", help="primes par société, pénétration et densité (rapports annuels de la FTUSA)")
    se.add_argument("--max", type=int, default=0, help="rapports lus au plus (0 = tous)")
    se.add_argument("--cache-dir", help="dossier de PDF déjà téléchargés (<slug>.pdf, ex. ftusa-2024.pdf)")
    ma = sub.add_parser("maroc", help="marché marocain d'après l'ACAPS (comparaison Tunisie-Maroc)")
    ma.add_argument("--cache-dir", help="dossier de PDF déjà téléchargés (nom de fichier = fin de l'adresse)")
    pi = sub.add_parser("pib", help="PIB nominal de la Tunisie (INS) et du Maroc (HCP) : fichiers de référence")
    pi.add_argument("--cache-dir", help="dossier de PDF déjà téléchargés (nom de fichier = fin de l'adresse)")
    al = sub.add_parser("algerie", help="marché algérien (CNA) et PIB (ONS) : fichiers de référence")
    al.add_argument("--cache-dir", help="dossier de PDF déjà téléchargés (nom de fichier = fin de l'adresse)")
    sub.add_parser("logos", help="sites officiels (liste de la CGA) et logos des sociétés")
    sub.add_parser("actualites", help="actualités publiées par la FTUSA et le CGA (titre, extrait, photo réduite)")
    sub.add_parser("carte", help="régénérer le fond de carte des gouvernorats (web/lib/tunisia-map.json)")
    ar = sub.add_parser("archiver", help="archiver les documents sources sur la Wayback Machine (gratuit, sans compte)")
    ar.add_argument("--max", type=int, default=10, help="documents archivés au plus par exécution")
    sub.add_parser("export", help="générer les fichiers JSON publics")
    sub.add_parser("status", help="afficher le statut des sources")
    args = parser.parse_args(argv)

    if args.cmd == "pib":  # fichier de référence, n'utilise pas la base
        from oat import pib_hcp
        from oat.pib_ins import refresh
        client = PoliteClient()
        cache = Path(args.cache_dir) if args.cache_dir else None
        try:
            ref = refresh(client, cache_dir=cache)
            hcp = pib_hcp.refresh(client, cache_dir=cache)
        finally:
            client.close()
        for y, v in ref["valeurs"].items():
            print(f"{y} {v['valeur_md']} MD ({v['statut']}) — {v['edition']}, page {v['page']}")
        for y, v in hcp["valeurs"].items():
            print(f"{y} Maroc {v['valeur_md']} MDH ({v['statut']}) — {v['edition']}, page {v['page']}")
        return 0
    if args.cmd == "algerie":  # fichier de référence, n'utilise pas la base
        from oat import algerie_societes, pib_ons
        from oat.algerie_cna import refresh as refresh_dz
        cache = Path(args.cache_dir) if args.cache_dir else None
        client = PoliteClient()
        ons = pib_ons.client()  # site de l'ONS : certificat intermédiaire fourni
        try:
            ref = refresh_dz(client, cache_dir=cache)
            pib = pib_ons.refresh(ons, cache_dir=cache)
            soc = algerie_societes.refresh(client, cache_dir=cache)
        finally:
            client.close()
            ons.close()
        for y, v in ref["valeurs"].items():
            print(f"{y} total {v['valeurs_da']['total']} DA — note T4 {v['note']}, page {v['page']}")
        for y, v in pib["valeurs"].items():
            print(f"{y} PIB {v['valeur_md']} MDA — {v['edition']}, page {v['page']}")
        for y, ex in soc["exercices"].items():
            for s in algerie_societes.SECTIONS:
                if s in ex:
                    print(f"{y} sociétés {s} : {len(ex[s]['societes'])} — page {ex[s]['page']}")
        for e in soc["ecartes"]:
            print(f"{e['annee']} sociétés {e['section']} écartée : {e['motif']}")
        return 0
    if args.cmd == "carte":  # n'utilise pas la base
        from oat.carte import write_map
        print(write_map())
        return 0
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    store = Store()
    try:
        if args.cmd == "collect" and args.passe == "rattrapage":
            client = PoliteClient()
            en_panne = {r["id"] for r in store.conn.execute("SELECT id FROM sources WHERE statut <> 'ok'")}
            try:
                outcomes = PeriodicCollector(store, client, Alerts()).run_rattrapage(date.today())
            finally:
                client.close()
            for o in outcomes:
                logging.info("Rattrapage %s : %s, +%d %s", o.source_id, o.statut, o.added, "; ".join(o.errors))
            # valeur nouvelle, ou source de nouveau lisible : dans les deux cas, le site doit le montrer
            nouveau = any(o.added or (o.statut != "echec" and o.source_id in en_panne) for o in outcomes)
            if nouveau:
                export_public(store, config.PUBLIC_DIR)
            sortie = os.environ.get("GITHUB_OUTPUT")
            if sortie:  # le flux n'enregistre et ne publie que s'il y a du nouveau
                with open(sortie, "a", encoding="utf-8") as f:
                    f.write(f"nouveau={'true' if nouveau else 'false'}\n")
            return 0
        if args.cmd == "collect":
            client = PoliteClient()
            alerts = Alerts()
            try:
                outcomes = PeriodicCollector(store, client, alerts).run_daily(tuple(args.relire))
            finally:
                client.close()
            for o in outcomes:
                logging.info("%-20s %-13s +%d lignes, %d en quarantaine %s", o.source_id, o.statut,
                             o.added, o.quarantined, "; ".join(o.errors))
            alerts.write(config.ALERTS_PATH)
            alerts.send_telegram()
            export_public(store, config.PUBLIC_DIR)
            # Code 0 même en cas d'alerte : l'alerte est remontée par le ticket, et les données
            # collectées par les autres sources doivent être enregistrées (commit) quand même.
            return 0
        if args.cmd == "backfill":
            client = PoliteClient()
            alerts = Alerts()
            try:
                pc = PeriodicCollector(store, client, alerts)
                if args.source == "rapports":
                    outs = [pc.cmf_rapports_backfill(), pc.cga_rapports(archives=True), *pc.cmf_emetteurs(range(1)),
                            pc.sites_rapports()]
                elif args.source == "textes-rapports":
                    outs = [pc.rapports_texte(max_docs=None)]
                elif args.source == "etats-relecture":  # copies archivées, sans téléchargement
                    outs = [pc.cmf_etats_relecture()]
                elif args.source == "annexes-relecture":  # annexe 13 des copies archivées, sans téléchargement
                    outs = [pc.cmf_annexes_relecture()]
                elif args.source == "etats":
                    outs = [pc.cmf_etats(sweep=True, max_docs=None), pc.bourse()]
                else:
                    outs = [pc.cmf(pages=range(args.pages), since_year=args.depuis, max_docs=None)]
            finally:
                client.close()
            for out in outs:
                logging.info("Reprise %s : %s, +%d, %d en quarantaine", out.source_id, out.statut, out.added,
                             out.quarantined)
            print(alerts.render())
            export_public(store, config.PUBLIC_DIR)
            return 0
        if args.cmd == "agents":
            if args.pdf and not (args.annee and args.url):
                parser.error("--pdf demande --annee et --url (adresse publique du document)")
            local = (Path(args.pdf).read_bytes(), args.annee, args.url) if args.pdf else None
            client = PoliteClient()
            alerts = Alerts()
            try:
                out = PeriodicCollector(store, client, alerts).cga_agents(local)
            finally:
                client.close()
            logging.info("Agents : %s, +%d, %d en quarantaine %s", out.statut, out.added, out.quarantined,
                         "; ".join(out.errors))
            print(alerts.render())
            export_public(store, config.PUBLIC_DIR)
            return 0 if out.statut != "echec" else 1
        if args.cmd == "reglementation":
            client = PoliteClient()
            alerts = Alerts()
            try:
                outs = PeriodicCollector(store, client, alerts).reglementation(
                    max_docs=args.max or None, cache_dir=Path(args.cache_dir) if args.cache_dir else None,
                    sids=tuple(args.source) if args.source else None)
            finally:
                client.close()
            for out in outs:
                logging.info("%-22s %s, %d nouveau(x) ou modifié(s) %s", out.source_id, out.statut, out.added,
                             "; ".join(out.errors))
            print(alerts.render())
            export_public(store, config.PUBLIC_DIR)
            return 0 if all(o.statut != "echec" for o in outs) else 1
        if args.cmd == "secteur":
            client = PoliteClient()
            alerts = Alerts()
            try:
                out = PeriodicCollector(store, client, alerts).secteur(
                    max_docs=args.max or None, cache_dir=Path(args.cache_dir) if args.cache_dir else None)
            finally:
                client.close()
            logging.info("Secteur : %s, %d valeur(s) %s", out.statut, out.added, "; ".join(out.errors))
            print(alerts.render())
            export_public(store, config.PUBLIC_DIR)
            return 0 if out.statut != "echec" else 1
        if args.cmd == "maroc":
            client = PoliteClient()
            alerts = Alerts()
            try:
                out = PeriodicCollector(store, client, alerts).maroc(
                    cache_dir=Path(args.cache_dir) if args.cache_dir else None)
            finally:
                client.close()
            logging.info("Maroc (ACAPS) : %s, %d valeur(s) %s", out.statut, out.added, "; ".join(out.errors))
            print(alerts.render())
            export_public(store, config.PUBLIC_DIR)
            return 0 if out.statut != "echec" else 1
        if args.cmd == "logos":
            client = PoliteClient()
            alerts = Alerts()
            try:
                out = PeriodicCollector(store, client, alerts).logos()
            finally:
                client.close()
            logging.info("Logos : %s, %d trouvés %s", out.statut, out.added, "; ".join(out.errors))
            export_public(store, config.PUBLIC_DIR)
            return 0
        if args.cmd == "actualites":
            client = PoliteClient()
            try:
                outs = PeriodicCollector(store, client, Alerts()).actualites()
            finally:
                client.close()
            for o in outs:
                logging.info("%s : %s, %d nouvelle(s) %s", o.source_id, o.statut, o.added, "; ".join(o.errors))
            export_public(store, config.PUBLIC_DIR)
            return 1 if any(o.statut == "echec" for o in outs) else 0
        if args.cmd == "archiver":
            from oat.preuves import Archiver, archive_documents
            archiver = Archiver()
            try:
                counts = archive_documents(store, archiver, max_docs=args.max)
            finally:
                archiver.close()
            logging.info("Archivage : %s", counts)
            export_public(store, config.PUBLIC_DIR)
            return 0
        if args.cmd == "export":
            for p in export_public(store, config.PUBLIC_DIR):
                print(p)
            return 0
        for r in store.conn.execute(
            "SELECT id, statut, dernier_succes, echecs_consecutifs, dernier_message FROM sources ORDER BY id"
        ):
            print(f"{r['id']:<20} {r['statut']:<9} succès={r['dernier_succes'] or '-':<21} "
                  f"échecs={r['echecs_consecutifs']} {r['dernier_message'] or ''}")
        return 0
    finally:
        store.close()


if __name__ == "__main__":  # pragma: no cover
    sys.exit(main())

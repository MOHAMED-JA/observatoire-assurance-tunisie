# Observatoire Assurance Tunisie

Tableau de bord public, interactif et bilingue (français / arabe) des indicateurs du secteur de l'assurance en Tunisie : activité des compagnies, marché, Bourse, taux et contexte macroéconomique. Il s'actualise automatiquement chaque jour.

> Données informatives, non officielles, sans valeur de conseil en investissement. Chaque chiffre renvoie à sa source.

## État d'avancement

| Phase | Statut |
|---|---|
| 1 — Cadrage (plan, sources vérifiées, schéma) | ✅ |
| 2 — Collecte quotidienne (BCT, INS, sonde BVMT, alertes, CI) | ✅ code livré, première collecte réelle le 06/12/2026 |
| 3 — Collecte périodique (CMF, CGA, FTUSA) | à venir |
| 4 — Front-end FR/AR | à venir |
| 5 — Qualité et déploiement | à venir |

## Données collectées aujourd'hui

| Indicateur | Source | Fréquence | Dernière valeur |
|---|---|---|---|
| Taux directeur | BCT | à chaque décision | `data/public/rates.json` |
| Taux du marché monétaire (jour) | BCT | quotidienne | idem |
| TMM (historique depuis janvier 2021) | BCT | mensuelle | idem |
| EUR/TND, USD/TND (cours moyen interbancaire) | BCT | quotidienne | idem |
| Inflation (glissement annuel et mensuel) | INS | mensuelle | idem |
| Cours de Bourse | BVMT | quotidienne | **non disponible** : site inaccessible depuis l'étranger, testé chaque jour |

Chaque valeur exportée porte : source, URL du document, date de publication, date de collecte et empreinte SHA-256 du document brut.

## Organisation

```
collector/        collecteur Python 3.12 (httpx, BeautifulSoup, openpyxl, pydantic)
  oat/            code : http poli, base, parseurs, qualité, alertes, export
  tests/          72 tests sur de vrais fichiers enregistrés (couverture 98 %)
data/
  oat.sqlite      base versionnée (historique conservé, suppression interdite)
  raw/            documents bruts compressés (pour rejouer une extraction)
  public/         JSON lus par le site
db/schema.sql     schéma PostgreSQL équivalent (migration Supabase possible)
docs/             SOURCES.md (vérification des sources), RUNBOOK.md (exploitation)
.github/workflows ci.yml (lint, typage, tests) · collect.yml (05:00 et 17:30 UTC + manuel)
```

## Démarrage rapide

```bash
cd collector
python3.12 -m venv .venv && . .venv/bin/activate
pip install -e ".[dev]"
pytest -q              # tests hors réseau
oat collect daily      # collecte réelle
oat status
```

## Principes

- Aucune donnée inventée : une valeur manquante s'affiche « non disponible », avec la date de dernière mise à jour. Les rares valeurs fabriquées dans les tests sont marquées `DEMO-TEST`.
- Contrôles automatiques : bornes plausibles, variations anormales, concordance entre pages d'une même source. Les valeurs suspectes vont en quarantaine.
- Collecte respectueuse : user-agent identifiable, 10 s entre requêtes, requêtes conditionnelles, aucun contournement de protection.
- Aucun secret dans le code. Les seuls secrets optionnels (Telegram, revalidation) passent par les secrets GitHub.

Documents : [PLAN.md](PLAN.md) · [docs/SOURCES.md](docs/SOURCES.md) · [docs/RUNBOOK.md](docs/RUNBOOK.md)

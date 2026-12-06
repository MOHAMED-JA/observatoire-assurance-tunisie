# Observatoire Assurance Tunisie

Tableau de bord public, interactif et bilingue (français / arabe) des indicateurs du secteur de l'assurance en Tunisie : activité des compagnies, marché, Bourse, taux et contexte macroéconomique. Il s'actualise automatiquement chaque jour.

> Données informatives, non officielles, sans valeur de conseil en investissement. Chaque chiffre renvoie à sa source.

## État d'avancement

| Phase | Statut |
|---|---|
| 1 — Cadrage (plan, sources vérifiées, schéma) | ✅ livré, **en attente de validation** |
| 2 — Collecte quotidienne (BCT, BVMT) | à venir |
| 3 — Collecte périodique (CMF, CGA, FTUSA) | à venir |
| 4 — Front-end FR/AR | à venir |
| 5 — Qualité et déploiement | à venir |

## Documents

- [PLAN.md](PLAN.md) : architecture, indicateurs, qualité des données, risques, étapes
- [docs/SOURCES.md](docs/SOURCES.md) : vérification en direct de chaque source (URL, format, fréquence, robots.txt, conditions)
- [db/schema.sql](db/schema.sql) : schéma PostgreSQL (Supabase), testé sur PostgreSQL 16

## Principes

- Aucune donnée inventée : une valeur manquante s'affiche « non disponible », avec la date de dernière mise à jour.
- Traçabilité complète : source, document, page, date de publication, date de collecte.
- Collecte respectueuse : user-agent identifiable, 10 s entre requêtes, cache, aucun contournement de protection.
- Aucun secret dans le code : variables d'environnement et secrets GitHub uniquement.

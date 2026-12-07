# PLAN — Observatoire Assurance Tunisie

Statut : **Phase 1 validée. Phase 2 (collecte quotidienne) livrée le 6 décembre 2026.**
Date : 6 décembre 2026. Sources vérifiées en direct : voir [docs/SOURCES.md](docs/SOURCES.md).

---

## 1. Constat principal de la vérification

| Famille | Source | Accès depuis un serveur étranger | Conséquence |
|---|---|---|---|
| Taux, change | BCT | ✅ HTML stable, historique depuis 1987 | Phase 2 faisable telle quelle |
| Activité trimestrielle | CMF | ✅ liste filtrable + PDF texte | Phase 3 faisable (un parseur par émetteur) |
| Marché annuel | CGA | ✅ tableaux HTML 2021–2025 | Phase 3 faisable, historique 5 ans immédiat |
| Marché annuel | FTUSA | ✅ PDF annuel | Source de recoupement |
| Inflation, PIB | INS | ✅ XLSX / PDF | Phase 2/3 |
| **Cours de Bourse** | **BVMT** | ❌ **connexion coupée (géoblocage probable)** | **Décision nécessaire, voir § 7** |
| Bourse (secondaire) | ilboursa | ❌ défi Cloudflare | Écartée (pas de contournement) |

**Le seul vrai blocage concerne la Bourse** (cours, liste dynamique des assureurs cotés, TUNINDEX).

## 2. Architecture

```
                 ┌──────────────── GitHub Actions (cron 05:00 UTC et 17:30 UTC) ───────────────┐
 BCT  ─┐         │  collector/ (Python 3.12)                                                  │
 CMF  ─┤  HTTP   │   fetch (httpx, cache ETag, délai 10 s) → raw_documents (SHA-256)          │
 CGA  ─┼────────▶│   parse (selectolax / pdfplumber / pandas) → modèles pydantic              │
 INS  ─┤         │   validate (bornes, variations, sommes) → observations | quarantine        │
 FTUSA ┘         │   notify (Telegram) en cas d'échec, de changement de structure ou d'anomalie│
                 └───────────────┬─────────────────────────────────────────────────────────────┘
                                 │ SQL (rôle service, secret GitHub)
                                 ▼
                        Supabase PostgreSQL (+ Storage pour les PDF bruts)
                                 │ vues publiques en lecture seule (RLS)
                                 ▼
                 Next.js (App Router, ISR) sur Vercel ◀── POST /api/revalidate (jeton secret) en fin de collecte
                 FR / AR (RTL) · ECharts · export CSV/XLSX
```

Choix argumentés :
- **Python + GitHub Actions** : gratuit, journaux conservés, lancement manuel (`workflow_dispatch`).
- **Supabase** : PostgreSQL complet (contraintes, déclencheurs anti-suppression, RLS), formule gratuite de 500 Mo, largement suffisante (estimation inférieure à 50 Mo de données sur 5 ans). Les PDF bruts vont dans Supabase Storage (1 Go gratuit). Les gros PDF (FTUSA, 12 Mo) ne gardent que leur empreinte et leur URL.
  *Plan B* : SQLite versionné dans le dépôt + export JSON statique pour le front.
- **Next.js ISR sur Vercel** : pages statiques, donc Lighthouse élevé. La revalidation est déclenchée à la demande par le collecteur.
- **ECharts** plutôt que Recharts : meilleur support RTL, base 100, zoom temporel, export d'image, rendu canvas performant sur mobile.
- **Pas de playwright au départ** : toutes les sources accessibles sont en HTML statique ou en PDF. On l'ajoutera seulement si une source le rend indispensable.

## 3. Arborescence prévue

```
observatoire-assurance-tunisie/
├── PLAN.md  README.md
├── docs/  SOURCES.md  RUNBOOK.md (ph.5)  METHODOLOGIE.md (ph.4)
├── db/    schema.sql  migrations/  seed/ (indicateurs, sources, sans valeurs)
├── collector/
│   ├── pyproject.toml            (uv, ruff, mypy, pytest)
│   ├── oat/core/                 http.py (délai, cache, UA) · storage.py · runs.py · notify.py
│   ├── oat/sources/              bct.py · cmf_indicateurs.py · cga.py · ins.py · ftusa.py · news.py
│   ├── oat/parsers/cmf/          un gabarit par émetteur (star.py, astree.py…)
│   ├── oat/quality/              validation.py · anomalies.py · coherence.py
│   └── tests/ fixtures/ (vrais fichiers enregistrés, datés) · unit/ · contract/ · integration/
├── web/                          Next.js + Tailwind + shadcn/ui + next-intl
│   └── tests/e2e/                Playwright (mobile et desktop)
└── .github/workflows/            ci.yml · collect-daily.yml · collect-periodic.yml
```

Le dépôt actuel contient un autre projet (plugin « choix-modele »). L'observatoire est isolé dans ce sous-dossier. **À décider : dépôt dédié ?** (voir § 9).

## 4. Schéma de données

Fichier : [db/schema.sql](db/schema.sql). **Testé sur PostgreSQL 16** : application sans erreur, contrainte d'unicité, suppression bloquée, journal d'audit.

Tables du cahier des charges : `sources`, `companies`, `indicators`, `observations`, `stock_quotes`, `rates`, `collection_runs`, `news`.
Ajouts justifiés :
- `raw_documents` : empreinte SHA-256 et stockage du document brut, pour rejouer une extraction.
- `quarantine` : valeurs suspectes, invisibles du public jusqu'à décision.
- `index_quotes` : TUNINDEX et indice sectoriel, nécessaires au graphique base 100.
- `audit_log` + déclencheurs : toute modification est journalisée et toute suppression est refusée. Une révision de la source crée une nouvelle version (`version`, `remplace_par`, `est_courante`).
- `companies.alias` : la même société s'écrit différemment selon la source (« BNA Assurances » au CMF, « BNA ASSURANCE » à la CGA).
- `periode_debut` / `periode_fin` en plus de `periode` : il faut distinguer **trimestre isolé** et **cumul annuel**, que les PDF CMF donnent tous les deux.

Unicité : `(indicateur, société, période, source)` sur la version courante.

## 5. Indicateurs et calculs (premier jet)

| Code | Libellé | Source | Fréquence |
|---|---|---|---|
| `primes_emises_trim` / `_cumul` (par branche) | Primes émises nettes d'annulations | CMF | Trimestrielle |
| `primes_acquises`, `primes_cedees`, `commissions` | — | CMF | Trimestrielle |
| `sinistres_regles` (par branche), `nb_sinistres_declares` | — | CMF | Trimestrielle |
| `produits_financiers`, `placements` | — | CMF | Trimestrielle |
| `primes_nettes_marche` (par branche) | CA du marché | CGA id=53 | Annuelle |
| `primes_nettes_societe` | CA par compagnie | CGA id=139 | Annuelle |
| `sinistres_payes_marche`, `charges_techniques` | — | CGA id=54, 57 | Annuelle |
| `provisions_techniques` | — | FTUSA, CGA | Annuelle |
| `taux_directeur`, `tm_jour`, `tmm` | — | BCT | Quotidienne / mensuelle |
| `fx_eur`, `fx_usd` | Cours moyen interbancaire | BCT | Quotidienne |
| `ipc_glissement` | Inflation sur un an | INS | Mensuelle |

**Indicateurs calculés** (toujours recalculés, jamais saisis à la main) :
- Croissance = (N / N-1) − 1
- Part de marché = primes société / primes marché (même source, même année)
- **HHI** = Σ (part de marché en %)², sur les sociétés d'assurance directe résidentes (CGA id=139)
- Ratio sinistres réglés / primes émises (approximation affichée comme telle : la vraie sinistralité comptable demande les provisions)
- Cession = primes cédées / primes émises
- Performance depuis le 1er janvier et base 100 (si les cours sont disponibles)

La page Méthodologie précisera chaque formule et ses limites. Par exemple, « sinistres réglés » n'est pas « charge de sinistres ».

## 6. Qualité des données

1. **Validation pydantic** : types, unité attendue, bornes par indicateur (`indicators.borne_min/max`).
2. **Anomalies → quarantaine** : variation supérieure à 50 % d'une période à l'autre (seuil réglable par indicateur), valeur négative impossible, doublon avec une valeur différente, période manquante dans une série.
3. **Cohérence** : somme des branches = total (tolérance 0,5 % ou ± 1 unité d'arrondi). Cumul T3 = cumul T2 + trimestre T3. Le total du marché CGA est recoupé avec la FTUSA.
4. **Tests de contrat** : chaque source a une « signature » (en-têtes de colonnes, libellés attendus). Si la signature change → statut `degrade`, alerte Telegram « structure modifiée », aucune donnée publiée.
5. **Traçabilité** : chaque valeur affichée porte une info-bulle avec la source, un lien vers le document, la page, la date de publication et la date de collecte.

## 7. Risques et décisions à prendre

### R1 — BVMT inaccessible depuis l'étranger (bloquant pour la page Bourse)
Constat : la connexion TLS est réinitialisée à chaque essai (voir SOURCES.md § S4). Options :

| Option | Coût | Fiabilité | Remarque |
|---|---|---|---|
| **A. Runner auto-hébergé en Tunisie** (PC, Raspberry Pi ou petit VPS tunisien) qui exécute le même workflow GitHub | 0 € sur matériel existant, ou ~10–20 TND/mois en VPS | Bonne | **Recommandé**. Il faut d'abord vérifier que la BVMT répond depuis une IP tunisienne (test d'une minute de ton côté). |
| B. Import manuel assisté | 0 € | Dépend d'une personne | Script local qui télécharge et pousse les données. Contraire au critère « 7 jours sans intervention ». |
| C. Fournisseur de données agréé (API payante) | Payant | Bonne | Nécessite ton accord (règle n° 4). |
| D. Page Bourse en « non disponible » au lancement | 0 € | — | Le reste du site fonctionne. Repli possible pendant A. |

En attendant, la **liste des assureurs** est construite dynamiquement à partir du **CMF** (émetteurs du secteur assurance qui publient des indicateurs trimestriels, donc faisant appel public à l'épargne) et de la **CGA** (référentiel complet). L'attribut « coté » reste `null` (« non vérifié ») tant que la BVMT n'est pas lue. Il n'est jamais codé en dur.

### R2 — Formats PDF hétérogènes (CMF)
Un gabarit par émetteur, des fixtures réelles, et un test de contrat par émetteur. Un PDF non reconnu → alerte, pas de publication.

### R3 — Sites lents ou indisponibles (BCT : robots.txt en 503)
Nouvelle tentative avec attente croissante (3 essais). Au-delà, statut orange, puis rouge après 2 jours de bourse sans succès.

### R4 — Conditions d'utilisation non publiées (BCT, CGA, BVMT)
On cite systématiquement la source. Suggestion : un courriel de courtoisie aux institutions pour les informer du projet (à ta discrétion).

### R5 — Limites de la formule gratuite Supabase
Les projets inactifs sont mis en pause après 7 jours sans requête. La collecte quotidienne suffit à les garder actifs.

## 8. Étapes et livrables

| Phase | Contenu | Critère de sortie |
|---|---|---|
| **1 — Cadrage** ✅ | PLAN.md, SOURCES.md, schema.sql testé | Validée |
| **2 — Collecte quotidienne** ✅ code livré | Socle collecteur (HTTP poli, stockage brut, exécutions, alertes), BCT (taux directeur, TM, TMM, change), IPC INS, workflows cron 05:07 et 17:37 UTC + manuel, CI (ruff, mypy, pytest). BVMT selon la décision R1. | 3 jours de collecte verte, couverture ≥ 80 % |
| **3 — Collecte périodique** ✅ code livré | CMF trimestriel (7 émetteurs + nouveaux détectés), CGA annuel (5 ans), FTUSA, veille (CGA, FTUSA, RSS BCT). Reprise de l'historique. | Sommes cohérentes, historique 2021–2026 chargé |
| **4 — Front-end** | Accueil KPI, Marché, Compagnies (+ comparateur 2 à 5), Bourse, Taux et macro, Veille, filtres, export CSV/XLSX, FR/AR RTL, bandeau de fraîcheur, Méthodologie | Parcours e2e verts |
| **5 — Qualité et déploiement** | Tests e2e mobile/desktop, Lighthouse ≥ 90, WCAG AA, pages légales (loi organique 2004-63), RUNBOOK.md, mise en ligne | 7 jours consécutifs sans intervention |

Horaires cron : 06:00 Tunis = **05:00 UTC** ; 18:30 Tunis = **17:30 UTC** (la Tunisie est en UTC+1 toute l'année). Décalé le 7 décembre 2026 à 05:07 et 17:37 UTC : l'exécution de 05:00 avait été sautée par GitHub.

## 9. Décisions prises (6 décembre 2026)

Le propriétaire a délégué toutes les décisions techniques, sans création de compte ni envoi de message.

| Sujet | Décision | Raison |
|---|---|---|
| Dépôt | Dossier dédié `observatoire-assurance-tunisie/`, autonome (il deviendra la racine d'un dépôt) | La session n'a pas le droit de créer un dépôt GitHub (refus 403) |
| Base de données | **SQLite versionnée** dans `data/oat.sqlite` (plan B prévu) | Aucun compte, aucun secret ; git sert de journal d'historique supplémentaire. Le schéma reste compatible avec PostgreSQL/Supabase. |
| Alertes | **Ticket GitHub** automatique (label `alerte-collecte`) ; Telegram en option si des secrets sont ajoutés un jour | Pas de compte Telegram à créer |
| BVMT | **Option D + sonde quotidienne** : la page Bourse affichera « non disponible » ; la collecte teste chaque jour l'accès depuis le runner GitHub et l'annonce dès qu'il fonctionne | Aucun contournement, aucune dépense |
| Contact | User-agent sans adresse e-mail | Projet personnel, aucun envoi de message |
| Hébergement du site | Décidé en phase 4/5 (GitHub Pages ou Vercel) | Dépend du dépôt final |


## 10. Phase 3 — ce qui est livré (6 décembre 2026)

| Élément | État |
|---|---|
| CMF : liste + PDF trimestriels, parseur générique (unités, ordre des colonnes, 3/4/5 colonnes) | ✅ 7 émetteurs du T3 2026 lus sans écart |
| CMF : reprise de l'historique depuis 2021 (`oat backfill cmf`) | ✅ voir README |
| CGA : primes, indemnisations, charges par branche (2021–2025) ; primes par société | ✅ |
| Référentiel des sociétés (clé normalisée CMF / CGA / BVMT) | ✅ 24 entreprises |
| Indicateurs dérivés : parts de marché, HHI (assurance directe) | ✅ |
| Versionnage : un document ancien ne remplace jamais une valeur plus récente | ✅ |
| FTUSA : veille des rapports annuels | ✅ (extraction des chiffres : manuelle, recoupement) |
| Export `companies.json`, `market.json`, `activity.json`, `news.json` | ✅ |
| Actualités CGA / BCT, autres pages CGA, états financiers annuels | reporté (selon besoins de la phase 4) |

## 11. Phase 4 — plan du front-end (6 décembre 2026)

**Choix techniques.**
- Next.js (App Router) + TypeScript + Tailwind, en **export statique** (`output: "export"`). Les JSON de
  `data/public/` sont lus au moment de la construction. La collecte quotidienne déclenche une reconstruction :
  c'est l'équivalent de l'ISR, sans serveur, et le site peut être hébergé sur GitHub Pages, Cloudflare Pages
  ou Vercel (choix en phase 5 ; le dépôt est privé, et GitHub Pages sur dépôt privé est payant : ce point sera
  soumis au propriétaire).
- Composants d'interface dans le style shadcn/ui (Card, Badge, Button, Table, Tabs) écrits dans
  `web/components/ui/` : même code source, sans l'outil en ligne de commande.
- Graphiques : ECharts (modules utilisés seulement), chargés côté client ; chaque graphique a sa vue tableau,
  rendue dans le HTML statique (accessibilité, moteurs de recherche, lecteurs sans JavaScript).
- Palette : palette de référence validée (daltonisme, contraste), modes clair et sombre.
- FR par défaut sous `/fr/`, arabe sous `/ar/` avec `dir="rtl"`. Chiffres latins dans les deux langues
  (usage tunisien). Polices système : aucun appel à un service externe, aucun traceur, aucun cookie.

**Pages.**

| Page | Contenu |
|---|---|
| Accueil | Indicateurs clés (taux directeur, TMM, inflation, EUR/TND, USD/TND, primes du marché, HHI), bandeau de fraîcheur des sources |
| Marché | Primes, indemnisations, charges par branche (CGA, 2021–2025) ; vie / non-vie ; parts de marché et HHI ; ratio indemnisations / primes (calculé) |
| Compagnies | Liste (référentiel), fiche par société (indicateurs CMF trimestriels, par branche), comparateur de 2 à 5 sociétés |
| Bourse | « non disponible » tant que la BVMT reste inaccessible, avec l'état de la sonde quotidienne |
| Taux et macro | Taux directeur, TMM, taux du marché monétaire, EUR/USD, inflation ; filtre de période |
| Veille | Publications détectées (rapports FTUSA) |
| Méthodologie, Sources, Mentions légales | Définitions et calculs, état de chaque source, loi organique 2004-63 |

**Règles d'affichage.** Toute valeur affiche sa source (lien vers le document), sa date de publication et sa
date de collecte. Une valeur absente s'affiche « non disponible » avec la date de dernière mise à jour. Les
indicateurs calculés par l'observatoire (parts, HHI, ratios) sont marqués « calculé ». Export CSV et XLSX
de chaque tableau.

**Tests.** Vitest (fonctions de données et de format) ; Playwright sur le site construit (parcours FR et AR,
fiche société, comparateur, export, page Bourse) avec contrôle d'accessibilité axe ; CI GitHub.

**Réalisé (6 décembre 2026).** Les dix pages existent en français et en arabe (73 pages statiques avec les
fiches des sociétés). Tests : 22 unitaires Vitest (couverture des fonctions de `lib/` : 100 % des lignes) et
11 parcours Playwright sur ordinateur et mobile (22 exécutions), chacun avec contrôle axe WCAG 2.1 AA sans
violation grave. CI : job `site` (typage, tests, build, e2e). Écarts par rapport au plan : l'onglet « Tabs »
est remplacé par des boutons radio segmentés (meilleure accessibilité au clavier) ; le graphique d'inflation et
celui des changes ne s'affichent qu'à partir de 5 points, avec un message sinon. La publication automatique
(build après collecte puis déploiement) attend la décision d'hébergement de la phase 5.

## 12. Phase 5 — hébergement (6 décembre 2026)

**Décision du propriétaire : option 1**, dépôt public et GitHub Pages (gratuit, aucun compte supplémentaire).
Avant le passage en public, l'historique git a été vérifié : aucun secret, aucune donnée personnelle (commits
signés avec des adresses `noreply`).

- `deploy.yml` : après chaque collecte réussie, construction, tests e2e sur les données du jour, puis
  construction sous `/observatoire-assurance-tunisie/` et publication. Un jour de données défectueuses ne
  casse donc pas le site en ligne.
- `scripts/check-base-path.mjs` vérifie les liens du site publié ; `BASE_PATH` permet de servir le site
  localement sous le même sous-chemin.
- Mentions légales : hébergeur GitHub Pages, contact par ticket sur le dépôt (aucun nom publié sans accord).
- L'étape « Revalidation » de `collect.yml` (prévue pour Vercel) est retirée.

Le passage en public et l'activation de Pages sont des réglages du dépôt que la session ne peut pas modifier :
ils restent à faire par le propriétaire.

**Mise en ligne (7 décembre 2026).** Dépôt passé en public par le propriétaire ; GitHub Pages actif. Première
publication manuelle réussie, puis chaîne complète vérifiée : collecte lancée → commit des données →
« Publication du site » déclenchée automatiquement → tests e2e → déploiement réussi. Le décompte des 7 jours
consécutifs de mise à jour autonome commence avec les exécutions planifiées.


## 13. Sources CMF et CGA étendues (7 décembre 2026)

Demande : ajouter les rapports de la CGA à côté de ceux de la FTUSA, et prendre au CMF, plutôt qu'à la BVMT,
ce qui concerne les sociétés (indicateurs trimestriels, rapports d'activité, statut coté).

- **Statut coté** : lu dans la liste APE du CMF (section « sociétés admises à la cote »), avec sa date de mise à
  jour et un lien vers le PDF. La BVMT n'est plus qu'une sonde d'information pour les cours.
- **Rapports annuels des sociétés** : liste du CMF, filtrée par société, rattachée à la fiche société et à la
  veille. 121 rapports de 21 sociétés repris le 07/12/2026.
- **Rapports annuels de la CGA** : actualités `id=144` et archives `id=143`. Rapports 2024 et 2020 trouvés.
- **Site** : la veille gagne un filtre par source (CGA, FTUSA, CMF) ; la fiche société liste ses rapports ; la
  page Bourse liste les assureurs cotés selon le CMF.
- Sources vérifiées et décrites dans docs/SOURCES.md (S4, S8, S15).

## 14. Refonte de l'interface (7 décembre 2026)

Demande : refonte complète, design moderne et « futuriste », animations professionnelles, logos des
compagnies, marque « OA » avec le drapeau tunisien, filtres de la veille (année, compagnie, source), toutes les
compagnies dans le comparateur, suppression du bandeau « Fraîcheur des sources » de l'accueil.

**Direction : « salle de contrôle méditerranéenne ».** Un instrument d'observation, précis et calme, ancré en
Tunisie : le bleu des portes de Sidi Bou Saïd comme couleur d'action, un fond porcelaine froid, une bande
d'en-tête bleu nuit, et le rouge du drapeau réservé au drapeau et aux alertes critiques.

| Rôle | Clair | Sombre |
|---|---|---|
| Fond (porcelaine / nuit marine) | `#F3F6FA` | `#070F22` |
| Surface | `#FFFFFF` | `#0E1A33` |
| Encre | `#0B1630` | `#E8EEF8` |
| Action (bleu Sidi Bou Saïd) | `#1550E0` | `#6E9BFF` |
| Bleu nuit (bandeau d'accueil) | `#0A1A3F` | `#0A1A3F` |
| Rouge du drapeau | `#E70013` (drapeau, alertes) | idem |

Les couleurs des séries restent celles de la palette validée (§ 11) : elles servent aux données, pas au décor.

**Typographie.** Titres : *Unbounded* (géométrique large, lue comme un instrument) ; texte et chiffres :
*IBM Plex Sans* (chiffres tabulaires) et *IBM Plex Sans Arabic* pour l'arabe. Polices auto-hébergées
(paquets npm Fontsource), sous-ensembles latin et arabe seulement.

**Mise en page.** En-tête translucide fixe : monogramme OA, drapeau tunisien, navigation, recherche (Ctrl + K),
langue, thème. Accueil : bande bleu nuit avec le titre, une ligne d'indicateurs (taux directeur, TMM, inflation,
change) et l'élément fort de la refonte, **la carte du marché** : un pavage proportionnel aux parts de marché
(primes nettes CGA), une tuile par société avec son logo. Puis le marché, le dernier trimestre et la veille.

```
┌ OA 🇹🇳  Observatoire  Marché  Compagnies  Comparateur  Bourse  Taux  Veille   ⌘K  ع  ◐ ┐
├────────────────────────── bande bleu nuit ─────────────────────────────────────────┤
│ Le marché de l'assurance en Tunisie        Taux directeur 7,00 % · TMM · IPC · €   │
│ ┌──────────────┬────────┬──────┬─────┐                                            │
│ │ STAR  11,3 % │ BIAT   │ COMAR│ GAT │   carte du marché : tuiles ∝ parts         │
│ ├──────────────┼────────┴──┬───┴─┬───┤                                            │
│ └──────────────┴───────────┴─────┴───┘                                            │
└────────────────────────────────────────────────────────────────────────────────────┘
```

**Mouvement.** Un seul moment orchestré : au chargement, les tuiles de la carte apparaissent en cascade et les
chiffres clés défilent jusqu'à leur valeur. Ailleurs, le mouvement répond à une action (filtre, sélection,
ouverture). Tout est désactivé si l'utilisateur a demandé moins d'animations.

**Logos.** Pris sur le site officiel indiqué par la CGA (`oat logos`, voir SOURCES.md, S16), toujours posés sur
une plaque blanche pour rester lisibles en thème sombre. Sans logo vérifiable : monogramme aux initiales, qui ne
se présente pas comme un logo.

**Fonctions avancées.** Palette de recherche (Ctrl + K) vers chaque page et chaque société ; filtres de la
veille (recherche, source, année, compagnie) conservés dans l'adresse de la page, donc partageables ;
comparateur ouvert aux 25 sociétés (primes nettes CGA pour toutes, indicateurs CMF pour celles qui publient),
avec un classement.

**Revue du plan.** Première idée écartée : fond quasi noir avec un accent néon, la proposition « futuriste »
par défaut. Remplacée par le bleu nuit et le bleu Sidi Bou Saïd, propres au sujet. Écarté aussi : un grand
chiffre en héros, remplacé par la carte du marché, qui montre les sociétés plutôt qu'un total.

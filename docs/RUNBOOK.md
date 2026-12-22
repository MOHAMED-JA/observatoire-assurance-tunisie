# RUNBOOK — exploitation de l'Observatoire

Version phase 2. Il sera complété en phase 5.

## Fonctionnement normal

- `.github/workflows/collect.yml` tourne à **05:07 UTC** (06:07 à Tunis) et à **17:37 UTC** (18:37 à Tunis), minutes décalées de l'heure pile car GitHub y retarde ou saute des exécutions. On peut aussi le lancer à la main (onglet Actions → « Collecte quotidienne » → *Run workflow*).
- Chaque passage :
  1. lit les sources (10 s entre deux requêtes vers un même site) ;
  2. archive le document brut dans `data/raw/` (ou garde seulement son empreinte s'il dépasse 1 Mo une fois compressé) ;
  3. contrôle les valeurs et met les suspectes en quarantaine ;
  4. enregistre les valeurs dans `data/oat.sqlite` ;
  5. exporte `data/public/*.json` et fait un commit.
- Si quelque chose doit être traité, `data/alerts.md` est créé et le workflow ouvre (ou complète) un ticket GitHub portant le label `alerte-collecte`. Après une collecte sans alerte (et sans échec du workflow), ce ticket est fermé automatiquement avec un commentaire ; le suivant s'ouvre à la prochaine alerte.

## Commandes utiles (en local)

```bash
cd collector && python -m venv .venv && . .venv/bin/activate && pip install -e ".[dev]"
oat collect daily     # collecte réelle (BCT, INS, sonde BVMT, CGA, CMF, rapports CMF/CGA, liste APE, veille FTUSA)
oat collect daily --relire cna_algerie cga_societes sites_rapports   # avec les sources lues chaque semaine ou chaque mois
oat backfill cmf --depuis 2021 --pages 13   # reprise de l'historique CMF (≈ 35 min, 10 s par requête)
oat backfill rapports                       # rapports annuels CMF et archives CGA (≈ 10 min)
oat backfill etats                          # états financiers annuels CMF et fiches Bourse (≈ 1 h, 10 s par requête)
oat logos             # sites officiels (CGA) et logos des sociétés, puis export (aussi tous les 30 jours pendant la collecte)
oat status            # statut de chaque source
oat export            # régénère data/public/*.json
pytest -q             # tests (fichiers réels enregistrés, aucun appel réseau)
```

Site :

```bash
cd web && npm ci
npm run build         # lit data/public/*.json (ou OAT_DATA_DIR) et produit web/out/
npm run serve         # vérification locale sur http://localhost:4321/fr/
npm run e2e           # parcours et accessibilité ; en cas d'échec, voir web/test-results/
```

Le site ne contient aucune valeur en dur : une reconstruction après chaque collecte suffit à le mettre à
jour. Une valeur absente des JSON s'affiche « non disponible » avec la date de dernière mise à jour.
Si un test e2e échoue après une collecte, comparer d'abord les JSON (`git diff data/public`) : les tests
lisent les valeurs attendues dans ces mêmes fichiers, un échec signale donc un problème d'affichage.

## Publication du site

`deploy.yml` se déclenche à la fin de chaque collecte réussie, à chaque modification de `web/` ou de
`data/public/` sur `main`, et à la main (onglet Actions → « Publication du site » → Run workflow). Il :
1. construit le site et lance les tests de bout en bout sur les données du jour ;
2. reconstruit le site sous le sous-chemin de GitHub Pages et vérifie qu'aucun lien n'en sort ;
3. publie sur https://mohamed-ja.github.io/observatoire-assurance-tunisie/

Si les tests échouent, rien n'est publié : la version précédente reste en ligne. Le rapport Playwright est
joint au run (artefact `rapport-e2e-publication`).

Prérequis (une seule fois, par le propriétaire, dans les réglages du dépôt) : dépôt public, et
Settings → Pages → Source : « GitHub Actions ». Tant que ce n'est pas fait, l'étape `configure-pages` échoue.

## Que faire si…

### 🟠 « structure modifiée » (StructureChanged)
Le site a changé sa page : rien n'a été publié pour cette source.
1. Télécharger la nouvelle page et l'enregistrer dans `collector/tests/fixtures/<source>/<nom>_<date>.html`.
2. Adapter le parseur (`oat/sources/<source>.py`) jusqu'à ce que le nouveau test passe **et** que les anciens tests passent encore.
3. Pousser : la collecte suivante reprend d'elle-même.

### 🔴 « lecture impossible » (réseau ou HTTP)
- Une erreur isolée met la source à l'orange (`degrade`). Au bout de 3 échecs de suite, elle passe au rouge (`en_panne`).
- Vérifier si le site répond dans un navigateur. S'il est en panne, attendre : la collecte réessaiera au passage suivant.
- Si le site bloque les serveurs étrangers (comme la BVMT), voir PLAN.md § 7, risque R1.

### 🟡 « mis en quarantaine »
Une valeur sort de ses bornes, varie trop d'un coup, ou deux pages de la même source ne concordent pas.
1. Comparer avec le document source (lien `url_document` dans le payload de la table `quarantine`).
2. Si la valeur est juste (vrai changement de taux), l'accepter :
   ```sql
   UPDATE quarantine SET decision='publiee', decision_le=datetime('now'), decision_par='moi' WHERE id=…;
   ```
   puis insérer la valeur dans `rates`. Si le seuil était trop strict, l'ajuster dans `oat/models.py`.
3. Sinon : `decision='rejetee'`. La valeur reste tracée et n'est jamais publiée.

### 🟠 « Liste APE du CMF : structure changée »
Le PDF n'a plus ses sections « admises à la cote » / « non admis à la cote ». Rien n'est publié : les statuts cotés
restent ceux de la dernière liste valide. Ouvrir le PDF archivé dans `data/raw/cmf_ape/` et adapter
`oat/sources/cmf_emetteurs.py` (`parse_ape`), avec un test sur ce fichier.

### 🔵 « BVMT accessible »
Bonne nouvelle : la page est archivée dans `data/raw/bvmt/`. On peut écrire le parseur de cotations à partir de ce fichier.

### 🔵 « PDF absent du site du CMF (HTTP 404) » / 🔴 « PDF illisible » (CMF)
Le lien d'un dépôt figure dans la liste du CMF, mais le fichier n'y est pas (404 ou 410 : souvent un ancien dépôt,
2005-2010, dont le lien est cassé). Ce n'est pas une panne de la collecte : simple information, rien n'est enregistré
et le document est retenté au passage suivant (balayage du 1er du mois pour l'historique). Aucune action requise.
Toute autre cause (délai dépassé, erreur 5xx, blocage) reste une erreur 🔴 : vérifier que le site du CMF répond.

### 🟠 « document non reconnu » (CMF)
Un PDF trimestriel n'a pas pu être lu (mise en page nouvelle, unité absente, PDF scanné). Il est noté `echec`
dans la table `cmf_documents`, avec le motif ; aucune de ses valeurs n'est publiée.
1. Récupérer le PDF (lien dans l'alerte) et le placer dans `collector/tests/fixtures/cmf/`.
2. Adapter `oat/sources/cmf.py` (vocabulaire des sections ou des branches, disposition des colonnes) et ajouter
   un test sur ce PDF.
3. Incrémenter `CMF_PARSER_VERSION` dans `oat/collect_periodic.py` : au passage suivant, tous les documents en
   `echec` lus avec une version plus ancienne sont relus automatiquement.

### 🟡 « somme des branches ≠ total » (CMF, CGA)
La section concernée d'un PDF CMF (ou la ligne d'un tableau CGA) va en quarantaine, le reste du document est
publié (statut `partiel`). C'est souvent une société qui ne détaille qu'une partie de ses branches. Vérifier
dans le PDF ; si le total publié est juste, l'accepter comme pour une quarantaine ordinaire.
Écart connu : CGA, primes par société, « TOTAL 1 » 2025 publié 3 819,6 MD alors que la somme des sociétés
d'assurance directe donne 4 242,6 MD (le total de la page « primes par branche »). Les valeurs par société sont
publiées, le total erroné ne l'est pas.

### Révision d'une valeur par la source
Elle est gérée automatiquement (un rapport CMF du trimestre N corrige souvent la colonne N-1 du rapport
précédent). Les documents sont traités dans l'ordre de publication, et une valeur tirée d'un document plus ancien
ne remplace jamais la valeur courante. L'ancienne ligne reste dans la base (`est_courante=0`, `remplace_par`) et la modification est consignée dans `audit_log`. Aucune suppression n'est possible : des déclencheurs SQL l'interdisent.

## Référencement (Google)
- Le plan du site est publié à `https://mohamed-ja.github.io/observatoire-assurance-tunisie/sitemap.xml`. Un site de projet GitHub Pages n'a pas de `robots.txt` lu par les moteurs : pour accélérer l'indexation, déclarer ce plan dans Google Search Console (gratuit, compte Google du propriétaire, propriété « préfixe d'URL » vérifiée par une balise `google-site-verification` à ajouter au gabarit).
- Images d'aperçu des rubriques : `cd web && node scripts/og-images.mjs` (Chromium de Playwright), puis valider.

## DOI Zenodo (archivage des données)
- Gratuit. Le compte Zenodo est celui du propriétaire : se connecter sur https://zenodo.org avec « Log in with GitHub »
  (ne jamais transmettre de mot de passe), puis « GitHub » dans le menu du compte, et activer le dépôt
  `MOHAMED-JA/observatoire-assurance-tunisie` (« Sync now » si absent).
- Zenodo n'archive que les versions (releases GitHub) publiées **après** l'activation. Ensuite, chaque release
  (étiquette `donnees-AAAA-MM-JJ`, créée par le propriétaire sur GitHub : Releases → Draft a new release) reçoit
  un DOI ; un DOI « concept » désigne toutes les versions.
- Description, auteur, licence CC BY 4.0 et mots-clés sont lus dans `.zenodo.json` (prioritaire sur `CITATION.cff`).
- Dépôt activé le 21/12/2026 ; première version archivée : `donnees-2026-12-21b` (DOI 10.5281/zenodo.25507195).
  DOI « concept » (toutes les versions), cité sur le site : 10.5281/zenodo.25507194 (`CITATION.cff`, `web/lib/citation.ts`).
- Toute release GitHub **publiée** est archivée : la vidéo du mois range donc son MP4 dans une release en brouillon
  (`video-AAAA-MM`, invisible et non archivée) ; le site le copie à la publication et le propose au téléchargement.

## Points d'attention

- GitHub suspend les workflows planifiés après 60 jours sans activité dans le dépôt. Les commits quotidiens de données l'évitent.
- Le fichier XLSX de l'INS pèse environ 4 Mo : seule son empreinte est archivée, son URL permet de le retrouver.

# RUNBOOK — exploitation de l'Observatoire

Version phase 2. Il sera complété en phase 5.

## Fonctionnement normal

- `.github/workflows/collect.yml` tourne à **05:00 UTC** (06:00 à Tunis) et à **17:30 UTC** (18:30 à Tunis). On peut aussi le lancer à la main (onglet Actions → « Collecte quotidienne » → *Run workflow*).
- Chaque passage :
  1. lit les sources (10 s entre deux requêtes vers un même site) ;
  2. archive le document brut dans `data/raw/` (ou garde seulement son empreinte s'il dépasse 1 Mo une fois compressé) ;
  3. contrôle les valeurs et met les suspectes en quarantaine ;
  4. enregistre les valeurs dans `data/oat.sqlite` ;
  5. exporte `data/public/*.json` et fait un commit.
- Si quelque chose doit être traité, `data/alerts.md` est créé et le workflow ouvre (ou complète) un ticket GitHub portant le label `alerte-collecte`.

## Commandes utiles (en local)

```bash
cd collector && python -m venv .venv && . .venv/bin/activate && pip install -e ".[dev]"
oat collect daily     # collecte réelle
oat status            # statut de chaque source
oat export            # régénère data/public/*.json
pytest -q             # tests (fichiers réels enregistrés, aucun appel réseau)
```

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

### 🔵 « BVMT accessible »
Bonne nouvelle : la page est archivée dans `data/raw/bvmt/`. On peut écrire le parseur de cotations à partir de ce fichier.

### Révision d'une valeur par la source
Elle est gérée automatiquement : l'ancienne ligne reste dans la base (`est_courante=0`, `remplace_par`) et la modification est consignée dans `audit_log`. Aucune suppression n'est possible : des déclencheurs SQL l'interdisent.

## Points d'attention

- GitHub suspend les workflows planifiés après 60 jours sans activité dans le dépôt. Les commits quotidiens de données l'évitent.
- Le fichier XLSX de l'INS pèse environ 4 Mo : seule son empreinte est archivée, son URL permet de le retrouver.

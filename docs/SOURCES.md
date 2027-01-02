# Sources de données — vérification en direct

**Date de vérification : 6 décembre 2026**, depuis un serveur cloud hors de Tunisie (même situation qu'un runner GitHub Actions).
User-agent utilisé : `ObservatoireAssuranceTN-verif/0.1` (identifiable, aucune usurpation de navigateur).
Une requête toutes les 2 à 3 secondes au maximum.

Légende du statut : ✅ accessible et exploitable · ⚠️ accessible avec réserves · ❌ inaccessible depuis l'étranger

| # | Source | Statut | Format | Fréquence réelle | Phase |
|---|--------|--------|--------|------------------|-------|
| S1 | BCT — indicateurs quotidiens | ✅ | HTML (tableau) | Quotidienne (jours ouvrés) | 2 |
| S2 | BCT — cours de change | ✅ | HTML (tableau) | Quotidienne | 2 |
| S3 | BCT — TMM et taux directeur (séries) | ✅ | HTML (tableau) | Mensuelle (TMM), à chaque décision (taux directeur) | 2 |
| S4 | Bourse de Tunis — fiches des sociétés cotées (tunis-stockexchange.com) | ✅ (cours en séance non repris) | HTML | Quotidienne | analyse |
| S5 | Tunisie Clearing | ❌ | inconnu | Quotidienne | — |
| S6 | ilboursa | ❌ | — | Quotidienne | écartée |
| S7 | CMF — indicateurs d'activité trimestriels | ✅ | HTML (liste) + PDF texte | Trimestrielle | 3 |
| S8 | CMF — rapports annuels des sociétés et liste APE (statut coté) | ✅ | HTML + PDF | Annuelle (rapports), à chaque mise à jour (liste APE) | 4 |
| S9 | CGA — statistiques du marché | ✅ | HTML (tableaux) | Annuelle | 3 |
| S10 | FTUSA — rapport annuel du marché | ✅ | PDF texte (InDesign, 12 Mo) | Annuelle | 3 |
| S11 | INS — indice des prix (inflation) | ✅ | HTML + XLSX + PDF | Mensuelle | 2/3 |
| S12 | INS — data portal (API) | ❌ (hôte non autorisé dans l'environnement de test) | API | variable | à revoir |
| S13 | JORT (iort.gov.tn) | ❌ (DNS non résolu) | — | Continue | à revoir |
| S14 | CGA / FTUSA / BCT — actualités | ✅ | HTML / RSS (BCT) | Continue | 3 |
| S14b | FTUSA, CGA et communiqués du CMF — rubrique « Actualités du secteur » (titre, extrait, photo réduite) | ✅ | HTML | Deux fois par jour | 3 |
| S15 | CGA — rapports annuels du secteur (17 exercices, 2006–2024) | ✅ | HTML (`id=96` + actualités) + PDF / Google Drive | Annuelle | 4 |
| S16 | CGA — liste des sociétés (sites web) et logos (sites officiels, à défaut FTUSA) | ✅ (24 logos sur 24) | HTML + images | Mensuelle | refonte |
| S17 | Sites officiels des sociétés — rapports annuels et états financiers | ✅ (4 sites publient ; 22 sociétés sur 24 couvertes avec le CMF) | HTML + PDF | Mensuelle | 4 |
| S18 | CMF — états financiers annuels des sociétés (bilan, états de résultat NCT 26) | ✅ (PDF texte ; scannés non lus) | HTML (liste filtrable) + PDF | Annuelle (dépôt avril–juin) | analyse |

---

## S1 — BCT : indicateurs monétaires et financiers quotidiens

- **URL** : https://www.bct.gov.tn/bct/siteprod/indicateurs.jsp
- **Format** : HTML, encodage ISO-8859-1, un tableau. Mention « Mis à jour le 04/12/2026 ».
- **Contenu utile** (relevé le 06/12/2026) :
  - *Taux d'intérêt directeur (en %)* : 04/12 → 7,00000 (7,50000 un an plus tôt)
  - *Taux du marché monétaire (TM) (en %)* : 04/12 → 6,99000
  - *Taux de change du dinar (cours moyens interbancaires)* : USD, EUR…
  - Avoirs nets en devises, billets en circulation (contexte macro)
- **Fréquence** : quotidienne, jours ouvrés. Chaque ligne porte sa propre date (ex. « 03/12 », « 04/12 »).
- **robots.txt** : `https://www.bct.gov.tn/robots.txt` renvoie **503** → aucune règle publiée. On applique par défaut un délai de 10 s et deux passages par jour au plus.
- **Conditions d'utilisation** : aucune page de conditions trouvée depuis l'accueil. **À confirmer** (on citera la BCT comme source sur chaque chiffre).
- **Piège** : l'export Excel `cours_xls.jsp` lié depuis la page renvoie **404**. On lit donc le HTML.

## S2 — BCT : cours de change quotidiens

- **URL** : https://www.bct.gov.tn/bct/siteprod/cours.jsp (version arabe : `arabe/statistiques/cours.jsp`)
- **Format** : HTML, tableau « Monnaie / Sigle / Unité / Valeur », intitulé « Journée du 03/12/2026 ».
- **Exemple relevé** : EUR (unité 1) = 3,302 TND · USD (unité 1) = 3,053 TND · JPY (unité 1000) = 18,983.
- **Attention** : la colonne *Unité* varie (1, 10, 100, 1000). Il faut normaliser en TND pour 1 unité.
- **Devises conservées** : EUR et USD (obligatoires), MAD et DZD depuis le 27/12/2026 (facultatives : leur absence un jour
  donné ne bloque pas les autres). Codes `FX_EUR`, `FX_USD`, `FX_MAD`, `FX_DZD`, en TND pour 1 unité.
- **Conversion du PIB** (page Tunisie, Maroc et Algérie) : montant local × cours de sa monnaie en TND ÷ cours du dollar ou de
  l'euro en TND, aux derniers cours publiés, tous de la même journée. Valeur indicative : les organismes internationaux
  convertissent au cours moyen de l'année.
- Cours à terme 3 et 6 mois USD/EUR disponibles sur la même page.
- **Flux RSS** : `flux_rss.jsp` → redirection 302 vers `http://www.bct.gov.tn/bct/siteprod/rss.xml` (HTTP simple) : utile pour la veille.

## S3 — BCT : séries TMM et taux directeur

- **TMM mensuel** : https://www.bct.gov.tn/bct/siteprod/tableau_statistique_a.jsp?params=PL203105
  - Tableau mois × années 2021–2026 + « série rétrospective » depuis **1987**.
  - Relevé : nov. 2026 = 6,99 % ; oct. 2026 = 7,00 % ; déc. 2025 = 7,49 %.
- **Taux directeur** : `tableau_statistique_a.jsp?params=PL203260`
- **TRE** : `params=PL203250` · **Moyennes annuelles du change interbancaire** : `params=PL212010`
- **Fréquence** : TMM publié en début de mois suivant ; taux directeur modifié par décision du Conseil de la BCT.
- **Historique 5 ans** : ✅ disponible directement.
- **Fermeture du site** : depuis le 31/12/2026 au soir, tout le site de la BCT répond « Maintenance planifiée en cours »
  (HTTP 500). Entre deux collectes, `oat collect rattrapage` (toutes les 2 h) fait une seule requête d'essai et relit
  les taux dès la réouverture ; la page « Taux et économie » prévient le lecteur. Aucune valeur de presse n'est reprise.

## S4 — Bourse de Tunis : fiches des sociétés cotées ✅ (vérifié le 07/12/2026)

- **Ancien site** `https://www.bvmt.com.tn/` : *Connection reset by peer* depuis l'étranger (06/12/2026). Remplacé par
  le **nouveau site officiel** `https://tunis-stockexchange.com/`, accessible depuis un serveur cloud hors de Tunisie.
- **Liste des émetteurs** : `/emetteurs?page=N` (pages 0 à 4, 15 émetteurs par page), liens `/informations-<nom>`.
  Assureurs cotés trouvés : Assurances Maghrebia, Maghrebia Vie, Astrée, BH Assurance, BNA Assurances, STAR, Tunis Re.
- **Fiche d'une société** (page servie en HTML, sans JavaScript) : dénomination, secteur (« ASSURANCE »), code ISIN,
  marché (Principal / Alternatif), compartiment, mode de cotation (Continu / Fixing), mnémonique ; tableau
  « chiffres clés » sur trois exercices (capitaux propres, primes émises, résultat technique, résultat net,
  dividende par action, en dinars) et tableau des ratios (BPA, rendement du dividende en %, PBR, PER).
- **Collecte** : chaque jour, une requête toutes les 10 secondes, user-agent identifiable. Seules les fiches dont le
  secteur est « ASSURANCE » et dont le nom correspond à une société du référentiel sont retenues.
- **Rapprochement** : le résultat net et le résultat technique de la fiche sont comparés à ceux des états
  financiers lus au CMF (S18) ; l'écart est affiché. Pour Astrée 2025 : 34,77 MDT (fiche) et 34,77 MDT (états
  financiers) ; résultat technique 33,68 MDT des deux côtés.
- **Cours en séance non repris** : le site les diffuse par une connexion WebSocket ouverte avec un jeton délivré
  à sa propre interface. Ce canal n'est pas une publication ouverte : il n'est pas utilisé. La page Bourse le dit.
- Le statut « cotée » reste celui de la liste APE du CMF (S8) ; les deux sources concordent (7 assureurs).

## S5 — Tunisie Clearing ❌

- `https://www.tunisieclearing.com/` : même erreur (*Connection reset by peer*).

## S6 — ilboursa ❌ (écartée)

- `https://www.ilboursa.com/` et `/robots.txt` : **403** avec page « Just a moment… » de Cloudflare (défi anti-robots).
- Contourner ce défi irait contre la volonté de l'éditeur. **Source écartée.** Il s'agit en plus d'un site privé dont la réutilisation des données n'est pas autorisée par défaut.

## S7 — CMF : indicateurs d'activité trimestriels ✅ (source clé)

- **Liste** : https://www.cmf.tn/?q=indicateurs-d-activit- (Drupal, formulaire GET)
- **Filtre secteur** : `field_secteur_value=Secteur d'assurance et de réassurance`. Autres filtres : `field_soci_t__value`, `field_trimestre_value`, `field_ann_e_indicateurs_tid`. Pagination `&page=N` (13 pages pour le secteur assurance).
- **Champs par ligne** : date de publication (ISO, ex. `2026-10-21T15:15:00+01:00`), secteur, société, trimestre (« 3 eme trimestre »), année, lien PDF.
- **Sociétés présentes (T1 à T3 2026)** : ASSURANCES MAGHREBIA, ASSURANCES MAGHREBIA VIE, ASTREE, BH ASSURANCE, BNA Assurances, STAR, TUNIS RE. Le menu propose aussi AMI Assurances, ASSURANCES SALIM et GAT VIE, sans publication récente visible sur la 1ʳᵉ page (à vérifier en phase 3).
- **Noms de fichiers PDF irréguliers** (`star_indic_3eme_trim_2026.pdf`, `indic_1trim26_star.pdf`, `tunis_re_indic2eme_trim_2026.pdf`…). On ne devine jamais une URL : on lit toujours la liste.
- **Contenu PDF (STAR, T3 2026, 3 pages)** : PDF texte, extractible avec `pdftotext -layout` ou pdfplumber. Unité : 1000 dinars. Tableaux : primes émises, primes acquises, primes cédées, commissions, sinistres réglés, nombre de sinistres déclarés, produits financiers. Chaque tableau donne le trimestre N, le trimestre N-1, le cumul N, le cumul N-1 et l'exercice N-1. Branches : Automobile, Incendie et risques divers, Transport, Autres branches, Total non-vie, Vie, Total général.
- **Anomalie repérée** : une valeur isolée « 1 321,238 » apparaît hors tableau dans le PDF STAR. Elle justifie la détection d'anomalies et la quarantaine.
- **Présentation propre à chaque société** : un gabarit de parseur par émetteur, avec tests sur PDF réels.
- **robots.txt** : `Crawl-delay: 10`. Seuls les dossiers techniques Drupal sont interdits (`/includes/`, `/modules/`…). `/sites/default/files/` (les PDF) et `/?q=` sont autorisés.
- **Fréquence** : trimestrielle. Publication vers le 20 du mois qui suit le trimestre (20–21 janv., avril, juil., oct.).
- **Historique (vérifié le 09/12/2026)** : 13 pages de liste (30 lignes par page), du T1 2005 au T3 2026 ; la page 13
  est vide. Reprise complète le 09/12/2026 : 345 PDF (ASTREE 2005–2026, STAR 2006–2026, TUNIS RE 2010–2026,
  ASSURANCES SALIM 2010–2019 rattachée à BH Assurance, CARTE 2006–2007, puis Maghrebia, Maghrebia Vie, BH, AMI et BNA) ;
  221 lus, 71 partiels (une section en quarantaine), 53 non reconnus (unité absente, présentation ancienne).
- **Émetteur hors assurance dans la liste filtrée** : ELECTROSTAR (2006 à 2010) apparaît dans la liste « Secteur
  d'assurance et de réassurance » ; il est écarté (`NON_ASSUREURS`) et signalé dans les alertes.
- **Veille** : chaque PDF est listé dans l'onglet « Indicateurs trimestriels » (`data/public/publications.json`),
  lu ou non, avec le cumul depuis janvier des primes émises, primes cédées, sinistres réglés (ou charge de sinistres,
  selon ce que publie la société) et produits des placements lus dans ce document.
- **Usage dérivé (page « Analyse financière »)** : taux de cession = primes cédées / primes émises de l'exercice,
  taux de rétention = 1 − taux de cession, calculés sur les valeurs annuelles des indicateurs d'activité (colonne de
  l'exercice complet du PDF qui les publie ; lien et page affichés). Agrégat des cotées seulement à partir de trois sociétés. Aucune valeur n'est estimée.

## S8 — CMF : rapports annuels des sociétés et liste APE ✅

Vérifié en direct le **7 décembre 2026**. Mêmes conditions techniques que S7 (`Crawl-delay: 10`, `/?q=` et
`/sites/default/files/` autorisés).

**Rapports annuels** — https://www.cmf.tn/?q=rapports-annuels-des-soci-t-s
- Liste Drupal paginée (`&page=N`), lignes `.views-row` : titre, société, année, lien PDF.
- Filtre par société : `field_soci_t_rapp_value=<nom>` et `field_ann_e_rapport_soc_tid=All`. Le menu déroulant
  donne la liste des sociétés, lue à chaque reprise : aucun nom n'est codé en dur.
- Rapprochement : un nom du menu n'est retenu que si sa clé normalisée correspond à une société du référentiel
  **et** qu'il emploie le vocabulaire de l'assurance (ou un alias exact connu). Les banques homonymes (BH, BNA,
  BIAT, UIB, AL BARAKA) sont ainsi écartées.
- Certaines lignes n'indiquent pas l'année : le titre affiche alors « exercice non indiqué », jamais une année
  devinée.
- Reprise du 07/12/2026 (`oat backfill rapports`) : **121 rapports de 21 sociétés** (ASTREE 16, STAR 13,
  Tunis Ré 10…). Ensuite, les 2 premières pages de la liste sont lues chaque jour.
- Usage : veille et fiche société (liens vers les PDF). Les PDF ne sont pas extraits.

**Liste des sociétés faisant appel public à l'épargne (APE)** — PDF lié depuis le menu du site
- L'URL du PDF change à chaque mise à jour : elle est relue dans le menu de l'accueil, jamais devinée. Le PDF
  n'est retéléchargé que si l'URL change.
- Section « I.- SOCIETES ADMISES A LA COTE » = coté ; « II.- SOCIETES ET ORGANISMES NON ADMIS A LA COTE » = non
  coté. La date se lit dans « Mise à jour le jj/mm/aaaa » (18/11/2026 lors de la vérification).
- Assureurs cotés lus le 07/12/2026 : Assurances Maghrebia, Maghrebia Vie, Astrée, BH Assurance, BNA Assurances,
  STAR, Tunis Ré. Une société absente de la liste garde un statut « non indiqué par le CMF ».
- Seules les lignes au vocabulaire de l'assurance sont retenues : les banques UIB et Al Baraka sont ignorées.
- Si une section manque, la structure est réputée changée : rien n'est publié et une alerte est levée.

## S9 — CGA : statistiques du marché ✅ (source clé, annuelle)

- **Site** : https://www.cga.gov.tn/index.php?id=…&L=0 (TYPO3 ; `L=0` français, `L=1` arabe). Attention : l'accueil redirige vers une URL `http://` (HTTP simple) qui ne résout pas depuis l'environnement de test. Il faut forcer **https**.
- **Pages vérifiées** :
  - `id=53` — **Primes nettes par catégorie et branche**, 2021–2025, en MD. Colonnes : part 2025, évolution 2025/2024, taux moyen 2021–2025. Exemple : Vie et capitalisation 2025 = 1 336,5 MD ; Non-vie = 2 906,1 MD ; Automobile = 1 658,9 MD.
  - `id=139` — **Primes nettes par compagnie**, 2024 et 2025 (forme juridique, spécialité). Exemple : STAR 2025 = 482,8 MD.
  - `id=52` (principaux indicateurs), `id=54` (sinistres payés), `id=57` (charges techniques), `id=58` (données sur les sociétés), `id=61` (mutuelles), `id=116–120, 199–202` (branches : auto, vie, agricole, export, maladie…). À parcourir en phase 3.
  - `id=148` — liste des sociétés résidentes : sert de **référentiel des compagnies**.
  - Actualités : `id=144&tx_ttnews[tt_news]=…` (ex. « Rapport annuel 2024 », publié le 10/02/2026).
- **Format** : tableaux HTML propres, nombres au format français (« 1 336,5 », « 31,5% »).
- **robots.txt** : **403** → aucune règle publiée. Prudence : délai de 10 s.
- **Fréquence** : annuelle. Les données 2025 sont déjà en ligne en décembre 2026.
- **Contrôle de cohérence possible** : somme des branches = total non-vie (vérifiable sur `id=53`).

## S14b — Actualités de la FTUSA et du CGA ✅

Vérifié le 23/12/2026. Collecte : `oat actualites` (et chaque collecte quotidienne), `collector/oat/sources/actualites.py`.

- **FTUSA** : <https://www.ftusanet.org/actualites/> (titre, date, vignette, lien), puis la page de chaque nouvel article
  pour l'extrait et la photo que la FTUSA destine au partage (`og:description`, `og:image`). `robots.txt` autorise tout ;
  l'API WordPress et le flux RSS ne sont pas servis.
- **CGA** : carrousel `index.php?id=144` et liste `index.php?id=143`, en français (`L=0`) et en arabe (sans `L`), reliés
  par le numéro d'actualité. La date est celle de l'en-tête (« Tunis, le … »), sinon celle de la mise en ligne.
- **Repris** : titre, extrait de 420 caractères au plus, photo réduite (WebP, 1200 × 800 au plus) enregistrée dans
  `web/public/actualites/`, source et lien. L'article complet n'est pas recopié : il se lit chez l'éditeur, qui garde
  ses droits (site de la FTUSA : « Tous droits réservés »). Ces contenus sont hors licence CC BY 4.0 et retirés sur demande.
- **Titre arabe** : celui publié par le CGA, jamais une traduction. Actualités depuis 2023 ; un article lu n'est pas relu.
- **Compagnies et courtiers** : nouvelles relevées à la main, seulement depuis le site ou la page officielle de la société, dans
  `data/reference/actualites_societes.json` (mêmes règles : titre et extrait tels que publiés, photo réduite, lien).
  Vérifié le 24/12/2026, label « Élu Service Client de l'Année 2027 » (ESCDA), cérémonie du 22/12/2026 :
  [Lloyd Assurances](https://www.lloyd.com.tn/lloyd-assurances-elu-service-client-de-lannee-2027-pour-la-deuxieme-annee-consecutive/)
  (catégorie Assurance) et [Al Baraka Assurances](https://www.albaraka-assurances.com/2026/12/22/al-baraka-assurances-escda/)
  (catégorie Assurance takaful), [OLEA Tunisie](https://www.linkedin.com/posts/olea-tunisie_oleatunisie-escda2027-excellence-activity-7541449638545907713-xoQW)
  (post public du 23/12/2026, catégorie Courtier en assurance et réassurance). Catégories recoupées avec le
  [palmarès publié par Managers](https://managers.tn/2026/12/24/elu-service-client-de-lannee-2027-24-entreprises-tunisiennesdistinguees-et-un-ecart-qui-se-creuse/).
  Le post d'OLEA ne contient qu'une vidéo : la photo du trophée vient de la page Facebook officielle « Élu Service
  Client de l'Année Tunisie » (transmise par le responsable du projet le 24/12/2026), créditée sur la carte.
- **Communiqués des sociétés (CMF)**, collecte automatique `cmf_communiques` depuis le 01/01/2027 :
  <https://www.cmf.tn/?q=informations-des-soci-t-s>, toutes activités confondues. Le nom qui termine le titre est rapproché du
  référentiel (`match_company`) : seuls les assureurs sont gardés, jamais les banques de même nom (BNA, UIB, BH BANK). La fiche
  donne le PDF ; l'extrait commence après le siège social. Première lecture : depuis le 01/01/2026, puis une page par passage.
- **Communiqué repris à la main** (il remplace celui de la collecte, même adresse) : même fichier, lien vers le PDF du CMF, logo de la société à la place d'une
  photo. Vérifié le 01/01/2027 : [STAR, 30/12/2026](https://www.cmf.tn/sites/default/files/pdfs/emetteurs/communiques/star_communique_de_presse_30.12.2026.pdf),
  projet de transfert du portefeuille Vie et Capitalisation à sa filiale « Alyssa Vie » (articles 62 et 64 du code des
  assurances, JORT n° 153 du 15/12/2026). Transfert effectif prévu en avril-mai 2027, sous réserve de l'autorisation du
  ministre des Finances. **Ensuite : réunir STAR et Alyssa Vie dans les vues par groupe** (`web/lib/profiles.ts`,
  `collector/oat/export_benchmark.py`), sinon la STAR semblerait perdre ses primes vie.
- **Document publié avec autorisation** : [newsletter « Assurance Vie et Protection Sociale » n° 1, décembre 2026](https://drive.google.com/file/d/1XASl_bTQTCaJTTJbo9MnPIWI9q-2EF-I/view),
  SL ADVISORY (Skander LAHRIZI, directeur de la publication). Accord écrit de l'auteur reçu par le responsable du projet
  le 26/12/2026, étendu par l'auteur à toutes ses publications à venir (confirmé le même jour par le responsable du projet). Copie intégrale et non modifiée : `web/public/documents/sl-advisory-newsletter-01-2026-12.pdf`
  (SHA-256 `273d69f4471fe7792b2a9e45a355156afce17779df55b01a70cd4b5541340b43`).
  © SL ADVISORY – Tous droits réservés : hors licence CC BY 4.0. Ses chiffres n'alimentent pas les données de l'observatoire.
  Numéro suivant : déposer le PDF non modifié dans `web/public/documents/`, sa couverture (WebP, 1200 × 750) dans
  `web/public/actualites/`, ajouter une entrée dans `data/reference/actualites_societes.json` avec `auteur`, `document`,
  `pages` et `droits`, puis `oat export`. Retrait immédiat si l'auteur le demande.

## S15 — CGA : rapports annuels du secteur ✅

Vérifié en direct le **7 décembre 2026**.
- **Page « Rapports annuels » `id=96`** (signalée par l'éditeur le 7 décembre 2026, vérifiée le jour même) : liste
  complète des rapports du secteur, **17 exercices** (2006, 2008, 2010 à 2024 ; 2007 et 2009 absents de la page).
  Liens vers des PDF `fileadmin` (2006 à 2022) ou Google Drive (2023, 2024). Pas de date de publication sur la
  page : la date n'est connue que si le rapport a aussi été annoncé en actualité (2020, 2024). Un exercice déjà
  connu n'est pas ajouté une seconde fois (le lien Drive du rapport 2024 diffère d'un paramètre entre les deux pages).
  Les « rapports annuels de l'accès à l'information » (`id=236`) sont exclus. Lecture quotidienne (requête conditionnelle).
- La CGA annonce aussi ses rapports annuels sous forme d'**actualités** : carrousel `id=144` (blocs `.lof-item`) et
  archives `id=143` (`.news-list-item`, pagination `tx_ttnews[pointer]`).
- Une actualité est retenue si son titre parle d'un rapport annuel (les avis « accès à l'information », de
  reporting et les règlements sont exclus). La page de détail (`.news-single-item`) donne la date (jj.mm.aaaa)
  et le lien du document.
- Trouvés : rapport 2024 (lien Google Drive, publié le 10/02/2026) et rapport 2020 (PDF sur `fileadmin`,
  publié le 08/10/2021).
- Lecture quotidienne du carrousel ; les archives sont parcourues lors de la reprise. Les rapports ne sont pas
  extraits : ils apparaissent dans la veille, à côté de ceux de la FTUSA.

## S16 — CGA : sites officiels des sociétés et logos ✅ (partiel)

Vérifié en direct le **7 décembre 2026**.
- La page CGA `id=148` (liste des sociétés d'assurance) donne pour chaque société une colonne « Site web ».
  Le nom de la ligne est rapproché du référentiel (mot-clé le plus long ; une ligne « Vie » ne va qu'à une société
  « Vie »). La ligne « Magherbia Vie » (faute de frappe de la CGA) n'est pas rapprochée.
- Le logo est lu dans l'en-tête de la page d'accueil du site officiel : image dont les attributs contiennent
  « logo », ou image d'un lien vers l'accueil. Sont écartés : badges, versions blanches, liens vers un autre site
  (ex. bannière du portail client Zitouna). Le fichier est contrôlé (type, signature, 200 o à 800 Ko) puis
  enregistré dans `web/public/logos/<id>.<ext>` avec son URL d'origine et la date de vérification.
- Lecture le 1er de chaque mois (`oat collect daily`) ou à la demande (`oat logos`).
- **Second recours : carrousel des membres de la FTUSA** (`https://www.ftusanet.org/`, bloc `#owl-partners`,
  vérifié le 7 décembre 2026) : 24 logos, chacun avec le nom de la société (`alt`, « G A T » recollé en « GAT »).
  Il sert pour les sociétés dont le site officiel est injoignable ou sans logo reconnu. Seuls l'image et le nom
  sont repris en principe : les liens de ce carrousel ne sont pas toujours fiables (« BNA Assurances » mène au site
  d'AMI) ; le lien affiché sur le site reste le site officiel donné par la CGA.
- **Site officiel manquant à la CGA** (Maghrebia Vie, Lloyd Vie, UIB Assurances) : le lien du carrousel FTUSA est
  alors repris comme site, à deux conditions : son domaine porte le nom de la société (uibassurances.com.tn), ou il
  est le site CGA d'une société du même groupe (maghrebia.com.tn, lloyd.com.tn). Sinon, rien n'est repris : le logo
  du bandeau renvoie alors à la fiche de la société sur l'observatoire. Vérifié en direct le 7 décembre 2026 :
  maghrebia.com.tn (page « Maghrebia Vie ») et lloyd.com.tn répondent 200.
- Un logo de plus de 200 Ko est réduit à 480 × 240 px au plus (Pillow), sans changer le dessin ; au-delà de 3 Mo
  le fichier est refusé.
- **Résultat au 7 décembre 2026 : 24 logos sur 24** (AMI Assurances, sans logo, est devenue BNA Assurances : voir « Changements de nom »).
  - Pris sur le site officiel (11) : Assurances BIAT, Maghrebia, Attijari Assurance, BH Assurance, COMAR, CTAMA,
    GAT, GAT Vie, Lloyd Tunisien, MAE, Zitouna Takaful.
  - Pris à la FTUSA (13) : STAR, CARTE, COTUNACE, Tunis Re, Hayett (certificat TLS incomplet sur leur site),
    Astrée, BNA Assurances, At-Takafulia, Carte Vie (connexion interrompue), Al Baraka (aucun logo reconnu sur
    son site ; fichier de 912 Ko réduit), Maghrebia Vie, Lloyd Vie, UIB Assurances (pas de site à la CGA).
  - **AMI Assurances** : absente de la liste de la CGA et du carrousel de la FTUSA, initiales affichées.
    Le lien « BNA Assurances » de la FTUSA mène à l'ancien site d'AMI, ce qui laisse penser à un changement
    de nom ; sans texte officiel, les deux sociétés ne sont pas fusionnées.
- Les logos restent la propriété des sociétés ; ils ne servent qu'à les identifier (voir Mentions légales).

- **Logos des organismes** (vérifiés le 7 décembre 2026) : CGA `https://www.cga.gov.tn/fileadmin/medias/images/maquette/logo.png`
  et FTUSA `https://www.ftusanet.org/wp-content/themes/ftusa/img/logo.png`. Seul l'emblème est conservé, recadré
  pour tenir dans la vignette : `web/public/logos/org-cga.png` et `org-ftusa.png`. Ils illustrent les rapports
  du CGA et de la FTUSA dans la Veille et sur l'accueil.

## S17 — Sites officiels des sociétés : rapports annuels et états financiers ✅ (partiel)

Vérifié en direct le **7 décembre 2026**. Les sociétés non cotées ne déposent pas leurs rapports au CMF ; quand
elles les publient, c'est sur leur site (adresse donnée par la CGA, S16).
- **Site commun à deux sociétés** (Maghrebia et Maghrebia Vie, Lloyd Tunisien et Lloyd Vie) : un rapport n'est donné à
  la société vie que si le nom du fichier contient « vie ». Le 22/12/2026, deux rapports de Maghrebia (2020 et 2021)
  avaient été donnés à Maghrebia Vie ; ils sont retirés à la lecture suivante.
- Découverte : plan du site (`/sitemap.xml`) puis liens de la page d'accueil ; pages dont l'adresse ou le libellé
  parle de « rapport », « états financiers », « investisseurs » ou « documents utiles » (6 au plus, les pages
  explicites d'abord). Dans ces pages : PDF dont le nom ou le libellé désigne un rapport annuel ou des états
  financiers, avec un exercice lisible dans le **nom du fichier** (pas dans le dossier d'envoi). Rapports RSE ou
  extra-financiers, guides, constats, brochures : écartés.
- Un rapport annuel déjà connu pour la même société et le même exercice (par exemple déposé au CMF) n'est pas répété.
- Lecture le 1er de chaque mois, et lors de `oat backfill rapports`.
- Premier passage (07/12/2026) : 17 documents de plus que le CMF — Assurances Maghrebia (rapports 2013 à 2025),
  COMAR (rapports et états financiers 2019 à 2025), Zitouna Takaful (rapports 2019, 2021, 2022), Assurances BIAT
  (états financiers 2024).
- Sites sans rapport trouvé : Lloyd Tunisien (seulement constat et bulletin de soins), MAE, GAT, BH Assurance,
  Attijari Assurance, Al Baraka, CTAMA, GAT Vie.
- Bilan : 22 sociétés sur 24 ont au moins un rapport dans la veille. **MAE et UIB Assurances** n'en publient ni
  au CMF ni sur leur site (UIB Assurances n'a pas de site dans la liste de la CGA).
- Sites injoignables depuis l'environnement de collecte : STAR, CARTE, COTUNACE, Tunis Re (certificat TLS
  incomplet), Hayett (protocole TLS refusé), Astrée, BNA Assurances, At-Takafulia, Carte Vie (connexion coupée).

## S18 bis — Échéances légales et dates de mise en ligne (page Calendrier) ✅ (vérifié le 21/12/2026)

- **Texte** : loi n° 94-117 du 14/11/1994, version consolidée du CMF (dernière modification citée : loi n° 2019-47) :
  https://www.cmf.tn/sites/default/files/pdfs/reglementation/textes-reference/loi_94117_141194_fr.pdf
  Article 1er (p. 1) : les sociétés d'assurance font appel public à l'épargne. Article 3 (p. 2) : états annuels, quatre mois
  au plus tard après la clôture. Article 21 (p. 7) : indicateurs des sociétés cotées, vingt jours après chaque trimestre.
  Article 21 bis (p. 8) : états intermédiaires des sociétés cotées, deux mois après le premier semestre.
  Rappel du CMF aux sociétés cotées : bulletin officiel du 29/04/2021.
- **Dates** : colonne « date » des listes du CMF (S18 et indicateurs trimestriels), déjà collectées. C'est la mise en ligne,
  pas le dépôt : un délai supérieur au délai légal ne prouve pas un retard de dépôt.
- **Écarté** : dates du 31 décembre jusqu'en 2015 (posées en bloc par le CMF) ; documents sans exercice lu (états au
  30/06/2022 de STAR) ; dépôts « intermédiaires au 31/12 ». Plusieurs versions : la première compte.
- **Non disponible** : date de publication des rapports annuels du CGA et de la FTUSA (non indiquée par ces organismes).

## S18 — CMF : états financiers annuels des sociétés d'assurance ✅ (vérifié le 07/12/2026)

- **Liste** : `https://www.cmf.tn/?q=consultation-des-tats-financier-des-soci-t-s-faisant-ape`, 30 dépôts par page,
  filtre par société `field_societesape_value=<intitulé>` (historique complet d'une société, depuis 2002 pour
  certaines). Chaque ligne : date de dépôt, société, exercice (parfois vide : déduit du nom du fichier), période
  (« Etats financiers au 31/12 » ou « … intermédiaires au 30/06 ») et lien vers le PDF.
- **Retenus** : les états annuels individuels des sociétés d'assurance. Écartés : états intermédiaires, comptes
  consolidés (« GROUPE … »), versions IFRS, fonds (FCP, SICAV) portant le nom d'un assureur.
- **Rattachement** : l'intitulé du CMF donne souvent la raison sociale suivie du sigle
  (« Sté. TUNISIENNE D'ASSURANCES ET DE REASSURANCES - STAR - ») ; le sigle est rapproché du référentiel, à condition
  que l'intitulé complet relève de l'assurance.
- **Lecture** : `pdftotext -layout`, puis chaque poste par son code de la norme NCT 26 (AC, CP, PA, PRNV, CHNV, RTNV,
  PRV, CHV, RTV, PRNT, CHNT). Colonnes repérées par l'alignement des montants (brut, amortissements, net ;
  opérations brutes, cessions, nettes). Unité lue (« en dinars », « en milliers de dinars ») ou, à défaut, déduite de
  l'ordre de grandeur du total du bilan, et signalée ; sans unité ni bilan, rien n'est retenu.
- **Contrôles** (document en quarantaine en cas d'écart) : total de l'actif = total des capitaux propres et du passif ;
  somme CP1 à CP5 = « total des capitaux propres avant résultat » ; résultat net du bilan = résultat de l'état de
  résultat ; résultat technique de l'état de résultat = somme des états techniques ; exercice du document = exercice
  annoncé par le CMF ; aucun poste au-delà de 100 milliards de dinars. Exemple réel : UIB Assurances 2025, capitaux
  propres avant résultat imprimés à 24,2 MDT pour des postes CP1 à CP5 totalisant 45,8 MDT : en quarantaine.
- **Limites** : états scannés (images, pas de reconnaissance de caractères), états en arabe et présentations non
  standard (takaful : états techniques par fonds) ne sont pas lus ; leurs ratios restent « non disponibles ».
  Constat sur les deux derniers exercices de chaque assureur (43 documents) : 28 lus avec leurs états techniques,
  UIB Assurances 2025 en quarantaine, bilans seuls pour Zitouna Takaful, At-Takafulia, Tunis Re (colonnes des
  états techniques non standard) et GAT 2024, rien pour COTUNACE, Al Baraka, AMI 2023, BNA 2024 et UIB 2024 (scannés ou en arabe).
- **États takaful (version 13 de l'extraction, décembre 2026)** : les états de surplus ou déficit des fonds des
  adhérents (NCT 43) sont lus. Fonds général (codes PRG/CHG, assimilé au non-vie) et fonds familial (PRF/CHF,
  assimilé à la vie) : contributions acquises et émises, charge de sinistres (sinistres + variation des autres
  provisions techniques), bruts et nets. Les deux états doivent être lus, et le net de chaque ligne doit égaler
  brut + cessions ; sinon rien n'est retenu (cas réel : At-Takafulia 2023, cessions imprimées mais net = brut). Le
  surplus ou déficit d'un fonds n'est pas un résultat technique : « non disponible ». Exercices ajoutés : Zitouna
  Takaful 2021 à 2025, At-Takafulia 2021, 2022, 2024 et 2025.
- **États publiés en arabe (Al Baraka Assurances)** : 2021 et 2022 ont une couche texte arabe (parfois aux glyphes
  décalés : « خصى » pour « خصم »). Chaque ligne est réécrite d'après son code arabe (أصل = AC, خصم = PA,
  مال ذاتي = CP, أرعو = PRG, أععو = CHG, أرع = PRF, أعع = CHF), colonnes remises dans l'ordre français, puis lue
  avec tous les contrôles ci-dessus (2022 : total du bilan 138 788 175 DT, résultat net 2 642 566 DT ; les colonnes
  N-1 de 2022 redonnent les chiffres lus dans 2021). **2023 à 2025** sont des images : l'essai d'OCR arabe + chiffres
  ne vérifiait pas environ un quart des lignes (identité adhérents + opérateur = combiné) ; ces exercices restent
  « non disponibles » plutôt que publiés sur une lecture non contrôlée.
- **Libellés coupés** : les montants imprimés entre les deux moitiés d'un libellé sur deux lignes (« PRG12 Variation
  de la provision pour primes », chiffres, « non acquises ») sont rattachés au poste codé.
- **Reprise de l'historique (7 décembre 2026)** : 286 documents de 18 sociétés, exercices 2002 à 2025 ; 100 lus sans
  réserve, 69 partiels (bilan seul ou une section écartée), 42 en quarantaine (contrôle en écart), 75 non lus (scannés,
  en arabe, sans unité ou présentation non standard). Les valeurs qu'un document ne donne plus après relecture sont
  retirées (`est_courante = 0`, journalisé), jamais effacées.
- **Ratios ajoutés (cours d'analyse financière et de contrôle de gestion)** : croissance des primes émises
  (N / N-1), taux de marge de souscription, taux de primes (primes / provisions techniques), provisions / primes,
  provisions / fonds propres (objectif < 3 x) ; totaux du secteur (assurance directe, au moins trois sociétés) pour
  la fiche « face au secteur ». Tout est calculé sur les postes lus ; un poste absent rend le ratio « non disponible ».
- **États intermédiaires** : la liste donne aussi les états intermédiaires. Tous sont recensés
  (`ef_interim_documents`) et listés dans l'onglet « États financiers » de la veille avec leur lien.
  - **Au 30/06 (premier semestre), lus depuis le 09/12/2026** : même modèle NCT 26, même lecteur ; la première
    colonne de chiffres est celle du semestre (colonnes 30/06/N, 30/06/N-1, 31/12/N-1). La date du semestre est
    cherchée au 30/06 (sinon la colonne de comparaison « 31/12/N-1 » serait prise pour l'exercice).
  - **Contrôles** : ceux des états annuels, plus une vraisemblance face au dernier exercice publié de la société
    (primes du semestre entre 20 % et 120 % des primes de l'exercice N-1, total du bilan entre la moitié et le double)
    et charge de sinistres entre 10 % et 200 % des primes acquises. Exemple réel : STAR S1 2026, deux lignes CP5 et
    charge de sinistres lue à 10,8 MDT pour 244,9 MDT de primes acquises : en quarantaine jusqu'au lecteur v5 (voir
    ci-dessous), lu depuis (capitaux propres 449,8 MDT = total imprimé, charge de sinistres 186,8 MDT).
  - **Affichage** (tableaux de bord, onglet « 1er semestre ») : seules les sociétés cotées (ou faisant appel public à
    l'épargne) déposent ces états, ce que la page explique. Les états publiés dont la lecture n'a pas passé les
    contrôles sont listés sous le classement avec leur PDF (« lecture non validée ») ; une société sans primes lues
    (Tunis Re, réassureur à l'état technique propre) reste dans le tableau mais pas dans le graphique.
- **Lecteur v5 (11/12/2026)**, chaque règle tirée d'un document réel et retenue seulement si les contrôles
  comptables réussissent :
  - capitaux propres hors modèle (BNA : « CPR-Réserve spéciale de réévaluation », « CPTP-Titres participatifs »),
    code répété (STAR : deux « CP5 »), signe moins détaché du montant (BNA 2025 : « -   152 575 407 »), détail répété
    sous un poste (LLOYD 2021 : « CP5 » puis deux « CP5 » dont la somme lui est égale) : somme de toutes les lignes
    entre CP1 et le total, retenue seulement si elle égale le total imprimé ;
  - codes coupés sur deux lignes (STAR : « CHNV1 » puis « 1 » sous les montants) et marques de signe seules sur leur
    ligne (« .+ », « /- ») ;
  - colonne nette de l'actif repérée par la ligne « Total de l'actif » (brut − amortissements = net) quand une
    colonne brute mal alignée en crée deux (Maghrebia S1 2026) ;
  - signe moins typographique (trait d'union U+2010, trait d'union conditionnel U+00AD, moins U+2212) lu comme un
    moins : il était lu positif chez COMAR (2020 à 2022) et LLOYD (2017, 2020, 2021), qui ont été relus ;
  - couche texte aux espaces mal placés dans les nombres (BH : « 47 50 528 » pour 4 750 528) : chiffres recollés,
    lecture retenue si le bilan s'équilibre ;
  - une page de notes n'est plus prise pour l'actif (STAR 2023 : la ligne « TOTAL » du détail des créances,
    12,9 MDT, avait été prise pour le total du bilan ; les états y sont des images) : un actif doit porter au moins
    trois des rubriques AC1 à AC7 ;
  - charge de sinistres entre 10 % et 200 % des primes acquises aussi pour les comptes annuels (Maghrebia 2017 :
    couche texte aux montants tronqués) ; capitaux propres comparés au total du bilan après résultat (UIB 2021).
  - Restent non lus : tableaux en image d'OCR trop pauvre (Maghrebia S1 2025, Maghrebia Vie S1 2025, Tunis Re S1
    2025), BH S1 2024 (actif et passif inégaux à la lecture, aucun total imprimé).
  - **Gardés à part** (`ef_interim_values`) : les chiffres d'un semestre ne rejoignent jamais les séries annuelles
    (analyse, ratios, comparateur). Dans la veille, ils sont présentés comme « 1er semestre » et comparés au même
    semestre de l'année précédente quand il est lu, jamais à un exercice complet.
  - **Autres dates** (un dépôt « intermédiaires au 31/12 ») : listés avec leur lien, chiffres non repris.
- **Lecteur v7 (14/12/2026) : résultats vie et non vie**. Deux postes complémentaires, lus dans les états de
  résultat technique (déjà utilisés pour contrôler le résultat technique total) :
  - **Résultat technique non vie** (`RTNV`) et **résultat technique vie** (`RTV`), après réassurance, chacun avec la
    page de son état. Publiés seulement si la société a l'état technique de la catégorie et si RTNV + RTV est égal au
    résultat technique de l'état de résultat (sinon : document en quarantaine, comme avant). Exemples réels :
    COMAR 2025, 72 204 915 + 5 587 039 = 77 791 954 (pages 4 et 5) ; STAR 2024, −133 141 + 14 438 937 ;
    Hayett 2025, vie seule : RTV = résultat technique = 15 041 401.
  - **Pas de résultat net par catégorie** : le résultat non technique (`RNT`) et l'impôt sur les sociétés ne sont
    publiés que pour toute la société ; aucune clé de répartition n'est publiée, l'observatoire n'en calcule pas.
  - Page Analyse, vue du marché « Résultats vie et non vie » : par exercice (toutes les sociétés) ou par société (tous
    les exercices) ; « non exercée » quand l'autre catégorie a un état technique et pas celle-ci, « non disponible »
    quand la ventilation n'est pas lue. Documents déjà lus : relus depuis leur copie archivée (92 documents,
    125 valeurs ajoutées) ; ceux sans copie archivée seront relus au prochain balayage de la liste du CMF.
- **Lecteur v6 (12/12/2026) : liquidité**. Deux postes complémentaires sont lus dans le bilan :
  - **Disponibilités** (`DISP`) : poste AC71 « avoirs en banque, CCP, chèques et caisse », colonne nette de l'actif
    (STAR 2024 : brut 28 180 945, dépréciation 488 125, net 27 692 820 retenu) ;
  - **Autres dettes** (`DCT`) : poste PA6, dettes nées d'opérations d'assurance directe (PA61) et de réassurance
    (PA62), autres dettes (PA63 : dépôts reçus, personnel, État et organismes sociaux, créditeurs divers), ressources
    spéciales (PA64) ; sans montant sur la ligne PA6, somme de ses rubriques (BH 2024 : 29 345 692, égale au
    sous-total imprimé).
  - **Contrôles propres** : montant positif ; somme des rubriques égale au total imprimé du groupe (AC7 pour les
    disponibilités, PA6 pour les dettes) quand les deux sont imprimés ; disponibilités ≤ AC7 et poste ≤ total du bilan.
    Un écart **écarte le poste seul**, avec une note, sans mettre le document en quarantaine : les autres chiffres,
    déjà contrôlés, restent publiés. Exemple réel : Zitouna Takaful 2017, rubriques de AC7 (3,7 MDT) ≠ AC7 imprimé
    (7,8 MDT) : disponibilités non retenues ; La Tunisienne des assurances Takaful 2023, AC71 lu à −270 536 : non retenu.
  - **Ratios** (famille « Liquidité » de la page Analyse) : liquidité immédiate = disponibilités / autres dettes ;
    part des disponibilités dans le total du bilan. Aucun objectif n'est publié pour les assureurs tunisiens : aucun
    repère n'est affiché. Un assureur détient surtout des placements, mobilisables vite : un taux bas ne signifie pas
    à lui seul une difficulté, ce que la page explique.
  - **Relecture** : les documents déjà lus sans réserve sont relus une fois depuis leur copie archivée (`data/raw`,
    sans téléchargement ; commande `oat backfill etats-relecture`, faite aussi chaque jour par la collecte) ; ceux
    dont la copie n'est pas archivée (PDF de plus d'1 Mo) sont relus au balayage de la liste. Une relecture moins
    complète que la lecture publiée (OCR indisponible…) ne remplace rien. La lecture « complète » d'un document se
    juge sur les 16 postes de base, pas sur ces deux postes.
  - **Résultat au 12/12/2026** (balayage complet de la liste du CMF) : disponibilités lues pour 178 exercices,
    autres dettes pour 172 ; liquidité immédiate calculable pour 156 exercices de 16 sociétés, part des disponibilités
    pour 175. Secteur (assurance directe) : liquidité immédiate de 26,3 % en 2025 (13 sociétés), part des
    disponibilités de 1,7 % du bilan.
  - **Corrections apportées par la relecture** : trois documents lus par une version ancienne du lecteur avaient des
    signes moins typographiques perdus ou des capitaux propres mal sommés ; relus, ils donnent les valeurs du PDF :
    STAR 2022, résultat technique 4 840 885 (= −9 155 574 non-vie + 13 996 459 vie ; 23 152 033 auparavant) ;
    LLOYD 2019, capitaux propres avant résultat 63 173 519 (CP1 à CP5) et résultat technique 6 850 166 ; LLOYD 2022,
    capitaux propres avant résultat 73 880 132. Les anciennes valeurs restent dans l'historique des révisions.
- **Pagination** : la liste filtrée d'une société est paginée (30 dépôts par page) ; toutes les pages sont lues lors du
  balayage mensuel (10 pages au plus), et pas seulement la première comme avant le 09/12/2026.
- **Rapports annuels ≠ états financiers** : la rubrique « Rapports annuels » du CMF publie d'autres fichiers (rapport
  de gestion et comptes ; LLOYD 2023 : 1,4 Mo contre 0,4 Mo pour les états financiers). Les deux sont conservés,
  dans deux onglets distincts de la veille.
- **Mise à jour** : la page d'accueil de la liste est lue chaque jour (nouveaux dépôts) ; la liste filtrée de chaque
  assureur le 1er du mois. Un document déjà lu n'est relu que si le lecteur a changé de version.

## S19 bis — CGA : rapport annuel, effectifs des intermédiaires et des experts ✅ (vérifié le 21/12/2026)

- **Liste nominative** : le CGA n'en publie pas pour les courtiers. Sa rubrique « Structure du secteur »
  (https://www.cga.gov.tn/index.php?id=39&L=0) ne donne que les sociétés d'assurance ; la page « Experts en
  assurance et commissaires d'avaries » (`id=151`) renvoie aux registres de la FTUSA
  (https://www.ftusanet.org/liste-des-experts/), tenus selon les articles 47 et 79 du code des assurances.
  Ces registres ne sont pas repris : seuls les effectifs publiés par le CGA le sont.
- **Document** : rapport annuel du CGA (mêmes fichiers que S19, texte intégral déjà archivé par
  `rapports_texte`, aucune requête supplémentaire), deux endroits :
  - chapitre « Structure du marché », par exemple rapport 2024, page 25 du PDF : « un réseau dense
    d'intermédiaires en assurance (1338 en 2024), opérant pour la quasi-totalité en agents mandataires des
    compagnies (1163), et ce à côté de 66 bureaux de courtage ainsi que 109 producteurs d'assurance vie » puis
    « Près de 1163 experts et 100 commissaires d'avaries » ;
  - annexe « Distribution géographique des intermédiaires » (2008 à 2021) : « AGENTS D'ASSURANCE : 1099 »,
    « COURTIERS EN ASSURANCE : 63 », « PRODUCTEURS D'ASSURANCE VIE : 108 » (rapport 2021, page 44).
- **Exercices lus** : 2008, 2012 à 2024 (2008 et 2012 : annexe seule, sans total ni experts ; 2020 : sans
  experts). 2006 : texte français et anglais mêlés par la mise en page en deux colonnes, non repris.
  2007, 2009 à 2011 : rapports non archivés. Ces exercices sont affichés « non disponibles ».
- **Contrôles** : chapitre et annexe doivent donner la même valeur ; le total doit égaler agents + courtiers +
  producteurs vie ; le nombre d'agents doit égaler le total du tableau par gouvernorat (S19) du même exercice
  (2022 : 1 100 ; 2023 : 1 121 ; 2024 : 1 163). Toute valeur en échec est écartée et le problème est publié.
  Au 21/12/2026, aucun écart.
- **Limite** : le CGA écrit « près de » devant le nombre d'experts ; en 2024, ce nombre (1 163) est identique
  à celui des agents, tel qu'imprimé.
- **Usage** : `data/public/agents.json` → `intermediaires`, page « Agents », section « Intermédiaires et experts »
  (effectifs, part des agents calculée, page du rapport pour chaque exercice).

## S19 — CGA : rapport annuel, distribution géographique des agents d'assurance ✅ (vérifié le 07/12/2026)

- **Document** : rapport annuel du secteur des assurances, annexe « Distribution géographique des agents
  d'assurance » (agents généraux de chaque entreprise d'assurance, par gouvernorat). Liste des rapports :
  https://www.cga.gov.tn/index.php?id=96&L=0 (lue par la veille `cga_rapports`).
- **Hébergement** : PDF sur le site du CGA jusqu'au rapport 2022 ; à partir de 2023, le CGA publie un lien
  vers un fichier public Google Drive. Le collecteur (`cga_agents`) télécharge le fichier Drive par son lien
  de téléchargement et vérifie qu'il s'agit bien d'un PDF ; la source citée reste le lien publié par le CGA.
- **Rapports lus** :
  - 2024 : https://drive.google.com/file/d/1p9lNuly9JRxA9sxxRVWWKWTK29LcbLMY/view, page 40 du PDF,
    **1 163 agents** (Tunis 331, Sfax 140, Sousse 107 ; STAR 172, GAT 131, COMAR 127) ;
  - 2023 : https://drive.google.com/file/d/1jcF5JJ219VNz1iGbqfjBIgx2VP6-CY9S/view, page 42 du PDF,
    **1 121 agents** (lu le 09/12/2026 ; « ASSURANCES BIAT » y est imprimé en deux blocs, réunis par le lecteur :
    sans cette ligne, les contrôles signalaient 16 agents manquants et le tableau était en quarantaine) ;
  - 2022 : https://www.cga.gov.tn/fileadmin/contenus/pdf/RAP_CGA_FR_ANG_2022.pdf, page 42, **1 100 agents** ;
  - 2021 (essai de lecture, non publié) : page 44, 1 099 agents, total annoncé dans l'intitulé identique.
- **Lecture** : le tableau est imprimé en paysage sur une page en portrait (caractères tournés, noms des
  gouvernorats en miroir). Il est lu caractère par caractère avec leurs positions (pdfplumber). Variantes
  d'écriture du CGA rattachées au référentiel : « B.AROUS », « MEDNINE », « KEBELLI », « SELIANA ».
- **Contrôles** (tout écart → tableau entier en quarantaine, alerte) : chaque ligne égale son total, chaque
  gouvernorat la ligne TOTAL, le sous-total « Grand Tunis » ses 4 gouvernorats, le total général le nombre annoncé.
- **Sociétés** : rattachées au référentiel par leur nom et les anciennes dénominations documentées
  (AMI → BNA Assurances, El Amana Takaful → Al Baraka). Une société non reconnue est publiée sous son nom
  imprimé et signalée, jamais devinée.
- **Mise à jour** : chaque jour, si la veille a trouvé un rapport plus récent que le dernier lu, il est
  téléchargé et lu ; sinon, un exercice manquant entre deux exercices lus (le rapport 2023 n'avait pas été lu,
  corrigé le 09/12/2026), sauf s'il a déjà été mis en quarantaine. Un rapport par passage. Export :
  `data/public/agents.json` (le plus récent à la racine, chaque exercice dans `exercices`), page « Agents » avec un
  choix de l'exercice. Rapport 2025 : pas encore publié par le CGA au 09/12/2026 (page `id=96` vérifiée) ; il sera
  lu le jour où il apparaît dans la liste.
- **Fond de carte** : geoBoundaries, TUN ADM1, version simplifiée (OpenStreetMap, Wambacher ; licence
  **ODbL 1.0**), 24 gouvernorats avec codes ISO 3166-2:TN :
  https://github.com/wmgeolab/geoBoundaries/tree/main/releaseData/gbOpen/TUN/ADM1 . Fichier et métadonnées
  conservés dans `data/geo/` ; `oat carte` produit `web/lib/tunisia-map.json`. Attribution affichée sur la page.

## S20 — CGA : cadre législatif et réglementaire ✅ (vérifié le 07/12/2026)

- Pages de rubrique `https://www.cga.gov.tn/index.php?id=N&L=0` (français) et `&L=1` (arabe), contenu dans
  `#content-left-column` / `#content-left-column-ar` :
  `28` code des assurances, `29` textes d'application, `30` circulaires, `31` mutuelles, `32` fiscalité,
  `33` textes relatifs au CGA (règlements, décisions, avenants), `222` lutte contre le blanchiment (LBA/FT),
  `234` accès à l'information, `273` et `274` déontologie des intermédiaires.
- Documents : PDF sous `fileadmin/contenus/pdf/` et fichiers publics Google Drive (téléchargés par le lien
  `drive.usercontent.google.com/download?id=…&export=download&confirm=t`, autorisé).
- Lecture : texte extrait du PDF (français et arabe), découpé en titres, articles et alinéas. Un PDF scanné, à la
  police mal encodée (lettres arabes permutées, par exemple « عمى » pour « على ») ou aux années illisibles
  (chiffres inversés) n'est **pas** repris : il est listé avec son lien et la raison.
- Les PDF bruts ne sont pas stockés (≈ 90 Mo) : URL, empreinte SHA-256 et date de collecte suffisent à retrouver
  la source ; le texte extrait est conservé compressé dans `reg_textes`.

### Textes relus sur l'image du PDF (26 et 27/12/2026)

Certains PDF affichent un texte juste mais en contiennent un autre, ou sont des documents numérisés que l'OCR lit mal.
Exemple : la **circulaire n° 1/2017** (tarif de la responsabilité civile automobile) affiche 94, 110, 140 DT… alors que le
texte caché du fichier français donne 49, 111, 191 : le site a publié ces chiffres faux jusqu'au 26/12/2026.

- Les passages ou les textes entiers relus sont notés dans `data/reference/relectures.json` (motif, date, empreinte du
  fichier) et `data/reference/textes_relus/`. `oat/relectures.py` ne les applique qu'au fichier relu (même SHA-256), et
  seulement si chaque passage erroné est trouvé une seule fois ; sinon rien n'est changé et l'écart est signalé.
- La page du texte annonce la relecture et sa date.
- Note commune n° 5/2026 : les annexes (listes de codes douaniers, pages 6 à 41) ne sont pas reprises ; le texte le dit.
- **Écart entre les deux versions de la circulaire n° 1/2017**, laissé tel quel : au-delà de 3,5 tonnes, transport pour des
  tiers, la version arabe signée prévoit 4 DT par quintal (قنطار) de charge utile, la version française 4 DT par tonne ;
  pour l'usage agricole, l'arabe compte le poids total et le français la charge utile.

### Textes modifiés ou abrogés depuis la copie publiée (27/12/2026)

- La FTUSA et le CGA gardent en ligne la version d'origine de textes modifiés depuis. Les changements signalés par le code
  des assurances du CGA sont relevés dans `data/reference/textes_modifies.json` (11 textes). La page du texte les liste et
  mène au passage à jour ; la liste des textes porte « Modifié depuis » ou « Abrogé ».
- **Limite** : un changement que le code du CGA ne signale pas n'est pas annoncé.
- Décret n° 2016-1140 : le jour diffère entre les versions française (26 août) et arabe (25 août) du code ; il n'est pas
  donné.

### Une page par texte, adresses conservées (27/12/2026)

- Un même texte rangé sous deux références, ou un même fichier donné par deux liens, n'a plus qu'une page. L'ancienne
  adresse renvoie à la nouvelle (`anciennes_adresses` dans `data/public/reglementation.json`).

### Comparaison de versions d'un texte (22/12/2026)

- Page `/reglementation/comparer/`. Aucune nouvelle collecte : elle compare des copies déjà lues.
  - Code des assurances, arabe et français : copies de la FTUSA (dernier texte intégré : 2005) et du CGA (2018 en arabe,
    2019 en français), 222 articles.
  - Décret n° 92-2259, arabe : version de 1992 et version de 2009.
- Fichiers `web/public/textes/comparaisons/*.json`, produits par `oat.versions_textes` à l'export. Ponctuation, espaces
  et mise en page sont ignorés.
- **Prudence** : une différence peut venir d'une loi ou d'une faute de copie. « Écarts d'écriture » : une lettre ou un
  accord. « Au-delà de l'ancienne copie » : le numéro suit le dernier article de l'ancienne copie, on ne sait pas si
  l'article a été ajouté ou s'il manquait. « Sans verdict » : numéro illisible dans une des copies.
- Le texte modificatif n'est affiché que si la version récente le nomme.
- Correction associée : trois textes étaient confondus avec un autre parce qu'ils citent la même loi. Ils sont
  maintenant listés à part (`…-texte2`).

### Code des assurances : l'essentiel (22/12/2026)

- Page `/reglementation/code-essentiel/`, rédigée à la main à partir des deux versions du code publiées par le CGA
  (version française 2019, version arabe 2018). Aucune nouvelle collecte.
- Chaque explication est écrite d'après l'article, dans chaque langue ; un extrait exact l'accompagne. Le test
  `web/tests/unit/code-provisions.test.ts` échoue si un extrait n'est plus dans l'article cité.
- **Limite** : ces versions ne contiennent pas les changements postérieurs. Celui relevé dans les textes déjà collectés :
  loi de finances 2025 (loi n° 2024-48), article 18, qui remplace le Fonds de garantie des victimes des accidents de la
  circulation par un compte du Trésor, abroge les articles 172 et 174 à 176 au 1er janvier 2025 et maintient l'article 173
  jusqu'au décret prévu. La page le signale. La page renvoie au tableau des changements apportés par les lois de
  finances 2020 à 2027 (section suivante) et avertit qu'un texte plus récent a pu modifier un article.

### Lois de finances 2020 à 2024 et code des assurances (22/12/2026)

- Source `jibaya_codes` : cinq PDF de l'édition française du JORT, documents fixes, base
  `https://jibaya.tn/wp-content/uploads/2024/`. Aucune version arabe de ces lois n'a été trouvée sur jibaya.tn.
  - 2020 : loi n° 2019-78 du 23/12/2019, `01/Loi-de-Finances-2020-FR.pdf`, 58 articles ;
  - 2021 : loi n° 2020-46 du 23/12/2020, `01/Loi2020_46.pdf`, 42 articles ;
  - 2022 : décret-loi n° 2021-21 du 28/12/2021, `01/Loi-de-Finances-2022.pdf`, 74 articles ;
  - 2023 : décret-loi n° 2022-79 du 22/12/2022, `02/Decret-loi2022_79_compressed.pdf`, 77 articles ;
  - 2024 : loi n° 2023-13 du 11/12/2023, `02/Loi2023_13.pdf`, 70 articles.
- Découpage en français : « Art. N - » en début de ligne, numéros qui se suivent, fin à « Tunis, le … ». « Article N : »
  en toutes lettres est un texte cité, sauf quand la loi n'a pas d'« Art. N » (article 40 de la loi 2021).
- Résultat : **2020, article 21** modifie l'article 176 du code (takaful) ; **2025, article 18** abroge les articles 172
  et 174 à 176. Les lois 2021 à 2024, 2026 et 2027 ne modifient pas le code (certaines le citent). Autres mesures sur
  l'assurance : 2020, articles 11 à 20 et 22 ; 2021, article 16 ; 2024, articles 15 et 64 ; rien en 2022 ni en 2023.
- Pour 2025 et 2026, jibaya.tn publie aussi une édition française : le texte arabe reste prioritaire, et la comparaison
  n'est faite qu'entre deux lois lues dans la même langue. Une loi hors comparaison n'exporte que ses articles sur
  l'assurance (`complet: false`).
- Tableau rédigé à la main dans `web/lib/code-changes.ts` ; chaque passage cité est contrôlé par
  `web/tests/unit/code-changes.test.ts`.
- **Limites** : lois de finances initiales seulement (ni complémentaires ou rectificatives, ni autres lois). Les pages
  sans texte des PDF 2021 à 2024 viennent après la signature (tableaux annexés) et ne sont pas lues.

## S21 — FTUSA : cadre institutionnel ✅ (vérifié le 07/12/2026)

- Pages WordPress, contenu dans `section.interne div.content` :
  `cadre-institutionnel/code-des-assurances/` (texte intégral en ligne), `…/les-decrets/`, `…/les-arretes/`,
  `…/les-textes-legislatifs-et-reglementaires/` (un texte par titre de section), `notes-communes/`,
  `conventions-et-accords/`, `tarifs/`, `bonus-malus/` (documents liés).
- Pages arabes : `/ar/الإطار-التشريعي/{code-des-assurances,les-decrets,les-arretes,les-textes-legislatifs-et-reglementaires}/`,
  `/ar/notes-communes/`, `/ar/الإتفاقيات/`, `/ar/تعريفات-التأمين/`, `/ar/نظام-المكافاة/`.

- Document à adresse fixe (vérifié le 21/12/2026) : `wp-content/uploads/2016/02/ATTESTATION-DASSURANCE.pdf`, 2 pages en
  arabe, extrait du JORT n° 3 du 08/01/2016 (pages 63-64) : arrêté du ministre des Finances du 31/12/2015 modifiant
  l'arrêté du 12/04/2006 sur la forme et le contenu de l'attestation d'assurance. Texte numérisé, lu par OCR
  (Tesseract, arabe). Son article 4 (مكرر, « 4 bis »), en page 64, fixe les pièces à fournir pour souscrire ou
  renouveler une assurance automobile (certificat de visite technique, carte d'identité ou registre du commerce,
  carte grise) : il est signalé en tête du lecteur (« Disposition à retenir »), avec un lien vers l'article.

## S22 — Ministère des Finances (jibaya.tn) : codes fiscaux et notes communes ✅ (vérifié le 07/12/2026)

- API WordPress publique `https://jibaya.tn/wp-json/wp/v2/docs?search=…` (arabe : `/ar/wp-json/…`).
- Code de l'IRPP et de l'IS : seule l'édition la plus récente est retenue (2026 en français :
  `wp-content/uploads/2026/03/Code_IRPP_IS_2026_fr.pdf` ; arabe : `wp-content/uploads/2025/07/code-IS-et-IRPP-arabe-1.pdf`).
- Notes communes de la direction générale des impôts qui traitent de l'assurance.
- Document à adresse fixe (vérifié le 21/12/2026) : loi n° 2015-53 du 25/12/2015 portant loi de finances pour 2016
  (extrait du JORT n° 104 du 29/12/2015, 208 pages en français), `wp-content/uploads/2024/01/Loi-de-Finances-2016.pdf`,
  présenté sur la fiche `https://jibaya.tn/docs/loi-de-finances-2016/` (trouvée par l'API `wp-json/wp/v2/search`). Son
  article 56 (JORT p. 3154, « Amélioration du recouvrement des taxes de circulation ») subordonne la délivrance des
  attestations d'assurance des véhicules à la présentation de la quittance des taxes de circulation (ajout à l'article
  109 bis du code des droits et procédures fiscaux) et crée une amende de cinq fois les taxes non payées (article
  84 septies) : il est signalé en tête du lecteur. Les documents à adresse fixe de jibaya.tn et de la FTUSA
  s'ajoutent aux textes trouvés par la recherche et les rubriques (`DOCUMENTS_FIXES`, `DISPOSITIONS` dans
  `collector/oat/sources/reglementation.py`).

## S23 — Ministère du Transport (transport.tn) : code de commerce maritime ✅ (vérifié le 08/12/2026)

- Page « Réglementation » du transport maritime : `https://www.transport.tn/fr/maritime/reglement` (arabe :
  `/ar/maritime/reglement`), un tableau « objet, thème, télécharger ». Seuls les codes suivis par l'observatoire
  sont retenus ; les autres textes (ports, travail maritime, police administrative) ne concernent pas l'assurance.
- Code de commerce maritime (loi n° 62-13 du 24 avril 1962), édition de l'Imprimerie officielle revue et corrigée
  le 19 février 2016 : `uploads/Loi/commaritime.pdf` (français, 145 pages, texte extrait) et
  `uploads/Loi/commaritime_ar.pdf` (arabe : police à encodage non standard, texte non extractible, listé avec son
  lien). Le code régit notamment les assurances maritimes. Source signalée par l'auteur du projet le 08/12/2026.

## S28 — Ministère des Finances (finances.gov.tn) : lois de finances ✅ (vérifié le 12/12/2026)

- Demande de l'auteur du projet (12/12/2026) : chercher chaque jour la loi de finances 2027 sur les sites officiels
  et l'ajouter aux documents de réglementation.
- Page « Loi de finances » du ministère : `https://www.finances.gov.tn/fr/loi_finance`, une fiche par document
  (intitulé, lien « Télécharger »). Au 12/12/2026 : « Loi des finances pour l'année 2026 (Ar) »
  (`sites/default/files/2026-01/115725.pdf`, 101 pages, loi n° 2025-17 du 12 décembre 2025) et « … 2025 (Ar) »
  (`2024-12/LF2025.pdf`, loi n° 2024-48) ; le reste de la page (rapports annexes, budget économique) n'est pas
  retenu. Textes en arabe, extraits sans OCR.
- Règle : seules les lois de finances des deux années les plus récentes publiées sont gardées. Celle de 2027
  entrera donc d'elle-même dans la liste dès sa mise en ligne, et la plus ancienne en sortira. Les lois de
  finances complémentaires ne sont pas retenues par cette règle.
- Fréquence : page lue chaque jour (les autres sources réglementaires restent hebdomadaires, le lundi), cinq
  téléchargements au plus par passage. Thème « Lois de finances ».
- Seconde source : jibaya.tn (S22), recherche « loi de finances » (fiches « Loi des Finances 2026 », « … 2025 »,
  même règle des deux années). La loi de finances 2027 n'y était pas encore le 12/12/2026.
- Non utilisables depuis l'environnement de vérification : arp.tn (projet de loi de finances, connexion
  refusée par le réseau) et iort.gov.tn (JORT, nom de domaine non résolu, voir S13).
- **Loi de finances 2027 (13/12/2026)** : signalée par l'auteur du projet via l'article de La Presse du
  12/12/2026 « Loi de finances 2027 : téléchargez le texte intégral »
  (`https://www.lapresse.tn/2026/12/12/loi-de-finances-2027-telechargez-le-texte-integral/`). Le 13/12/2026, ni
  le ministère des Finances (pages FR et AR « Loi de finances ») ni jibaya.tn ne la publiaient encore. Le PDF
  lié par l'article (`wp-content/uploads/2026/12/Journal-Arabe-1182026.pdf`, 2,4 Mo, 160 pages, SHA-256
  `df50f37f…f04080`) est l'édition arabe du JORT n° 118 du 11 décembre 2026 : « قانون عدد 22 لسنة 2026 مؤرخ في
  10 ديسمبر 2026 يتعلق بقانون المالية لسنة 2027 » (p. 2950), suivi de l'arrêté de la ministre des Finances
  répartissant les crédits (p. 3050). Source `jort_lapresse`, document fixe, thème « Lois de finances » ;
  copie non officielle, seul le JORT fait foi.
- Lecture : 100 articles (1 à 100, sans trou ; l'article 100 s'arrête à la formule de promulgation, avant
  l'arrêté), comme annoncé par l'article de presse. Assurance : 3 articles — 34 (ressources du fonds créé par
  l'article 36 de la loi n° 2000-98, cotisations des entreprises d'assurance et des assurés, renvoi à
  l'article 43 du code des assurances), 35 (délai de trois ans pour la demande d'indemnisation au compte de
  garantie des victimes des accidents de la circulation, loi n° 2024-48, art. 18), 45 (prise en charge par
  l'État de 50 % des primes d'assurance-crédit à l'exportation vers l'Afrique, art. 101 du code des assurances).
- Quand le ministère des Finances publiera la loi, sa version (source officielle, rang supérieur) remplacera
  d'elle-même cette copie dans la page « Lois de finances et assurance » si elle est au moins aussi complète.
- **Veille automatique (13/12/2026)** : la loi 2027 n'avait pas été trouvée seule, la collecte ne lisant que le
  ministère des Finances et jibaya.tn. Deux pistes vérifiées :
  - JORT : `iort.gov.tn` ne se résout pas, mais `www.iort.tn` répond depuis les serveurs de GitHub (essai
    ponctuel, workflow retiré ensuite). Sa page d'accueil affiche le dernier numéro (n° 118 du 11/12/2026), mais
    le site (WebDev) lie chaque session à une adresse IP et contrôle le navigateur : il protège sa navigation
    contre les outils automatiques. Il n'est donc pas lu.
  - La Presse : le plan des articles récents `https://www.lapresse.tn/news-sitemap.xml` (48 dernières heures,
    autorisé par robots.txt, qui interdit seulement la recherche `?s=`) est lu à chaque collecte (2 fois par
    jour). Un article dont le titre annonce une loi de finances (`lf_year`, lois complémentaires exclues) est
    ouvert (5 au plus), et les PDF qu'il met en ligne (`wp-content/uploads`) sont téléchargés. Un PDF n'est gardé
    que s'il s'agit d'un numéro du JORT (en-tête « السنة … عدد … » ou cachet de dépôt légal de la dernière page,
    le titre de la première page étant une image) contenant « قانون عدد … مؤرخ في … يتعلق بقانون المالية لسنة
    AAAA » de l'année annoncée (`jort_lf_year`). Une alerte d'information signale la loi trouvée. Vérifié sur le
    vrai site avec une base vide : les articles du 11/12 et du 12/12/2026 sont lus, le JORT n° 118 est reconnu,
    téléchargé et découpé. La loi 2027 aurait donc été trouvée seule dès le 12/12 au matin.

### Découpage en articles, assurance et comparaison (12/12/2026)

- Module `oat/lois_finances.py`, export `data/public/lois_finances.json`, page « Lois de finances et assurance »
  (`/reglementation/lois-de-finances/`).
- Découpage : un article commence par « الفصل N » (ou « الفصل الأول ») en début de ligne, le trait
  d'allongement éventuel retiré (« الفصـل 48 ») ; les numéros doivent se suivre, ce qui écarte les renvois
  « الفصل N من … » tombés en début de ligne. La loi s'arrête à la formule de signature « تونس في … ». Les
  lignes sans ponctuation finale juste avant un article forment son intitulé (et l'axe ou le titre qui commence).
  Vérifié sur les PDF officiels : loi de finances 2026, 110 articles (1 à 110, sans trou) ; 2025, 84 articles.
  L'extraction générique de la rubrique réglementation n'en trouvait que 58 chacune : elle reste utilisée pour
  le lecteur, le découpage dédié pour cette page. Les articles 90 à 109 de la loi 2026 portent leur intitulé sur
  la ligne du numéro : il reste dans le texte de l'article.
- Assurance : un article est retenu s'il contient une expression précise (« شركات التأمين », « مؤسسات
  التأمين », « عقود التأمين », « إعادة التأمين », « التأمين التكافلي », « التأمين على الحياة », « ضمان ضحايا
  حوادث المرور », « مجلة التأمين », « التأمين على المرض »…), voyelles brèves et chadda ignorées. Le mot
  « تأمين » seul ne suffit pas (« تأمين التزويد » : garantir l'approvisionnement). Résultat au 12/12/2026 :
  4 articles en 2026 (18, 20, 32, 94), 7 en 2025 (15, 17, 18, 37, 43, 44, 70).
- Dispositions visées : « الفصل N من مجلة … » (codes fiscaux, douanes, assurances…) ou « … من القانون /
  المرسوم عدد N لسنة A ».
- Comparaison des deux lois les plus récentes : pour chaque article, l'article de la loi précédente qui a le plus
  de mots en commun (chiffres neutralisés) ; « presque identique » à partir de 60 %, « voisin » à partir de 35 %,
  sinon « modifie la même disposition » s'ils visent le même article d'un même texte, sinon « sans équivalent ».
  « Chiffres différents » : les deux textes ne citent pas les mêmes nombres (montants, taux), une année étant
  comparée en absolu ou par rapport à l'année de sa loi. C'est un rapprochement automatique, présenté comme tel.
- Relecture : les lois de finances déjà enregistrées sont relues d'elles-mêmes quand la version du découpage
  (`LF_VERSION`) change.

### Frise des textes sur les graphiques du marché (12/12/2026)

- Aucune nouvelle source : les textes viennent de `reglementation.json` (CGA, FTUSA, jibaya, Ministère des Finances).
- Groupes : lois de finances (thème « lois de finances ») ; lois, décrets et arrêtés ; règlements, décisions, avis et
  circulaires ; lutte contre le blanchiment (thème LBA/FT, masqué par défaut). Codes consolidés, notes communes,
  normes, avenants, conventions et textes sans type reconnu ne sont pas placés ; le thème « accès à l'information »
  non plus.
- Année : celle de la date du texte, à défaut celle de sa référence ; une loi de finances est placée sur l'année
  qu'elle régit (« لسنة 2026 », votée en décembre 2025).
- Les repères ne s'affichent que sur les graphiques dont l'axe est une suite d'années. Ils situent les textes dans
  le temps ; ils ne disent pas qu'un texte a fait varier un chiffre.

### Doublons entre sources

Un même texte (même type, numéro et année, ou même code) publié par plusieurs sites n'est affiché qu'une fois.
Par langue, on garde la version la plus à jour (dernier texte modificatif cité, ou mise à jour annoncée par la
source), puis la version lisible, puis, à égalité, le CGA avant jibaya.tn et la FTUSA. Les autres versions sont
listées sous « Doublons écartés », avec leur lien et la raison.

### Codes non disponibles

- Aucun code suivi ne manque depuis le 10/12/2026 (voir S26 pour le code des obligations et des contrats).
- Le JORT reste la seule référence qui fait foi : les versions consolidées des sites sont présentées comme
  telles, avec la date de mise à jour déduite des textes modificatifs cités.

## S24 — INS : population par gouvernorat (RGPH 2024) ✅ (vérifié le 09/12/2026)

- **Document** : INS, « Flash démographie », recensement général de la population et de l'habitat 2024,
  tableau 1 (population au 6 novembre 2024 par gouvernorat), publié en septembre 2025 :
  https://www.ins.tn/sites/default/files-ftp3/files/publication/pdf/DEMOGRAPHIE-FR.pdf (page 2).
- **Usage** : dénominateur de la densité d'agents d'assurance (agents pour 100 000 habitants, page « Agents »).
  Valeurs recopiées une fois dans `data/reference/population_2024.json` (24 codes ISO 3166-2:TN) ; le collecteur
  vérifie à chaque export qu'il y a 24 gouvernorats et que la somme égale le total national publié
  (**11 972 169** habitants), sinon la densité n'est pas publiée.
- **Limite** : la même population (2024) sert pour tous les exercices des agents (2022 à 2024) ; l'écart est
  mentionné sur la page.

## S26 — BNA : code des obligations et des contrats ✅ (vérifié le 10/12/2026)

- **Document** : http://www.bna.tn/documents/Code_des_obligations_et_des_contrats.pdf (signalé par l'utilisateur).
  Il s'agit de l'édition du ministère de la Justice et des Droits de l'Homme : réorganisation des dispositions du
  code, approuvée par la loi n° 2005-87 du 15 août 2005, sans modification de fond. Le PDF date de décembre 2009.
- **Statut** : copie non officielle, publiée par une banque. Le site l'affiche comme telle (« BNA, copie non
  officielle ») ; seul le JORT fait foi. Le dernier texte modificatif cité est la loi n° 2005-80 du 9 août 2005 :
  les modifications plus récentes du code n'y figurent pas.
- **Lecture** : 204 pages, couche texte lisible, 1 405 articles reconnus. Les numéros absents (110 à 113, 405,
  684 à 699, 888 à 953…) sont des articles abrogés : leur mention d'abrogation figure dans le texte.
- **Accès** : le serveur de la BNA coupe les connexions HTTPS ; le document est lu en HTTP, et son empreinte
  SHA-256 est enregistrée pour repérer tout changement. Revérifié avec les autres textes réglementaires (lundi).
- Français seulement : aucune version arabe n'est publiée à cette adresse.

## S25 — FTUSA : séries longues du secteur (dérivé de S10) ✅ (vérifié le 10/12/2026)

- **Documents** : les rapports annuels de la FTUSA « L'assurance tunisienne en AAAA » déjà suivis par la veille
  (S10), de 2005 à 2025. Lecture : `pdftotext -layout`, puis normalisation NFC des accents (`oat/secteur.py`, version 1).
- **Séries tirées du texte** :
  - primes totales du secteur : phrase « chiffre d'affaires global … s'élève à X MD », de 2003 à 2025 ;
  - taux de pénétration (primes / PIB, en %) ;
  - primes par habitant : tableau « Primes par habitant (en DT) » et phrases des rapports récents.
  Une valeur hors de la plage plausible est écartée : le « 240 % » imprimé dans le rapport 2024 n'est pas repris.
  Quand la FTUSA révise un chiffre, le rapport le plus récent l'emporte (exemple : la pénétration 2023 est de 2,45 %
  dans le rapport 2024 et de 2,40 % dans le rapport 2025).
- **Primes par société** : tableau du chiffre d'affaires global par société (rang, nom, deux exercices).
  - Une année n'est publiée que si les rangs se suivent (1 à n) et si la somme des sociétés égale le total imprimé,
    à 1 DT près par ligne. Sinon l'année est listée « non contrôlée » et n'est pas affichée.
  - Une année vient entièrement d'un seul rapport, le plus récent qui la contient.
- **OCR** : certains noms de sociétés sont dessinés en image (par exemple STAR au rang 1). Ils sont lus par
  Tesseract (fra, psm 6) sur la page rendue. Un nom lu ainsi n'est accepté que s'il correspond à une société connue
  du référentiel. Il est marqué `nom_lu_par_ocr` dans `market.json`.
- **Calculs de l'observatoire** : parts de marché, HHI (somme des carrés des parts en %) et CR3 (part des
  3 premiers). Le HHI FTUSA porte sur le chiffre d'affaires global ; il diffère donc légèrement du HHI CGA (primes
  nettes 2024–2025) de la carte du marché.
- **Estimations** (page « Marché ») : lissage exponentiel de Holt (tendance linéaire, en logarithme pour les
  montants), paramètres choisis par moindres carrés et intervalle à 80 %, sur 3 ans au plus. Elles sont toujours
  affichées comme « estimation, pas un chiffre publié ». Une croissance annuelle est signalée inhabituelle si son
  score z dépasse 2.
- **Mise à jour** : chaque jour, au plus 2 rapports non encore lus ; reprise : `oat secteur --max 0`.

## S25 bis — FTUSA : branche automobile depuis 2003 (dérivé de S10) ✅ (vérifié le 21/12/2026)

- **Documents** : chapitre « Analyse par branche, I. L'assurance automobile » de tous les rapports annuels archivés de
  la FTUSA (`web/public/rapports/ftusa-*.json` : 2005 à 2010, 2012 à 2016, 2018 à 2025). Aucune nouvelle requête réseau.
- **Lecture** (`collector/oat/auto_ftusa.py`) : accidents, tués et blessés (source ONSR citée par la FTUSA), parc de
  véhicules, primes émises, primes acquises, sinistres payés, variation de provision, charges de sinistres, frais de
  gestion, résultat technique. Chaque édition donne trois exercices, ce qui comble 2011 et 2017.
- **Règle** : la valeur de l'édition la plus récente est retenue, avec l'édition et la page du PDF. Une révision de plus
  de 0,5 % par rapport à la première édition est publiée (2005, 2006, 2015, 2016 et parc 2018).
- **Contrôles** : évolutions imprimées recalculées ; charges = payés + variation de provision (à 0,05 MDT près) ; S/P
  imprimé = charges / primes acquises. Anomalies trouvées dans les rapports : charges 2018 (805,560 au lieu de 808,102)
  et 2022 (961,884 au lieu de 964,713) imprimées dans certaines éditions, écartées car la somme n'est pas juste ;
  quelques évolutions imprimées fausses (primes 2020, parc 2024). La liste est dans `market.json` → `auto.problemes`.
- **Calculs de l'observatoire** : S/P, S/P après frais, prime moyenne (primes / parc), part dans les affaires directes,
  accidents et tués pour 10 000 véhicules. Pour 2023 à 2025, prime moyenne, S/P et S/P après frais retrouvent les
  valeurs imprimées dans le rapport 2025 (test `web/tests/unit/auto-branch.test.ts`).

## S25 ter — FTUSA : assurance vie depuis 2003 (dérivé de S10) ✅ (vérifié le 21/12/2026)

- **Documents** : chapitre « L'assurance vie » de tous les rapports annuels archivés de la FTUSA. Aucune requête réseau.
- **Lecture** (`collector/oat/vie_ftusa.py`) : primes émises, prestations payées (sinistres et capitaux échus), variation
  de provision, provision mathématique, frais de gestion, solde financier, résultat technique, de 2003 à 2025.
- **Règle** : comme S25 bis, l'édition la plus récente l'emporte ; révisions publiées pour 2015 et 2016.
- **Contrôles** : évolutions imprimées recalculées ; compte d'exploitation de chaque édition (souscription − frais + solde
  financier + réassurance = résultat). Anomalies trouvées : frais 2018 imprimés 94,149 au compte et 95,149 dans le texte
  (95,149 retenu : c'est la valeur qui fait tomber le compte juste) ; années mal imprimées dans une phrase du rapport 2012 ;
  évolution des prestations 2009 fausse. Liste dans `market.json` → `vie.problemes`.
- **Calculs de l'observatoire** : part, évolutions, frais et résultat en % des primes (ils retrouvent les pourcentages
  imprimés par la FTUSA, test `web/tests/unit/life-branch.test.ts`).
- **Limite** : par société, le rapport (prestations + variation des provisions) / primes comprend l'épargne des assurés ; il
  ne se lit pas comme un S/P dommages, la page le dit.

## S27 — FTUSA : chiffre d'affaires par branche et par société (dérivé de S10) ✅ (vérifié le 11/12/2026)

- **Document** : annexe « Chiffres d'affaires (ou primes émises) par branche et par entreprise » du rapport annuel
  de la FTUSA, affaires directes et acceptations, en dinars, un exercice par rapport. Page repérée par son titre
  (pas l'annexe des sinistres). Le rapport 2018 ne contient pas cette annexe (seulement un résumé en anglais) ; il
  n'y a pas de rapport 2011 ni 2017.
- **Lecture** (`oat/secteur_branches.py`) : couche texte `pdftotext -layout`. Les colonnes (automobile, groupe
  maladie, risques divers, incendie, transport, crédit, grêle et mortalité du bétail, accidents du travail, vie,
  total des affaires directes, acceptations, total) sont repérées par leur titre ; chaque montant est rangé dans sa
  colonne d'après la position de son dernier chiffre. Des montants collés (« 221 060 965 136 846 427 ») sont
  découpés de la seule façon qui respecte les positions et la somme de la ligne. « 0.000 » vaut zéro.
- **Contrôles** (un exercice n'est publié que s'ils passent tous) :
  - pour chaque société, somme des branches = total des affaires directes imprimé (arrondi de 5 DT admis) ;
  - pour chaque branche et pour le total des affaires directes, somme des sociétés = ligne TOTAL ;
  - une valeur qui contredit sa ligne et sa colonne du même montant est écartée et signalée (exemple : « 4 065 »
    en accidents du travail pour LLOYD VIE dans les rapports 2022 et 2024, absent des totaux) ;
  - une seule ligne mal imprimée peut être reconstituée par différence avec la ligne TOTAL, si le total de la
    société imprimé le confirme ; elle est marquée « déduite » (STAR 2024, chiffre parasite devant l'automobile ;
    MAGHREBIA 2010, ligne décalée). Les montants ainsi trouvés sont identiques aux chiffres lisibles de la ligne.
  - Les acceptations et le total « affaires directes + acceptations » ne sont pas contrôlés ligne à ligne : le
    rapport 2021 décale d'une ligne la colonne des acceptations, et le rapport 2024 imprime 3 819 632 434 au lieu de
    3 819 632 343. Les acceptations ne sont pas ventilées par branche : elles ne sont pas publiées ici.
- **Contrôle croisé** : total des affaires directes + acceptations = somme des primes par société de S25, pour
  chaque exercice où les deux existent (exemple 2025 : 4 223 766 653 + 18 830 961 = 4 242 597 614 DT).
- **Lecture par position des caractères (version 2, 11/12/2026)** : quand la couche texte ne suffit pas, la page
  est relue caractère par caractère avec `pdfplumber`, chaque caractère avec sa position exacte. Un écart de plus
  de 1,2 point entre deux caractères sépare deux montants ; chaque montant est rangé sous la colonne dont le bord
  droit est le plus proche (bords pris sur les lignes complètes).
  - **2006 et 2007** : tableau transposé (sociétés en colonnes, branches en lignes, page tournée). Contrôles : pour
    chaque branche, somme des 17 sociétés = colonne TOTAL ; pour chaque société, somme des branches = ligne
    « TOTAL (Affaires Directes) » et somme des branches non-vie = ligne « TOTAL (NON VIE) ».
    Exemple 2006 : STAR, automobile 90 590 021 DT, total des affaires directes 208 296 170 DT ; secteur
    795 764 632 DT.
  - **2009** : page tournée, sociétés en lignes ; la couche texte collait les noms et les montants. Exemple : STAR,
    automobile 102 175 718 DT ; secteur 1 016 504 451 DT.
  - **2014** : deux lignes aux espaces mal placés (ZITOUNA TAKAFUL « 1661 322 » et « 97 1347 », EL AMANA TAKAFUL
    « 21 6227 »). Les chiffres sont justes : un bloc séparé des autres par deux espaces ou plus est lu comme un
    montant, et seulement si la somme de la ligne retombe sur le total imprimé (19 304 035 DT et 5 290 800 DT).
    Ces lignes portent la mention « espaces mal placés ».
- **Exercices publiés** : 2006 à 2010, 2012 à 2016, 2019 à 2025. **Non publiés** : 2005 (annexe non repérée),
  2011 et 2017 (pas de rapport), 2018 (annexe absente : seulement un résumé en anglais).
- **Calculs de l'observatoire** (page « Marché » et fiche de chaque société) : part de chaque branche dans le
  total, évolution depuis l'exercice publié précédent, part de marché de la société dans chaque branche, croissance
  annuelle moyenne.
- **Export** : `market.json` → `secteur.branches` (exercices, montants par société et ligne TOTAL, remarques,
  exercices non lus avec leur motif). Table SQLite `secteur_branches`.

## Calcul : profils des compagnies (dérivé de S27) ✅ (11/12/2026)

- **Données** : parts de chaque branche dans le total des affaires directes de la société (S27), pour l'exercice
  choisi. Aucune donnée nouvelle.
- **Règles** (`web/lib/profiles.ts`), appliquées dans l'ordre, la première vérifiée l'emporte : 1. spécialiste vie
  (vie ≥ 80 %) ; 2. crédit et export (crédit ≥ 80 %) ; 3. à dominante vie (50 % ≤ vie < 80 %) ; 4. automobile
  dominante (auto ≥ 50 %) ; 5. santé forte (groupe maladie ≥ 30 %) ; 6. multibranche.
- Exemple 2025 : STAR (auto 46,0 %, santé 28,5 %, vie 13,7 %) → multibranche ; MAE (auto 83,0 %) → automobile
  dominante ; COTUNACE (crédit 100 %) → crédit et export.
- Les seuils sont des choix de l'observatoire, affichés sur la page ; ils ne viennent d'aucun texte officiel.
- **Colonne « Vie » des sociétés non vie (14/12/2026)** : question de l'auteur du projet sur GAT (1,3 % de vie en
  2025) et COMAR (3,2 %). La FTUSA imprime bien ces montants (rapport 2025, p. 82, colonne « ASS.VIE » : GAT
  3 797 616 DT, COMAR 8 911 710 DT, LLOYD 2 989 760 DT), chaque année depuis 2006. Le CGA classe GAT, COMAR,
  LLOYD TUNISIEN, CARTE et MAGHREBIA en spécialité « MULTI - BRANCHES » (rapports annuels 2016, 2020, 2023 et
  2024, annexe 1 « Structure du marché d'assurance & son activité », p. 39 en 2024), et GAT VIE, HAYETT, CARTE VIE
  en « VIE & CAPITALISATION » : ces sociétés peuvent donc vendre de la vie. Le rapport de la FTUSA ne dit pas à
  quels contrats ces primes correspondent. Une note sous le tableau l'explique (FR/AR).
- **Vue par groupe** (option du tableau, `profil-vue=groupe`) : compagnie et filiale vie additionnées branche par
  branche (`GROUPS`, `groupedYears` dans `web/lib/profiles.ts`), par identifiant de fiche : GAT + GAT VIE (le site
  gatvie.com.tn se présente comme « compagnie d'assurance vie de GAT Assurances »), COMAR + HAYETT (comar.tn place
  « HAYETT Assurances » dans le menu de son groupe), MAGHREBIA + MAGHREBIA VIE (site commun maghrebia.com.tn),
  LLOYD TUNISIEN + LLOYD VIE (site commun lloyd.com.tn), CARTE + CARTE VIE : le rapport annuel 2016 de Carte Vie
  déposé au CMF (`rapports-societes/rapport_annuel_carte_vie_2016.pdf`, p. 5, « Actionnariat ») donne CARTE pour
  1 283 150 actions sur 1 300 000 (98,7 %), et le rapport 2016 de CARTE (`rapport_annuel_assurance_carte_2016.pdf`)
  cite « CARTE Vie » parmi les onze filiales du groupe CARTE (ajouté le 14/12/2026, à la demande de l'auteur du
  projet). Regroupement de l'observatoire, signalé sur la page ; la vue par société reste celle de la FTUSA.

## Calcul : indice de santé du secteur (dérivé des ratios d'analyse)

Calcul de l'observatoire, **non officiel**, affiché dans Tableaux de bord › Santé du secteur.

- Composantes : ROE (cible > 9 %), ratio combiné (< 100 %), rendement des placements (> 5 %), taux de marge de solvabilité simplifié (> 100 %), taux de couverture des provisions techniques simplifié (> 100 %). Ce sont les ratios agrégés `marche[].secteur` d'`analyse.json` : somme des postes des sociétés d'assurance dont les états financiers CMF ont été lus, au moins trois sociétés par ratio.
- Note de chaque composante : plus haut = mieux, 100 × min(1 ; valeur ÷ cible) ; plus bas = mieux (ratio combiné), 100 × min(1 ; cible ÷ valeur).
- Indice = moyenne simple des notes disponibles, publié seulement si au moins 4 des 5 composantes existent ; sinon « non disponible ». 100 = toutes les cibles atteintes ; le dépassement n'est pas mesuré.
- Exercices calculés : 2009 et 2011 à 2025 (2002 à 2008 et 2010 : trop peu de sociétés lues).
- Code : `web/lib/health.ts`, tests `web/tests/unit/health.test.ts` (DEMO-TEST).

## Preuves : empreintes SHA-256 et archivage horodaté (Wayback Machine)

- **Empreintes** : à chaque exportation, `data/public/manifest.json` donne la taille et l'empreinte SHA-256 de chaque fichier publié (servis tels quels sous `/donnees/`). Page « Preuves et archives » : tableau des empreintes et commandes de vérification (`sha256sum`, `shasum -a 256`, `certutil`).
- **Archivage** : `oat archiver --max 12`, lancé à chaque collecte (deux fois par jour, GitHub Actions). Service : Wayback Machine d'Internet Archive, gratuit, sans compte ni clé. Pour chaque document source (PDF lus pour les chiffres d'abord : rapports FTUSA et CGA, états financiers, indicateurs CMF, textes réglementaires) : recherche d'une capture existante (`archive.org/wayback/available`), sinon demande de capture (`web.archive.org/save/`). 15 s au moins entre deux requêtes, 12 documents au plus par passage ; un échec est retenté après 7 jours (5 essais au plus). Table `archives` de la base, fichier public `preuves.json` (adresse, empreinte au moment de la collecte, lien et date de la capture, statut).
- Une capture « déjà présente » peut être antérieure à la lecture par l'observatoire : sa date est affichée telle quelle.
- Code : `collector/oat/preuves.py`, tests `collector/tests/unit/test_preuves.py` (réponses simulées, aucune requête réelle).

## Outils d'exploration : valeurs au format long, SQL, simulateur, rapport mensuel ✅ (11/12/2026)

- **`valeurs.json`** (dérivé, aucune source nouvelle) : chaque chiffre déjà publié par le site, une ligne par mesure × entité × exercice (`[mesure, entite, annee, valeur]`), avec le catalogue des mesures (famille, libellés FR/AR, unité, source). Familles : `ftusa.*` (rapport annuel FTUSA : primes, parts, pénétration, densité), `branche.*` (primes par branche, FTUSA), `ratio.*` (calculés à partir des états financiers CMF, marqués « calculé »), `poste.*` (postes des états financiers, MDT), `cga.*` (indicateurs du rapport CGA), `activite.*` (indicateurs trimestriels CMF, convertis de kDT en MDT). Aucune valeur n'est complétée : une mesure absente n'a pas de ligne. Code : `web/lib/long-data.ts`.
- **Constructeur de graphiques** : lit `valeurs.json` dans le navigateur ; 8 séries au plus.
- **SQL** : DuckDB-WASM 1.33.1-dev57.0 (licence MIT), copié de npm dans `public/duckdb/` à la construction (`scripts/copy-duckdb.mjs`) et servi par GitHub Pages : aucun CDN, aucun compte. Tables chargées depuis `valeurs.json` et `rates.json` (taux BCT). Export Parquet par `hyparquet-writer` (MIT, JavaScript), export CSV « ; ».
- **Simulateur** (calcul non officiel, à titre pédagogique) : base = dernier exercice où les postes PA (primes acquises), CS (charge de sinistres), FG (frais de gestion), RPLAC (revenus des placements) et le rendement des placements du secteur sont publiés (états financiers CMF, somme des sociétés). Placements implicites = RPLAC / rendement. Hypothèses : primes × (1 + croissance) ; sinistres × (1 + croissance) × (1 + inflation) × (1 + choc) ; frais × (1 + frais) ; rendement + TMM × répercussion ; produits des placements = placements × (1 + croissance) × nouveau rendement. Résultat estimé = PA − CS − FG + RPLAC. Valeurs par défaut : croissance moyenne des primes FTUSA sur 3 ans, glissement annuel de l'IPC (INS), TMM inchangé.
- **Rapport mensuel PDF** : flux `.github/workflows/rapport-mensuel.yml` (1er du mois, 07:41 UTC, ou lancement manuel) ; construit le site, imprime `/fr/rapport-mensuel/` et `/ar/rapport-mensuel/` en A4 avec Chromium (Playwright, gratuit) et publie `rapport-AAAA-MM-fr.pdf` / `-ar.pdf` sous `/rapports-mensuels/`. Contenu repris des données du site, sources citées sur la page.

## Lecture d'une photo, QR code et dossier de réunion ✅ (23/12/2026)

- Aucune source de données nouvelle : visite, seuils, cartes et dossiers reprennent les chiffres déjà publiés par le site.
- **Tesseract.js 7** (Apache 2.0) et modèles `fra`, `ara`, `eng` 4.0.0 « best_int » (Apache 2.0, distribués sur npm par `@tesseract.js-data`, MIT), copiés à la construction et servis par le site : aucun CDN, aucun compte. La photo reste sur l'appareil.
- **qrcode-generator 2** (MIT) : QR code calculé dans le navigateur.

## Traduction automatique FR ↔ AR des textes réglementaires ✅ (11/12/2026)

- **Modèles** : `Helsinki-NLP/opus-mt-fr-ar` et `Helsinki-NLP/opus-mt-ar-fr` (OPUS-MT, université d'Helsinki, licence Apache 2.0), poids officiels téléchargés sur huggingface.co puis convertis une fois pour CTranslate2 (MIT) en int8 ; gardés en cache par la CI, jamais versionnés. Gratuit, sans compte ni clé.
- **Quand** : à chaque collecte (`tools/traduction/traduire.py`, 20 min au plus par passage, reprise au passage suivant). Seuls les textes dont le site n'a le texte intégral que dans une langue sont traduits. Une traduction est refaite si l'empreinte SHA-256 du texte source change, et supprimée si le texte officiel devient disponible dans l'autre langue.
- **Nombres protégés** : le modèle déforme les chiffres (essai : « 1992 » rendu « ٢٩٩١ »). Chaque nombre est remplacé par un repère avant traduction puis remis tel quel ; si un repère manque ou si un chiffre apparaît, le passage est retraduit (6 hypothèses), puis coupé en morceaux ; en dernier recours il reste dans la langue d'origine, entre ⟦ ⟧ (environ 5 % des passages au premier essai sur 25 textes).
- **Affichage** : bouton de langue marqué d'une icône, encadré « traduction automatique » qui nomme le modèle et le nombre de passages non traduits, lien vers le texte officiel. Seul le texte officiel fait foi.
- Fichiers : `/traductions/<slug>.<source>-<cible>.json` (mêmes blocs que `/textes/`), index `/traductions/index.json`. Tests : `tools/traduction/test_traduire.py` (traducteur simulé).

## Recherche vocale et lecture audio ✅ (11/12/2026)

- Uniquement les API Web Speech du navigateur : aucune bibliothèque, aucun service payant, aucun compte.
- **Dictée** (`SpeechRecognition`, langue `fr-FR` ou `ar-TN`) : bouton micro dans l'assistant, la recherche (Ctrl K), la recherche dans les rapports et la recherche par le sens. Affiché seulement si le navigateur sait dicter (Chrome, Edge, Safari). Chrome et Edge transmettent le son à leur propre service de reconnaissance : c'est dit dans l'info-bulle du bouton. Rien n'est envoyé à l'observatoire.
- **Lecture à voix haute** (`speechSynthesis`, voix installées sur l'appareil, traitement local) : réponses de l'assistant et textes réglementaires (texte officiel ou traduction automatique), passage lu surligné. S'il n'y a pas de voix dans la langue du texte, un message le dit.
- Code : `web/components/speech.tsx`. Tests : API simulées dans le navigateur des tests (pas de micro).

## Résumés par le sens et tonalité des rapports (petits modèles libres) ✅ (11/12/2026)

- **Résumé par le sens** (rapports annuels CGA / FTUSA, textes réglementaires d'au moins 3 passages) : extractif, aucune phrase rédigée par une machine. Les vecteurs `multilingual-e5-small` (MIT) déjà calculés pour la recherche par le sens donnent le centre du document ; pour les rapports, ce centre est orienté vers l'activité du secteur (requête fixe publiée dans `tools/semantique/build-resumes.mjs` : primes, sinistres, résultat technique). Sélection MMR de 4 passages (pertinence et diversité à parts égales), puis la phrase la plus proche du centre dans chacun. Sont écartés : couverture et sommaire (4 premières pages des rapports), intitulés en capitales, lignes de tableaux, lettres espacées, passages anglais, références et citations de textes juridiques (annexes réglementaires des rapports).
- **Tonalité des rapports annuels** : `Xenova/distilbert-base-multilingual-cased-sentiments-student` (conversion ONNX de `lxyuan/distilbert-base-multilingual-cased-sentiments-student`, Apache 2.0, français et arabe), chaque phrase lisible classée positive / neutre / négative. Indice = moyenne de P(positive) − P(négative) × 100, de −100 à +100 ; publié seulement à partir de 50 phrases lisibles. Les 3 phrases les plus positives et les plus négatives sont affichées avec leur page. Estimation automatique et indicative, non officielle ; un texte factuel reste proche de 0.
- **« Ton des actualités »** : la veille ne recense que des publications officielles (titres de rapports, d'états financiers, d'indicateurs), sans articles de presse ; un titre n'a pas de tonalité. La tonalité est donc mesurée sur le texte intégral des rapports annuels.
- **Quand** : à chaque collecte, après l'index de recherche par le sens ; un document dont les passages n'ont pas changé est repris tel quel. Sortie : `/resumes/index.json`. Tests : `tools/semantique/test-resumes.mjs` (`node --test`, sans modèle).

## OCR des PDF scannés (Tesseract) ✅ (10/12/2026)

- Tesseract 5 (`fra`, `ara`) et `pdftoppm` à 300 dpi, logiciels libres installés par la CI (`apt`).
- **Textes réglementaires** : une page sans couche texte est lue par OCR. Le texte est publié avec le badge
  « lu par OCR » et la mention que des erreurs de lecture sont possibles. Le PDF officiel reste la référence.
  Au 10/12/2026, 54 textes ont été lus ainsi ; les autres scans sont relus le lundi, 10 au plus par source et par
  passage, pour tenir dans la durée de la collecte.
- **États financiers** : l'OCR n'est qu'un dernier recours, en mode strict (les totaux du bilan et du résultat
  doivent se recouper). Aucun état du CMF n'en a eu besoin : tous ont une couche texte.

## Recherche par le sens (modèle libre, dans le navigateur) ✅ (10/12/2026)

- Modèle : `Xenova/multilingual-e5-small`, quantifié q8, licence MIT, servi par huggingface.co. Il n'est
  téléchargé par le navigateur du visiteur que s'il clique sur « Activer ».
- Index : passages des rapports CGA / FTUSA et des textes réglementaires, vecteurs calculés par la collecte
  (`tools/semantique/build-index.mjs`). Ils sont publiés dans `web/public/semantique/` (`index.json`, `vectors.bin`).
  Le modèle (118 Mo) est mis en cache par la CI et n'est pas versionné.

## Compréhension avancée du copilote (modèle libre, dans le navigateur) ✅ (22/12/2026)

- Même modèle que la recherche par le sens (`Xenova/multilingual-e5-small`, MIT, servi par huggingface.co), téléchargé
  seulement après un clic. Il sert à reconnaître la question, jamais à produire un texte ou un chiffre.
- Exemples : 561 phrases écrites pour le projet en français, arabe, tunisien et anglais (`tools/semantique/copilote-exemples.json`),
  sans donnée de visiteurs. Classement : régression logistique, poids publiés dans `/semantique/copilote.json`.
- Petits modèles de langue essayés et écartés le 22/12/2026 : Qwen3.5-0.8B (5 à 6 bonnes questions sur 38), Qwen3-1.7B
  (essai interrompu, environ une sur deux, plus de 1 Go).

## Données ouvertes ✅ (10/12/2026)

- Les fichiers de `data/public/` sont servis tels quels sous `/donnees/<fichier>.json`. Ils sont décrits par
  `/donnees/openapi.json` (OpenAPI 3.1) et par la page « Données ouvertes ».
- Il n'y a ni clé ni compte. Chaque valeur garde sa source d'origine.

## Texte intégral et synthèse des rapports annuels CGA / FTUSA (dérivé de S10 et S15)

- **Documents** : les rapports annuels déjà suivis par la veille (S10 FTUSA, S15 CGA), 36 rapports 2006–2025.
- **Lecture** : `pdftotext` page par page (`oat/rapports_texte.py`, version 1) ; un rapport dont le texte n'est pas
  lisible (PDF image) est marqué « non lisible », jamais deviné. Texte publié dans `web/public/rapports/<slug>.json`
  (une entrée par page du PDF) et index dans `data/public/rapports.json`.
- **Synthèse automatique** : extractive, sans IA ni service payant : jusqu'à 8 phrases recopiées telles quelles du
  rapport, choisies par mots-clés pondérés (primes, sinistres, résultat technique, marché tunisien, montants en
  dinars) ; les phrases sur les marchés étrangers (USD, mondial…) sont écartées. Chaque phrase garde son numéro
  de page.
- **Mise à jour** : chaque jour, au plus 2 nouveaux rapports lus (les plus récents d'abord) ;
  reprise complète : `python -m oat.cli backfill textes-rapports`.

## Journal des nouveautés et chiffres corrigés (dérivé)

- `data/public/changes.json`, calculé à chaque export à partir des tables de la base : documents CMF (indicateurs,
  états financiers annuels et semestriels) et rapports de la veille, du plus récent au plus ancien (400 au plus) ;
  un élément sans date de publication n'y figure que s'il a été trouvé après la première collecte de sa source
  (sinon toute la reprise historique apparaîtrait comme « nouvelle »).
- Chiffres corrigés : valeur remplacée par un document plus récent de la même société (versionnement des
  observations : `est_courante`, `remplace_par`), avec l'ancienne et la nouvelle valeur et les deux documents.
- Flux Atom statiques générés à la construction du site : `/flux/fr.xml`, `/flux/ar.xml` et un flux par société
  (`/flux/fr-<id>.xml`) ; gratuits, sans compte ni envoi de courriel par le site.

## PIB nominal (INS, comptes de la Nation)

- **Source** : Institut National de la Statistique, « Les comptes de la Nation » (base 2015), tableau « Les emplois
  du PIB nominal (aux prix courants) », ligne « Produit Intérieur Brut (p.m) », en millions de dinars.
  Éditions lues : comptes nationaux 2015-2020, 2017-2021 (édition 2023), 2019-2023, 2020-2024 (édition 2025) et 2021-2025
  (édition 2026), sur www.ins.tn. Pour un exercice, l'édition la plus récente l'emporte ; le statut de l'INS est gardé (une étoile :
  semi-définitif, deux étoiles : provisoire). Les éditions en base 1997 ne sont pas mélangées à la base 2015.
- **Stockage** : fichier de référence vérifié `data/reference/pib_ins.json` (édition, adresse et page de chaque valeur),
  relu à chaque export et contrôlé (montant plausible, adresse officielle).
- **Mise à jour** : une édition par an ; `python -m oat.cli pib` (10 s entre deux téléchargements). Ajouter la
  nouvelle édition à `EDITIONS` dans `collector/oat/pib_ins.py`.
- **Usage** : `market.json` → `secteur.pib_ins` et `secteur.penetration_ins` (primes émises citées par la FTUSA / PIB de
  l'INS, calculé par l'observatoire). Le taux cité par la FTUSA reste affiché tel quel, à côté : les deux ne coïncident
  pas toujours (2,47 % des deux côtés en 2025 ; la FTUSA ne précise pas le PIB qu'elle utilise).

## Données telles que publiées à une date (dérivé)

- `data/public/millesimes.json`, calculé à chaque export à partir de la table `observations` (aucune nouvelle collecte) :
  pour les primes émises et cédées, sinistres réglés, charges de sinistres et produits des placements (indicateurs
  trimestriels du CMF, kTND) et pour le chiffre d'affaires, le résultat net, le résultat technique, les capitaux propres
  et le total de l'actif (états financiers du CMF, TND), toutes les versions successives de chaque valeur par société et
  période (cumuls exclus).
- Date d'une version : date officielle de publication du document ; à défaut, date de collecte. Deux versions
  consécutives identiques n'en font qu'une. Chaque version garde l'adresse du document et la page lue.

## Changements de nom et noms courts (rapprochement des sociétés)

Chaque rapprochement repose sur un document officiel ; il est appliqué partout (CMF, CGA, FTUSA, veille) par la
table `FORMER_NAMES` (`collector/oat/referentiel.py`) et journalisé dans `audit_log`.

| Nom rencontré | Société actuelle | Preuve |
|---|---|---|
| AMI Assurances | BNA Assurances | Rapport annuel 2024 de BNA Assurances (CMF) : « Comité Permanent d'Audit d'AMI Assurances » ; AMI absente des listes de la CGA et du CMF (APE, 18/11/2026). Rapports AMI 2013–2023, BNA 2024–2025. |
| Assurances SALIM | BH Assurance | bh-assurance.com, « À propos » : « Assurances SALIM devient BH Assurance ». |
| El Amana Takaful | Al Baraka Assurances | albaraka-assurances.com se présente comme « Assurances El Amana Takaful ». |
| LLOYD (filtre du CMF) | Lloyd Tunisien | Rapports rangés sous ce nom : Lloyd Tunisien 2014, 2016, 2018, 2023. |
| GROUPE GAT (CMF) | GAT | Rapport annuel consolidé 2015 du groupe GAT Assurances. |
| AMINA / Assurances AMINA (rapports FTUSA et CGA jusqu'en 2013) | GAT Vie | Rapport annuel 2014 de la CGA : « la société d'assurance « Amina » a changé son nom commercial pour devenir « GAT VIE » ». Contrôle : le rapport FTUSA 2013 donne à GAT VIE, pour 2011, les primes que le rapport 2012 attribue à AMINA (3 220 991 DT). Les exercices 2003–2010 et le chiffre d'affaires par branche 2006–2012 passent sous GAT Vie ; le nom imprimé (« AMINA ») reste dans le champ `libelle`. |

- La fusion AMI → BNA Assurances réunit les séries : quand les deux noms ont publié la même période (79 valeurs de
  2024, dont 15 révisées), la publication la plus récente reste la valeur courante, l'autre est gardée comme
  version remplacée.
- Documents mal classés par le CMF sous un nom d'assureur (sous « LLOYD » : rapports 2017 d'Attijari Bank et
  d'Unifactor) : écartés d'après le nom du fichier (banque, leasing, factoring, SICAV).
- Écartés car ce sont des banques : « AL BARAKA » (Al Baraka Bank), « GROUPE UIB ».
- Absorptions, gardées comme sociétés distinctes (elles ont cessé d'exister, aucune série n'est prolongée) :
  Assurcrédit absorbée par Cotunace fin 2012 (rapport CGA 2013), MGA absorbée par la CTAMA (rapport CGA 2014).
- Le secteur compte **24 sociétés** : 21 sociétés anonymes d'assurance directe, 2 mutuelles (MAE, CTAMA) et
  1 réassureur (Tunis Re).

## S10 — FTUSA : rapport annuel du marché ✅

- **Rapport 2025** : https://www.ftusanet.org/wp-content/uploads/2026/12/Rapport-FTUSA-2025.pdf (12,2 Mo, créé le 01/12/2026, texte extractible).
- On y trouve : chiffre d'affaires, sinistres réglés, provisions techniques (9 757,283 MD en 2025 contre 8 860,244 MD en 2024, +10,12 %), cadre réglementaire.
- Pages `indicateurs-du-marche/` et `indicateurs-du-marche-2/` : pas de données en HTML (contenu sous forme d'images ou vide). On ne les exploite pas.
- Autres rubriques : `rapports-annuels/`, `rapports-cac/`, `actualites/`, `cadre-institutionnel/les-textes-legislatifs-et-reglementaires/`.
- **robots.txt** : `Disallow:` (tout est autorisé), sitemap `sitemap_index.xml`.
- **Usage prévu** : source secondaire pour recouper la CGA (sinistralité, provisions techniques, marge de solvabilité si publiée).

## S11 — INS : inflation (IPC) ✅

- Exemple : https://www.ins.tn/publication/indice-des-prix-la-consommation-novembre-2026
  - XLSX : `…/files-ftp3/files/publication/pdf/R%C3%A9sultats_d%C3%A9finitifs_IPC_Base_2015_Novembre_2026.xlsx`
  - Note PDF : `Note_IPC_base_2015_Nomvembre_2026.pdf` (la faute de frappe est sur le site : les noms de fichiers sont irréguliers).
- L'accueil liste aussi « La croissance économique au troisième trimestre 2026 » (PIB trimestriel).
- **robots.txt** : Drupal standard, seuls `/core/` et `/profiles/` sont interdits.
- **Conditions** : page `https://www.ins.tn/conditions-utilisation` à lire avant la phase 3.
- **Fréquence** : IPC mensuel (vers le 5 du mois suivant), PIB trimestriel.

## S12 — INS data portal

- `http://dataportal.ins.tn/fr/API` : non testé, hôte non autorisé dans l'environnement de vérification. À tester en phase 3 : ce serait la voie la plus propre pour l'IPC et le PIB.

## S13 — JORT

- `www.iort.gov.tn` : nom de domaine non résolu depuis l'environnement. Pour la veille réglementaire, on passe par les pages réglementaires de la CGA et de la FTUSA. Le JORT sera revu en phase 3.
- 13/12/2026 : `www.iort.tn` répond depuis GitHub mais bloque la navigation automatisée (session liée à l'adresse
  IP, contrôle du navigateur) : non lu. Les lois de finances parues au JORT sont repérées par la veille de La
  Presse (voir « Loi de finances 2027 » plus haut).

## Parc automobile (ministère du Transport)

- Non vérifié : aucune URL de statistiques fiable identifiée. Proposition : reporter à une phase ultérieure, ou afficher « non disponible ».

---

## Règles de collecte retenues

1. User-agent : `ObservatoireAssuranceTN/1.0 (+URL du site public ; contact : adresse e-mail à fournir)`.
2. Délai minimal de 10 s entre deux requêtes vers un même hôte, et une seule requête à la fois.
3. Cache HTTP (`ETag` / `Last-Modified`) et empreinte SHA-256 de chaque document. On ne retélécharge pas un PDF déjà connu.
4. Aucun contournement de protection anti-robots (Cloudflare, géoblocage, captcha).
5. Chaque document brut est archivé (ou son empreinte, s'il est trop lourd) pour pouvoir rejouer l'extraction.

---

## Suivi après la mise en service (phase 2)

- **06/12/2026, première collecte réelle** : BCT (4 pages) ✅, INS ✅, BVMT ❌ (*Connection reset by peer*, statut `bloquee`).
- La BVMT était retestée à chaque passage ; le 07/12/2026, la sonde est retirée : le nouveau site officiel de la Bourse de Tunis (tunis-stockexchange.com, S4) répond.

## Suivi de la phase 3 (CMF, CGA, FTUSA)

- **CMF (S7)** : la liste est lue page par page (13 pages) ; les URL des PDF ne sont jamais devinées.
  - Le parseur est générique et piloté par un vocabulaire : sections (primes émises, acquises, cédées,
    commissions, sinistres réglés, charges de sinistres, nombre de sinistres déclarés, produits des placements),
    branches, unité (« DT » → ×0,001 ; « KDT » / « 1000 dinars » → ×1, tout est stocké en milliers de dinars).
  - L'ordre des colonnes se lit sur la première ligne d'en-tête qui cite N et N-1 : **Tunis Ré publie N-1 avant
    N**. Dispositions prises en charge : 5 colonnes (trimestre N, N-1, cumul N, N-1, exercice N-1), 4 colonnes,
    et 3 colonnes au premier trimestre.
  - Au T4, le cumul vaut l'exercice : il est aussi enregistré comme valeur annuelle.
  - Contrôle : pour chaque indicateur et période, somme des branches élémentaires = total (tolérance 0,5 %).
  - Les 7 rapports du T3 2026 sont lus sans écart de somme. Recoupement : STAR, primes émises 2025 =
    484 114 kDT (CMF, brutes) contre 482,8 MD de primes nettes (CGA).
  - **Reprise de l'historique (06/12/2026)** : 150 publications de 8 sociétés (AMI Assurances, Assurances
    Maghrebia, Maghrebia Vie, Astrée, BH Assurance, BNA Assurances, STAR, Tunis Ré), T1 2021 → T3 2026.
    96 lues sans réserve ; 46 partielles (au moins une section en quarantaine : somme des branches ≠ total,
    ou ligne au nombre de colonnes inattendu, souvent un libellé coupé sur deux lignes) ; 8 refusées car le
    PDF n'indique aucune unité (BH T1 2021 et T2 2022, AMI T4 2021 à T2 2022, Maghrebia Vie T2 et T3 2025,
    STAR T3 2025 où seule la note « faits saillants » est publiée). L'unité n'est jamais déduite des montants.
  - Deux PDF Maghrebia Vie (T1 et T2 2024) coupent « (Unité : 1000 / dinars) » sur deux lignes : reconnus
    depuis la version 2 du parseur.
  - La liste du CMF répète parfois le même PDF : dédoublonnage par URL.
- **CGA (S9)** : pages `id=53` (primes nettes), `id=54` (indemnisations), `id=57` (charges techniques),
  12 branches sur 2021–2025, et `id=139` (primes par société, 2024–2025, 24 entreprises).
  - Le tableau par société sert de référentiel : nom, spécialité (vie, non-vie, multibranche, réassurance).
    Les noms CMF, CGA et BVMT sont rapprochés par une clé normalisée (« BNA Assurances » = « BNA ASSURANCE »,
    « TUNIS - RE » = « TUNIS RE »).
  - Écart réel détecté le 06/12/2026 : « TOTAL 1 » 2025 de `id=139` = 3 819,6 MD, alors que la somme des
    sociétés d'assurance directe donne 4 242,6 MD, soit exactement le total de `id=53`. Le total est mis en
    quarantaine ; les valeurs par société sont publiées.
  - Parts de marché et indice HHI : calculés par l'observatoire sur les primes nettes des entreprises
    d'assurance directe (réassurance exclue). Ce sont des indicateurs dérivés, présentés comme tels.
- **FTUSA (S10)** : veille seulement. La page « rapports-annuels » est lue chaque jour ; un nouveau rapport
  déclenche une information. Les liens sont des images sans texte : l'année se lit dans le nom du fichier
  (`Rapport-FTUSA-2025.pdf`, `LASSURANCE-TUNISIENNE-EN-2019.pdf`…). Les rapports (plus de 10 Mo) ne sont pas
  extraits automatiquement : ils servent au recoupement manuel.
- **Reportés** : les autres pages CGA (`id=58`, `61`, `116–120`, `199–202`) et les états financiers chiffrés.
  Les rapports annuels CMF (S8) et CGA (S15) sont suivis depuis le 07/12/2026.

## Lot 5 — Sources à vérifier avant tout développement (vérification du 11/12/2026)

Vérification seulement : rien n'est collecté, rien n'est affiché, aucun compte n'est créé. Les sites officiels ont été
ouverts directement le 11/12/2026, une requête à la fois, avec 10 s d'intervalle et l'identité
`ObservatoireAssuranceTN/0.2`. Les hôtes suivants ont été ajoutés au réseau autorisé : acaps.ma, www.acaps.ma,
www.onsr.nat.tn, onsr.nat.tn, www.meteo.tn, meteo.tn, www.emdat.be, faolex.fao.org et catalog.data.gov.tn.
Les fichiers lus sont identifiés par le début de leur empreinte SHA-256.
Statuts :
- ✅ vérifié dans le document officiel ;
- 🟡 utilisable sous conditions ;
- ⛔ obstacle (payant, captcha, compte) ;
- ❌ aucune source.

### Takaful ✅ (déjà présent dans les données)
- **Cadre légal** : loi n° 2014-47 du 24 juillet 2014, qui insère le titre 7 « assurance Takaful » dans le Code des
  assurances (articles 201 à 217). Référence citée par la FTUSA (rapport 2024, page 16).
- **Compagnies** : la CGA en compte trois, spécialisées en Takaful : Zitouna Takaful, El Amana Takaful (devenue
  Al Baraka) et Assurances Attakafulia (CGA 2020 ; CGA 2024, page 25).
- **Chiffres** : chacune a sa ligne dans le classement FTUSA du chiffre d'affaires, par exemple dans FTUSA 2024,
  page 34. Leurs chiffres sont donc déjà collectés.
- **Réassurance** : Tunis Re publie son activité **Retakaful** : 26,500 MD en 2024, 21,539 MD en 2023 et
  17,837 MD en 2022 (FTUSA 2024, page 32).
- **Conclusion** : un sous-total « Takaful » peut être calculé avec la mention « calculé », sans nouvelle source.
  La CGA ne publie pas de tableau Takaful officiel séparé qui permettrait de contrôler cette somme ; on n'en a trouvé
  aucun dans les 13 rapports lus.

### Micro-assurance ❌
- Les rapports CGA 2014 et 2015 la citent seulement comme axe stratégique (« le développement de la micro-assurance »),
  sans chiffre ni produit.
- Aucun texte juridique propre à la micro-assurance n'a été trouvé. Les textes qui existent portent sur la
  **micro-finance**, contrôlée par l'ACMF : par exemple l'arrêté de décembre 2025 qui plafonne les taux.
- **Conclusion** : rien à afficher.

### Sinistralité routière (ONSR) ⛔ pour la collecte automatique, 🟡 en saisie manuelle
- Site officiel : www.onsr.nat.tn, redirigé vers `onsr/index.php`. On y trouve :
  - des pages de statistiques : tués, blessés, enfants, personnes âgées, accidents par année, points noirs,
    routes numérotées ;
  - un bilan quotidien cumulé depuis le début de l'année, accompagné de l'avertissement « pour l'année en cours, les
    statistiques sont provisoires ».
- **Données ouvertes** (page `?page=15ar` → `apps/opendata.php`) : un formulaire de requête sur les accidents.
  - Filtres : période, gouvernorat (les 24), cause, corps compétent (garde ou police), gravité, heure, mois, jour,
    route et point kilométrique.
  - Le formulaire est **protégé par un reCAPTCHA** de Google. L'observatoire ne contourne pas un captcha : il n'y aura
    donc pas de collecte automatique.
  - Aucune licence de réutilisation n'est affichée.
- La FTUSA reproduit des graphiques ONSR dans ses rapports 2023 et 2025 (tués par mois, tués par gouvernorat,
  FTUSA 2025 page 47). Ce sont des graphiques, pas des tableaux.
- **Conclusion** : une seule voie est possible, l'extraction manuelle et datée depuis le formulaire, avec citation
  « ONSR ». Elle reste à décider avec le propriétaire du projet. En attendant, rien n'est développé.

### Risques climatiques 🟡 (textes ✅, données ⛔)
- **Fonds d'indemnisation des dommages agricoles dus aux calamités naturelles** ✅ :
  - créé par la loi n° 2017-66 du 18 décembre 2017 (loi de finances 2018, article 17) ;
  - décret gouvernemental **n° 2018-821** du 9 octobre 2018 (FAOLEX tun208175, empreinte `5ebbe88ebb7608fe`) :
    - activités couvertes : cultures irriguées et pluviales, animaux d'élevage, produits agricoles et de pêche
      (article 3) ;
    - calamités couvertes : inondations, intempéries, vents, sécheresse, neige et verglas (article 4) ;
    - gestion **confiée à une société d'assurance** par convention (article 5) ;
  - décret gouvernemental **n° 2018-822** du 9 octobre 2018 (FAOLEX tun208176, empreinte `46ffcfaa4e65a158`) :
    contribution du déclarant de **2,5 %** de la valeur du produit ou des frais de production, avec une quotité
    d'indemnisation garantie de **60 %** ;
  - aucun bilan chiffré public des indemnisations n'a été trouvé.
- Les pages « catastrophes naturelles » des rapports CGA (2014 à 2024) portent sur le **monde** (Swiss Re) et ne
  contiennent aucun chiffre tunisien.
- **INM** (www.meteo.tn) ⛔ :
  - gratuit : bulletins climatiques mensuels et saisonniers (texte et cartes) ;
  - les séries de données climatiques relèvent d'un « Catalogue de vente », d'une « Tarification des redevances » et
    d'un espace membre : elles sont **payantes**, donc exclues selon la règle de gratuité.
- **EM-DAT** (CRED, UCLouvain) 🟡 :
  - le site indique une diffusion « en accès libre pour un usage non commercial » ;
  - conditions d'utilisation : réutilisation permise en citant EM-DAT avec un lien vers www.emdat.be et en signalant
    toute modification ;
  - les données sont servies par la plateforme **public.emdat.be**, qui n'a pas été ouverte. Il reste donc à confirmer
    si elle exige un compte ; si c'est le cas, la règle « aucun compte » impose l'accord préalable du propriétaire.
- **Conclusion** : on peut citer les textes juridiques ; aucune série tunisienne gratuite et réutilisable n'est
  confirmée.

### Comparaison avec le Maroc ✅ (source primaire ACAPS)
- **ACAPS, Rapport du secteur des assurances, exercice 2024** (PDF de 82 pages, acaps.ma, empreinte
  `5931372a5fb7a121`), en millions de dirhams :
  - indicateurs clés des affaires directes : primes émises 58,8 milliards de dirhams (+5,1 %), prestations payées
    39,5 milliards, provisions techniques 213,5 milliards, résultat technique net 4,9 milliards ;
  - **taux de pénétration 3,7 %**, **densité 1 596,2 dirhams par habitant** ;
  - **par entreprise** (cahier statistique, tableau 2) : primes émises, collecte vie, primes non-vie, résultat net,
    fonds propres, provisions et placements ;
  - activité **Takaful** : 4 entreprises ; primes de 94,9 millions de dirhams en 2024 (+44,1 %) ;
  - **Fonds de solidarité contre les événements catastrophiques (FSEC)** : produits 274,4 et charges 309,3 millions
    de dirhams. C'est le régime de catastrophes naturelles marocain, utile pour une comparaison des risques
    climatiques ;
  - intermédiaires, bancassurance, réassurance, placements, solvabilité.
- **ACAPS, Statistiques annuelles, exercice 2025** (une page, empreinte `d8bc3377aa08403b`) :
  - primes directes 63,2 milliards de dirhams (+7,5 %) ; avec acceptations 64,1 milliards (+7,6 %) ;
  - vie 29 434,2 et non-vie 32 473,1 millions de dirhams ;
  - détail par branche, dont « Événements catastrophiques » 693,1 millions de dirhams ;
  - périmètre : **hors réassureurs exclusifs et hors assureurs Takaful**, source « États D03 ».
- **Points à trancher avant tout développement** :
  1. **Devise** : ne comparer que des ratios (pénétration, densité convertie, part vie), ou convertir au taux officiel
     de la BCT en publiant ce taux.
  2. **Périmètre** : l'écart entre les 58,8 milliards du rapport 2024 et les 63,2 milliards de 2025 vient aussi d'une
     définition différente. Il faut aligner sur la définition tunisienne (primes émises, affaires directes).
  3. **Réutilisation** : aucune licence n'est indiquée dans les PDF ACAPS. On s'en tiendrait à des citations
     ponctuelles avec la source et le lien.
- **Mise en œuvre (11/12/2026)** : source `acaps_maroc`, commande `oat maroc`, collecte quotidienne, fichier
  `data/public/maroc.json`, page « Tunisie et Maroc » (`/maroc/`). Décisions prises sur les trois points :
  1. **Devise** : aucune conversion. Seuls des taux, parts, indices base 100 et indices de concentration sont comparés.
  2. **Périmètre** : affiché sur la page. Structure par branche et part de la vie sur les affaires directes des deux
     côtés (acceptations exclues) ; Takaful marocain rapporté au total de l'ACAPS augmenté du Takaful.
  3. **Réutilisation** : quelques séries agrégées, chacune avec le lien vers le PDF et la page.
- Documents lus et contrôles :
  - « Le secteur des assurances et de la réassurance en chiffres 2015-2025 » (ACAPS, novembre 2026, 32 pages,
    empreinte `9a1452ba8eac363c`), repéré sur acaps.ma/fr/publications :
    - primes par branche 2015-2025 (page 14) : la somme des branches retrouve le total publié à ±5 millions de
      dirhams, sauf 2020, 2021 et 2022 (écart d'environ −480 à −560 millions). Ces trois exercices restent affichés
      pour le total publié, mais la part de la vie et la structure ne sont pas calculées ;
    - taux de pénétration 2015-2025 (page 29), repris tel quel ;
    - densité 2015-2025 (page 17) : lue sur les étiquettes du graphique (positions des mots du PDF), gardée seulement
      si 2015 et 2025 égalent les valeurs citées dans le texte (885 et 1 715 dirhams) ;
    - Takaful 2022-2025 (page 27), en milliers de dirhams : gardé si vie + non-vie = total pour chaque exercice ;
    - micro-assurance : 2,3 millions de contrats en 2024 et 2,8 millions en 2025 (page 28, texte).
  - Rapport sectoriel 2024, tableau 2 (page 21) : primes des 20 entreprises d'assurance ; somme = « TOTAL ASSUREURS »
    (59 622,9 millions de dirhams) à ±1. Concentration calculée : HHI 1 160, trois premières 47,6 %.
  - Tunisie, même méthode sur le tableau de la FTUSA 2024 : HHI 593, trois premières 25,7 %.
- **Extension (12/12/2026)**, même document 2015-2025, lu avec la position des mots du PDF ; chaque série est
  recoupée avec le texte, sinon rien n'est enregistré pour elle :
  - provisions techniques (page 19), fonds propres (page 20), résultat net (page 21), en millions de dirhams :
    valeurs de 2015 et 2025 égales, au dixième de milliard près, à celles citées dans le commentaire ;
  - rentabilité des fonds propres (ROE, page 22) : 11 étiquettes pour 11 exercices, 9,0 % en 2015 et 11,2 % en
    2025 comme dans le texte ;
  - placements (page 23) : valeur de réalisation et valeur d'inventaire ; début, fin et plus-values latentes de
    2015 et 2025 égaux au texte ;
  - performance des placements (page 24) : produits nets / placements affectés retrouvent au dixième chaque taux
    cité (2015, 2020, 2025) ;
  - prestations payées (page 25) : gardées quand vie + non-vie = total (±2). Les étiquettes du total 2022 et 2023
    sont posées au-dessus de l'exercice précédent : pour un exercice incomplet, le total est cherché parmi les
    étiquettes restées libres des exercices voisins, et l'exercice n'est gardé que si une seule combinaison
    s'additionne (2022 : 19 491 + 17 513 = 37 004 ; 2023 : 25 950 + 17 047 = 42 997, recul en 2024 comme dans le
    texte). Le pic non-vie de 2023 concorde avec le rapport sectoriel 2024 de l'ACAPS (sinistralité incendie 141,3 %
    et autres opérations non-vie 112,5 % en 2023, baisse des prestations non-vie de 5,1 % en 2024) ;
  - nombre d'entreprises d'assurances et de réassurance (page 10) : 21 en 2015, 25 en 2025, comme dans le texte ;
  - réseau de distribution fin 2025 (page 12, texte) : 1 625 agents, 530 courtiers, 1 180 bureaux de gestion
    directe, 15 banques.
  - Côté tunisien, seuls deux ratios sont mis en regard : ROE et rendement des placements calculés sur les états
    financiers des sociétés lues (CMF), avec le nombre de sociétés ; et le nombre d'agents du rapport CGA. Les
    montants marocains (provisions, fonds propres, résultat, placements, prestations) incluent les réassureurs et
    sont en dirhams : ils sont montrés seuls, sans équivalent tunisien. Courtiers et réseaux bancaires tunisiens :
    non disponibles.
- En parallèle, les rapports CGA citent déjà le Maroc d'après Swiss Re : part du marché mondial de 0,08 % contre
  0,02 % pour la Tunisie (CGA 2023, page 23).

### Hôte non joignable
- catalog.data.gov.tn n'a pas répondu. Le portail data.gov.tn, déjà autorisé, reste la voie pour chercher un jeu de
  données ONSR ou INM publié en données ouvertes.

## Benchmark : annexe 13, FTUSA, Code des assurances et couleurs des logos ✅ (17/12/2026)

Rubrique « Benchmark » (`/fr/benchmark/`, `/ar/benchmark/`) et fichier ouvert `benchmark.json`, depuis l'exercice 2022.

- **Comptes techniques par branche** : annexe 13 « résultat technique non-vie par catégorie » des états financiers
  déposés au CMF (S18), lue par `collector/oat/annexes.py` dans les PDF archivés (relecture hors ligne, chaque jour).
  Postes : primes émises et acquises, charge de sinistres, solde de souscription, frais d'acquisition et
  d'administration, solde financier, primes cédées, commissions reçues, solde de réassurance, résultat technique.
  Chaque ligne est contrôlée par ses identités comptables (primes acquises = émises + variation, total = somme des
  branches) ; une case vide est placée seulement si une seule position vérifie toutes les identités.
  **Sinistres cédés** (S/P net, lecteur v7) : part des réassureurs dans les prestations payées et dans les charges de
  provisions, lue dans ses propres lignes et retenue seulement si toutes les lignes imprimées redonnent le solde de
  réassurance ; à défaut, obtenue par différence (solde + primes cédées − commissions − intérêts servis). La
  participation aux bénéfices et les intérêts servis aux réassureurs n'y sont donc plus mêlés. Primes cédées :
  acquises, la variation imprimée à part (ASTREE, COMAR, Lloyd Tunisien) étant ajoutée.
  **Taux de cession** du Benchmark : primes cédées / primes acquises (décision du 31/12/2026). La page « Analyse
  financière » garde les primes émises, seule base publiée dans les indicateurs d'activité trimestriels.
  **Choix de la formule** (01/01/2027) : cinq postes en plus, lus dans les mêmes états financiers déposés au CMF :
  placements bruts (AC3, colonne brute de l'actif), produits bruts des placements (PRNT1 de l'état de résultat + PRV2
  de l'état technique vie), charges des placements (CHNT1 + CHV9), participation aux bénéfices vie brute et nette de réassurance (CHV3). Ils servent
  seulement aux définitions choisies par le lecteur ; celles de l'observatoire ne changent pas.
  **Avant et après cession** (Benchmark, onglet Réassurance) : avant = colonne brute de l'annexe 13 ; après = brut
  moins la part des réassureurs. Le résultat technique publié est après cession ; avant cession = résultat technique
  − solde de réassurance. En vie, primes et charges nettes viennent de l'état technique ; le solde de réassurance n'y
  est pas imprimé à part, donc le résultat avant cession reste « non disponible ». Le contrôle branche par branche a
  corrigé ASTREE 2023 transport (31/12/2026) : les frais nets de l'aviation sont un produit (+256 128), déduit.
  Mises en page reconnues (décembre 2026) : montant coupé sur deux lignes dans une case trop étroite (BH 2024),
  libellé imprimé de part et d'autre des montants (« Charges d'acquisition et de » / montants / « gestion nettes »,
  BH 2022), en-têtes numérotés sur plusieurs lignes en quinconce (« 1-AUTO », « 2-TRANSPORT »… CARTE), intitulé
  de rubrique au-dessus de sa première ligne (« Primes acquises » puis « Primes émises »), ligne intitulée
  « Primes acquises » portant en fait les primes émises (ASTREE 2024 : les égalités du compte le révèlent), tirets
  valant zéro quand les négatifs sont entre parenthèses (GAT), colonne du total intitulée « Montant ». Une colonne
  n'est jamais nommée par position seule si l'en-tête ne le permet pas sans ambiguïté. Titre « Non‐Vie » écrit
  avec un trait d'union typographique (STAR 2022) reconnu. **Annexes insérées en image** (lecteur v4) : quand la
  couche texte ne donne rien, les pages presque vides de la seconde moitié du document (au plus 8, les plus proches
  d'une annexe 11 à 16) sont lues par OCR (Tesseract, gratuit), sociétés non-vie et mixtes seulement, 10 documents
  par passage au plus. Règles prudentes : une case mal reconnue reste non disponible (jamais zéro), frais
  d'acquisition et de gestion publiés seulement si leur somme donne les charges d'acquisition et de gestion, primes
  cédées et commissions jamais publiées par OCR ; toutes les égalités du compte doivent tomber juste. Lu ainsi :
  STAR 2023 (les primes émises transport, mal reconnues, restent non disponibles). Une annexe peut être lue même
  quand les états principaux sont illisibles (son total n'est alors pas recoupé avec l'état de résultat). Restent
  illisibles, même par OCR (scans trop pâles ou trop serrés, contrôles en échec) : ASTREE 2022, BNA 2022 à 2024,
  Lloyd 2022 ; couche texte illisible : Maghrebia 2022.
  STAR 2025 (page 45, image de 1 077 × 625 points) : tableau relevé à l'œil sur le document du CMF
  (`oat/annexes_relevees.py`), rattaché à l'empreinte du PDF et publié seulement parce que toutes ses égalités sont
  respectées (sommes par ligne, soldes et résultat par colonne, total égal à l'état de résultat).
  Relevés de la même façon : STAR 2023 (page 36), ASTREE 2023 (page 37) et CARTE 2023 (page 38).
- **Actif du bilan en image** (lecteur v15) : BH 2023 et STAR 2025, page 2, relevés de la même façon ; utilisés
  seulement si chaque ligne et chaque total se recoupent et si le total de l'actif est aussi imprimé au passif du PDF.
- **États entièrement en image** (lecteur v16) : STAR 2023 (pages 2 à 6) et Lloyd Vie 2023 (pages 2 à 5), relevés sur
  le document et acceptés seulement en mode strict (tous les contrôles comptables possibles et réussis).
- **Lecture souple recoupée** (lecteur v16, 31/12/2026) : certaines sociétés impriment les états sans les codes du
  plan comptable (GAT, GAT Vie, ASTREE, Lloyd), collent le code au libellé (Lloyd) ou placent les montants au-dessus
  du libellé (GAT Vie, Lloyd Vie). Une seconde lecture reconnaît alors les rubriques à leur libellé. Elle ne complète
  ou ne corrige un poste que si la somme des rubriques de son état redonne exactement le total imprimé (actif, passif,
  résultat technique, résultat avant impôt) ; sinon la lecture ordinaire est gardée. Elle vaut pour tous les dépôts
  futurs, sans intervention.
- **Documents non archivés** : les PDF de plus de 1 Mo ne sont pas conservés. Quand le lecteur progresse, ils sont
  retéléchargés au CMF, 15 au plus par passage, les plus récents d'abord, à 10 secondes d'intervalle.
- **Signes moins détachés** (lecteur v14, 31/12/2026) : COMAR 2025 imprime le signe au bord gauche de la case
  (« -     150 304 859 »), si bien qu'une reprise de provisions de 10 134 930 DT était comptée comme une charge. La
  charge de sinistres publiée passe de 165 845 860 à 144 170 306 DT. La relecture avec signes n'est retenue que si
  elle redonne le résultat technique imprimé ; elle corrige aussi BH 2013, BIAT 2008 et 2009, Hayett 2002 et 2020.
- **Part de marché « Risques divers »** : rubrique de ce nom du rapport de la FTUSA, sans l'assurance agricole ni le
  crédit (rubriques à part). La part non-vie d'une société sans prime vie est son total, si ses rubriques le redonnent.
- **Postes complémentaires du bilan et du résultat** (S18) : créances (AC6), actifs corporels d'exploitation (AC2),
  provisions d'assurance vie (PA32) et part des réassureurs (AC52), impôt sur le résultat (CHNT4, contrôlé par le
  sous-total « après impôt »), primes, charges et résultat technique vie.
- **S/P net de réassurance vie et global** (S18, lecteur v12) : colonne « opérations nettes » des états de résultat
  technique non-vie et vie (primes acquises PRNV1 / PRV1, charge de sinistres CHNV1 + CHNV2 / CHV1 + CHV2), retenue
  pour chaque poste seulement si brut ± cessions = net. S/P net vie = charge nette vie / primes acquises nettes vie ;
  S/P net global = (charges nettes non-vie + vie) / (primes nettes non-vie + vie), une activité non exercée comptant
  pour zéro. Le lecteur v12 lit aussi les négatifs imprimés entre chevrons « <164 990 319> » (ASTREE, UIB, GAT Vie)
  et prend la somme des sous-postes quand un en-tête est imprimé « 0 » au-dessus d'eux (STAR 2022, BH 2024) : la
  relecture corrige ainsi des valeurs publiées à tort (charge de sinistres vie ASTREE 2015 et 2024, STAR 2022 ;
  résultat de GAT Vie 2010 et 2011, déficitaires ; créances BH 2024).
- **Parts de marché par branche** : rapport annuel de la FTUSA (S27).
- **Marge de solvabilité (estimation, toujours signalée)** : Code des assurances, articles 58 et 58 bis
  (texte archivé depuis le site du CGA, S20). Marge constituée = capitaux propres avant résultat − actifs
  incorporels ; exigence non-vie = méthode des primes et, si trois exercices sont lus, méthode des sinistres ;
  exigence vie = 4 % des provisions mathématiques × max(85 %, taux de rétention) ; la part de 3 ‰ des capitaux sous
  risque n'est pas publiée (exigence vie sous-estimée d'autant, dit sur la page).
- **Périmètre** : assureurs directs seulement. Le réassureur **Tunis Re** est exclu du benchmark (ses primes sont des
  acceptations : ni comparable à un assureur direct, ni compté dans les références du marché).
- **Où se trouve chaque information (vérifié dans les états financiers publiés au CMF)** :
  - comptes principaux (bilan, états de résultat technique non-vie et vie, état de résultat) : lus ;
  - **résultat technique par branche** : annexe « Résultat technique par catégorie d'assurance » (annexe 13 pour le
    non-vie, annexe 12 pour le vie ; numéro variable selon la société). Elle est parfois une **page scannée** (image
    sans texte : STAR 2025 page 45, ASTREE 2022 pages 37 à 40), ce qui demande une reconnaissance de caractères ;
  - **effectif** : en tête des états (« Effectif : 528 », STAR) ou dans la note « Ventilation des charges de
    personnel » (ASTREE, Maghrebia) ; ce chiffre de la société peut différer de celui du rapport du CGA ;
  - **masse salariale** : note « Charges de personnel » / « Ventilation des charges de personnel » (salaires,
    charges sociales, etc.) ;
  - actifs incorporels et corporels **bruts** : colonne « Brut » du bilan (actif).
- **Noms au CMF** (filtre « société » de la liste des états financiers) : CARTE et CARTE VIE sont rangées sous leur
  raison sociale « COMPAGNIE D'ASSURANCES ET DE REASSURANCES TUNISO-EUROPEENNE (VIE) - CARTE (VIE) - », Al Baraka
  Assurances sous « AL AMANAH TAKAFUL », et les comptes individuels de GAT Assurances sous « GROUPE DES ASSURANCES DE
  TUNISIE - GAT - » (les comptes consolidés, sous « GROUPE DE GROUPE DES ASSURANCES… », ne sont pas lus). Ces
  sociétés sont rattachées depuis décembre 2026 ; leur historique est lu par les collectes suivantes.
- **Groupes** : vision consolidée sans élimination (somme des sociétés) ; un poste manquant chez une société rend le
  poste du groupe non disponible.
- **Effectifs, charges de personnel et actifs bruts (notes des états financiers, S18)** : lus par
  `collector/oat/personnel.py` dans le texte des états financiers déposés au CMF.
  - **Effectif publié par la société** (`efn.EFF`) : phrase de la note (« l'effectif … s'établit à 282 »), ligne
    « Effectif : 528 » en tête des états, ou tableau « effectif par catégorie » dont le total doit égaler exactement
    la somme des catégories. Un titre daté d'un autre exercice est rejeté ; deux lectures différentes sont rejetées.
    Ce chiffre a priorité sur celui du rapport du CGA (gardé en repli, voir ci-dessous).
  - **Charges de personnel** (`efn.PERS`) : phrase de la note (« les charges de personnel s'élèvent à … »), ligne
    « Charges de personnel » ou tableau « Ventilation des charges de personnel » dont le total doit égaler la somme
    des lignes (à 1 dinar près par ligne, arrondis). Une colonne d'un autre exercice est écartée par l'en-tête des
    années ; plage plausible 100 000 à 500 000 000 dinars ; montants arrondis au dinar.
  - **Total des charges par nature** (`efn.CPN`) : quand la note le publie ; rejeté s'il est inférieur aux charges
    de personnel.
  - Indicateurs : masse salariale, coût moyen par salarié (charges / effectif), part du personnel dans les charges
    par nature. Sociétés qui ne publient pas ces notes sous une forme contrôlable (BIAT, Attijari, Lloyd, GAT Vie,
    CARTE Vie, Lloyd Vie, At-Takafulia, Cotunace, Al Baraka à ce jour) : « non disponible ».
  - **Actifs incorporels et corporels d'exploitation bruts** (AIB, ACEB) : colonne « Brut » du bilan, acceptée
    seulement si brut − amortissements = net (amortissements écrits en négatif acceptés). Indicateur : actifs
    immobilisés bruts / capitaux propres avant affectation.
  - **Capitaux propres avant affectation** (CPA) = capitaux propres avant résultat + résultat net de l'exercice.
- **Effectifs du rapport du CGA (repli)** : rapport annuel du CGA, annexe « Principaux indicateurs du secteur des
  assurances par compagnie », colonne « nombre d'employés » (texte intégral déjà extrait, `web/public/rapports/cga-AAAA.json`,
  lien Google Drive publié par le CGA ; `collector/oat/effectifs.py`). Contrôle : la somme des compagnies doit égaler la
  ligne TOTAL du tableau, sinon l'année est rejetée. Lus et contrôlés : 2014 à 2017 et 2021 à 2024 ; rejetés faute
  d'égalité avec le total : 2013, 2018, 2019, 2020 ; tableau absent : 2006, 2008, 2012. Variante d'écriture
  « ATTAKAFULIA » rapprochée de « AT TAKAFULIA ». Utilisé seulement quand la société ne publie pas son effectif.
- **Documents relevés ligne par ligne** (01/01/2027) : quand un état déposé au CMF est scanné ou que son texte est abîmé, ses
  tableaux sont relevés dans un fichier texte qui indique le document et la page :
  `data/reference/annexes13_relevees/` (annexes par branche) et `data/reference/etats_releves/` (bilan et états de
  résultat). Le relevé passe les mêmes contrôles que la lecture automatique (brut + cessions = net, somme des branches =
  total, total imprimé) ; une valeur qui ne se vérifie pas n'est pas publiée.
- **Sociétés takaful** : la commission de gestion (Wakala) payée par le fonds des adhérents est comptée dans les frais ;
  l'excédent d'At-Takafulia est pris avant impôt. Zitouna Takaful réunit la santé et les risques divers sous « Divers » :
  la branche est marquée « non publié », elle n'est pas estimée.
- **Valeur absente : trois raisons distinctes** (`sans_objet` dans `benchmark.json`) : « sans objet » (s. o.) quand la
  société n'exerce pas la branche ou que le calcul n'a pas de sens ; « non publié » (n. p.) quand le document officiel ne
  donne pas le détail ; « ND » quand la donnée devrait exister et n'a pas pu être lue. Au 01/01/2027 : 69 « ND » sur 12 654
  valeurs, surtout des états scannés de la COTUNACE (2022 et 2023). Aucune n'est estimée.
- **Couleurs de chaque compagnie** : dominante du logo officiel (S16), pixels colorés seulement (hors blanc, noir et
  gris) ; plus une **couleur secondaire** quand le logo en porte une deuxième, de teinte écartée d'au moins 45° et
  couvrant au moins 6 % des pixels colorés (ex. bleu + rouge pour BH Assurance et COMAR, violet + rouge pour GAT,
  orange + bleu pour Maghrebia). Chaque couleur est ajustée pour un contraste d'au moins 4,5:1 sur le fond sombre
  et sur le fond clair ; la secondaire ne sert qu'aux accents (bandeau, catégorie, couverture des exports), jamais
  à coder une donnée. Correction manuelle possible (`collector/oat/couleurs.py`, `CORRECTIONS`).
- **Référence** : ratio agrégé de l'ensemble choisi (marché, même catégorie, top 5 par primes, concurrents choisis),
  c'est-à-dire sommes des postes des sociétés qui publient tous les postes (moyenne pondérée). Le site recalcule les
  ratios du collecteur et un test vérifie qu'ils sont identiques.
- **Rapport d'analyse** (Word, PDF, PowerPoint, Excel) : chaque phrase est calculée à partir de `benchmark.json`
  (`web/lib/rapport.ts`), sans texte rédigé par une IA et sans donnée extérieure. Valeur, évolution, rang, écart à la
  référence et décomposition viennent des montants publiés. Les seuils de lecture et les limites sont écrits dans le
  rapport. Word, PowerPoint et Excel sont fabriqués dans le navigateur ; les PDF du dernier exercice le sont à la
  publication (`web/scripts/rapports-benchmark.mjs`), les autres par l'impression de la page.

## Marché algérien (CNA, notes de conjoncture)

- **Source** : Conseil National des Assurances (Algérie), « Note de conjoncture » du quatrième trimestre, listée sur
  https://cna.dz/notes-de-conjoncture/ ; tableau 1 « Production du marché des assurances au 31/12/AAAA » (chiffre
  d'affaires en DA de l'exercice et du précédent : assurances de dommages, de personnes, Takaful, marché direct,
  acceptations internationales, Ré-Takaful, total). Notes T4 2015 à 2025 lues, soit les exercices 2014 à 2025.
- **Notes 2012 à 2014** : tableau « Production du secteur des assurances au 31/12 », en milliers de dinars (convertis
  en DA). Seul 2013 est repris, de la note 2013 : sa couche texte est brouillée (caractères doublés), la page du
  tableau est relue par OCR (Tesseract, français) et gardée parce que ses sommes se vérifient (113 961 184 + 2 679 339
  = 116 640 523 milliers de DA). Écartés, avec leur motif dans `exercices_ecartes` : 2011 et 2012 (note 2012 : le
  total imprimé n'est pas direct + acceptations), 2013 et 2014 de la note 2014 (pas d'acceptations internationales).
  Les notes 2006 à 2011 ne sont pas lues : leurs tableaux ne donnent que le quatrième trimestre seul, l'année entière
  n'y figurant qu'en chiffres arrondis dans le texte ou dans un graphique.
- **Branches des dommages** (notes depuis 2015) : tableau « Production des assurances de dommages au 31/12 (par
  branche) » ; les cinq branches automobile, IRD, agricole, transport, crédit (premières lignes de chaque branche, avant
  leurs sous-branches). Gardées si leur somme égale le total du tableau (à 5 DA ou un milliardième près : 11 DA
  d'arrondi sur 131,8 milliards dans la note 2019) et si ce total égale les dommages du tableau 1 de la note retenue.
- **Sinistres réglés** (notes depuis 2016) : bloc « Indemnisations » ou « Sinistres réglés » du tableau des sinistres
  du marché (montants) ; dommages + personnes + Takaful = total, total supérieur à un milliard de DA (le tableau de la
  note 2015, en milliers malgré son en-tête « En DA », est écarté). La note la plus récente l'emporte. Un exercice est
  marqué estimé ou incomplet quand sa date porte un astérisque, ou quand un renvoi du tableau mène à une note
  « *… estimés » ou « *… données manquantes / incomplètes ».
- **Contrôles** : marché direct = dommages + personnes + Takaful ; total = direct + acceptations + Ré-Takaful, à
  5 DA près ; sinon la note est refusée. L'ordre des deux colonnes d'exercice est lu dans l'en-tête (il change selon
  les années). Un exercice publié dans deux notes prend la valeur de la plus récente (révisée).
- **Stockage** : fichier de référence `data/reference/algerie_cna.json` (note, adresse et page de chaque exercice),
  relu à chaque export.
- **Page d'accueil à la place** (constaté le 22/12/2026) : le site répond parfois, avec un statut normal, par sa page
  d'accueil au lieu de la page demandée. Sans aucun lien reconnu, la page est redemandée, cinq fois au plus, à 10 s
  d'intervalle.
- **Mise à jour** : une note T4 par an. La collecte automatique (source `cna_algerie`) relit chaque semaine la
  page des notes de conjoncture et ne retélécharge les notes que si une note T4 plus récente paraît ou si l'adresse
  de la note du dernier exercice change (note révisée) ; à la main : `python -m oat.cli algerie` (10 s entre deux
  téléchargements).
- **Usage** : `maroc.json` → bloc `algerie`. Le site calcule l'indice base 100 des primes (première année commune avec
  la Tunisie et le Maroc), l'évolution annuelle, et les parts des assurances de personnes, des acceptations et du
  Takaful, et la pénétration (total / PIB de l'ONS, ci-dessous) ; la structure par branche en % des affaires directes
  conventionnelles, la structure comparée des trois marchés en quatre groupes approchés (automobile, transport,
  personnes = vie + santé pour la Tunisie et le Maroc, autres dommages), et les sinistres réglés rapportés aux primes
  directes (pas un ratio sinistres à primes comptable). Aucune conversion de devise.
- **Comparaison des trois marchés : prestations réglées non-vie / primes non-vie** (calcul de l'observatoire, en %) :
  Tunisie = indemnisations réglées non-vie / primes nettes non-vie du CGA (statistiques du marché, pages id=54 et
  id=53, 2021-2025) ; Maroc = prestations payées non-vie / (primes émises totales − vie) de l'ACAPS (document
  décennal, pages 25 et 14 ; exercices dont les branches vie ne retrouvent pas le total, 2020-2022, non calculés) ;
  Algérie = sinistres réglés dommages / production dommages du CNA (marché direct). Les périmètres diffèrent un peu
  (acceptations comprises au Maroc, non en Algérie) et la variation des provisions n'y est pas : c'est un ordre de
  grandeur, pas un ratio sinistres à primes comptable. Chaque pays garde sa monnaie ; seul le rapport est comparé.

## Sociétés d'assurances algériennes (CNA, « L'assurance algérienne en chiffres »)

- **Source** : Conseil National des Assurances, rapport annuel « L'assurance algérienne en chiffres », éditions 2019 à
  2024 listées sur https://cna.dz/chiffres/analyse-de-marche/ (PDF). Pages « Classement des sociétés d'assurances de
  dommages » et « … de personnes » : production de chaque société (primes émises + primes acceptées, millions de DA),
  en fiches (2023 et 2024) ou en tableau (2019-2022), puis le graphique « Parts de marché des sociétés ».
  Les notes de conjoncture trimestrielles ne donnent que la production par nature de capital (public, privé, mixte).
- **Lecture** : chaque production est rattachée au nom de société le plus proche de sa fiche (appariement optimal, une
  valeur par société, liste fermée de noms ; les coquilles du rapport, « L'AKGERIENNE VIE », « DMTF », sont admises),
  et chaque part publiée du graphique à l'étiquette de société la plus proche.
- **Contrôle** : chaque part recalculée (production / total de la section) doit retrouver à 0,1 point près la part
  publiée par le CNA. Une production sans nom, une part absente du graphique ou un seul écart, et la section de
  l'édition est écartée avec son motif (affiché sur le site) ; rien n'est corrigé à la main. Gardés : dommages 2021 et
  2022 (14 sociétés), personnes 2023 et 2024 (9 sociétés). Écartés : 2019 et 2020 (productions sans nom lisible, part
  d'AXA Dommage absente du graphique 2020), personnes 2021 et 2022 (le graphique qui suit ne donne pas la part de
  L'Algérienne Vie), dommages 2023 (part de GIG Algeria absente du graphique), dommages 2024 (incohérence de l'édition
  elle-même : CIAR 13 540 M DA, soit 8,6 % du total, mais 6,8 % publiés, et toutes les autres parts en sont décalées).
- **Calculs de l'observatoire** : parts, HHI (somme des carrés des parts en %) et part des trois premières sociétés.
  « GAM » est repris tel que publié (les éditions 2023 et 2024 précisent qu'il comprend GAM Takaful).
- **Stockage** : `data/reference/algerie_societes.json` (édition, adresse, pages des productions et du graphique, part
  publiée de chaque société ; sections écartées et motif), contrôlé de nouveau à chaque export.
- **Mise à jour** : une édition par an. La collecte automatique (source `cna_algerie`) relit chaque semaine la page
  « Analyse du marché » et ne relit les éditions que si une adresse nouvelle ou changée y paraît ; à la main :
  `python -m oat.cli algerie`.
- **Usage** : `maroc.json` → `algerie_societes` ; carte « Algérie : parts de marché des sociétés » de la page Tunisie
  et Maroc.

## PIB nominal du Maroc (HCP, comptes nationaux) ✅ (27/12/2026)

- **Source** : Haut-Commissariat au Plan (www.hcp.ma), note d'information « Comptes nationaux des secteurs
  institutionnels de l'année 2025 » (base 2014, décembre 2026), page 7, ligne « Produit intérieur brut », en millions de
  dirhams aux prix courants : 1 485 635 (2023), 1 614 569 (2024, semi-définitif), 1 720 201 (2025, provisoire).
- **Contrôle** : primes de l'ACAPS / PIB du HCP = 3,73 % en 2025, cohérent avec le taux de 3,7 % publié par l'ACAPS, qui
  reste affiché tel quel.
- **Stockage** : `data/reference/pib_hcp.json`, relu à chaque export. **Mise à jour** : `python -m oat.cli pib` (une note
  par an, en décembre ; ajouter l'adresse à `EDITIONS` dans `collector/oat/pib_hcp.py`).
- **Usage** : `maroc.json` → `pib`. La page Tunisie, Maroc et Algérie affiche le PIB et les primes sous le taux de
  pénétration, chacun dans la monnaie de son pays, et le PIB aussi en dollars et en euros (cours BCT, voir S2).

## PIB nominal de l'Algérie (ONS, comptes économiques)

- **Source** : Office National des Statistiques (www.ons.dz), comptes économiques en base 2001 :
  « Les comptes économiques, base 2001 » (tableau « Évolution du PIB (en valeurs courantes) suivant les deux bases de
  2001 à 2022 », ligne « PIB base 2001 », en milliards de DA, page 12) et « Les comptes économiques de 2021 à 2024 »
  (tableau « Produit Intérieur Brut et ses emplois », en millions de DA, page 18). La publication la plus récente
  l'emporte (2021 et 2022 révisés). 2025 : pas encore publié (vérifié le 27/12/2026 ; seuls les deux premiers trimestres
  le sont).
- **Complément du FMI pour 2025** (27/12/2026) : 37 389 milliards de DA, communiqué n° 26/290 du 21/09/2026
  (https://www.imf.org/en/news/articles/2026/09/21/pr26290-algeria-imf-concludes-2026-aiv-consultation). Le site du FMI
  refuse la lecture automatique (403) : aucune collecte, valeur saisie dans `data/reference/pib_fmi.json` d'après les
  extraits du moteur de recherche. Recoupement : la même ligne donne 33 679 (2023) et 36 104 (2024), soit les PIB de l'ONS
  arrondis. Le chiffre est affiché avec la mention « FMI », cède la place à l'ONS dès sa parution et disparaît si l'ONS révise
  2023 ou 2024.
- **Accès** : le site de l'ONS n'envoie pas son certificat intermédiaire. Le certificat public « Sectigo Public Server
  Authentication CA DV R36 » (téléchargé sur crt.sectigo.com, adresse indiquée dans le certificat du site) est fourni
  au client (`collector/oat/certs/`) ; la chaîne reste vérifiée jusqu'à la racine du système, jamais désactivée.
- **Stockage** : `data/reference/pib_ons.json` (publication, adresse et page de chaque valeur), relu à chaque export.
- **Mise à jour** : `python -m oat.cli algerie` (une publication par an).
- **Usage** : `maroc.json` → `algerie.annees[].pib_md`, `pib_source` et `penetration` (total du CNA / PIB, en %,
  calculé par l'observatoire).


## Vidéo du mois (fabriquée à partir des sources ci-dessus) ✅ (19/12/2026, enrichie le 22/12/2026)

- **Chiffres** : uniquement ceux déjà publiés sur le site, lus à la construction (`web/lib/monthly-video.ts`,
  `web/lib/monthly-video-data.ts`, servis en `/video/scenario.json`) : primes, parts et pénétration de la FTUSA (S25),
  branches, automobile, vie et santé (rapport annuel de la FTUSA), ratios du secteur (états financiers, CMF, avec le nombre
  de sociétés de chaque ratio ; exercice retenu à partir de 12 sociétés), primes cumulées des assureurs cotés (indicateurs
  trimestriels du CMF, réassureur exclu), agents par gouvernorat (CGA), pénétration au Maroc (ACAPS) et en Algérie (CNA, ONS),
  taux directeur, TMM et euro de la BCT (S3), inflation de l'INS, loi de finances, publications des sociétés au CMF (S7, S18). Les publications « du
  mois » sont comptées selon leur **date de publication officielle**, pas selon la date de collecte ; s'il n'y en a
  pas, la vidéo le dit et rappelle les dernières parues, avec leur mois. Une scène sans donnée est retirée.
- **Captures** : vraies pages du site construit, prises par Playwright au moment du rendu.
- **Voix off** : Piper (`piper-tts`, logiciel libre, GPL-3.0) avec la voix française « tom » de
  `rhasspy/piper-voices` sur Hugging Face (`fr/fr_FR/tom/medium`, jeu de données sous licence AGPL-3.0, carte du
  modèle vérifiée le 19/12/2026). Le modèle est téléchargé par le workflow, jamais versionné.
- **Musique et effets** : synthétisés par le code (`web/video/music.mjs`), aucun échantillon.
- **Fabrication** : `web/scripts/monthly-video.mjs` (canevas `web/video/studio.js`, assemblage ffmpeg, -14 LUFS),
  workflow `.github/workflows/video-du-mois.yml` le 1er du mois. MP4 rangé dans la version GitHub `video-AAAA-MM` (brouillon, hors Zenodo),
  fiche, miniature, sous-titres (VTT) et texte de la voix off dans `web/public/videos/`. Gratuit, sans compte.

## Usage dérivé — page « Branche santé » (`/sante/`)
Aucune nouvelle source : la page relit des données déjà collectées et documentées plus haut.
- **FTUSA** (annexe « chiffre d'affaires par branche et par entreprise », `market.json` → `secteur.branches`) : primes
  santé du marché et par société (affaires directes), part de la santé dans les affaires directes, évolution, parts de
  marché, trois premières sociétés et HHI (somme des carrés des parts en %). Exercices sans annexe lisible : vides.
- **CGA** (statistiques du marché, séries `primes_nettes_marche.sante`, `indemnisations_marche.sante`,
  `charges_techniques_marche.sante`) : montants en MDT ; rapport indemnisations réglées / primes nettes calculé par
  l'observatoire, distinct du S/P comptable.
- **CMF** (comptes techniques par branche des états financiers, via `benchmark.json`) : S/P brut, S/P net et ratio
  combiné de la santé par société ; exercice le plus récent où au moins trois sociétés publient ; agrégat du marché
  pondéré, sur les sociétés publiant tous les postes.

## Usage dérivé — laboratoire (détecteur, résistance, rebours, détective, dinar, jeu, mes chiffres, IA) ✅ (23/12/2026)
Aucune nouvelle source : ces pages relisent les données déjà documentées plus haut (FTUSA, CGA, CMF, BCT, INS).
- `/donnees/verif.json` : primes, parts, pénétration, densité et branches de la FTUSA depuis 2010, avec document et page.
- Détecteur : la page du document est donnée quand elle est connue ; un ratio calculé par l'observatoire est signalé.
- Test de résistance, rebours, jeu : hypothèses choisies par le visiteur ou règles affichées ; aucun résultat n'est une prévision.
- Jeu : si le montant des placements manque pour le dernier exercice, le précédent est repris et l'année est affichée.
- `/llms.txt`, `/llms-full.txt`, `/ia/*.md` : mêmes chiffres en texte, avec exercice, document et page.
- Mes chiffres : le fichier du visiteur n'est ni envoyé ni enregistré.

## Usage dérivé — « Le Grand Livre de l'Assurance » (`/apprendre/cours/`) ✅ (27/12/2026)
Aucune nouvelle source de données : les 79 chapitres relisent les sources déjà documentées plus haut et citent les leurs
en fin de chapitre, avec la page. Les questions-réponses résument ces chapitres, sans source nouvelle : un test vérifie que chaque
nombre d'une réponse figure dans le chapitre cité. Les 40 lettres et les 26 fiches de contrôle suivent la même règle ; ce sont des
rédactions de l'Observatoire, pas des modèles officiels. Seul l'article 11 du code des assurances y est recopié en entier, depuis
`web/public/textes/code-assurances.fr.json` (comparé par test). Sources propres au livre, citées sans être reprises en données :
- **Fraude** : estimation du directeur exécutif de la FTUSA (10 % des indemnités, plus de 80 MD en 2023), Managers, 8 juillet 2024.
- **Climat** : rapport de synthèse CGA, ministère des Finances et Banque mondiale sur les expositions financières de la
  Tunisie aux catastrophes naturelles ; décrets gouvernementaux nos 2018-821 et 2018-822 du 9 octobre 2018 (FAOLEX, texte
  arabe) ; loi n° 2024-48, article 19.
- **IFRS 17** : décision du CGA n° 2020-1 ; notes des états IFRS 2025 d'Assurances Maghrebia (CMF).
- **Expert automobile** : convention expertise automobile de la FTUSA (17/12/1993, avenant n° 2 applicable depuis le
  1er juin 1999) et barème des honoraires (texte arabe scanné, sans date visible, fichier de 2012, en ligne sur
  ftusanet.org le 27/12/2026). Choix de lecture affichés : tranches successives, plafond sur les seuls honoraires.
- **Emprunteur** : imprimés « temporaire décès » de la FTUSA (août 2018) ; convention APTBEF-FTUSA du 15 mai 2018, d'après
  Atlas Magazine et Webmanagercenter.
- **Responsabilités** : code des obligations et des contrats ; loi n° 2024-32 du 19 juin 2024 (JORT n° 75, texte arabe de
  l'Assemblée des représentants du peuple, arp.tn, résumé par nos soins) ; loi n° 92-117 (FAOLEX) ; liste des assurances
  obligatoires du rapport FTUSA 2015.
- **Valorisation** : capitaux propres, résultats, PER, PBR et dividendes 2025 des sept sociétés cotées (Bourse de Tunis),
  figés dans `web/lib/cours/bourse2025.ts`.
- **Histoire** : Atlas Magazine, d'après J. Charbonnier, « Histoire de l'assurance en Tunisie » (Cérès, 2006) ; Encyclopedia.com
  et Wikipédia pour les dates étrangères ; l'incertitude des dates anciennes est dite dans le texte.
- **Actuariat** : méthodes de Bornhuetter-Ferguson (1972) et de Mack (1993) ; programme contrôlé par test sur le triangle de
  Taylor et Ashe, dont les résultats sont publiés.
- **Vie quotidienne (sept chapitres)** : code des assurances ; code des obligations et des contrats (articles 83, 94, 96, 97,
  107, 782, 783) ; règlement (CE) n° 810/2009, article 15 (legislation.gov.uk) ; carte orange d'après le BUAT
  (Webmanagercenter, 22 avril 2025) ; fiche 2025 du CLEISS sur le régime tunisien des salariés et convention
  franco-tunisienne du 26 juin 2003 (cleiss.fr) ; loi n° 2005-83 modifiée par la loi n° 2016-41 (d'après l'agence TAP) ;
  décret n° 2006-1477 (JORT du 6 juin 2006, copie inkyfada) ; décrets nos 2006-873, 2015-880 et 89-107 ; Office des
  Tunisiens à l'étranger ; arrêté du 2 janvier 1993 (catégories d'assurance). Pages d'offres de GAT, MAE et BH Assurance citées pour la seule liste des garanties. Dit au
  lecteur : aucune offre tunisienne d'assurance dépendance trouvée ; taux du régime CNSS à l'étranger divergents ; règle
  actuelle du rapatriement des dépouilles à demander au consulat.
- **Entreprise (neuf chapitres)** : loi n° 94-28 du 21 février 1994 (accidents du travail) ; fiches du CLEISS sur la
  Tunisie ; code des sociétés commerciales ; code de commerce maritime ; code de l'aéronautique civile (loi n° 99-58) et
  cahier des charges des exploitants (transport.tn) ; code des obligations et des contrats (cautionnement) ; décret
  n° 2014-1039 (marchés publics), lu à travers un cahier des charges de la SNIT de 2025 (marchespublics.gov.tn) et un guide
  de chambre de commerce ; code de l'IRPP et de l'IS ; SMIG 2026 et offres du marché d'après la presse citée. Liens en
  fin de chapitre. Dit au lecteur : aucun décret propre aux drones trouvé ; aucune offre publique d'assurance de
  responsabilité des dirigeants trouvée ; les fiches par métier sont une synthèse d'usages, sans valeur officielle.
- **Partie « Les sinistres »** (28/12/2026) : code des assurances (articles 7, 121 à 151 ; barèmes des articles 133 et 134
  relevés à l'œil sur l'édition arabe et recopiés dans `web/lib/cours/sinistres.ts`), code de procédure civile et
  commerciale (version de 2010), code de l'arbitrage, COC, convention hors IDA de la FTUSA, SMIG 2026 d'après la presse,
  rapport annuel 2012 du CGA (incendie de 2010 à 2012). Quinze décisions de la Cour de cassation : numéro, date et principe
  affichés publiquement par Juridoc (`web/lib/cours/decisions.ts`) ; textes complets **non lus**, le chapitre le dit.
- **Partie « Vendre et servir »** (28/12/2026) : code des assurances (intermédiaires), arrêtés du 2 janvier 1993 et du
  8 août 2002, règlement CGA n° 03/2022, codes de déontologie des agents et des courtiers ; primes vie par réseau de vente,
  rapports annuels du CGA de 2015 à 2022 (le détail n'est plus publié ensuite). Marchés publics : décret n° 2014-1039 dans sa
  **version d'origine** en arabe (copie du JORT hébergée par lp.gov.lb), car le texte consolidé n'est pas accessible ici ;
  réforme annoncée par Business News le 15/12/2026. À revoir quand le nouveau décret paraîtra ;
- **Citation du chapitre conformité** : phrase courte d'Angel Mercado publiée sur LinkedIn, relevée sur une capture d'écran
  (décembre 2026), traduite, avec son texte anglais et le nom de son auteur ;
- **Partie « Diriger »** (28/12/2026) : code des assurances (articles 46 à 66 et 85 à 91), décision CGA n° 1/2016, règlements CGA
  n° 2/2018, 2/2025 et 3/2025, NC 27, code de l'IRPP et de l'IS, lois de finances 2025 à 2027 ; code des sociétés commerciales
  (version 2022, copie de chaexpert.com). Effectifs et charges de personnel 2025 : somme des **dix sociétés** qui publient les deux
  (2 452 personnes, 251,1 MD). Impôt ÷ bénéfice avant impôt : comptes publiés, 10 à 15 sociétés selon l'année. Loi n° 2025-9 (travail),
  décret n° 68 de 2026 et décret-loi n° 2023-17 (cybersécurité) : lus dans la **presse**, pas au JORT ; le livre le dit.
  Réassurance : exemple de reconstitution de Munich Re (2021) et articles d'Artemis sur les obligations catastrophe ;
- **Partie « Approfondir »** (28/12/2026) : probabilités et tableur, exemples fictifs. Le classeur
  `web/public/documents/classeur-grand-livre-assurance.xlsx` est produit par `web/scripts/cours/classeur.py` (données inventées,
  292 formules, recalculées par LibreOffice). Takaful : code des assurances (articles 201 à 217), arrêté du 15 mars 2022, règlement CGA
  n° 1/2022, et états financiers 2025 de **Zitouna Takaful** et d'**At-Takafulia** publiés par le CMF. Le lien entre le taux de wakala
  annoncé par Zitouna Takaful (28 %) et la commission observée (18,5 % des cotisations) n'est pas expliqué dans ses notes : le livre le dit.
  La comparaison des modèles de gestion est théorique ; purification et waqf sont des notions générales, sans texte tunisien ;
- **Monde et Solvabilité II** : directive 2009/138/CE lue article par article (100, 101, 104, 129, 138, 139, 144 et annexe IV) sur legislation.gov.uk, qui conserve les textes européens antérieurs à 2021 ; révision par EIOPA ; ACC (Nouvelle-Zélande), ministère des Finances (Japon), economie.gouv.fr (France), NAIC (États-Unis). Pages étrangères lues en partie par extraits de recherche. Le choc de 40 % sur les actions est un choix d'école ;
- **Microassurance** : Microinsurance Network, rapport 2024 (données 2023 déclarées volontairement) ; CGA, rapport 2022 ; Enda Tamweel, états financiers 2023 (CMF) ; Managers. Total tunisien : non disponible ;
- **Éthique** : Tversky et Kahneman 1992 (paramètre 0,69 repris de la littérature), Sydnor 2010, Gallagher, arrêt C-236/09, avis de retrait PNAS 2021. Aucun auteur n'est accusé ;
- **Demain** : Automated and Electric Vehicles Act 2018 (texte lu) ; règlement européen sur l'IA, annexe III ; plan 2026-2030 du CGA d'après Atlas Magazine. Les scénarios sont fictifs et signalés ;
- **Examen** : questions composées pour le livre ; chaque réponse renvoie à une section existante (contrôlé par test).
- **Textes** : code des assurances, arrêtés, circulaires et règlements du CGA de la rubrique Réglementation ; chaque
  encadré « Ce que dit la loi » mène au texte.
- **Chiffres réels** : FTUSA et CGA (rapports 2025 et antérieurs), états financiers d'ASTREE au 31/12/2025 (CMF), ACAPS,
  CNA et ONS. Copie figée au 27/12/2026 dans `web/content/cours/donnees.json`, `web/lib/cours/secteur2025.ts`,
  `astree2025.ts` et `pays2025.ts` : le cours commente ces valeurs et ne suit pas la collecte.
- **Exemples fictifs** : personnes, compagnies et montants inventés pour l'explication, marqués « chiffres fictifs ». La
  table de mortalité du chapitre « Assurance vie » est une table d'école, construite pour le cours.
- **Dessins** : la couverture et les 79 scènes sont dessinées par le code du projet (`web/components/cours/scenes/`),
  sans image extérieure. Personnages et enseignes sont imaginaires. Polices : Bricolage Grotesque et Source Serif 4 (licence OFL).
- **Termes arabes** : ceux des textes officiels ; à défaut, termes d'usage, signalés par un point dans le lexique du PDF.
- **Tarif automobile** : dernier barème publié par le CGA que nous ayons trouvé.
- **Conformité** : textes du CGA et loi n° 2015-26 de la rubrique Réglementation ; les articles 99, 103,
  108, 110, 127 et 140 ont été relus dans la version arabe modifiée en 2019. S'ajoute la loi organique n° 2004-63
  (données personnelles), lue sur le site de l'INS
  (https://www.ins.tn/sites/default/files/2020-04/Loi%2063-2004%20Fr.pdf). État de la réforme (projet n° 95/2025) :
  Business News, 18/02/2026, et allAfrica, 21/05/2026 ; aucune source ne confirme une adoption. Les poids et les seuils
  de la note de risque sont un exemple du cours, le CGA n'impose pas de méthode.
- **Comptabilité takaful** : arrêté du ministre des finances du 27 mars 2018 (NCT 43 et NCT 44). Le texte
  des deux normes n'a pas pu être lu : le lien de l'Ordre des experts-comptables (oect.org.tn) renvoie 404 et
  legislation.tn refuse la lecture automatique (non contournée). La section s'appuie donc sur ce qui a été lu : le
  règlement du CGA n° 1 de 2022, les états financiers 2025 de Zitouna Takaful et d'At-Takafulia publiés par le CMF, et
  la note du cabinet CKT (cktaudit.com) pour la date d'application (exercices ouverts à compter du 1er janvier 2018).
  Les écritures sont des exemples fictifs aux intitulés simplifiés ; aucun numéro de paragraphe n'est cité.

### Cours : traité de nomination, convention de courtage, audit, inspection, contrôle de gestion (27/12/2026)

- **Traité de nomination type** (FTUSA et SNAGAT, 1er octobre 2015, 15 pages scannées) :
  https://www.ftusanet.org/wp-content/uploads/2016/02/Trait%C3%A9-de-nomination-type.pdf, lu par OCR ; pages 10
  (cautionnement) et 13 (indemnité, 125 % et 235 %) relues sur l'image. Approuvé par le ministre des Finances le 31/12/2015.
- **Convention de courtage** : règlement du CGA n° 2/2022, comparé dans ses versions française et arabe.
- **Créances sur les intermédiaires** : décision du CGA n° 1/2021. **Audit et inspection** : NCT 27, paragraphes 19 et 20.
- **Contrôle de gestion** : aucun texte ne l'impose ; section pédagogique, chiffres fictifs signalés.
- **Répartition par gouvernorat** : l'annexe 2 des rapports du CGA ne la donne que pour les agents. Pour les courtiers,
  seul un effectif national est publié.

L'index des textes de loi, les affiches et les parcours n'ajoutent aucune source : ils sont tirés des chapitres. Les épisodes « Un an chez Jasmin » et les dossiers à résoudre sont fictifs (personnes, compagnie, montants), et présentés comme tels ; chaque règle appliquée renvoie à la section du livre qui cite sa source.

## Usage dérivé — cours : prime TTC, TUA et provisions sur créances ✅ (27/12/2026)

- **Taxe unique sur les assurances** (chapitre 5, section 5.7) : code des droits d'enregistrement et de timbre, édition 2026,
  articles 144 à 149 ; notes communes n° 16/2018 (6 % et 12 %, primes émises depuis le 1er janvier 2018, date d'émission,
  annulations) et n° 2/2008 (agricole et pêche). Le tableau par branche range sous « autres risques » ce que la loi ne nomme pas.
- **Contributions** : fonds de garantie des assurés, loi n° 2026-22, article 34 (3 DT, 30 DT, 3 DT par adhérent) ; 1 % non facturable, loi n° 2024-48.
- **Provisions sur créances** (chapitre « La comptabilité de l'assurance ») : décision du CGA n° 1 du 1er décembre 2021, articles 2 à 8, version française
  numérisée relue à l'œil ; exercices ouverts à partir du 1er janvier 2022. Taux dans `web/lib/cours/creances.ts`.
- **Recherche du cours** : index construit à la publication (`/cours-recherche.json`), aucun envoi des mots saisis.

## Usage dérivé — cours : vie d'une agence, coassurance et impôt en assurance vie ✅ (27/12/2026)

- **Avenants et ristournes** (5.10) : code des assurances, articles 8, 9 et 19 ; note commune n° 16/2018 (taxe des primes restituées,
  déduite du mois ou reportée) ; traité de nomination type, article 15 (restitution de la commission).
- **Paiement fractionné** (5.11) : code des assurances, article 11 (« une fraction de prime ») ; traité type, article 8. Les majorations sont fictives.
- **Feuille de caisse** (14.5) : traité type, articles 8, 9, 15 et 16, page 9 relue sur l'image ; retenue de 10 %, code de l'IRPP et de l'IS
  2026, article 52, I, a. **Impayé** (14.6) : code des assurances, articles 11, 14, 15 et 41. La lettre est un modèle du cours ; les relances avant
  et après l'échéance sont des conseils. **Mois complet** (14.7) : exemple fictif, taux réels.
- **Coassurance** (15.6) : norme comptable NC 28, paragraphes 6, 7, 15 et 25 ; terme arabe « التأمين المشترك » des statuts types. Aucun article du
  code ne l'organise ; la commission d'apérition est un usage, son taux est fictif.
- **Assurance vie et impôt** (12.7) : code de l'IRPP et de l'IS, édition 2026, articles 38, 39 et 44 ; notes communes n° 1/2021 et n° 20 sur la loi
  n° 2017-66. Calculs dans `web/lib/cours/agence.ts`, barème contrôlé contre les taux effectifs imprimés dans le code.
- **Impôt et créances impayées** (18.5) : code de l'IRPP et de l'IS, édition 2026, article 12, paragraphe 4 (action en justice, 50 % du bénéfice
  imposable, état détaillé, réintégration la troisième année) et article 48. Le procès-verbal de carence n'est cité ni par ces articles ni par la
  décision du CGA n° 1/2021 : le tableau est une lecture du cours, signalée comme telle.

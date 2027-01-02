# Observatoire Assurance Tunisie

Tableau de bord public, interactif, en français, en arabe et en anglais, des indicateurs du secteur de l'assurance en Tunisie : activité des compagnies, marché, Bourse, taux et contexte macroéconomique. Il s'actualise automatiquement chaque jour.

> Chiffres issus des publications officielles (CGA, FTUSA, CMF, BCT, INS, Bourse de Tunis), chacun relié à sa source. Site personnel et indépendant, sans lien avec ces institutions ; à titre d'information, sans valeur de conseil en investissement.

## État d'avancement

| Phase | Statut |
|---|---|
| 1 — Cadrage (plan, sources vérifiées, schéma) | ✅ |
| 2 — Collecte quotidienne (BCT, INS, sonde BVMT, alertes, CI) | ✅ code livré, première collecte réelle le 06/12/2026 |
| 3 — Collecte périodique (CMF, CGA, veille FTUSA) | ✅ code livré, historique CMF 2005–2026 chargé le 09/12/2026 |
| 4 — Front-end FR/AR (Next.js statique, 14 rubriques, graphiques, export CSV/XLSX/PNG) | ✅ code livré et testé (e2e + accessibilité) ; publication en phase 5 |
| 5 — Qualité et déploiement | 🟢 site en ligne depuis le 07/12/2026 : https://mohamed-ja.github.io/observatoire-assurance-tunisie/ — suivi des 7 jours d'autonomie en cours |

## Interface (refonte du 07/12/2026)

- Accueil « salle de contrôle » : carte du marché (parts CGA par société), indicateurs clés, dernières publications.
- Recherche globale `Ctrl+K` (pages et sociétés), en-tête avec le drapeau tunisien.
- Veille filtrable par texte, source, exercice et société ; filtres conservés dans l'URL (lien partageable).
- Veille en trois onglets : rapports annuels du secteur (CGA et FTUSA uniquement), états financiers (deux vues :
  dépôts au CMF, annuels et semestriels au 30/06, avec chiffres clés, un semestre étant comparé au semestre de
  l'année précédente et jamais mêlé aux séries annuelles ; rapports annuels des sociétés, publiés au CMF ou sur
  leur site) et indicateurs trimestriels du CMF (2005–2026, chiffres clés) ; chaque
  document est listé, lu ou non, avec son lien officiel ; lien direct vers un onglet (`#etats-financiers`,
  `#indicateurs-trimestriels`).
- Comparateur ouvert à toutes les sociétés (jusqu'à 8 à la fois), bases CGA (toutes) et CMF (sociétés cotées), classement.
- Bandeau animé des logos (toutes de même taille, classées par part de marché, pause et flèches), chaque logo menant au site officiel.
- Annuaire des compagnies avec logos ; animations sobres, désactivées si le système demande moins de mouvement.

## Fonctions avancées (09/12/2026), toutes gratuites

Aucun service payant, aucun compte, aucune IA externe : tout est calculé à la construction du site ou dans le
navigateur du visiteur.

- **Nouveautés** (`/fr/nouveautes/`) : journal des documents officiels détectés et des chiffres corrigés par un
  document plus récent ; sociétés suivies et « nouveau depuis votre dernière visite » (gardés dans le navigateur) ;
  **flux d'alertes Atom** (`/flux/fr.xml`, un flux par société) à brancher sur un lecteur de flux ou un service
  gratuit flux → courriel. **Alertes par société** : la fiche de chaque société qui a un flux propose « Être prévenu
  des nouveaux documents » (guide présélectionné, `?alerte=<id>`) ; les sociétés suivies s'abonnent en une fois par
  un fichier **OPML** téléchargé (Feedly, Inoreader), sans compte ni donnée envoyée au site.
- **Citer l'observatoire** (`/fr/citer/`) : données, graphiques et textes sous licence **CC BY 4.0** (ce qui est
  couvert et ce qui ne l'est pas : documents d'origine, logos des sociétés, fond de carte), citations prêtes à copier
  (texte FR/AR/EN, BibTeX, RIS ; version = date de la dernière collecte), exemple de chiffre cité avec sa source, et
  **kit presse** (présentations courte et longue FR/AR/EN, chiffres clés sourcés, logo et image d'aperçu, contact).
  `CITATION.cff` à la racine : GitHub affiche « Cite this repository ». archivage Zenodo avec DOI
  permanent [10.5281/zenodo.25507194](https://doi.org/10.5281/zenodo.25507194) (toutes les versions ; description dans
  `.zenodo.json`, procédure dans `docs/RUNBOOK.md`).
- **Tableaux de bord** (`/fr/tableaux-de-bord/`) : 1er semestre (états au 30/06, comparés au S1 N-1),
  trimestres seuls et **12 mois glissants** avec variation sur un an, **signaux inhabituels** (score z sur
  l'historique, variation sur un an, valeur négative ; chaque signal renvoie au PDF) et **notation multicritère
  non officielle** dont l'utilisateur règle les poids (ROE, ratio combiné, marge de solvabilité, couverture,
  marge, croissance).
- **Version anglaise** (`/en/`) : toutes les rubriques, rendues par les mêmes composants que le français et l'arabe
  (`web/app/[locale]/`). Traduction de l'observatoire, à titre d'information : les textes de loi, les titres officiels,
  les extraits de rapports et la voix de la vidéo du mois restent dans leur langue d'origine et portent l'attribut
  `lang` correspondant. L'assistant et les questions en langage courant de la page SQL comprennent aussi l'anglais.
  Textes : clé `en` de chaque dictionnaire `web/lib/i18n*.ts` ; libellés des données (branches, ratios, postes, taux,
  séries) : `web/lib/data-labels.ts` ; fiches du code des assurances : `web/lib/code-provisions-en.ts`.
- **Assistant FR/AR** (`/fr/assistant/`) : questions libres en français, en arabe ou en derja (« Résultat comar »,
  « comparer star et astree », « quelle compagnie est la plus rentable », « ارباح كومار », « et en 2023 ? »).
  L'analyse se fait dans le navigateur, sans IA ni service payant (`web/lib/assistant.ts`, lexique dans
  `assistant-lexicon.ts`) : tolérance aux fautes de frappe (distance d'édition), synonymes, préfixes arabes collés,
  sociétés, gouvernorat, indicateur (postes et 22 ratios des états financiers, indicateurs trimestriels, marché par
  branche, parts de marché, HHI, agents, taux BCT/INS, Bourse), années, trimestre, semestre et intention (valeur,
  classement, comparaison en tableau, évolution, définition avec formule). Les questions de suite reprennent le
  contexte. Les données viennent d'un fichier statique `/donnees/assistant.json` construit au build. Chaque réponse
  cite sa source ; si les données ne répondent pas, les passages les plus proches des rapports CGA / FTUSA sont
  proposés, et une question hors sujet ne reçoit jamais de chiffre inventé.
- **Recherche plein texte** dans les 36 rapports annuels CGA / FTUSA (onglet « Recherche dans les rapports » de
  la Veille), avec la page du PDF, et **synthèse automatique extractive** de chaque rapport.
- **Agents** : densité pour 100 000 habitants (population INS, RGPH 2024) et lecture animée des exercices.
- **Intermédiaires et experts** (page Agents) : agents, bureaux de courtage, producteurs d'assurance vie, experts et
  commissaires d'avaries de 2008 à 2024, d'après le rapport annuel du CGA (page citée pour chaque exercice ;
  contrôles : chapitre = annexe, total = somme, agents = tableau par gouvernorat). Le CGA ne publie pas de liste
  nominative des courtiers.
  Vue « Relief 3D » : chaque gouvernorat monte en proportion de sa valeur (SVG calculé dans le navigateur,
  sans bibliothèque 3D), rotation au curseur, mêmes couleurs, sélection au clavier ; `?vue=3d` dans l'adresse.
- **Accessibilité** (menu Apparence) : **contraste élevé, actif par défaut** et désactivable (encres plus foncées, bordures
  nettes, liens soulignés, focus épais ; séries des graphiques à 3:1 au moins ; dans le Benchmark, la société garde sa couleur
  et la référence est hachurée) et **texte simplifié** (lettres plus grandes, espacement plus large, encadré
  « En clair » qui explique chaque page principale en mots simples, en français et en arabe). Réglages gardés sur l'appareil.
- **Référencement** : chaque page déclare son adresse canonique et sa version dans l'autre langue (hreflang FR/AR), une description et une image d'aperçu propre à sa rubrique (`public/og/<rubrique>-<langue>.jpg`, 1200 × 630, sans chiffres ; à régénérer avec `node scripts/og-images.mjs` quand une rubrique est ajoutée ou renommée). Plan du site `/sitemap.xml` (toutes les pages, sociétés et textes réglementaires, FR et AR) ; données structurées schema.org (`WebSite` et `Dataset` avec les fichiers de `/donnees/`) sur l'accueil et la page « Données ouvertes », pour Google et Google Dataset Search.
- **Partage et export** : bouton « Partager cette vue » (l'adresse garde la société, l'exercice et l'onglet),
  export **PNG** de chaque graphique (titre, légende et source inclus), CSV et Excel des tableaux.
- **Application installable** (PWA) : ajout à l'écran d'accueil, pages déjà consultées lisibles hors connexion.
- **Mise à jour en un clic** : le site compare sa version à `version.json` (écrit à chaque construction) au chargement, au retour sur l'onglet et toutes les 5 minutes ; quand une version plus récente est publiée, une carte « Nouvelle version disponible » propose « Mettre à jour » (mémoire du site vidée, page rechargée depuis le serveur), sans Ctrl+F5.
- **Fiche PDF d'une page par société** (FR/AR) : primes émises, part, rang et 12 exercices (FTUSA), répartition par branche, 11 ratios clés comparés au secteur et aux repères du cours (états financiers CMF), indicateurs boursiers, sources cliquables. Imprimée pour chaque société pendant la publication (`scripts/company-sheets.mjs`) ; la publication échoue si une fiche dépasse une page A4.
- **Dossier de réunion** (FR/AR/EN, `/compagnies/<id>/dossier/`, `lib/dossier.ts`) : trois pages A4 par société : l'essentiel, la comparaison avec les compagnies voisines au classement FTUSA, les points à surveiller et les points forts (au moins deux signes sur trois : repère, évolution, écart au secteur ; règle écrite sur la page), place pour les notes, sources. PDF produits avec les fiches.
- **Depuis votre visite** (accueil) : publications, corrections, actualités et taux changés depuis la visite précédente (`lib/visit.ts`, `/donnees/visite.json`) ; **Mes seuils** (Nouveautés → Mes sociétés) : une limite sur un chiffre, signalée à l'accueil quand une publication la franchit (`lib/thresholds.ts`, `/donnees/seuils.json`). Tout reste sur l'appareil, sans courriel ni notification.
- **Partage** : QR code de la vue avec ses filtres (`lib/qr.ts`), carte image d'un chiffre clé avec sa date et sa source (`lib/share-card.ts`).
- **Export PowerPoint / Excel d'une sélection** (page « Mon tableau de bord », FR/AR/EN) : cochez les sociétés épinglées et le contenu (synthèse, primes et parts par année, ratios comparés au secteur, une diapositive par société) ; le fichier est fabriqué dans le navigateur — présentation `.pptx` avec graphiques natifs modifiables (pptxgenjs) ou classeur `.xlsx` (write-excel-file) à plusieurs feuilles, droite-à-gauche en arabe — à la même charte que le Benchmark (`web/lib/charte-fichiers.ts`) : couverture, sommaire cliquable, logo et couleurs de la société choisie ; avec plusieurs sociétés, charte de l'observatoire et chaque société à ses couleurs sur sa diapositive et ses colonnes — avec une diapositive / feuille « Sources » (liens vers chaque rapport FTUSA et état financier CMF). Une valeur absente reste une case vide ou « non disponible ».
- **Outils des graphiques** (bouton « Outils » à côté de « PNG », FR/AR/EN) : **graphiques reliés** (toucher une compagnie ou une branche la met en couleur sur tous les graphiques de la page, `lib/chart-focus.ts`) ; **notes** fléchées posées sur un point, gardées sur l'appareil (`oat.notes`) et reprises dans l'image PNG (`lib/chart-notes.ts`) ; **« Dessinez la suite »** : la fin d'une série publiée est cachée, le visiteur la trace, puis la vraie courbe et l'écart moyen s'affichent (`lib/chart-guess.ts`, séries d'au moins cinq valeurs, estimations exclues).
- **Phrase de tendance sous chaque graphique dans le temps** (FR/AR) : écrite automatiquement à partir des seuls points tracés — première et dernière valeur, variation (en points pour un taux, en écart absolu si la valeur de départ est négative), croissance annuelle moyenne, plus haut et plus bas, dernière variation, années sans donnée ; total et part principale pour les barres empilées ; plus forte hausse et plus forte baisse quand plusieurs séries sont comparées. Les estimations ne sont jamais prises en compte (`lib/trend.ts`).
- **Mon tableau de bord** (FR/AR) : épinglez une société (depuis sa page ou la liste) ou n'importe quelle vue avec ses filtres (bouton « Épingler cette vue » sous chaque titre) ; la page « Mon tableau de bord » les réunit avec primes, part, rang, évolution, ROE, ratio combiné et courbe sur 12 ans (FTUSA, CMF). Ordre modifiable, export et import d'un fichier JSON ; tout reste dans le navigateur (`localStorage`), rien n'est envoyé.

## Duel, fusion et variations (22/12/2026)

- **Duel** (`/duel/`) : deux compagnies ou groupes, critère par critère (`web/lib/duel.ts`), sans pondération ; un chiffre
  manquant retire le critère. Feuille A4 (`/duel/fiche/`) à enregistrer en PDF depuis le navigateur.
- **Simulateur de fusion** (`/fusion/`) : addition des chiffres publiés (`web/lib/fusion.ts`), jamais une prévision. Un poste
  absent chez l'une des deux compagnies donne « non disponible » ; l'indice HHI de départ est celui déjà publié.
- **Pourquoi ce chiffre a changé ?** (`/pourquoi/`) : décomposition exacte d'une variation par branche ou par compagnie
  (`web/lib/why.ts`), en cascade ; liens « Pourquoi ? » à côté des variations.

Pages en français, arabe et anglais, sans nouvelle source ; textes dans `web/lib/i18n-duel.ts`.

## Copilote vocal et ville 3D (22/12/2026)

- **Copilote** (bouton rond de toutes les pages, et page Assistant) : `web/lib/copilot.ts` reconnaît les ordres (ouvrir, comparer,
  fusionner, expliquer une variation, se taire) ; toute autre phrase va à `web/lib/copilot-brain.ts`, partagé avec `/assistant/`.
  Il combine les données publiées : avis sur une compagnie, seuils, sommes et écarts, évolutions, comptes d'une branche,
  code des assurances, vocabulaire, pays voisins. Il répond dans la langue de la question (français, arabe, tunisien, anglais)
  et garde le fil (« et la COMAR ? »). Un mot important non reconnu : il dit qu'il ne sait pas et propose des questions voisines.
  Ce sont des règles, sans IA payante ni serveur. En option (« Compréhension avancée », bouton du copilote et de la page Assistant, une seule activation), le modèle de sens
  `multilingual-e5-small` (MIT, 118 Mo, téléchargé après un clic) rapproche une phrase familière de l'une des 48 questions types
  de `tools/semantique/copilote-exemples.json` ; le moteur répond ensuite, et la question comprise est affichée. Le modèle ne
  rédige rien. Sous 40 % de confiance, le visiteur choisit parmi trois questions. Après toute modification des exemples :
  `cd tools/semantique && node build-copilote.mjs` (`web/lib/copilot-ai.ts`, `web/public/semantique/copilote.json`). `tests/unit/copilot-brain.test.ts` vérifie que chaque question proposée a une réponse.
  Voix et dictée : fonctions du navigateur ; parmi les phrases entendues, la plus compréhensible est retenue. Mains libres :
  le micro se rouvre après la réponse et s'arrête au premier silence. La voix s'arrête quand le visiteur change de page.
- **Ville 3D** (`/ville/`) : un immeuble par compagnie, hauteur proportionnelle aux primes émises (FTUSA), même échelle
  et même parcelle pour toutes les années (`web/lib/city.ts`, scène three.js dans `city-scene.ts`). Promenade au clavier,
  au doigt ou avec un casque WebXR ; tableau équivalent sous la scène, avec l'évolution des primes sur un an (calculée
  seulement si l'exercice précédent est publié). Les anciennes adresses `/galaxie/` et `/realite-augmentee/` y mènent.

## Douze espaces et pages en onglets (23/12/2026)

- **Menu** : les rubriques sont réunies en douze espaces (marché, compagnies, comparer, branches, analyse, prévoir, bourse
  et taux, agents, réglementation, actualités, assistant, apprendre), définis une seule fois dans `SPACES` (`web/lib/nav.ts`).
  Les outils avancés (graphiques, SQL, données à une date, présentation, salle de contrôle) sont à part (`NAV_TOOLS`).
  Chaque page montre en haut les pages de son espace, en boutons tous visibles (`components/space-tabs.tsx`).
- **Rubriques réunies** : le comparateur est un onglet du duel, le copilote est sur la page Assistant, le simulateur est un
  onglet des projections et « Mon tableau de bord » un onglet des tableaux de bord. Les anciennes adresses (`/comparateur/`,
  `/copilote/`, `/simulateur/`, `/mon-tableau/`) redirigent en gardant leurs paramètres (`components/moved.tsx`).
- **La semaine en bref** (haut des Actualités, `lib/press-week.ts`) : publications des sept derniers jours et texte à copier pour LinkedIn ou WhatsApp ; sous chaque nouvelle, chiffres publiés de la compagnie et chapitre du Grand Livre (`lib/press-context.ts`). **Opérations en cours** (Calendrier, `lib/operations.ts`) : étapes datées d'une opération annoncée, chacune avec sa source.
- **Actualités du secteur** (`/actualites/`, `components/press-wall.tsx`) : nouvelles de la FTUSA et du CGA, communiqués des assureurs publiés par le CMF, et distinctions et publications des compagnies, courtiers et cabinets (`data/reference/actualites_societes.json`), avec photo, extrait
  et lien vers l'article, relevées deux fois par jour (`oat actualites`) ; la dernière est rappelée sur l'accueil.
- **Pages longues** : une partie affichée à la fois (`components/page-tabs.tsx`). Si les onglets
  dépassent l’écran, « Tout voir » les déplie (`components/view-tabs.tsx`). L'adresse garde la partie ouverte
  (`?onglet=…`) ; une ancre ou le paramètre d'un ancien lien ouvre la bonne partie. Les parties masquées restent dans le HTML,
  donc visibles des moteurs de recherche. Les longues listes sont paginées (`components/ui/pager.tsx`, `components/ui/paged-table.tsx` pour les tableaux de référence).

## Laboratoire : huit fonctions (23/12/2026)

- **Détecteur de faux chiffres** (`/verifier/`, `web/lib/factcheck.ts`) : chaque nombre d'un texte collé (fr, ar, en) est rapproché
  d'un fait publié : confirmé, ne correspond pas, invérifiable. Règles, sans IA ; le texte reste dans le navigateur.
  **Photo d'un document** : l'image est lue dans le navigateur (Tesseract.js, français, arabe, anglais, copié dans `public/ocr/` par
  `scripts/copy-ocr.mjs`), ombres aplanies, quadrillages effacés et photos tournées redressées (`lib/photo-clean.ts`) ; le texte est proposé pour relecture, jamais vérifié
  sans elle ; la photo n'est ni envoyée ni gardée. **Tableaux** (photo, ou copie d'Excel) : chaque valeur est lue avec sa ligne et sa colonne.
- **Test de résistance** (`/resistance/`, `stress.ts`) : chocs réglables sur les comptes publiés ; le choc de sinistres ne porte que sur la non-vie.
- **Calcul à rebours** (`/rebours/`, `goal.ts`) : rythme à tenir pour un rang, une part ou un ratio.
- **Détective du marché** (`/detective/`, `detective.ts`) : neuf règles à seuils publiés ; un dossier n'est jamais une accusation.
- **Voyage d'un dinar** (`/dinar/`, `dinar.ts`) : emploi des primes, d'après les comptes ; les sociétés sans impôt publié sont hors total.
- **Dirigez une compagnie** (`/dirigeant/`, `manager.ts`) : jeu de cinq ans ; départ publié, règles inventées et affichées.
- **Mes chiffres face au marché** (`/mes-chiffres/`, `my-figures.ts`) : fichier `.xlsx` ou `.csv` lu dans le navigateur, jamais envoyé.
- **Lisible par les IA** (`/donnees-ouvertes/#ia`, `ai-pages.ts`) : `/llms.txt`, `/llms-full.txt`, `/ia/compagnie-<id>.md` et un serveur
  MCP local sans dépendance (`web/public/ia/serveur-mcp.mjs`). Essai : `OBSERVATOIRE_URL=http://localhost:4321 node web/public/ia/serveur-mcp.mjs`.

Textes : `web/lib/i18n-lab.ts` et `i18n-lab2.ts`. Tests : `lab.test.ts`, `lab2.test.ts`.

## Benchmark (17/12/2026)

Rubrique « Benchmark » (FR/AR) : on choisit une compagnie ou un groupe (vision consolidée sans élimination) et
l'exercice (depuis 2022), assureurs directs seulement (le réassureur Tunis Re est exclu) ; chaque indicateur est comparé au marché, à la même catégorie, au top 5 ou à des
concurrents choisis : valeur, référence pondérée, écart, rang, bande de positionnement et lien vers la page du
document source. Rubriques au plan du benchmark de référence : S/P brut et net par branche (et net vie et global), rendement des
placements, rentabilité comparée (ROE, marge nette ou ROR, croissance), taux d'IS, résultat technique par branche, créances / PE,
actifs corporels et incorporels / fonds propres, effectifs, croissance des effectifs, masse salariale, coût moyen par salarié, part du personnel dans les charges et primes par salarié (notes des états financiers, effectif du CGA en repli), actifs immobilisés bruts / fonds propres avant affectation, puis ratio combiné, taux de cession, comptes avant et après cession par branche,
parts de marché par branche et marge de solvabilité (estimation, formule réglementaire affichée). Points
d'attention générés automatiquement. Couleurs tirées du logo de la compagnie (principale et, s'il y en a une, secondaire : bleu et rouge pour BH
Assurance). Mise à jour automatique avec la collecte.
**Rapport d'analyse** : pour une compagnie ou pour toutes, en Word, PDF, PowerPoint et Excel, en français, arabe ou anglais : synthèse,
décomposition de la rentabilité, évolution, rang, écart à la référence, branches, réassurance, placements, points d'attention et
méthode (moteur : `web/lib/rapport.ts` ; page à imprimer : `/benchmark/rapport/?e=c4&y=2024`). Une valeur absente porte sa raison :
« sans objet », « non publié » ou « ND ».
Le Word, le PDF, le PowerPoint et l'Excel portent la charte de la compagnie choisie : logo, couleurs du logo, couverture dessinée à partir du poids réel de ses branches
(`web/lib/rapport-charte.ts`). La couverture précise que le document est établi par l'observatoire et n'est ni émis ni validé par la compagnie.
**Choix de la formule** : cinq définitions au choix (participation aux bénéfices en vie, placements nets ou bruts, solde financier,
produits nets ou produits bruts, capitaux propres moyens ou de fin d'exercice, cession sur primes acquises ou émises) ; tout le benchmark est
recalculé avec les mêmes montants publiés (`web/lib/benchmark-formules.ts`), et l'adresse garde le choix (`?f=vie.avec`).
**Créer une filiale vie** (`/fusion/?onglet=filiale`) : l'inverse de la fusion. Les comptes publiés d'une compagnie mixte sont partagés entre la société
mère et sa filiale ; trois hypothèses visibles seulement (capital apporté, dividende, taux d'impôt réellement supporté) (`web/lib/filiale-vie.ts`).
**Comparer mon fichier Excel** : un benchmark déposé (.xlsx ou .csv) est lu sur l'appareil, sans envoi ; chaque nombre est situé par les titres de
sa ligne et de sa colonne (compagnie, exercice, indicateur, branche), puis comparé à l'observatoire. Chaque écart reçoit sa cause probable : autre
définition, autre exercice, autre périmètre, signe, unité, arrondi, ou « à vérifier » (`web/lib/benchmark-fichier.ts`).
**Preuve du calcul** : un clic sur une valeur montre chaque montant, sa page dans le document officiel et le calcul écrit en entier.
Un bouton ⓘ explique chaque indicateur en mots simples dans le benchmark et le duel (textes : `web/lib/ind-hints.ts` ; un
test vérifie qu'aucun indicateur publié n'est sans explication).

## Apprendre l'assurance (18/12/2026)

Rubrique « Apprendre l'assurance » (FR/AR, menu « Rubriques », thème « Comprendre ») :
- **Le Grand Livre de l'Assurance** (onglet Cours, 28/12/2026) : 79 chapitres en français (et un classeur d'exercices Excel, `web/public/documents/classeur-grand-livre-assurance.xlsx`), du premier contrat aux comptes de la compagnie, avec exemples
  chiffrés, figures, simulateurs, exercices corrigés et textes tunisiens ; termes techniques traduits en arabe et en
  anglais. Une page par chapitre (`/apprendre/cours/<id>/`) et un PDF complet (`web/public/documents/cours-assurance-tunisie.pdf`).
  **Questions-réponses** (`/apprendre/cours/questions/`, `web/content/cours/questions/`) : plus de 500 questions en 13 thèmes, chacune
  avec une réponse courte et la section qui l'explique ; elles répondent aussi dans la recherche du livre et forment une annexe du PDF.
  **Lettres et fiches** (`/apprendre/cours/modeles/`, `web/content/cours/modeles/`) : 40 lettres à remplir (aperçu, copie, impression ; rien n'est
  envoyé ni enregistré) et 26 fiches de contrôle à cocher (coches gardées sur l'appareil), trouvées aussi par la recherche du livre et reprises en annexe du PDF.
  **Lexique et textes de loi** (`/apprendre/cours/lexique/`, `web/content/cours/lexique.ts` et `textes.ts`) : les termes en trois langues avec leur
  définition, et l'index de chaque article de loi cité, lu automatiquement dans les chapitres. « article 11 » tapé dans la recherche du livre donne
  toutes les sections qui en parlent. L'index est aussi une annexe du PDF.
  **Une partie par fichier** : `npm run build` découpe le PDF complet (`web/scripts/cours/tomes.mjs`, pages dans `web/content/cours/tomes.json`) ;
  ces fichiers ne sont pas versionnés.
  **Un an chez Jasmin** (`web/content/cours/jasmin.ts`) : un épisode par chapitre, dans une compagnie inventée ; **parcours par métier et dossiers à
  résoudre** (`/apprendre/cours/parcours/`, `web/content/cours/parcours.ts` et `dossiers.ts`), calculs refaits par `web/tests/unit/cours-pratique.test.ts` ;
  **une affiche par chapitre** (`web/scripts/cours/affiches.tsx`, essentiel, formule, termes et QR code), mise en page par `construire.mjs --affiches`
  dans `public/documents/affiches-grand-livre.pdf`, puis découpée par `npm run build`.
  **Une fiche de révision par chapitre** (`web/scripts/cours/fiches.tsx`) : une page A4 avec l'essentiel, toutes les formules, les pièges, un calcul et les mots ;
  `construire.mjs --fiches` la met en page dans `public/documents/fiches-grand-livre.pdf`, puis `npm run build` la découpe.
  **Version pour les réseaux** (82 pages, un résumé par chapitre) : `node scripts/cours/linkedin.mjs <journal de construire.mjs> <fichier>`.
  Contenu : `web/content/cours/` ; calculs : `web/lib/cours/` ; affichage : `web/components/cours/`. Le cours est une
  **édition** : ses phrases commentent les chiffres figés de `content/cours/donnees.json` et ne suivent pas la collecte
  quotidienne. Après une modification, refaire le PDF depuis `web/` : `node scripts/cours/construire.mjs <dossier temporaire>`,
  puis copier le seul PDF dans `public/documents/`. Les dessins d'ouverture sont du code (`components/cours/scenes/`) : la même
  commande en tire les images du site (`web/public/cours/<id>.webp`). Les tests (`tests/unit/cours.test.ts`) contrôlent la numérotation, les
  renvois, les articles cités, les corrigés et les chiffres.
  **Recherche par mots-clés** dans l'onglet Cours et dans chaque chapitre (`web/lib/cours/recherche.ts`) : accents, pluriels,
  sigles, arabe et anglais ; « Affiner la recherche » choisit une partie, un type de contenu ou les mots exacts. Après toute modification du cours, refaire le PDF : `scripts/cours/construire.mjs` met aussi à jour
  les pages du PDF citées par la recherche (`web/content/cours/pages-pdf.json`).
  Suivi personnel (31/12/2026) : cartes de révision tirées des questions-réponses (une carte sue revient après 1, 3, 7, 16 puis
  35 jours), reprise de lecture et chapitres lus. Tout reste sur l'appareil (`web/lib/cours/memoire.ts`).
  Question du jour (`web/content/cours/jour.ts`, `web/lib/cours/jour.ts`) : une par jour, la même pour tous, tirée de l'examen, des définitions et des
  erreurs fréquentes du livre, avec l'explication, la section à relire et une série de jours ; plus de huit mois sans répétition.
  Passages surlignés et notes, à télécharger en Word (`web/lib/docx.ts`) ; attestation en PDF à partir de 35 bonnes réponses sur 50.
  Calcul de délais (`web/lib/delais.ts`, page « Code des assurances : l'essentiel ») : douze situations, la date limite, l'article et un fichier d'agenda.
  Prime de responsabilité civile (`web/lib/prime-rc.ts`, page Branche automobile) : les six usages de la circulaire n° 1/2017, bonus-malus, taxes et fonds.
  Calcul d'indemnité (chapitre 6 du Grand Livre) : vétusté, règle proportionnelle, franchise et plafond, chaque ligne expliquée.
  Mots expliqués sur toutes les pages : terme souligné en pointillé, définition au survol ou au toucher, lien vers la section du Grand Livre, liste en bas de page (`web/content/cours/mots.ts`, `web/components/mots.tsx`).
  Note de réunion en Word (`web/lib/note-reunion.ts`) : une compagnie ou une branche, deux pages au plus, phrases, chiffres, questions neutres et sources ; boutons sur les fiches et les pages de branche, choix libre dans Rapport mensuel.
  Records du secteur (`web/lib/records.ts`), onglet de la page Marché : recherchés dans tout l'historique publié à chaque construction du site.
- **Glossaire** de 52 termes (prime émise et acquise, S/P, ratio combiné, provisions techniques, ROE, réassurance,
  marge de solvabilité, takaful, HHI, pénétration…), avec recherche sans accents ni casse ou par sigle. Chaque terme
  donne sa formule, renvoie à la rubrique du site où il est utilisé et aux termes liés. Certains termes ont un
  **exemple réel** tiré des chiffres publiés (FTUSA, agrégat des états financiers), avec sa source ; un exemple dont
  la valeur manque n'est pas affiché.
- **Étude guidée d'une compagnie** (onglet Exercices, `web/lib/etude.ts`) : les comptes publiés d'une compagnie avec la page de chaque montant, jusqu'à huit
  ratios à calculer (formules du Benchmark), une correction pas à pas qui reconnaît l'erreur commise (primes émises au lieu d'acquises, moyenne oubliée…),
  la médiane des compagnies et une lecture d'ensemble. Un ratio dont un montant n'est pas publié est laissé de côté. Étapes réussies gardées sur l'appareil.
- **Exercices** : cinq calculs différents (S/P, ROE, croissance des primes, part de marché, première compagnie) tirés
  au hasard parmi les deux derniers exercices des états financiers et le dernier classement de la FTUSA. Une donnée
  n'est retenue que si chacun de ses postes a sa valeur et son document source, cité sous la question avec sa page.
  Correction à 0,5 point près, explication du calcul, score, « Nouvelle série ».

## Assurance et PIB (18/12/2026)

Sur la page Marché, la carte « Pénétration recalculée avec le PIB de l'INS » divise les primes émises (FTUSA) par le
PIB nominal aux prix courants publié par l'INS (comptes de la Nation, base 2015, 2015-2024), à côté du taux cité par la
FTUSA. Les deux taux diffèrent (par exemple 2,15 % contre 2,50 % en 2021) : la FTUSA ne précise pas le PIB qu'elle
utilise, la carte le dit. Chaque PIB garde son édition, sa page et son statut (définitif, semi-définitif, provisoire).
Mise à jour annuelle : `python -m oat.cli pib`.

## Algérie (18/12/2026)

La page « Tunisie, Maroc et Algérie » (anciennement « Tunisie et Maroc ») a une section « Algérie : le marché et les comparaisons à trois » : chiffre d'affaires du marché algérien de 2013 à 2025,
lu dans le tableau 1 des notes de conjoncture du quatrième trimestre du Conseil National des Assurances (cna.dz).
2013 vient de la note 2013, dont la couche texte est brouillée : sa page est relue par OCR et gardée parce que ses
sommes se vérifient. Avant 2013, rien n'est repris : les notes 2006-2011 ne donnent en tableau que le quatrième
trimestre seul, les totaux de la note 2012 ne font pas la somme de leurs lignes, la note 2014 n'a pas les acceptations
(motifs enregistrés dans `exercices_ecartes` du fichier de référence). Depuis 2014, la section montre aussi la
production des assurances de dommages par branche (automobile, IRD, agricole, transport, crédit ; total égal aux
dommages du tableau 1) et une structure comparée des trois marchés en quatre groupes approchés (automobile, transport,
personnes = vie + santé, autres dommages), et, depuis 2015, les sinistres réglés (indemnisations) avec leur rapport
aux primes directes ; les chiffres que le CNA signale estimés ou incomplets sont marqués. Une carte compare enfin les
trois marchés sur les prestations réglées non-vie rapportées aux primes non-vie (CGA, ACAPS, CNA ; méthode dans
`docs/SOURCES.md`). Une dernière carte donne les parts de marché des sociétés algériennes (production de chaque
société lue dans le rapport annuel « L'assurance algérienne en chiffres » du CNA), avec HHI et part des trois
premières : une section n'est gardée que si chaque part recalculée retrouve à 0,1 point la part publiée par le CNA
(dommages 2021-2022, personnes 2023-2024) ; les autres sont listées avec leur motif.
Chaque exercice garde la note et la page d'où il vient ; un exercice repris révisé par la note suivante prend la valeur
révisée. Les sommes sont contrôlées à la lecture (marché direct = dommages + personnes + Takaful ; total = direct +
acceptations + Ré-Takaful). Montants en dinars algériens, jamais convertis : la comparaison avec la Tunisie et le Maroc
se fait par un indice base 100 et par le taux de pénétration (chiffre d'affaires du CNA / PIB nominal de
l'Office National des Statistiques, base 2001, 2014-2024 ; calculé par l'observatoire, à côté des taux publiés par la
FTUSA et l'ACAPS). La collecte automatique relit chaque semaine les listes de publications du CNA et ne
retélécharge les documents que si une nouvelle note ou une nouvelle édition paraît ; le PIB de l'ONS, aux éditions
fixées dans le code, se met à jour à la main : `python -m oat.cli algerie` (CNA puis ONS). L'Égypte et la Côte d'Ivoire ne
sont pas intégrées (sites officiels inaccessibles d'ici, ou chiffre récent seulement dans la presse).

## Données à une date (18/12/2026)

La rubrique « Données à une date » (`/fr/millesimes/`, `/ar/millesimes/`) montre chaque chiffre tel qu'il était publié
à un jour choisi. Le collecteur garde toutes les versions d'une valeur (table `observations`, colonnes `version`,
`date_publication`, `remplace_par`) ; l'export `millesimes.json` en tire, pour les indicateurs trimestriels et cinq postes des
états financiers du CMF, la suite des valeurs successives avec la date officielle du document, le document et la page.
La page compare la valeur publiée à la date avec la valeur actuelle (écart en MDT, date de la correction, lien vers chaque
document) et liste les dernières corrections. Une valeur reprise à l'identique par le document suivant n'est pas une
nouvelle version. Le fichier est aussi servi en données ouvertes (`/donnees/millesimes.json`).

## Tests visuels automatiques (18/12/2026)

À chaque contrôle et à chaque publication, les 31 rubriques sont ouvertes en français et en arabe, en thème clair
et sombre, sur ordinateur et sur mobile. La publication échoue si une page défile à l'horizontale,
si un élément sort de l'écran, si une image est cassée, si deux liens ou boutons se recouvrent ou si une erreur
JavaScript survient. Ces règles ne dépendent pas des chiffres et restent valables quand les données changent.
L'en-tête et la barre d'onglets mobile, qui ne dépendent pas des données, sont en plus comparés au pixel près à des
captures de référence (`web/tests/e2e/visuel.spec.ts-snapshots/`), avec les polices IBM Plex fournies
avec le site pour que le rendu soit le même sur toutes les machines. Un test casse volontairement une page pour
vérifier que le contrôle la repère. En cas d'échec, les captures sont jointes au rapport de la CI et écrites
dans son journal (base64). Les captures de référence sont celles produites par la CI elle-même : le lissage du texte
varie légèrement d'une machine Linux à l'autre, et c'est l'environnement de la CI qui fait foi.

## Fonctions ajoutées le 11/12/2026

- **Tableau de bord du 1er semestre plus complet** : le lecteur des états financiers (v5) lit désormais les
  états semestriels de BNA, STAR, Maghrebia et BH qui étaient refusés (capitaux propres hors modèle, codes coupés,
  colonne mal alignée, signes moins typographiques, espaces mal placés dans les nombres), toujours avec les mêmes
  contrôles comptables. La page explique que seules les sociétés cotées publient ces états, liste les états
  publiés mais non validés avec leur PDF, et sort du graphique une société sans primes lues (Tunis Re). La
  relecture a aussi corrigé des comptes annuels publiés à tort (STAR 2023, COMAR 2020 à 2022, LLOYD 2017 à 2021).
  Détails : `docs/SOURCES.md`, S18.

- **Profils des compagnies** (page « Marché », et une phrase sur la fiche de chaque société) : chaque compagnie
  est classée selon le poids de ses branches dans son chiffre d'affaires, par six règles publiées et appliquées
  dans l'ordre (spécialiste vie ≥ 80 % ; crédit et export ≥ 80 % ; à dominante vie 50–80 % ; automobile
  dominante ≥ 50 % ; santé forte ≥ 30 % ; sinon multibranche), pour chaque exercice de 2006 à 2025. Un changement
  de profil depuis l'exercice précédent est signalé. Classement de l'observatoire, pas une appréciation de qualité.
  Option « par groupe » : chaque compagnie additionnée à sa filiale vie (GAT + GAT Vie, COMAR + Hayett, Maghrebia +
  Maghrebia Vie, Lloyd + Lloyd Vie, Carte + Carte Vie) ; une note explique la petite part « vie » des sociétés multi-branches (CGA).

- **Indice de santé du secteur** (Tableaux de bord › Santé du secteur) : ROE, ratio combiné, rendement des
  placements, marge de solvabilité et couverture agrégés, notés par rapport à leur cible ; formule publiée,
  calcul non officiel (100 = toutes les cibles atteintes). Détails : `docs/SOURCES.md`.

- **Preuves et archives** (pied de page) : empreinte SHA-256 de chaque fichier publié (`manifest.json`) et
  capture horodatée de chaque document source sur la Wayback Machine d'Internet Archive (`preuves.json`,
  commande `oat archiver`, quelques documents à chaque collecte). Gratuit, sans compte.

- **Liens de partage complets** : les filtres (société, exercice, branche, vue, gouvernorat, indicateur,
  ratio) sont écrits dans l'adresse de la page (Marché, Agents, Analyse, Veille, fiche société, Tableaux de bord) ;
  le bouton « Partager cette vue » ou un simple copier-coller de l'adresse rouvre exactement la même vue.

- **Constructeur de graphiques** (`/graphiques/`) : choisir une mesure (primes FTUSA, branches, ratios,
  postes des états financiers, indicateurs CGA, activité trimestrielle), des sociétés, une période et un
  type (courbes, barres, classement) ; lien partageable. Données au format long : `/donnees/valeurs.json`.
  Axe des exercices continu : une année sans valeur contrôlée reste un trou, nommée sous le graphique.
  **Graphique intégrable** : code `<iframe>` à copier, page nue `/integrer/` (sans menu, non indexée).
- **Mode présentation** (`/presentation/`) : les chiffres clés du dernier exercice en diapositives 16:9, plein écran,
  flèches du clavier (inversées en arabe), glissement du doigt ; le numéro de diapositive reste dans l'adresse (`?diapo=3`).
- **Branche santé** (`/sante/`) : la santé (groupe maladie) seule, à partir des données déjà collectées. Primes du marché et part dans les affaires directes depuis 2006 (FTUSA, années sans annexe lisible laissées vides) ; primes nettes, indemnisations réglées et charges techniques 2021-2025 (CGA) avec le rapport indemnisations / primes (calcul, distinct du S/P comptable) ; parts de marché par société du dernier exercice, trois premières et HHI ; S/P brut, S/P net et ratio combiné par société et pour le marché (comptes techniques par branche des états financiers, CMF). Tableaux CSV/Excel, FR/AR.
- **Branche automobile** (`/auto/`) : chapitre automobile des rapports annuels de la FTUSA, de 2003 au dernier exercice : primes, sinistres, S/P, frais de gestion, S/P après frais, résultat technique, parc, prime moyenne, accidents, tués et blessés (ONSR), avec l'édition et la page de chaque valeur et la liste des chiffres révisés ; puis statistiques du CGA, parts de marché et ratios par société (CMF). Tableaux CSV/Excel, FR/AR.
- **Calendrier des publications** (`/calendrier/`) : prochaines échéances légales (loi n° 94-117, articles 3, 21 et 21 bis) avec les dates constatées un an plus tôt, délai de mise en ligne de chaque société au CMF (trimestres, semestres, exercices), évolution du délai médian, fichier d'agenda `/agenda/echeances-fr.ics` et `-ar.ics`. Calcul : `web/lib/publication-calendar.ts`. FR/AR.
- **Comprendre une compagnie** (haut de chaque page `/compagnies/{id}/`) : taille, métier, croissance, activité d'assurance et résultat en cinq phrases simples, chacune avec son exercice, la comparaison au marché, une aide de lecture et le document source. Phrases écrites par des règles (`web/lib/understand.ts`, `web/lib/i18n-comprendre.ts`), sans avis ; une donnée absente est dite « non disponible ». FR/AR.
- **Assurance vie** (`/vie/`) : chapitre vie des rapports annuels de la FTUSA, de 2003 au dernier exercice : primes, prestations, provision mathématique, frais, solde financier, résultat technique, avec l'édition et la page de chaque valeur et la liste des chiffres révisés ; puis statistiques du CGA, parts de marché et ratios par société (CMF). Tableaux CSV/Excel, FR/AR.
- **Tunisie, Maroc et Algérie** (`/maroc/`) : sous chaque graphique de comparaison, une mention « Comparabilité » (« Comparable », « Comparable avec réserves » ou « Ordre de grandeur seulement ») et ce qui diffère d'un pays à l'autre, à côté de la définition et des sources ; indicateurs de tête à trois colonnes (Tunisie, Maroc, Algérie ; pour l'Algérie, part des assurances de personnes faute de vie seule, et exercice le plus récent publié entre parenthèses s'il diffère) ; pénétration, part de la vie, primes et prime par habitant en indice base 100,
  structure par grande branche, Takaful, concentration (HHI, trois premières), micro-assurance, ROE, rendement des
  placements, nombre d'opérateurs, réseau de distribution et séries marocaines (solidité, placements, prestations),
  d'après l'ACAPS ;
  aucune conversion de devise, contrôles de somme affichés, documents lus avec leur empreinte SHA-256.
- **Code des assurances : l'essentiel** (`/reglementation/code-essentiel/`) : les articles les plus utiles, expliqués
  simplement par thème (souscrire, résilier, déclarer, être indemnisé, litige, vie, auto, construction, contrôle,
  takaful), un tableau de tous les délais, un extrait du texte officiel et un lien vers chaque article. Contenu dans
  `web/lib/code-provisions.ts` ; un test vérifie que chaque extrait figure dans l'article cité, en français et en arabe.
- **Comparer deux versions d'un texte** (`/reglementation/comparer/`) : mots ajoutés, supprimés ou remplacés, article par
  article, quand deux copies d'un même texte ont été publiées ; filtres par statut, recherche, texte modificatif cité par
  la version récente. Calcul dans `collector/oat/versions_textes.py`. Quand une source remplace un document, l'ancien
  texte est archivé (`reg_versions`) et la comparaison se fait à la collecte suivante.
- **Lois de finances et assurance** (`/reglementation/lois-de-finances/`) : chaque loi de finances découpée article
  par article ; les articles qui touchent l'assurance (sociétés, contrats, réassurance, takaful, vie, automobile et
  fonds de garantie, code et contrôle, régimes sociaux), les dispositions qu'ils modifient, et la comparaison des deux
  lois les plus récentes (texte presque identique, voisin, même disposition, sans équivalent ; chiffres différents
  signalés ; les deux textes côte à côte). Rapprochement automatique, texte officiel en arabe tel qu'extrait du PDF.
  Un tableau dit ce que chaque loi de finances, de 2020 à 2027, change dans le code des assurances (articles 176 en
  2020, 172 et 174 à 176 en 2025) ; les lois 2020 à 2024 sont lues dans l'édition française du JORT (jibaya.tn).
- **Frise des textes sur les graphiques du marché** (`/marche/?textes=1`) : case « Textes réglementaires sur les
  graphiques » ; une ligne verticale pointillée marque, sur chaque graphique dont l'axe est en années, les années où
  paraît un texte (lois de finances, lois/décrets/arrêtés, règlements/décisions/avis/circulaires, et au choix lutte
  contre le blanchiment), avec leur nombre ; la liste datée des textes, avec liens, suit en bas de page. Une loi de
  finances est placée sur l'année qu'elle régit. Une coïncidence de dates ne prouve pas un effet.
- **Récit « Le secteur en 2025 »** (`/recit/`) : les mêmes étapes en page défilante ; sur grand écran le graphique reste
  fixe et suit le texte. Tous les chiffres viennent des fichiers publiés (FTUSA, CMF) ; un exercice manquant reste « non disponible ».
- **Machine à remonter le temps** (`/temps/`, FR/AR) : un seul curseur (ou la lecture automatique) fait avancer six
  courbes du secteur depuis 2003 : primes émises, pénétration, primes par habitant (FTUSA, S10), part des 3 premières,
  HHI (calculés) et nombre de compagnies classées, avec le premier du marché de l'année. Seules les valeurs publiées sont
  tracées : une année absente coupe la courbe et affiche « non disponible ». Les textes de la rubrique Réglementation
  s'allument année après année (frise en points, liste des textes de l'année avec liens). Année gardée dans `?annee=`,
  tableau de l'année téléchargeable, source et page du rapport sous chaque courbe.
- **Thème « Cosmos »** (menu Apparence de l'en-tête) : un mode sombre plus profond avec un ciel étoilé fixe qui dérive
  lentement, deux nébuleuses et des cartes à halo lumineux. Le contenu reste opaque ; tous les textes dépassent 7:1 de
  contraste. Le choix est mémorisé sur l'appareil ; les étoiles s'immobilisent si l'appareil demande moins de mouvement
  et disparaissent si le contraste élevé est demandé (sous Cosmos, il n'est pas actif par défaut). Les graphiques gardent la palette validée du mode sombre.
- **Salle de contrôle** (`/salle-de-controle/`, FR/AR) : un écran mural en plein écran (bouton, API Fullscreen) avec
  l'heure de Tunis, les indicateurs qui changent toutes les 9 secondes, quatre à la fois (primes et indemnisations du
  marché CGA, pénétration FTUSA, HHI calculé, taux directeur, TMM, inflation, change, taux du jour), chacun avec sa
  valeur précédente et sa source ; un bandeau défilant des dernières publications (sociétés au CMF, rapports du secteur) ;
  des alertes qui ne sont que des constats : taux directeur ou taux mensuel modifié depuis moins de 45 jours, valeurs
  révisées par les sociétés, collecte en retard de plus de 36 heures. Le défilement se met en pause (bouton, survol,
  clavier) et le bandeau reste immobile si l'appareil demande moins de mouvement.
- **Projections en éventail** (`/projections/`, FR/AR) : pour neuf séries publiées par la FTUSA (primes du secteur,
  pénétration, primes par habitant, branches automobile, vie, santé, incendie, risques divers, transport), 2 000
  trajectoires simulées (`lib/fan.ts`) dessinent trois zones d'incertitude (1 chance sur 2, 8 sur 10, 95 sur 100), la
  médiane et quelques trajectoires, jusqu'à 5 ans. Chaque trajectoire tire sa tendance (moyenne d'un rééchantillon des
  croissances annuelles observées entre deux années publiées consécutives ; un trou n'est jamais comblé) puis un écart
  par an parmi les écarts observés ; graine fixe, calcul au moment de la construction. Trois scénarios (prudent 10 %,
  central, dynamique 90 %) avec leur croissance annuelle. Tout est marqué « estimation », jamais présenté comme publié.
  La fiabilité est vérifiée sur le passé : la projection est refaite depuis chaque année avec les seules données connues
  alors, et la page affiche la part des valeurs réelles tombées dans la zone à 80 % et l'écart moyen de la médiane.
- **Vidéo du mois** (`/video-du-mois/`, FR/AR, vidéo en français, juste après l'accueil dans la barre et les onglets
  mobiles) : chaque 1er du mois, et dès qu'un nouveau rapport ou trimestre change les chiffres (`web/scripts/video-outdated.mjs`, vérifié
  à chaque publication du site), le workflow « Vidéo du mois » fabrique une vidéo 16:9 d'environ trois minutes et demie.
  Le site calcule le scénario (`/video/scenario.json`), une scène par sujet : primes du secteur, parts de marché, branches,
  automobile, vie, santé, rentabilité, dernier trimestre des assureurs cotés, carte des agents, comparaison avec le Maroc et
  l'Algérie, taux et inflation, publications officielles du mois (ou, s'il n'y en a pas, les dernières parues, dites comme
  telles), loi de finances et une page du site à découvrir. Une scène sans donnée est retirée ; une année absente d'une
  série reste vide (« n.d. »). La page propose des chapitres cliquables. Le script
  `web/scripts/monthly-video.mjs` capture de vraies pages, enregistre la voix off avec Piper (voix libre « tom »),
  dessine chaque image sur un canevas (`web/video/studio.js`), synthétise la musique (`web/video/music.mjs`) et
  assemble avec ffmpeg (sous-titres incrustés et fichier VTT, -14 LUFS). Le MP4 est rangé dans une version GitHub
  `video-AAAA-MM` en brouillon (hors archive Zenodo) et copié dans le site à la publication ; fiche, miniature, sous-titres et texte de la voix off sont
  versionnés dans `web/public/videos/`. Essai local : `PIPER_MODEL=…/fr_FR-tom-medium.onnx node scripts/monthly-video.mjs`
  après `npm run build` (`VIDEO_FPS=10` pour un brouillon rapide).
- **Graphe de connaissances** (`/graphe/`, FR/AR) : un réseau de 89 nœuds qui relie le CGA, les 24 compagnies (taille
  = part de marché), les 5 groupes, les catégories (vie, non-vie, mixte, réassurance, cotées en bourse), les documents
  publiés par chaque société (états financiers annuels et semestriels, indicateurs trimestriels au CMF, rapports
  annuels, avec leur nombre), les thèmes de la rubrique Réglementation et les textes qui en citent d'autres présents dans
  la rubrique (lien « renvoie à », lu dans les textes modificatifs). Aucun lien n'est inventé : un texte cité absent de la
  rubrique n'est pas dessiné. Disposition calculée au moment de la construction par une simulation de forces
  déterministe (`lib/knowledge-graph.ts`, sans bibliothèque). Clic sur un nœud : ses voisins s'allument et un panneau
  liste ses liens avec un lien vers la fiche ou le texte ; recherche, filtres par sorte de nœud, glisser pour déplacer,
  molette ou boutons pour zoomer, adresse partageable (`?n=`), et la liste complète des liens en texte.

- **SQL dans le navigateur** (`/sql/`) : DuckDB-WASM (MIT) servi par le site lui-même, tables `valeurs`,
  `mesures`, `entites`, `taux` ; résultat téléchargeable en CSV ou en Parquet (écrit en JavaScript, sans serveur).
- **Questions en langage courant → SQL** (`/sql/`, FR/AR) : « primes de STAR depuis 2018 », « les 5 sociétés
  avec le ROE le plus élevé », « أقساط ستار منذ 2018 »… Un traducteur à règles (`lib/nl-sql.ts`, gratuit, sans
  modèle ni serveur) reconnaît l'indicateur, les sociétés (noms et surnoms de l'assistant), les années, le
  classement, la moyenne, le secteur ou le marché ; il écrit une requête lisible et modifiable dans la console,
  l'exécute et dit comment la question a été comprise. Une question sans indicateur reconnu, ou une société
  sans valeur publiée pour cet indicateur, est signalée telle quelle : rien n'est deviné.

- **Simulateur de scénarios** (`/projections/?onglet=hypotheses`) : croissance des primes, inflation des sinistres, choc de
  sinistralité, variation du TMM et de sa répercussion, frais ; ratio combiné, rendement des placements et
  résultat recalculés à partir du dernier exercice publié. Formules affichées, calcul non officiel.

- **Rapport mensuel** (`/rapport-mensuel/`) : page imprimable (marché, sociétés, santé, taux, veille) ;
  le 1er de chaque mois, le flux `rapport-mensuel.yml` l'imprime en PDF (FR et AR) et l'archive sur le site.

- **Traduction automatique FR ↔ AR** (textes réglementaires disponibles dans une seule langue) : modèles libres
  OPUS-MT exécutés pendant la collecte, nombres recopiés à l'identique, encadré « traduction automatique » ;
  seul le texte officiel fait foi.

- **Voix** : dictée des questions (assistant, recherches) et lecture à voix haute des réponses et des textes
  réglementaires, avec les seules API du navigateur (gratuit, sans compte).

- **Résumés par le sens et tonalité** (Veille › recherche dans les rapports, pages des textes réglementaires) :
  phrases recopiées choisies par un petit modèle libre, indice de tonalité des rapports CGA et FTUSA (2005–2025),
  calculés pendant la collecte ; estimations automatiques, non officielles.

- **Chiffre d'affaires par branche** (page « Marché » et fiche de chaque société) : primes émises en affaires
  directes par branche (automobile, santé, vie, risques divers, incendie, transport, crédit, grêle et bétail,
  accidents du travail), pour tout le secteur ou pour chaque société, de 2006 à 2025 (17 exercices contrôlés).
  Graphique en montants ou en répartition (%), tableau avec la part de chaque branche, l'évolution depuis
  l'exercice précédent et la part de marché de la société dans chaque branche. Source : annexe « chiffres
  d'affaires par branche et par entreprise » des rapports annuels de la FTUSA ; un exercice n'est publié que si
  toutes les sommes (par société et par branche) tombent juste. Détails : `docs/SOURCES.md`, S27.

## Fonctions ajoutées le 10/12/2026, toutes gratuites

- **Lecture des PDF scannés (OCR)** : Tesseract (français et arabe, logiciel libre) lit les pages sans couche
  texte. Les textes réglementaires scannés du CGA deviennent lisibles et cherchables (badge « lu par OCR »).
  Pour les états financiers, l'OCR n'est qu'un dernier recours, avec un contrôle strict des totaux ; il n'a rien
  ajouté, car les états du CMF ont déjà une couche texte.
  Les annexes « comptes techniques par branche » insérées en image (STAR 2023) sont lues par OCR avec des
  règles prudentes : seuls les montants recoupés par une égalité sont gardés, une case illisible reste vide.
- **États takaful et états en arabe** : les états de surplus ou déficit des fonds takaful (général PRG/CHG,
  familial PRF/CHF) donnent primes et sinistres de Zitouna Takaful et At-Takafulia ; les états d'Al Baraka
  publiés en arabe (2021, 2022) sont lus d'après leurs codes arabes, avec les mêmes contrôles comptables.
  Al Baraka 2023 à 2025 (images) restent « non disponibles » : l'OCR ne se vérifiait pas assez.
- **Recherche par le sens** (`/fr/recherche/`) : on pose une question en français ou en arabe, et les passages
  les plus proches des rapports CGA / FTUSA et des textes réglementaires sont proposés, même sans mot commun.
  Le modèle libre multilingual-e5-small (licence MIT) tourne dans le navigateur du visiteur ; il est téléchargé
  seulement au clic sur « Activer ». L'index des passages est calculé chaque jour par la collecte
  (`tools/semantique/`).
- **Histoire longue du secteur** (page « Marché ») : primes totales, taux de pénétration (primes / PIB) et
  primes par habitant depuis 2003. Ces chiffres sont lus dans les rapports annuels de la FTUSA. On y trouve
  aussi l'indice HHI et la part des 3 premiers (CR3) chaque année, et une **course des parts de marché**
  animée (lecture, pause, curseur, société mise en évidence). Une année n'est publiée que si la somme des
  sociétés égale le total imprimé.
- **Estimations et signaux** : prolongement sur 3 ans par lissage de Holt, avec un intervalle à 80 %, toujours
  étiqueté « estimation, pas un chiffre publié ». Une croissance inhabituelle (score z > 2) est signalée.
- **Données ouvertes** (`/fr/donnees-ouvertes/`) : 13 fichiers JSON documentés (clés, sources, taille) et une
  description **OpenAPI 3.1** (`/donnees/openapi.json`), avec des exemples curl, JavaScript et Python.
- **État des collecteurs** (`/fr/sources/`) : les 20 dernières collectes de chaque source, réussies ou non.

## Données collectées aujourd'hui

| Indicateur | Source | Fréquence | Dernière valeur |
|---|---|---|---|
| Taux directeur | BCT | à chaque décision | `data/public/rates.json` |
| Taux du marché monétaire (jour) | BCT | quotidienne | idem |
| TMM (historique depuis janvier 2021) | BCT | mensuelle | idem |
| EUR/TND, USD/TND (cours moyen interbancaire) | BCT | quotidienne | idem |
| Inflation (glissement annuel et mensuel) | INS | mensuelle | idem |
| Indicateurs d'activité par société (primes, sinistres, commissions, placements…) — 8 sociétés, T1 2021 à T3 2026 | CMF | trimestrielle | `data/public/activity.json` (aussi : taux de cession et de rétention des sociétés cotées, page « Analyse financière ») |
| Primes, indemnisations, charges techniques du marché par branche (2021–2025) | CGA | annuelle | `data/public/market.json` |
| Primes nettes par société (2024–2025), parts de marché, indice HHI (≈ 590 : marché peu concentré) | CGA (HHI calculé) | annuelle | idem |
| Référentiel des sociétés (24 : 21 SA, 2 mutuelles, 1 réassureur ; anciens noms rapprochés) | CGA, CMF | — | `data/public/companies.json` |
| Sites officiels et logos (24 logos sur 24 ; initiales sinon) | CGA (`id=148`), sites des sociétés, à défaut FTUSA (logo, et site quand la CGA n’en donne pas) | mensuelle | `companies.json`, `web/public/logos/` |
| Rapports annuels du secteur (CGA : 17 exercices 2006–2024) | CGA et FTUSA | annuelle | `data/public/news.json` (veille) |
| Rapports annuels et états financiers des sociétés (148 documents, 22 sociétés sur 24) | CMF et sites officiels | annuelle / mensuelle | `data/public/news.json` (veille et fiche société) |
| Veille des dépôts au CMF : états financiers (annuels et intermédiaires) et indicateurs trimestriels, avec statut de lecture et chiffres clés lus dans chaque document | CMF | quotidienne / mensuelle | `data/public/publications.json` (veille) |
| Statut coté des assureurs (7 sociétés admises à la cote) | CMF (liste APE) | à chaque mise à jour | `data/public/companies.json` |
| États financiers annuels des assureurs (bilan, états de résultat NCT 26) et 25 ratios d'analyse financière par société (dont l'autonomie financière et la liquidité : disponibilités AC71 / autres dettes PA6, part des disponibilités dans le bilan), pour le secteur et pour les sociétés cotées ; outils d'analyse tirés des cours d'analyse financière et de contrôle de gestion : tableau de pilotage par axes, arbre DuPont, fiche « face au secteur », analyse des écarts (effet volume / effet taux), tableau de bord sectoriel, nuages de points avec droite de tendance et R², comparaison technique / financier, résultats techniques vie et non vie publiés séparément avec le résultat non technique et le résultat net après impôt (sans répartition inventée de l'impôt), contrôles de cohérence comptable par exercice (postes ≤ total du bilan, primes acquises / émises, continuité d'une année à l'autre) | CMF (calculs de l'observatoire) | annuelle, page d'accueil lue chaque jour | `data/public/analyse.json` (page « Analyse financière ») |
| Marché marocain : pénétration, densité, primes par branche, Takaful, micro-assurance, primes par entreprise, ROE, placements, provisions, fonds propres, résultat, prestations, opérateurs, réseau de distribution | ACAPS (Maroc) : « Le secteur des assurances en chiffres » et rapport sectoriel annuel | annuelle, vérifiée chaque jour | `data/public/maroc.json` (page « Tunisie, Maroc et Algérie ») |
| Marché algérien : chiffre d'affaires, dommages par branche, sinistres réglés, parts de marché des sociétés ; pénétration (CA / PIB de l'ONS) | CNA (Algérie) : notes de conjoncture du 4e trimestre et « L'assurance algérienne en chiffres » ; ONS (PIB) | annuelle, listes du CNA relues chaque jeudi | `data/public/maroc.json` → `algerie`, `algerie_societes` (page « Tunisie, Maroc et Algérie ») |
| Agents d'assurance par gouvernorat et par compagnie (carte des 24 gouvernorats, chaque exercice lu : 2022 à 2024) | CGA, rapport annuel (annexe), fond de carte geoBoundaries / OpenStreetMap (ODbL) | annuelle, vérifiée chaque jour | `data/public/agents.json` (page « Agents ») |
| Cadre législatif et réglementaire : code des assurances, code de l'IRPP et de l'IS, code de commerce maritime, code des obligations et des contrats, lois, décrets, arrêtés, circulaires, règlements et décisions du CGA, notes communes, lois de finances des deux dernières années (une loi parue au JORT est repérée dans les articles récents de La Presse et gardée si le PDF joint est bien le numéro du JORT : copie non officielle, remplacée par la version du ministère dès sa publication ; 2027 : JORT n° 118 du 11/12/2026), lois de finances 2020 à 2024 (édition française du JORT), loi de finances 2016 (article 56 : attestation d'assurance et taxes de circulation), arrêté du 31/12/2015 sur l'attestation d'assurance (JORT du 08/01/2016, p. 64, article 4 bis : pièces à fournir), articles clés signalés en tête du lecteur (« Disposition à retenir »), conventions (français et arabe, textes intégraux cherchables) ; textes mal lus par la machine relus sur l'image du PDF et signalés sur la page (`data/reference/relectures.json`) ; textes modifiés ou abrogés depuis la copie publiée, signalés avec un lien vers la version à jour (`data/reference/textes_modifies.json`) | CGA, FTUSA, ministère des Finances (jibaya.tn ; lois de finances sur finances.gov.tn, lues chaque jour), JORT (copies mises en ligne par La Presse, articles récents lus chaque jour), ministère du Transport (code de commerce maritime), BNA (code des obligations et des contrats, copie non officielle) | hebdomadaire (lundi) | `data/public/reglementation.json`, `web/public/textes/` (page « Réglementation ») |
| Lois de finances découpées en articles : articles qui touchent l'assurance (expressions précises, pas le mot « تأمين » seul), dispositions visées, comparaison article par article des deux lois les plus récentes (presque identique, voisin, même disposition, sans équivalent ; chiffres différents signalés) | Ministère des Finances (PDF officiels) ; loi de finances 2027 : JORT n° 118, copie La Presse en attendant le ministère | quotidienne | `data/public/lois_finances.json` (page « Lois de finances et assurance ») |
| Population par gouvernorat (dénominateur de la densité d'agents) | INS, RGPH 2024 (vérifié, total national contrôlé) | décennale | `data/reference/population_2024.json` |
| Texte intégral et synthèse extractive des rapports annuels du secteur (36 rapports) | CGA, FTUSA | annuelle, vérifiée chaque jour | `data/public/rapports.json`, `web/public/rapports/` |
| Primes totales (2003–2025), taux de pénétration, primes par habitant, primes par société et parts de marché (années contrôlées), HHI et CR3 | FTUSA, rapport annuel « L'assurance tunisienne en … » (noms absents de la couche texte lus par OCR) | annuelle | `data/public/market.json` (`secteur`) |
| Journal des nouveautés et des chiffres corrigés, flux Atom | calculé à partir des documents collectés | à chaque collecte | `data/public/changes.json`, `/flux/*.xml` |
| Fiches des assureurs cotés : ISIN, marché, chiffres clés, BPA, PER, PBR, rendement du dividende | Bourse de Tunis (tunis-stockexchange.com) | quotidienne | `data/public/analyse.json` (page « Bourse ») ; cours en séance non repris |

Reprise de l'historique CMF : 150 publications lues (T1 2021 → T3 2026) ; 96 sans réserve, 46 partielles (une
section mise en quarantaine car la somme des branches ne donne pas le total publié), 8 refusées parce que le PDF
n'indique aucune unité (on ne la devine pas). Détail : [docs/SOURCES.md](docs/SOURCES.md).

Chaque valeur exportée porte : source, URL du document, date de publication, date de collecte et empreinte SHA-256 du document brut.

## Rubrique « Réglementation »

- Liste filtrable (thème, type de texte, langue, source, texte intégral) ; les codes en tête.
- Lecteur de chaque texte : sommaire, accès direct à un article, lien copiable vers un article, bascule
  français / arabe, recherche par mots clés (insensible aux accents et aux voyelles arabes ; plusieurs mots =
  tous dans le même article ; expression exacte entre guillemets), occurrences surlignées et navigation
  (Entrée / Maj+Entrée), affichage des seuls passages trouvés.
- Un texte publié par plusieurs sources n'apparaît qu'une fois, dans sa version la plus à jour ; les autres sont
  listées comme doublons écartés.
- Code des obligations et des contrats et code de commerce maritime : non disponibles en accès libre auprès d'une
  source officielle joignable (voir [docs/SOURCES.md](docs/SOURCES.md), S20–S22).

## Interface (Human Interface Guidelines d'Apple)

- **Téléphone et tablette** : barre d'onglets en bas (Accueil, Marché, Compagnies, Analyse, Plus) ; « Plus » ouvre une
  feuille qui liste toutes les autres rubriques, réunies en douze espaces avec une courte description (Échap ou le
  bouton Fermer la referme).
- **Grand écran** : barre de navigation en haut et grand menu « Rubriques » (`components/mega-menu.tsx`) : les douze espaces en liste, les pages de l'espace choisi en cartes,
  puis les outils avancés.
- **Pied de page** : les mêmes espaces, plus « À propos des données », et la dernière collecte réussie.
- **Apparence** : par défaut claire ou sombre selon le réglage du système ; le bouton « Apparence » de l'en-tête
  permet de choisir Automatique, Clair ou Sombre (choix mémorisé sur l'appareil).
- **Matériau translucide** (flou) réservé à l'en-tête et à la barre d'onglets. Il devient opaque si l'utilisateur
  demande moins de transparence ou plus de contraste.
- **Polices** : police du système pour le texte et les commandes ; Unbounded pour les grands titres.
- **Onglets des vues** : contrôles segmentés.
- **Accessibilité** : cibles tactiles de 44 px au minimum, animations de 0,3 à 0,4 s coupées si l'utilisateur demande
  moins de mouvement, contraste du texte d'au moins 4,5:1 dans les deux apparences (vérifié par axe dans les tests).

## Icône du site

Bouclier (assurance) et barres qui montent (observatoire), point rouge du drapeau : `web/public/favicon.svg` (version
claire et sombre selon le thème du navigateur), déclinée en PNG 16/32 px, `favicon.ico`, icône d'écran d'accueil iPhone
(180 px) et Android (192 et 512 px, `manifest.webmanifest`).

## Mesure d'audience

Depuis le 08/12/2026, les pages vues sont comptées par [GoatCounter](https://www.goatcounter.com/) (compte
`oat-tunisie`, gratuit pour un usage personnel non commercial) : pas de cookie, pas d'adresse IP conservée. Le total
public des visiteurs (`https://oat-tunisie.goatcounter.com/counter/TOTAL.json`) est affiché en bas de la page
d'accueil, « non disponible » si le service ne répond pas. Code : `web/lib/analytics.ts`,
`web/components/analytics.tsx`, `web/components/visit-counter.tsx`. Les tests simulent GoatCounter : ils ne comptent
aucune visite. La page « Mentions légales » décrit ce qui est mesuré.

## Organisation

```
collector/        collecteur Python 3.12 (httpx, BeautifulSoup, openpyxl, pydantic)
  oat/            code : http poli, base, parseurs, qualité, alertes, export
  tests/          261 tests sur de vrais fichiers enregistrés (couverture 90 %)
data/
  oat.sqlite      base versionnée (historique conservé, suppression interdite)
  raw/            documents bruts compressés (pour rejouer une extraction)
  public/         JSON lus par le site
db/schema.sql     schéma PostgreSQL équivalent (migration Supabase possible)
web/              site Next.js (export statique) : FR sous /fr/, AR (RTL) sous /ar/
  app/[locale]/   pages : accueil, marché, compagnies (+ fiches), comparateur, analyse financière, agents,
                  réglementation (+ lecteur de chaque texte), bourse, taux,
                  veille, méthodologie, sources, mentions légales
  components/     graphiques ECharts (+ vue tableau), tableaux exportables, source de chaque valeur
  lib/            lecture des JSON, formats FR/AR, séries, dictionnaires
  tests/          Vitest (couverture > 80 %) · Playwright (parcours FR/AR, axe WCAG AA, tests visuels)
docs/             SOURCES.md (vérification des sources), RUNBOOK.md (exploitation)
.github/workflows ci.yml (collecteur + site : lint, typage, tests, build ; e2e ordinateur et téléphone en parallèle) · deploy.yml (publication GitHub Pages) · collect.yml (05:07 et 17:37 UTC + manuel) · rattrapage.yml (toutes les 2 h : taux BCT/INS manqués ou TMM du mois écoulé)
```

## Démarrage rapide

```bash
cd collector
python3.12 -m venv .venv && . .venv/bin/activate
pip install -e ".[dev]"
pytest -q              # tests hors réseau
oat collect daily      # collecte réelle
oat collect rattrapage # relit seulement les taux dont la dernière lecture a échoué
oat backfill cmf --depuis 2021 --pages 13   # reprise de l'historique CMF
oat backfill rapports                       # rapports annuels CMF (toutes sociétés) et archives CGA
oat backfill etats                          # états financiers annuels (CMF, tout l'historique) et fiches de la Bourse
oat agents                                  # agents par gouvernorat, rapport du CGA plus récent, ou exercice manquant (site ou Google Drive)
oat agents --pdf rapport.pdf --annee 2024 --url <lien publié par le CGA>   # rapport déjà téléchargé
oat reglementation                          # textes du CGA, de la FTUSA, de jibaya.tn, des ministères du Transport et des Finances (--max 0 : sans limite ; --source finances_lois : lois de finances seules)
oat maroc                                   # marché marocain d'après l'ACAPS (comparaison Tunisie-Maroc)
oat secteur                                 # séries longues FTUSA (pénétration, densité, parts, CA par branche) ; --max 0 : tous les rapports
oat carte                                   # régénère le fond de carte des gouvernorats (web/lib/tunisia-map.json)
oat status
```

Site (Node 22) :

```bash
cd web
npm ci
npm test               # tests unitaires + couverture
npm run build          # site statique dans web/out/, à partir de data/public/
npm run serve          # http://localhost:4321/fr/
npm run e2e            # parcours Playwright sur le site construit
npx playwright test tests/e2e/visuel.spec.ts --update-snapshots   # après un changement voulu de l'en-tête : nouvelles captures de référence
```

## Principes

- Aucune donnée inventée : une valeur manquante s'affiche « non disponible », avec la date de dernière mise à jour. Les rares valeurs fabriquées dans les tests sont marquées `DEMO-TEST`.
- Contrôles automatiques : bornes plausibles, variations anormales, concordance entre pages d'une même source. Les valeurs suspectes vont en quarantaine.
- Collecte respectueuse : user-agent identifiable, 10 s entre requêtes, requêtes conditionnelles, aucun contournement de protection.
- Aucun secret dans le code. Les seuls secrets optionnels (Telegram, revalidation) passent par les secrets GitHub.

Documents : [PLAN.md](PLAN.md) · [docs/SOURCES.md](docs/SOURCES.md) · [docs/RUNBOOK.md](docs/RUNBOOK.md)

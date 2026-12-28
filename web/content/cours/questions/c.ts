export const ENTREPRISE = `
Mon commerce doit-il être assuré contre l'incendie ? | Oui. Industries, commerces et hôtels doivent assurer leurs murs, leur matériel et leurs stocks. | incendie#feu
Quelle valeur déclarer pour un bâtiment ? | Le coût de sa reconstruction. Le terrain ne brûle pas : il ne compte pas. | incendie#capitaux
Quelle valeur déclarer pour un stock qui varie ? | Son niveau le plus haut de l'année. | incendie#capitaux
Trop de capital sur les murs compense-t-il un manque sur les machines ? | Non. La règle proportionnelle joue poste par poste, sauf clause contraire. | incendie#capitaux
Qu'est-ce que le sinistre maximum possible ? | La perte du pire incendie, si tout ce qui peut brûler ensemble brûle. Une cour assez large sépare deux bâtiments. | incendie#visite
Que paie la perte d'exploitation ? | La marge perdue et les frais pour continuer, pas le chiffre d'affaires entier. | incendie#exploitation
Qu'est-ce que la garantie décennale ? | Elle couvre la solidité de l'ouvrage pendant les dix ans qui suivent la réception. | incendie#construction
Qui souscrit l'assurance d'un chantier ? | Le maître de l'ouvrage. Un contrat unique, avant l'ouverture, pour tous les intervenants. | incendie#construction
Sous quel délai la décennale paie-t-elle ? | Dans les 100 jours du constat de l'expert. Si le montant est contesté, 75 % dans le même délai. | incendie#construction
Quelles sont les conditions d'une responsabilité ? | Une faute, un dommage, et un lien entre les deux. Il faut les trois. | responsabilites#trois
Que comprend l'indemnité due à une victime ? | La perte subie, les dépenses nécessaires et les gains manqués. | responsabilites#montant
Un médecin libéral doit-il s'assurer ? | Oui. La loi n° 2024-32 oblige les structures privées et les médecins de libre pratique à couvrir leur responsabilité. | responsabilites#sante
Un client s'est intoxiqué : quelle garantie joue ? | La responsabilité liée au produit pour soigner les victimes. Le rappel des lots est une autre garantie. | responsabilites#produit
Pourquoi un contrat a-t-il deux plafonds ? | L'un limite chaque sinistre, l'autre toute l'année. Lisez aussi la date qui déclenche la garantie. | responsabilites#garantie
Je reçois une réclamation : que faire ? | Ne reconnaissez rien, déclarez à l'assureur dans le délai, et transmettez-lui la lettre. | responsabilites#reagir
Où assurer une marchandise importée ? | En Tunisie, auprès d'une compagnie agréée. Quelques cas sont dispensés, comme les colis postaux. | transport#facultes
Quelle valeur assurer pour une importation ? | La facture, le fret et 10 % en plus. | transport#facultes
Qu'est-ce qu'une avarie commune ? | Un sacrifice fait pour sauver tout le voyage. Chacun paie selon sa valeur à bord, même sans avoir rien perdu. | transport#avaries
Que faire au déchargement si des cartons manquent ? | Écrivez des réserves précises tout de suite. Sans elles, la preuve disparaît. | transport#quai
Combien de temps pour agir en assurance maritime ? | Un an, et non deux. | transport#quai
Comment me protéger d'un client étranger qui ne paie pas ? | Avec l'assurance-crédit. Elle étudie l'acheteur, fixe une limite et vous laisse toujours une part. | transport#credit
Mon associé meurt : que devient sa part ? | Elle va aux héritiers. Une assurance croisée et un pacte permettent de la racheter. | dirigeants#associes
Qu'est-ce que l'assurance homme-clé ? | Un contrat qui verse un capital à l'entreprise si une personne indispensable meurt ou ne peut plus travailler. | dirigeants#cle
Comment chiffrer une personne-clé ? | Comptez la marge perdue, pas le chiffre d'affaires, puis les frais pour la remplacer. | dirigeants#capital
Un gérant peut-il payer de sa poche ? | Oui, pour ses fautes de gestion. Une assurance peut l'aider, sauf en cas de faute intentionnelle. | dirigeants#responsable
L'assurance incendie paie-t-elle une machine en panne ? | Non. La casse soudaine et imprévue relève du bris de machine. | machines#bris
Quelle valeur déclarer pour une machine ? | Le prix d'une machine neuve équivalente aujourd'hui, avec transport, douane et montage. | machines#valeur
Qui paie l'arrêt pendant la réparation ? | Personne, sauf avec une perte d'exploitation après bris de machine. | machines#arret
Mes données informatiques sont-elles couvertes ? | Seulement si le contrat le dit. Un bon contrat sépare le matériel, les données et les frais pour continuer. | machines#informatique
Dois-je déclarer mes panneaux solaires ? | Oui, si leur pose rend fausses vos réponses au questionnaire : dans les huit jours, par lettre recommandée. | machines#solaire
Quels contrats pour un bateau ? | Quatre : le corps, la responsabilité, la marchandise et les personnes. | navires#quatre
La piraterie est-elle couverte ? | Seulement si le contrat le dit. La guerre et la grève aussi. | navires#exclus
Qu'est-ce que le délaissement ? | On laisse le navire à l'assureur et l'on reçoit toute la somme, par exemple si les réparations coûtent les trois quarts de sa valeur. | navires#abandonner
Une compagnie aérienne doit-elle s'assurer ? | Oui, pour ses passagers et pour les tiers au sol. | avions#contrats
Mon drone est-il couvert par ma maison ? | Souvent non : beaucoup de contrats habitation excluent les engins volants. | avions#drone
Qu'est-ce qu'une caution ? | Une promesse à trois : le garant paie le créancier si le débiteur ne paie pas, puis se retourne contre lui. | caution#trois
Que change le mot « solidaire » ? | Tout. Le créancier peut venir directement chez vous, sans chercher d'abord le débiteur. | caution#solidaire
Caution ou argent bloqué : que choisir ? | Comparez. Dans notre exemple, l'argent bloqué coûte 3 240 DT et la caution 540 DT. | caution#cout
Que vérifier avant de signer une caution ? | Le montant, la date de fin et la mainlevée. | caution#signer
Par où commencer pour assurer une PME ? | Par une visite à pied, avant d'ouvrir les contrats. Demandez ce qui pourrait tout arrêter ici. | pme#visite
Comment trier les assurances d'une entreprise ? | En trois piles : obligatoire, vital, utile. | pme#trier
Jusqu'où monter la franchise ? | Jamais plus que ce que l'entreprise peut payer demain matin, sans emprunter. | pme#franchise
À quelle fréquence revoir les contrats d'une PME ? | Quatre rendez-vous par an, et des capitaux recalculés chaque année. | pme#calendrier
Quelle assurance pour mon métier ? | Posez quatre questions : ce que je possède, à qui je peux nuire, ce qui m'arrête, ce que la loi exige. | activites#methode
La voiture d'un client est abîmée dans mon garage : suis-je couvert ? | Seulement si les biens confiés sont assurés à part. | activites#rouler
`;
export const VENDRE = `
Que me coûte une remise ? | Toute la remise sort de la marge. Dans notre exemple, 10 % de prix en moins effacent tout le gain. | negocier#remise
Que répondre à « c'est trop cher » ? | « Trop cher par rapport à quoi ? » Cherchez la question cachée avant de baisser. | negocier#cachee
Comment préparer une négociation ? | Avec trois chiffres : un espoir, un objectif et une limite. | negocier#preparer
Comment faire une concession ? | Jamais sans contrepartie : « si vous installez l'alarme, alors je demande une baisse ». | negocier#conceder
Que ne faut-il jamais négocier ? | Le tarif obligatoire, la déclaration du risque et la vérité. | negocier#lignes
Un agent peut-il céder sa commission à un client ? | Non, pas pour l'emporter sur un collègue. Le code de déontologie l'interdit. | negocier#lignes
Un refus est-il définitif ? | Non. Notez la date d'échéance et rappelez l'année suivante, avant le préavis. | negocier#finir
Que faut-il pour devenir agent d'assurance ? | Être de nationalité tunisienne, honorable, capable, et avoir un traité de nomination. La carte vient avant le local. | ouvriragence#dossier
Un agent peut-il avoir un autre commerce ? | Non. Le métier d'agent ou de courtier interdit toute autre activité commerciale. | ouvriragence#statut
Combien d'argent faut-il pour ouvrir une agence ? | L'installation plus les pertes des premiers mois. Dans notre exemple, 45 240 DT. | ouvriragence#argent
Comment choisir l'adresse d'une agence ? | En comptant les passants, les concurrents et le loyer. Pas en rêvant. | ouvriragence#adresse
Quand embaucher une première personne ? | Quand les nouveaux contrats paient son coût. Calculez-en le nombre avant. | ouvriragence#equipe
Puis-je utiliser l'argent des primes pour l'agence ? | Jamais. Il appartient à la compagnie, et y toucher coûte la carte. | distribution#canaux
Comment calculer le coût d'un nouveau client ? | Budget de la campagne ÷ clients gagnés. 6 000 DT pour 60 clients font 100 DT chacun. | marketing#cout
La fidélité vaut-elle une campagne ? | Oui. Garder 90 % des clients au lieu de 80 % double la valeur d'un client. | marketing#cout
Comment savoir si une publicité marche mieux ? | Testez deux messages au hasard et vérifiez que l'écart dépasse le hasard. | marketing#tester
Puis-je envoyer de la publicité à un client sinistré ? | Pas sans son accord. Un numéro donné pour un sinistre ne sert pas à la publicité. | marketing#respect
Quelle part de la vie est vendue par les banques ? | 40,2 % en 2022, le dernier détail que nous avons trouvé. | banqueassurance#place
Je change de banque : est-ce que je perds l'assurance ? | Non. Vous la gardez jusqu'à la date prévue, sauf si vous voulez partir. | banqueassurance#convention
La banque peut-elle cacher qu'une assurance est facultative ? | Non. Obligatoire ou choisie, elle le dit clairement avant la signature. | banqueassurance#guichet
Combien rapporte une vente à la banque ? | Dans notre exemple, 45 DT par contrat, pour 5 DT de temps d'un conseiller. | banqueassurance#argent
Faut-il répondre à tous les appels d'offres ? | Non. Répondez si chance × gain dépasse le coût du dossier. | appeloffres#decider
Le moins cher gagne-t-il toujours un appel d'offres ? | Non. La grille de notation peut changer le gagnant à elle seule. Lisez-la en premier. | appeloffres#noter
Comment comparer deux primes ? | Avec leurs franchises, leurs plafonds et leurs taxes. Sinon, on compare des choses différentes. | appeloffres#prix
Quand déposer un dossier d'appel d'offres ? | La veille au plus tard. Un dossier en retard est éliminé sans être lu. | appeloffres#dossier
Que faire pendant les trente premières secondes ? | Saluer et parler. Personne ne s'assoit sans que quelqu'un lui ait parlé. | accueil#secondes
Pourquoi la file d'attente explose-t-elle d'un coup ? | Au-dessus de 80 % d'occupation, chaque client de plus allonge fortement l'attente. | accueil#file
Que faire face à un client en colère ? | Se taire, nommer sa colère, l'asseoir, agir, puis s'engager sur une date. | accueil#colere
Comment écrire une lettre claire ? | Une idée, une date, un nom. | accueil#ecrire
Une personne âgée peut-elle payer sa prime chez elle ? | Oui, à partir de soixante-dix ans ou en cas de handicap. | accueil#fragile
Comment l'agent est-il payé ? | Par une commission : prime nette × taux. Elle est déjà comprise dans la prime du client. | distribution#commission
Quelle retenue prélève-t-on sur la commission ? | 10 % de retenue à la source, versée à l'État. | distribution#feuille
Comment calculer ce que l'agent verse à la compagnie ? | Encaissé − commission + retenue à la source. | distribution#feuille
Sous quel délai le courtier verse-t-il les primes ? | Sous 15 jours, sauf autre accord écrit dans la convention. | distribution#traites
Que faire d'une prime impayée ? | Relancer, mettre en demeure, suspendre à 20 jours, résilier à 30. | distribution#recouvrement
Que doit contenir une mise en demeure ? | Le mot lui-même, la date d'échéance et le texte de l'article 11 du code. | distribution#recouvrement
Combien d'agents compte la Tunisie ? | 1 171 en 2025, dont 43 % dans le Grand Tunis. | distribution#reseau
Comment conduire une vente honnête ? | Écouter, reformuler, proposer, vérifier, suivre. | distribution#vendre
Comment mesurer un portefeuille ? | Par le nombre de contrats par client et par la part des clients qui restent. | distribution#portefeuille
Qui nomme un agent ? | La compagnie, par un traité de nomination type. Le courtier, lui, signe une convention. | distribution#traites
`;
export const TECHNIQUE = `
Comment naît un nouveau produit ? | D'un problème vécu, pas d'une idée séduisante. Il faut un hasard, une perte mesurable et un prix supportable. | produit#besoin
Comment calculer un prix sans statistiques ? | Interrogez le terrain, empruntez l'expérience d'un réassureur, comparez, puis ajoutez une marge écrite. | produit#prix
Qu'est-ce que le seuil de rentabilité ? | Dépenses fixes ÷ marge d'un contrat. C'est le nombre de contrats à vendre pour ne rien perdre. | produit#prix
Que faut-il envoyer au CGA avant de vendre un nouveau contrat ? | Les conditions générales, un mois avant de les diffuser, et les tarifs, avant de les appliquer. | produit#cga
Pourquoi lancer petit ? | Pour voir les erreurs quand elles coûtent encore peu, avec un service sinistres déjà prêt. | produit#lancement
Pourquoi un assureur s'assure-t-il ? | Pour accepter plus grand, lisser les résultats, résister aux catastrophes et apprendre. | reassurance#pourquoi
Qu'est-ce qu'un quote-part ? | Le réassureur prend le même pourcentage de tout : primes et sinistres. Il verse une commission. | reassurance#quote-part
Qu'est-ce qu'un excédent de plein ? | On cède selon la taille du risque : (capital − plein) ÷ capital. | reassurance#plein
Qu'est-ce qu'un excédent de sinistre ? | Le réassureur paie entre deux seuils : au-dessus de la priorité, et dans la limite de la portée. | reassurance#excedent
Que faire si le traité ne suffit pas ? | Placer une cession facultative avant d'accepter. Sinon, la compagnie garde le surplus sans le savoir. | reassurance#plein
Quelle différence entre coassurance et réassurance ? | En coassurance, plusieurs assureurs signent avec le client. En réassurance, il n'en connaît qu'un. | reassurance#coassurance
Que fait l'apériteur ? | Il gère le dossier pour les coassureurs, contre une commission. Il ne garantit pas la part des autres. | reassurance#coassurance
Quelle part des primes la Tunisie cède-t-elle ? | 15 % des primes directes en 2025, mais 81 % en incendie. | reassurance#tunisie
Que regarde-t-on avant d'assurer une usine ? | On visite avant de donner un prix, et l'on parle à ceux qui travaillent sur place. | grandrisque#visite
Une bonne note efface-t-elle un défaut grave ? | Non. Un défaut éliminatoire s'examine à part, quelle que soit la moyenne. | grandrisque#note
Quand confirmer un grand risque au client ? | Quand 100 % du capital est placé, pas avant. | grandrisque#placer
Comment rédiger un « oui, si » ? | Avec un travail à faire, un délai et une conséquence. | grandrisque#decision
Qu'est-ce qu'une provision technique ? | Une dette envers les assurés et les victimes. Ce n'est pas une réserve libre. | provisions#dette
Comment calcule-t-on la prime non acquise ? | Prime × jours restants ÷ 365, contrat par contrat. | provisions#ppna
Que veut dire IBNR ? | Les sinistres déjà survenus mais pas encore déclarés, ou pas assez évalués. | provisions#ibnr
Comment marche un triangle de provisions ? | On range les paiements, on mesure les facteurs, on complète, puis on soustrait ce qui est payé. | provisions#ibnr
Pourquoi le triangle peut-il se tromper ? | Il suppose que l'avenir ressemble au passé. L'inflation ou une nouvelle loi casse cette idée. | provisions#limites
Peut-on déduire un recours futur de la provision ? | Non. On provisionne sans les recours et sans la part des réassureurs. | provisions#sap
Que veulent dire des malis répétés ? | Que les provisions sont trop faibles. | provisions#sap
Pourquoi deux moyennes justes donnent-elles un tarif faux ? | Parce que les critères sont liés. On compte alors deux fois la même chose. | actuariat#deux
Qu'est-ce que la crédibilité ? | Un mélange : une part de l'expérience du client, et le reste de celle du marché. | actuariat#credibilite
Quand utiliser Bornhuetter-Ferguson ? | Pour les années jeunes, où le triangle a trop peu de chiffres. | actuariat#bf
Pourquoi annoncer une marge d'erreur ? | Parce que la provision est une estimation. Le directeur doit savoir de combien elle peut bouger. | actuariat#erreur
Que contient une bonne note d'actuaire ? | Le chiffre, la marge, la raison, le doute et la décision attendue. | actuariat#note
Un taux de 10 % sur un étage, que veut-il dire ? | Que l'étage est supposé s'user en entier tous les dix ans. | reassurance2#prix
Qu'est-ce qu'une reconstitution ? | Le rechargement d'un étage de réassurance après un sinistre, souvent contre une prime. | reassurance2#reconstituer
Mille petits sinistres d'une même nuit, est-on protégé ? | Seulement avec une protection par événement. Chacun, seul, reste sous le seuil. | reassurance2#evenement
Comment choisir un réassureur ? | Regardez sa note financière chaque année, et répartissez entre plusieurs. | reassurance2#signature
Comment dire une probabilité à un client ? | « Un sur vingt » plutôt que « 0,05 ». Tout le monde voit vingt personnes. | probabilites#chance
Une alarme fiable sonne : y a-t-il un feu ? | Probablement pas. Quand l'événement est rare, la plupart des alertes sont fausses. | probabilites#sachant
Moyenne ou médiane : laquelle choisir ? | La moyenne sert à payer, la médiane à décrire un cas ordinaire. | probabilites#resumer
Une baisse de 20 % suivie d'une hausse de 20 %, revient-on au départ ? | Non. 1 000 DT deviennent 800, puis 960 DT. | probabilites#chance
Un mauvais mois prouve-t-il un problème ? | Non. Le hasard suffit souvent à l'expliquer. Regardez plusieurs mois. | probabilites#mois
Quelle marge donne un sondage de 400 dossiers ? | Environ 3 points : pour 10 % observés, la vraie valeur est entre 7 et 13 %. | probabilites#sondage
Deux courbes qui montent ensemble sont-elles liées ? | Pas forcément. Une troisième cause peut les faire monter toutes les deux. | probabilites#cause
`;
export const COMPTES = `
D'où vient l'argent placé par une compagnie ? | Surtout des provisions : c'est l'argent des assurés et des victimes. | placements#role
Une compagnie place-t-elle où elle veut ? | Non. Un arrêté fixe la liste. Les titres de l'État font 20 % au moins, l'immobilier 20 % au plus. | placements#catalogue
Qu'est-ce que le taux de couverture ? | Actifs admis ÷ provisions techniques. Le mot important est « admis ». | placements#couverture
Pourquoi une obligation perd-elle de la valeur ? | Quand les taux montent, les nouvelles obligations paient mieux. L'ancienne se vend donc moins cher. | placements#taux
Une plus-value latente apparaît-elle au bilan ? | Non. On inscrit le prix d'achat, moins les pertes. Le gain reste dehors jusqu'à la vente. | placements#valeur
Quand la prime devient-elle un revenu ? | Dès la prise d'effet du contrat, encaissée ou non, et sans la taxe. | comptabilite#prime
La banque est pleine : la compagnie gagne-t-elle ? | Pas forcément. La banque et le résultat ne racontent pas la même histoire. | comptabilite#inventaire
Comment provisionne-t-on les primes impayées ? | 20 % pour l'année N − 1 et 100 % pour les plus anciennes. | comptabilite#arrieres
Ces provisions réduisent-elles l'impôt ? | Pas toujours. Il faut une action en justice, et rester sous 50 % du bénéfice. | comptabilite#arrieres
Quelles normes comptables suivent les assureurs tunisiens ? | Six normes propres au secteur, de NC 26 à NC 31. Deux autres traitent du takaful. | comptabilite#normes
Que change IFRS 17 ? | Un bénéfice attendu se montre peu à peu, une perte attendue tout de suite. | comptabilite#ifrs17
Que veut dire « charges par destination » ? | On classe une dépense selon son utilité : vendre, administrer, régler les sinistres, placer. | comptabilite#destination
Quand les comptes arrivent-ils au CGA ? | Au plus tard le 31 juillet. | comptabilite#controle
Quelle différence entre actif et passif ? | L'actif, c'est ce que la compagnie possède. Le passif, ce qu'elle doit, et à qui. | comptes#carte
Que trouve-t-on surtout à l'actif d'un assureur ? | Des placements. Chez ASTREE en 2025, 79 % du total. | comptes#actif
Brut, cessions, net : que lire ? | Les trois. Le brut montre les contrats, les cessions la réassurance, le net ce qui reste. | comptes#technique
Quelle annexe ouvrir en premier ? | L'annexe 13 pour les branches, l'annexe 10 pour la qualité des provisions. | comptes#notes
Que veut dire S/P ? | Sinistres sur primes. À 70 %, 70 DT de sinistres pour 100 DT de primes. | ratios#combine
Qu'est-ce que le ratio combiné ? | S/P + frais. Sous 100 %, les primes suffisent à payer les sinistres et les frais. | ratios#combine
Un ratio combiné au-dessus de 100 % est-il toujours grave ? | Non. Une branche longue gagne aussi avec ses placements. Une branche courte, beaucoup moins. | ratios#branches
Comment calcule-t-on le ROE ? | Résultat net ÷ capitaux propres. On peut le lire comme marge nette × rotation des capitaux. | ratios#roe
Comment comparer deux compagnies honnêtement ? | Même définition, même année, même métier, même niveau brut ou net. | ratios#methode
Qu'est-ce que la marge de solvabilité ? | Un coussin de fonds propres pour l'imprévu. Les provisions, elles, couvrent le prévu. | solvabilite#coussin
Comment calcule-t-on la marge non-vie ? | 20 % des primes ou 25 % des sinistres : on retient le plus élevé. | solvabilite#nonvie
Et la marge en assurance vie ? | 4 % des provisions plus 3 ‰ des capitaux sous risque. | solvabilite#vie
Grandir vite est-il dangereux ? | Oui, si la compagnie distribue ses bénéfices. La marge exigée monte plus vite que ses fonds. | solvabilite#croissance
Quel capital pour une compagnie d'assurance ? | 10 millions de dinars, ou 3 millions pour une seule catégorie. | solvabilite#controle
Comment faire une carte des risques ? | Notez chaque risque : probabilité × gravité. La note trie, elle ne décide pas. | risques#carte
Que peut-on faire d'un risque ? | Quatre choses : éviter, réduire, transférer, accepter. | risques#reponse
Qu'est-ce qu'un test de résistance ? | On imagine un choc grave et l'on mesure ce qui reste. Puis on écrit un plan. | risques#resistance
Peut-on être riche et manquer d'argent ? | Oui, si la fortune est dans un immeuble et le sinistre à payer vendredi. | risques#liquidite
Quelle différence entre prix et valeur ? | La valeur est une estimation. Le prix est un accord entre deux personnes. | valorisation#valeur
Comment estimer une compagnie ? | Par ce qu'elle possède, ce qu'elle gagne, ce qu'elle verse et ce que valent ses clients. | valorisation#fourchette
Faut-il donner un chiffre exact ? | Non. Une fourchette et une clause valent mieux qu'un chiffre magique. | valorisation#fourchette
Quel impôt paie une compagnie d'assurance ? | 40 % sur ses bénéfices, plus la contribution solidaire et la contribution de 4 %. | fiscalite#trois
Une compagnie en perte paie-t-elle quelque chose ? | Oui, un minimum de 0,2 % du chiffre d'affaires brut. | fiscalite#trois
Pourquoi le bénéfice du fisc est-il différent ? | On ajoute ce que l'impôt refuse, comme les amendes, et l'on retire ce qu'il accorde. | fiscalite#resultat
Quand paie-t-on les acomptes ? | En juin, septembre et décembre : trois fois 30 % de l'impôt de l'année d'avant. | fiscalite#calendrier
Pourquoi retient-on 1 % sur mon indemnité ? | La loi la destine à un fonds public. Sur 10 000 DT, vous recevez 9 900 DT. | fiscalite#primes
Combien de temps reporter une perte ? | Sur les cinq années suivantes. | fiscalite#resultat
`;

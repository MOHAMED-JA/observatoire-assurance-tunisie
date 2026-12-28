export const DIRIGER = `
À quoi sert la conformité ? | À vérifier que la compagnie respecte la loi. Elle est indépendante des ventes et rend compte au conseil. | conformite#fonction
Qu'est-ce qu'un bénéficiaire effectif ? | La personne qui possède vraiment : 20 % ou plus du capital, sinon le contrôle, sinon le dirigeant. | conformite#client
À partir de quel montant en espèces faut-il être vigilant ? | À partir de 5 000 DT de primes, même payés en plusieurs versements qui semblent liés. | conformite#vigilance
Que faire d'un soupçon de blanchiment ? | Le déclarer à la CTAF sans attendre, et ne jamais en parler au client. | conformite#soupcon
Que risque-t-on à ne pas déclarer un soupçon ? | Un à cinq ans de prison et 5 000 à 50 000 DT d'amende, si c'est volontaire. | conformite#soupcon
Et si mon soupçon était faux ? | Celui qui déclare de bonne foi ne peut pas être poursuivi. | conformite#soupcon
Combien de temps garder les pièces d'un client ? | Dix ans après la fin du contrat. | conformite#fonction
Qui peut lire un dossier médical ? | Seulement ceux dont le métier l'exige, comme le médecin-conseil. | conformite#donnees
Quelle différence entre audit et inspection ? | L'audit juge un système entier. L'inspection vérifie une agence, sur place. | conformite#audit
À quoi sert le contrôle de gestion ? | À comparer chaque mois le réel et le budget, et à expliquer l'écart. | conformite#gestion
Une erreur est-elle une fraude ? | Non. Frauder, c'est mentir volontairement. | fraude#cout
Qui paie la fraude ? | Les autres assurés, dans leur prime. | fraude#cout
Peut-on refuser un dossier sur un simple doute ? | Non. Un signe ouvre une vérification. Sans preuve de mauvaise foi, on paie. | fraude#signes
Que ne peut-on pas faire dans une enquête ? | Fouiller une messagerie, se faire passer pour un autre, menacer, ou parler du doute à l'entourage. | fraude#enquete
Que contient une lettre de refus pour fraude ? | Des faits, un article et un recours. Pas d'accusation. | fraude#decider
Une signature électronique est-elle valable ? | Oui, si le procédé est fiable et le document conservé de façon sûre. | numerique#signature
Une photo remplace-t-elle l'expert ? | Pas toujours. Elle ouvre le dossier plus vite. | numerique#photo
Une machine peut-elle refuser un client ? | Pas seule. Une personne décide, signe et explique. | numerique#limites
Comment se protéger d'une cyberattaque ? | Sauvegardes hors ligne et essayées, second code, mises à jour, équipes entraînées, numéros sur papier. | numerique#cyber
Combien de temps pour obtenir un agrément ? | Quatre mois au plus à partir d'un dossier complet. | creercompagnie#dossier
L'agrément vaut-il pour toutes les assurances ? | Non. Il est donné catégorie par catégorie. | creercompagnie#dossier
Peut-on acheter librement une compagnie ? | Non. Il faut un accord pour en prendre le contrôle, ou pour franchir certains seuils de votes. | creercompagnie#capital
Une jeune compagnie perd de l'argent : est-ce normal ? | Oui, les premières années. On le prévoit avec plusieurs courbes, dont une laide. | creercompagnie#plan
Comment perd-on un agrément ? | En ne respectant plus la loi, en devenant trop fragile, ou en ne vendant rien pendant un an. | creercompagnie#perdre
Que fait un conseil d'administration ? | Il fixe le cap et vérifie. La direction, elle, conduit. | gouvernance#troistables
Quels comités sont prévus dans une compagnie ? | Trois : audit, risques, nominations et rémunération. | gouvernance#comites
Que faire en cas de conflit d'intérêts ? | Je le dis, je sors, on l'écrit. | gouvernance#conflit
Pourquoi se méfier d'une prime sur les ventes ? | Elle peut récompenser des contrats qui font perdre de l'argent. | gouvernance#payer
Comment savoir combien de personnes il faut ? | Comptez les heures de travail, puis divisez par les heures utiles d'une personne. | equipes#combien
Peut-on encore embaucher en contrat à durée déterminée ? | Dans des cas précis seulement, comme un remplacement. Depuis mai 2025, le contrat sans date de fin est la règle. | equipes#contrat
Combien coûte un départ ? | Des mois de salaire : 17 000 DT dans notre exemple. Demandez pourquoi avant, pas après. | equipes#cout
Pourquoi une seule personne ne doit-elle pas tout faire ? | Seule, elle pourrait créer un client, ouvrir un sinistre et le payer. On sépare ces clés. | systemes#droits
À quelle heure date votre dernière copie ? | Elle dit exactement ce que vous perdrez en cas de panne. Et une copie se teste. | systemes#panne
Peut-on confier son informatique à un prestataire ? | Oui, mais la compagnie reste responsable devant ses clients. | systemes#choisir
Deux compagnies fusionnent : que devient mon contrat ? | Il continue, avec les mêmes garanties. | fusion#etapes
Que devient mon contrat si la compagnie fait faillite ? | Un fonds de garantie peut régler des indemnités, dans la limite de son argent. Les assurés passent avant le Trésor. | fusion#fin
Quelle règle pour écrire un taux dans un tableur ? | Une seule fois, dans une feuille de paramètres, avec sa source. | tableur#parametres
Pourquoi la somme de ma colonne est-elle fausse ? | Souvent, un nombre est écrit comme un texte, ou un total se cache au milieu de la liste. | tableur#liste
Comment compter les jours entre deux dates ? | On soustrait. Si les deux dates comptent, on ajoute un jour. | tableur#dates
Que faire des millimes qui manquent ? | Le dernier paiement les reçoit. | tableur#dates
`;
export const TAKAFUL = `
Qu'est-ce que le takaful ? | Une entraide organisée : chacun donne une cotisation à un fonds commun, qui aide celui que le malheur frappe. | takaful#principe
Quelle différence avec l'assurance classique ? | L'adhérent donne au fonds, il n'achète pas une garantie. La compagnie gère l'argent, il ne lui appartient pas. | takaful#principe
Pourquoi y a-t-il deux caisses ? | Pour ne jamais mélanger l'argent des adhérents avec celui des actionnaires. | takaful#caisses
Qu'est-ce que la wakala ? | La commission de gestion de la compagnie : 30 % des cotisations au plus. | takaful#caisses
Qu'est-ce que la moudharaba ? | La part de la compagnie sur les revenus des placements : 25 % des revenus nets au plus. | takaful#caisses
Que devient l'excédent du fonds ? | On met d'abord au moins 30 % en réserve. La moitié au moins du reste revient aux adhérents, sauf accord du CGA. | takaful#excedent
Le fonds est vide : qui paie ? | Le retakaful, puis la réserve, puis un prêt sans intérêt de la compagnie. | takaful#deficit
Qui vérifie la conformité charaïque ? | Un comité charaïque, propre à la compagnie. | takaful#controle
Une compagnie peut-elle faire du classique et du takaful ? | Non. Les deux ne peuvent pas cohabiter dans une même compagnie. | takaful#controle
Quelle part du marché a le takaful en Tunisie ? | 7,3 % des primes en 2025, soit environ 308 millions de dinars. | takaful#marche
Comment justifie-t-on un taux de wakala ? | Dépenses couvertes ÷ cotisations, plus une marge, sans dépasser 30 %. | takaful2#prix
Quand fixe-t-on le taux de wakala ? | Avant le début de l'année. Le comité charaïque l'approuve et le CGA en est informé. | takaful2#prix
Que se passe-t-il si un placement perd ? | La perte se déduit avant de calculer la part de la compagnie. | takaful2#placements
Que contient un contrat takaful familial ? | Deux poches : l'une reste à l'adhérent, l'autre est donnée au fonds commun. | takaful2#familial
Peut-on promettre un intérêt en takaful familial ? | Non. L'épargne suit les placements, et peut aussi baisser. | takaful2#familial
Comment partage-t-on un surplus ? | De trois façons : à tous, à ceux sans sinistre, ou net des sinistres. La méthode est écrite au contrat. | takaful2#partage
Quand rembourse-t-on le prêt sans intérêt ? | Avec les premiers surplus, avant toute réserve et tout partage. | takaful2#pret
Un réassureur classique est-il possible ? | En dernier seulement, avec l'accord du comité. On cherche d'abord un réassureur takaful. | takaful2#retakaful
Le fonds familial peut-il aider le fonds général ? | Non, et l'inverse non plus. Chaque fonds porte son propre résultat. | takaful2#partage
Où placer l'argent d'un fonds takaful ? | Dans des placements conformes, comme les sukuk, à la place des obligations à intérêt. | placements#regimes
`;
export const MONDE = `
Quel est le plus ancien contrat d'assurance connu ? | Un acte signé à Gênes en 1347, pour un navire, est souvent cité. | histoire#mer
Quand l'assurance arrive-t-elle en Tunisie ? | En 1874, avec un premier bureau. | histoire#arrivee
Qu'était la cession légale ? | De 1960 à 1980, chaque compagnie cédait 10 % de ses affaires, pour garder des primes au pays. | histoire#cession
Combien pèse le marché tunisien ? | 4 243 millions de dinars de primes en 2025, en hausse de 11,1 %. | marche#note
Quelle branche tire la croissance ? | L'assurance vie : 45 % de la hausse de 2025, avec moins du tiers du marché. | marche#moteurs
Le CGA et la FTUSA donnent deux chiffres : qui a raison ? | Souvent les deux. Leur périmètre est différent : vérifiez ce que chacun additionne. | marche#sources
Grandir suffit-il pour gagner des parts de marché ? | Non. Il faut grandir plus vite que le marché. | marche#parts
Quelle différence entre un point et un pour cent ? | Un point compare deux pourcentages par une soustraction. Un pour cent mesure une hausse par rapport au départ. | marche#temps
L'assurance pèse-t-elle plus au Maroc ? | Oui : 3,7 % du PIB en 2024, contre 2,45 % en Tunisie et 0,51 % en Algérie. | maghreb#penetration
Comment comparer deux pays sans se tromper ? | Avec des taux, des parts et des indices, pas avec des monnaies différentes. | maghreb#mesures
Une hausse de 9 % est-elle meilleure que 5 % ? | Pas toujours. Avec 6 % d'inflation d'un côté et 2 % de l'autre, elles se valent presque. | maghreb#rythme
Qu'est-ce que Solvabilité II ? | La règle européenne depuis 2016 : plus une compagnie prend de risques, plus elle garde de capital. | monde#piliers
Que veut dire « tenir dans 99,5 % des cas » ? | Que la perte dépasse le capital une année sur 200, en moyenne. | monde#deux-cents
Pourquoi n'additionne-t-on pas les risques ? | Parce qu'ils n'arrivent pas tous ensemble. C'est l'effet de diversification. | monde#ensemble
La Tunisie applique-t-elle Solvabilité II ? | Non. Sa marge part des volumes de primes et de sinistres, pas des risques. | monde#tunisie
Une crue de cent ans arrive-t-elle tous les cent ans ? | Non. Elle a une chance sur cent chaque année, et plus d'une sur quatre en trente ans. | climat#cent-ans
Mon contrat couvre-t-il l'inondation ? | Pas automatiquement. L'extension inondation ou séisme se demande. | climat#paie
Qui aide un agriculteur après une sécheresse ? | Un fonds public. Il faut 25 % de dégâts au moins, et l'aide couvre 60 % du dommage, si l'argent suffit. | climat#fonds
Qu'est-ce qu'une assurance paramétrique ? | Elle paie selon une mesure, comme la pluie. C'est rapide, mais parfois à côté du vrai dommage. | climat#parametrique
Qu'est-ce que la microassurance ? | Une vraie assurance, avec un petit prix, pour des familles à petit revenu. | micro#quoi
Pourquoi un petit contrat perd-il de l'argent ? | Les frais fixes mangent la prime. On les partage en groupe, ou l'on renonce. | micro#cout-fixe
Un contrat bon marché est-il forcément bon ? | Non. Regardez ce qui revient aux assurés : 15 DT pour 100 DT, c'est très peu. | micro#valeur
Combien pèse la microassurance en Tunisie ? | Le total n'est pas publié : non disponible. | micro#tunisie
Pourquoi préfère-t-on une petite franchise ? | Parce que perdre fait plus mal que gagner ne fait plaisir. Cette tranquillité a un prix : calculez-le. | ethique#franchise
Comment présenter un risque honnêtement ? | Donnez les deux côtés, « 7 sur 100 », et le montant. | ethique#cadrage
Comment reconnaître une vente trompeuse ? | Si le vendeur ne peut pas vous expliquer sa technique, c'est une tricherie. | ethique#aider
L'intelligence artificielle décidera-t-elle de mon prix ? | Elle y aide déjà. En Europe, la tarification des personnes en vie et en santé est classée à haut risque. | demain#machine
Comment suivre l'avenir sans se perdre ? | Trois tiroirs : déjà écrit, probable, possible. Et pour chaque fait, un seuil et une décision. | demain#trier
Quels métiers trouve-t-on dans l'assurance ? | Cinq familles : vendre, gérer, régler, calculer, contrôler. | metiers#familles
Où apprendre l'assurance en Tunisie ? | À l'IFID, au CTFA et dans des écoles agréées, par exemple. | metiers#former
Comment préparer un entretien d'embauche ? | Lisez les comptes de la compagnie avant d'y aller. | metiers#entretien
Que faire quand je me trompe au travail ? | Le dire dans l'heure. Une erreur annoncée se répare, une erreur cachée grandit. | metiers#debuts
`;

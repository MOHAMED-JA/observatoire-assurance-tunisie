/** Une ligne par question : « question | réponse | chapitre#section ». Chaque nombre d'une réponse doit figurer dans le chapitre cité (vérifié par les tests). */
export const NOTIONS = `
À quoi sert une assurance ? | À échanger une petite perte certaine, la prime, contre la protection d'une grande perte incertaine. | utilite#definition
Pourquoi la prime coûte-t-elle plus que la perte moyenne ? | Parce qu'elle paie aussi les frais et la sécurité. Elle reste utile : la perte moyenne n'arrive jamais, on perd tout ou rien. | utilite#choix
Quels risques faut-il assurer en premier ? | Les risques rares et graves, ceux que vous ne pourriez pas payer seul. Un petit risque fréquent se garde. | utilite#choix
Combien les assureurs tunisiens versent-ils par jour ? | Environ 6,5 millions de dinars par jour en 2025, dimanches et jours fériés compris. | utilite#payer
Pourquoi la banque demande-t-elle une assurance pour un prêt ? | Si l'emprunteur meurt, l'assureur rembourse le capital qui reste dû. La banque est payée et la famille garde le logement. | utilite#credit
Rouler sans assurance, que risque-t-on ? | Une amende de 100 à 1 000 DT et seize jours à trois mois de prison, ou l'une de ces deux peines. L'amende double en cas de récidive. | utilite#obligatoires
Que font les compagnies de l'argent des primes ? | Elles le placent en attendant de payer les sinistres. Fin 2025, ces placements atteignaient 11 153 millions de dinars. | utilite#epargne
Qu'est-ce que le taux de pénétration ? | Les primes divisées par le PIB. En Tunisie, il est de 2,47 % en 2025. | utilite#mesurer
Combien un habitant dépense-t-il en assurance ? | 354 DT de primes par habitant en moyenne en 2025, toutes assurances confondues. | utilite#mesurer
Peut-on s'assurer contre l'usure ? | Non. Ce qui est certain relève de l'entretien. L'assurance ne couvre que ce qui dépend du hasard. | utilite#limites
L'assurance paie-t-elle un dommage causé exprès ? | Jamais au profit de celui qui l'a causé. L'article 4 du code exclut la faute intentionnelle. | utilite#limites
Comment décrit-on un risque ? | Avec deux nombres : sa fréquence et sa gravité. Leur produit donne la perte moyenne. | risque#mesurer
Que veut dire mutualiser ? | Remplacer une perte incertaine et lourde par une petite part, connue, de la perte du groupe. | risque#moyenne
Pourquoi faut-il beaucoup d'assurés ? | Plus le groupe est grand, plus le résultat par personne est prévisible. C'est la loi des grands nombres. | risque#grands-nombres
Qu'est-ce qu'une marge de sécurité ? | Un supplément ajouté à la perte moyenne, pour tenir aussi les années plus mauvaises que prévu. | risque#marge
Quels risques peut-on assurer ? | Ceux qui sont futurs, incertains, involontaires, licites, mesurables et dispersés entre beaucoup de personnes. | risque#assurable
Qu'est-ce que l'antisélection ? | Quand le prix est le même pour tous, les bons risques partent et les mauvais restent. Le prix monte, et d'autres partent encore. | risque#ennemis
Qu'est-ce que l'aléa moral ? | Celui qui se sait couvert fait parfois moins attention. La franchise sert aussi à l'éviter. | risque#ennemis
Quelle différence entre antisélection et aléa moral ? | L'antisélection agit avant la signature, l'aléa moral après. | risque#ennemis
Combien y a-t-il de compagnies en Tunisie ? | 24 compagnies résidentes fin 2025. | acteurs#compagnies
Quelle différence entre un agent et un courtier ? | L'agent représente une compagnie. Le courtier représente l'assuré et cherche pour lui. | acteurs#intermediaires
Peut-on être agent et courtier à la fois ? | Non. Une même personne ne peut détenir qu'une seule carte professionnelle. | acteurs#intermediaires
Les banques peuvent-elles vendre toutes les assurances ? | Non, quatre catégories seulement : les risques agricoles, le crédit et la caution, l'assistance, la vie et la capitalisation. | banqueassurance#droit
Que fait un réassureur ? | Il assure les compagnies. Il ne s'engage jamais directement envers l'assuré. | acteurs#reassureurs
Si le réassureur ne paie pas, suis-je encore couvert ? | Oui. La compagnie reste seule responsable envers vous, même si son réassureur ne paie pas. | acteurs#reassureurs
Qui surveille les compagnies d'assurance ? | Le Comité Général des Assurances, ou CGA. Il contrôle, réglemente, protège les assurés et peut sanctionner. | acteurs#cga
Quelle différence entre le CGA et la FTUSA ? | Le CGA contrôle les compagnies. La FTUSA est leur association professionnelle : elle les représente. | acteurs#autres
Qui décide de payer : l'expert ou la compagnie ? | La compagnie. L'expert donne un avis, et l'assuré peut le contester. | acteurs#evaluer
De quand date le code des assurances ? | De la loi n° 92-24 du 9 mars 1992. Il a été modifié plusieurs fois depuis. | droit#code
Quel texte l'emporte : la loi ou le contrat ? | La loi. Le décret, l'arrêté, le règlement du CGA, puis le contrat précisent chacun l'étage du dessus. | droit#etages
Quelles assurances sont obligatoires en Tunisie ? | Les principales : la responsabilité civile automobile, la décennale, l'incendie des entreprises et le transport des marchandises importées. | droit#obligatoires
Comment lire un article de loi ? | Posez cinq questions : qui, quoi, quand, sauf si, sinon. | droit#methode
Quelle différence entre « doit » et « peut » dans une loi ? | « Doit » oblige, « peut » autorise. Un seul mot change tout l'article. | droit#methode
Comment citer un texte correctement ? | Donnez son numéro, sa date et l'article. Sans l'article, personne ne peut vérifier. | droit#trouver
Un jour ouvré, est-ce un jour du calendrier ? | Non. On ne compte que les jours travaillés : cinq jours ouvrés durent donc souvent une semaine. | droit#methode
`;
export const CONTRAT = `
Quelle différence entre conditions générales et particulières ? | Les particulières décrivent votre cas : vos biens, vos montants, vos dates. Les générales donnent les règles communes. | contrat#documents
Comment modifier un contrat ? | Par un avenant, un document signé des deux parties. Un accord au téléphone ne suffit pas. | contrat#documents
Quelle différence entre exclusion et déchéance ? | L'exclusion écarte l'événement dès le départ. La déchéance fait perdre un droit que l'on avait déjà. | contrat#couvert
Que se passe-t-il si je me trompe de bonne foi en déclarant ? | Le contrat reste valable. Avant un sinistre, la prime est corrigée ; après, l'indemnité est réduite en proportion. | contrat#declaration
Que se passe-t-il si je mens à l'assureur ? | Le contrat est nul. Mais c'est à l'assureur de prouver que vous avez menti volontairement. | contrat#declaration
Ma situation change : quand prévenir l'assureur ? | Dans les huit jours, par lettre recommandée, si le changement rend vos réponses inexactes. | contrat#declaration
Puis-je assurer un bien plus cher que sa valeur ? | Vous pouvez le déclarer, mais vous serez payé sur sa vraie valeur. L'assurance d'un bien répare, elle n'enrichit pas. | contrat#combien
J'ai deux contrats sur le même bien : suis-je payé deux fois ? | Non. Les deux contrats réunis ne dépassent jamais le dommage. Chacun en paie une part. | contrat#combien
Deux contrats décès peuvent-ils payer tous les deux ? | Oui. En assurance de personnes, chaque capital convenu est versé en entier. | contrat#combien
Comment quitter mon assureur ? | Prévenez-le au moins deux mois avant l'échéance annuelle, et gardez la preuve de l'envoi. | contrat#vie
Que devient l'assurance quand je vends mon bien ? | Elle continue au profit de l'acheteur, avec les mêmes obligations. Pour un véhicule, la règle est différente. | contrat#vie
Que devient l'assurance de ma voiture vendue ? | Le contrat est suspendu dix jours après la vente. Sans accord nouveau, il disparaît au bout de deux mois. | contrat#vie
En combien de temps faut-il déclarer un sinistre ? | Cinq jours ouvrés au plus. Deux jours ouvrés pour un vol. | contrat#delais
Combien de temps ai-je pour agir contre mon assureur ? | Deux ans en principe. Après deux ans sans aucun acte, le droit s'éteint : écrivez toujours. | contrat#delais
Que regarder en premier dans une police ? | Qui et quoi sont couverts, contre quels événements, pour combien, avec quelle franchise, quelles exclusions, quelles dates. | contrat#lire
Comment calcule-t-on une prime pure ? | Fréquence des sinistres × coût moyen. Avec 8 % et 3 000 DT, elle vaut 240 DT. | prime#prime-pure
Qu'est-ce que la prime commerciale ? | La prime pure, plus la marge de sécurité, les frais et le bénéfice. C'est le prix avant les taxes. | prime#prime-totale
Pourquoi divise-t-on au lieu d'ajouter les frais ? | Parce que les frais sont une part du prix de vente. On divise donc par ce qui reste après eux. | prime#prime-totale
Comment calculer la prime TTC ? | (Prime nette + accessoires) × 1,12 pour un risque taxé à 12 %, puis on ajoute les sommes fixes. | prime#ttc
Comment retrouver la prime nette à partir du TTC ? | Enlevez d'abord les sommes fixes, puis divisez par 1,12, et enlevez les accessoires. | prime#ttc
Quel est le taux de la taxe sur les assurances ? | 12 % en général et 6 % pour la navigation maritime et aérienne. Rien pour la vie, l'agricole et l'export. | prime#ttc
Que veut dire TUA ? | Taxe unique sur les assurances. La compagnie la collecte pour l'État : ce n'est pas un revenu pour elle. | prime#ttc
Que sont les accessoires de la prime ? | Des frais de contrat ajoutés à la prime nette. Ils supportent aussi la taxe. | prime#ttc
Quand la taxe est-elle due ? | Dès l'émission de la prime, même si le client n'a pas encore payé. | prime#ttc
Pourquoi deux clients paient-ils des prix différents ? | Parce que leurs risques sont différents. Un prix par profil évite que les bons clients paient pour les autres et partent. | prime#profils
Qu'est-ce que la franchise ? | La part du dommage que vous gardez à votre charge. Plus elle est haute, plus la prime baisse. | prime#franchise
Avec 200 DT de franchise, combien touche-t-on pour 600 DT de dégâts ? | 400 DT. Et pour des dégâts de 150 DT, rien : la franchise n'est pas dépassée. | prime#franchise
Quand une ristourne est-elle due ? | Quand la protection s'arrête ou diminue avant la fin payée. On rend alors la part des jours restants, avec sa taxe. | prime#avenant
Comment calculer la prime des jours restants ? | Prime × jours restants ÷ 365. C'est le calcul au prorata. | prime#temps
La commission est-elle rendue avec la ristourne ? | Oui. L'agent restitue la commission qui correspond à la prime rendue. | prime#avenant
Payer en quatre fois raccourcit-il le contrat ? | Non. Le contrat reste annuel. Mais une seule échéance impayée peut suspendre la garantie. | prime#fractionner
Pourquoi le paiement fractionné coûte-t-il plus cher ? | Parce que l'assureur attend son argent et envoie plus de quittances. Le client, lui, garde sa trésorerie. | prime#fractionner
L'assureur peut-il refuser de m'assurer ? | Oui en général, mais pas pour la responsabilité civile automobile. Dix jours de silence valent alors refus. | prime#quittance
Qui fixe la prime si tous refusent d'assurer ma voiture ? | Le Bureau central de tarification, ou BCT. La compagnie qui refuse encore risque une amende de 5 000 à 30 000 DT. | prime#quittance
L'assureur peut-il m'imposer d'autres garanties avec l'obligatoire ? | Non. Lier l'assurance automobile obligatoire à des garanties en plus est puni d'une amende. | prime#quittance
Pourquoi le prix est-il fixé avant de connaître le coût ? | Parce que l'on vend une promesse. Les statistiques d'un grand groupe donnent un coût moyen assez stable. | prime#avant-le-cout
Une exclusion écrite en petits caractères est-elle valable ? | Non. Une nullité, une déchéance ou une exclusion doit être écrite en caractères très apparents. | accidentsvie#lire
Que faut-il garder comme preuve ? | Le contrat, les quittances, les lettres et leurs accusés de réception. Ce qui n'est pas écrit se discute. | contrat#delais
Qui signe quand on assure quelqu'un d'autre ? | Le souscripteur signe et paie. L'assuré est celui sur qui repose le risque. Le bénéficiaire reçoit l'argent. | vie#familles
Puis-je faire assurer une chose qui n'est pas à moi ? | Oui, si vous avez un intérêt légitime à sa conservation, comme un locataire ou un dépositaire. | utilite#definition
`;
export const VOITURE = `
Que couvre l'assurance automobile obligatoire ? | Les dommages causés aux autres. Pas votre voiture, ni vos propres blessures de conducteur. | auto#garanties
Le conducteur fautif est-il soigné par son assurance obligatoire ? | Non. Il lui faut une garantie en plus, pour lui-même. | auto#garanties
Le voleur de ma voiture est-il couvert ? | Non. Ni lui, ni ses complices, ne profitent de la garantie obligatoire. | auto#garanties
Que faire juste après un accident ? | Protéger les lieux, aider les blessés, remplir un constat, prendre des photos, puis déclarer à temps. | auto#constat
Que faire si l'autre conducteur raconte autre chose ? | Écrivez votre désaccord dans la case des observations, avant de signer. | auto#constat
Dois-je signer un constat avec lequel je ne suis pas d'accord ? | Pas sans avoir écrit vos réserves. Une fois signé, le constat devient une preuve. | auto#constat
Accident sans constat : faut-il appeler la police ? | Oui, s'il y a un blessé, si l'autre n'est pas assuré ou s'il refuse de signer. Le procès-verbal remplace alors le constat. | auto#constat
Ma voiture est volée ou brûlée : suis-je payé ? | Seulement avec la garantie « incendie et vol ». Elle n'est pas obligatoire. Déclarez le vol sans attendre. | auto#garanties
Qui paie ma réparation si l'autre est responsable ? | Souvent votre propre compagnie, si les conditions de la convention sont remplies. Elle se retourne ensuite contre l'autre. | auto#materiel
Quelle est la limite de l'indemnisation directe ? | 7 000 DT de dommages au plus, entre deux véhicules identifiés et assurés, avec un constat signé. | auto#materiel
Faut-il toujours un expert ? | Non. Jusqu'à 500 DT, une facture suffit dans la convention d'indemnisation directe. | auto#materiel
Comment décide-t-on qui est responsable ? | Avec un barème : chaque situation, choc arrière ou refus de priorité, correspond à un partage. | auto#materiel
Combien gagne un expert automobile sur un dossier ? | 25 DT d'ouverture, 3 % du dommage jusqu'à 1 000 DT et 1 % ensuite, avec 600 DT d'honoraires au plus. | auto#expertise
Que se passe-t-il si je ne prouve pas la réparation ? | Au bout de 75 jours, l'expert dresse un procès-verbal de carence : la réparation n'a pas été prouvée. | auto#expertise
Peut-on opposer sa faute à un piéton blessé ? | Non, sauf s'il a recherché le dommage ou commis une faute grave injustifiable. | auto#blesses
Comment un blessé est-il indemnisé ? | Selon un barème de la loi. Devant le juge, l'écart est de 15 % au maximum. | auto#blesses
Que reçoit la famille après un décès sur la route ? | Une part du revenu perdu, partagée entre ses membres, avec 80 % au plus pour l'ensemble. | auto#blesses
Que faire si le responsable s'est enfui ? | Un blessé peut saisir le fonds de garantie. Il a trois ans pour le faire. | auto#delais
Que risque un assureur qui n'envoie pas d'offre au blessé ? | Des intérêts au taux légal majoré de moitié, et une amende de 10 % de l'indemnité. | auto#delais
Qu'est-ce que le bonus-malus ? | Un système qui fait suivre le prix selon les accidents que vous causez. Il compte onze classes pour l'usage personnel. | prime#bonus-malus
Dans quelle classe commence un nouveau conducteur ? | En classe 8, s'il est inconnu du fichier des compagnies : il paie le double du tarif. | prime#bonus-malus
Comment assurer une flotte de véhicules ? | L'assureur regarde trois ans d'histoire, compare le S/P à son objectif, et corrige la prime. | auto#flotte
Une caméra de recul est-elle rentable ? | Comparez son prix, 250 DT dans notre exemple, aux accidents évités sur toute la flotte. | auto#flotte
L'automobile est-elle une grande branche ? | La première : 1 659 millions de dinars en 2025, soit 39 % du marché. | auto#chiffres
Pourquoi la prime augmente-t-elle sans accident ? | Les pièces importées suivent le cours du dinar, et le corporel suit les revenus et le SMIG. | auto#chiffres
Puis-je conduire à l'étranger avec mon assurance tunisienne ? | Oui avec une carte : l'orange entre pays arabes, la verte surtout en Europe. Sinon, on achète une assurance frontière. | voyage#voiture
La carte verte répare-t-elle ma voiture ? | Non. Elle protège les victimes que vous pourriez causer, pas votre véhicule. | voyage#voiture
Je rentre de l'étranger avec ma voiture : que montrer ? | Une carte internationale d'assurance valable. Sans elle, il faut acheter une assurance frontière avant de rouler. | frontieres#voiture
Combien de temps dure une assurance frontière ? | Au plus la durée du certificat de circulation délivré par la douane. | frontieres#voiture
J'utilise ma voiture pour travailler : faut-il le dire ? | Oui. Même visiter des clients compte comme un usage professionnel. | numerique#vente
Que paie-t-on pour les travaux et la voiture de remplacement ? | Seulement ce que le contrat promet. L'obligatoire ne prévoit rien pour vous : lisez la garantie dommages et assistance. | auto#garanties
Un accident sur le chemin du travail, qui paie ? | La caisse d'abord, puis l'assureur du responsable complète. On ne reçoit pas deux fois la même somme. | corporel#suite
Mon passager est blessé : est-il protégé ? | Oui. Comme victime, il est indemnisé par l'assurance obligatoire, même si vous êtes en faute. | auto#blesses
La voiture sans conducteur supprimera-t-elle l'assurance ? | Non. Il y aura moins d'accidents, mais des réparations plus chères, et le constructeur pourra devoir payer. | demain#voiture
Pourquoi les pare-chocs modernes coûtent-ils si cher ? | Ils contiennent des capteurs. Il faut les remplacer, puis les régler. | demain#voiture
Quelle différence entre responsabilité civile et tous risques ? | La première répare les autres. La seconde ajoute vos propres dommages, même si vous êtes en tort. | auto#garanties
Le vol se déclare-t-il plus vite ? | Oui : deux jours ouvrés, au lieu de cinq pour un autre sinistre. | contrat#delais
Que se passe-t-il si je ne paie pas ma prime ? | L'assureur vous met en demeure par lettre. La garantie est suspendue 20 jours après, et le contrat peut être résilié 10 jours plus tard. | contrat#delais
Un accident avec trois voitures suit-il la même règle ? | Non. L'indemnisation directe demande une collision entre deux véhicules exactement. | auto#materiel
Que devient le recours si je m'arrange seul avec l'autre ? | Si vous rendez le recours impossible, votre assureur peut réduire ou refuser sa garantie. Ne signez rien. | recours#droit
Combien de temps pour réparer après le constat de l'expert ? | N'attendez pas. Si la réparation n'est pas prouvée au bout de 75 jours, le dossier se ferme en carence. | auto#expertise
Le prix d'une assurance peut-il dépendre du sexe ? | Dans l'Union européenne, non : pour les nouveaux contrats depuis le 21 décembre 2012, la prime est la même. | ethique#prix-juste
Le chargement d'un camion est-il couvert par l'obligatoire ? | Non : les dommages causés pendant le chargement ou le déchargement sont exclus. | auto#garanties
`;

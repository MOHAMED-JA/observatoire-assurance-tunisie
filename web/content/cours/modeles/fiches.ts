/**
 * Fiches de contrôle. « # identifiant | titre | groupe | chapitre#section, chapitre#section » ; « ? » quand s'en servir ; « - » un point à cocher.
 * Un nombre écrit en chiffres doit figurer dans l'un des chapitres cités (vérifié par les tests).
 */
export const FICHES_TEXTE = `
# signer | Avant de signer un contrat | assure | contrat#documents, contrat#lire
? Dix minutes, un stylo, et les conditions particulières sous les yeux.
- J'ai relu chaque réponse du formulaire. Elles sont vraies, et c'est moi qui les ai données.
- Mon nom, mon adresse et mon activité sont exacts.
- Les garanties que l'on m'a promises sont écrites dans les conditions particulières.
- Je connais les plafonds et je sais ce que je paierais au-delà.
- Je connais la franchise, en dinars.
- J'ai lu les exclusions à voix haute.
- Je sais ce que le contrat m'oblige à faire : alarme, serrure, entretien.
- J'ai noté la date d'échéance et la date limite pour partir.
- J'ai une copie de tout ce que je signe.

# accident-route | Au bord de la route, après un choc | assure | auto#constat, sinistre#premiers
? À garder dans la boîte à gants, avec un stylo et un constat vierge.
- Les personnes sont à l'abri, le triangle est posé, les secours sont appelés s'il le faut.
- La police ou la garde nationale est prévenue : blessé, conducteur sans assurance, ou refus de signer.
- J'ai photographié les voitures avant de les déplacer, avec les plaques.
- J'ai recopié les noms, les immatriculations, les compagnies et les numéros de contrat.
- J'ai le nom et le téléphone des témoins.
- Le croquis montre les rues, les flèches et les panneaux.
- Les cases cochées décrivent ce qui s'est passé, et leur nombre est inscrit.
- Mon désaccord, s'il existe, est écrit dans les observations.
- Les deux conducteurs ont signé, et j'ai mon exemplaire.
- Ma déclaration part dans les 5 jours ouvrés.

# quittance | Avant d'accepter une indemnité | assure | sinistre#ordre, sinistre#litige
? La compagnie propose une somme. Une signature peut fermer le dossier.
- J'ai le rapport de l'expert, complet.
- Tous les biens abîmés figurent dans la liste.
- Le taux d'usure correspond à l'âge réel de chaque bien.
- J'ai vérifié le capital déclaré, si une règle proportionnelle est appliquée.
- J'ai retrouvé la franchise et le plafond dans mon contrat.
- J'ai refait le calcul, dans l'ordre du contrat.
- Je sais si la quittance est définitive ou partielle.
- La date du paiement est écrite.

# bulletin-soins | Avant d'envoyer un bulletin de soins | assure | sante#bulletin
? La plupart des refus viennent d'un papier oublié.
- L'ordonnance est jointe, lisible et datée.
- Chaque facture porte le cachet du professionnel de santé.
- La personne soignée est déclarée au contrat, bébé compris.
- L'accord préalable a été obtenu, si l'acte en demande un.
- Le décompte de la CNAM est joint, si elle a déjà remboursé.
- Je suis dans le délai prévu au contrat.
- J'ai gardé une copie de tout.

# voyage | Avant de partir en voyage | assure | voyage#schengen, voyage#voiture, voyage#heure
? Une semaine avant le départ. Trop tard, c'est au comptoir de l'aéroport.
- Le nom sur l'attestation est celui du passeport, lettre par lettre.
- Les dates couvrent tout le séjour, avec quelques jours de plus.
- Tous les pays traversés sont écrits.
- Le montant est assez élevé pour ces pays : 30 000 euros au moins pour un visa Schengen.
- En voiture, la carte orange ou la carte verte est à bord, et le pays n'est pas barré.
- Le numéro d'assistance est dans deux téléphones et sur un papier.
- Mes médicaments et mes ordonnances voyagent avec moi.
- J'ai vérifié que ma carte bancaire ne couvre pas déjà la même chose.

# maison-vide | Avant de laisser la maison vide | assure | frontieres#maison, habitation#eau
? Départ de plusieurs jours, ou résidence secondaire fermée.
- L'eau est coupée au robinet général.
- Le gaz est fermé.
- Portes, volets et fenêtres sont verrouillés comme le contrat le demande.
- Une personne de confiance a les clés et un jour de visite.
- Je sais après combien de jours d'absence la garantie vol s'arrête.
- L'assureur sait que la maison est louée ou inoccupée, si c'est le cas.
- Les photos de l'inventaire sont rangées ailleurs que dans la maison.

# pret | Avant de signer l'assurance d'un prêt | assure | emprunteur#garanties, emprunteur#anticipe
? À la banque, avant la signature du prêt.
- J'ai reçu la notice et je l'ai lue.
- J'ai rempli moi-même le questionnaire de santé, et j'en ai une copie.
- Je sais si l'arrêt de travail est couvert, et après combien de temps.
- Je connais la définition exacte de l'invalidité.
- La garantie dure aussi longtemps que le prêt.
- À deux, la part de chacun est écrite.
- Je sais ce que devient la prime si je rembourse plus tôt.
- Je sais qui prévient l'assureur si le crédit change.

# reveil-entreprise | La revue annuelle de l'entreprise | entreprise | pme#visite, pme#capitaux, pme#calendrier
? Trois mois avant l'échéance, en marchant dans les locaux.
- La liste des machines est à jour, avec leur valeur de remplacement.
- Le stock déclaré est celui du mois le plus haut.
- La marge à protéger en cas d'arrêt a été recalculée.
- Les véhicules vendus sont sortis du contrat, les nouveaux y sont entrés.
- Les nouvelles activités, les travaux et les exportations sont déclarés.
- Les extincteurs et l'installation électrique ont été vérifiés.
- J'ai demandé le relevé des cinq dernières années de sinistres.
- La même demande est partie vers plusieurs compagnies.
- La date limite de résiliation est dans l'agenda.
- Une copie du classeur est rangée hors des locaux.

# salarie | Après un accident du travail | entreprise | accidentstravail#declarer
? Même si la personne n'a pas arrêté de travailler.
- La personne est soignée et accompagnée.
- Le lieu, l'heure, la machine et les témoins sont notés.
- L'accident est déclaré à la caisse dans les 3 jours ouvrables.
- Il est déclaré aussi au poste de police ou de garde nationale, et à l'inspection du travail.
- Le certificat médical du premier jour est au dossier.
- La victime a une copie de la déclaration.
- La cause est corrigée avant la reprise du poste.

# reception-marchandise | À l'arrivée d'une marchandise | entreprise | transport#quai
? Avant de signer le bon de livraison. Après, il est souvent trop tard.
- Les colis sont comptés.
- Le numéro et l'état du plomb sont vérifiés et photographiés.
- Les colis abîmés sont ouverts devant le chauffeur.
- Les réserves sont précises : combien, quoi, quel dommage.
- Le chauffeur a signé après les réserves, pas avant.
- Le commissaire d'avaries est appelé.
- La marchandise abîmée est mise à l'abri, et rien n'est jeté.
- Le dossier réunit facture, connaissement, liste de colisage et réserves.

# cyber | Si les écrans se bloquent | entreprise | numerique#cyber, systemes#panne
? À imprimer. Le jour de l'attaque, l'ordinateur ne l'affichera pas.
- Les machines touchées sont débranchées du réseau, sans être éteintes au hasard.
- La personne responsable de l'informatique est appelée, au numéro écrit sur papier.
- L'heure, le message et les écrans sont photographiés.
- L'assureur est prévenu, avant toute dépense importante.
- Personne ne paie et ne répond aux pirates sans conseil.
- Les sauvegardes sont mises à l'abri avant d'être utilisées.
- Les clients urgents sont servis à la main.
- On cherche si des données personnelles sont parties.

# vente | Avant de faire signer un client | agence | distribution#vendre, conformite#client
? Le contrat le plus rapide est celui qui revient en litige.
- J'ai posé les questions à voix haute, et le client a répondu lui-même.
- J'ai vu l'original de la pièce d'identité.
- Je sais qui signe, qui paie, qui est assuré et qui recevra l'argent.
- Pour une société, j'ai l'extrait du registre et le nom des vrais propriétaires.
- J'ai dit ce que le contrat ne couvre pas.
- J'ai montré la franchise avec un exemple.
- Le client a relu ses réponses avant de signer.
- Il a reçu les conditions générales et une copie du formulaire.
- La date d'effet n'est pas antérieure à la signature.
- L'échéance est dans mon agenda.

# caisse | Chaque soir, avant de fermer l'agence | agence | distribution#feuille, distribution#mois
? Cinq minutes par jour évitent une mauvaise semaine en fin de mois.
- Chaque somme reçue correspond à une quittance.
- L'argent compté est égal à l'argent écrit.
- Les chèques portent la bonne date, le bon nom et une signature.
- Les primes sont séparées de l'argent de l'agence.
- Les attestations utilisées sont notées, les annulées sont gardées.
- Les quittances impayées sont classées par ancienneté.
- Les déclarations de sinistre du jour sont transmises.
- Les espèces importantes sont signalées, versements liés compris.

# avenant | Avant d'émettre un avenant | agence | prime#avenant
? Un changement demandé au téléphone n'existe pas encore.
- La demande du client est écrite et datée.
- La date d'effet est claire, et elle n'est pas dans le passé.
- La prime est calculée sur les jours qui restent.
- La taxe suit la prime, dans les deux sens.
- La commission suit la prime, dans les deux sens.
- Les autres garanties sont encore cohérentes avec le nouveau risque.
- L'avenant est signé des deux parties, et chacun a son exemplaire.

# visite-site | En visitant un site à assurer | agence | grandrisque#visite, grandrisque#decision
? Commencez dehors, à pied, avec une feuille blanche.
- J'ai dessiné le plan, avec les distances entre bâtiments.
- Je sais ce qui brûlerait ensemble.
- Les portes coupe-feu se ferment seules.
- Les produits inflammables sont séparés et rangés.
- Les extincteurs et la réserve d'eau sont vérifiés, et accessibles.
- L'installation électrique a un rapport récent.
- Le personnel a fait un exercice.
- J'ai parlé à quelqu'un d'autre que la direction.
- Les capitaux déclarés ressemblent à ce que j'ai vu.
- Chaque réserve a un délai, une preuve et une conséquence.

# payer | Avant de payer un sinistre | compagnie | sinistre#parcours, sinistre#ordre, systemes#droits
? Le dernier regard, juste avant la validation.
- Le contrat était en vigueur le jour et à l'heure du sinistre.
- La prime était payée, ou la garantie n'était pas suspendue.
- L'événement est couvert, et aucune exclusion ne joue.
- Le rapport d'expert est au dossier, daté et signé.
- L'usure, le capital déclaré, la franchise et le plafond sont appliqués dans l'ordre du contrat.
- Ce qui a déjà été versé est déduit.
- Si un créancier, comme la banque, a un droit sur la somme, il est servi d'abord.
- Le bénéficiaire et son compte bancaire sont vérifiés.
- Si un recours est possible, sa lettre part avec le paiement.
- La personne qui valide n'est pas celle qui a préparé le dossier.

# refuser | Avant de refuser un sinistre | compagnie | fraude#enquete, fraude#decider, sinistre#reclamation
? Un refus doit tenir devant un juge, et devant un client en colère.
- La clause existe dans la version signée par ce client.
- Une exclusion est écrite en caractères très apparents.
- Chaque fait est prouvé par une pièce, pas par une impression.
- Le client a donné sa version avant la décision.
- La partie du dommage qui est due est payée.
- La personne qui a enquêté ne signe pas seule.
- La lettre cite l'article du contrat et les pièces.
- Elle ne contient aucun mot sur l'honnêteté du client.
- Elle explique les recours : contre-expertise, réclamation, CGA.

# rapport-expert | Avant d'envoyer un rapport d'expertise | compagnie | expert#rapport, expert#visite
? Relisez comme une personne qui n'était pas là.
- La mission et sa date sont en première page.
- Les personnes présentes, le lieu et l'heure sont écrits.
- Ce que j'ai vu est séparé de ce que l'on m'a dit.
- Les photos sont numérotées et citées dans le texte.
- Les causes écartées sont expliquées, pas seulement la cause retenue.
- Chaque total peut être refait à partir du tableau.
- Ce qui gêne ma conclusion est écrit aussi.
- Je n'ai rien dit de la garantie.

# dossier-client | Contrôler un dossier client | compagnie | conformite#client, conformite#vigilance
? À l'entrée en relation, puis à chaque événement important du contrat.
- L'identité est vérifiée sur un document officiel, encore valable.
- Le bénéficiaire effectif est identifié, jusqu'à une personne physique.
- L'activité et l'origine des fonds sont comprises.
- Les noms sont comparés aux listes de sanctions.
- Une personne politiquement exposée a l'accord de la direction générale.
- Les espèces sont additionnées, même versées en plusieurs fois.
- Le niveau de vigilance est écrit, avec sa raison.
- Un doute est transmis au responsable, sans prévenir le client.
- Le dossier sera gardé dix ans après la fin du contrat.

# inspecter | Inspecter une agence | compagnie | conformite#audit, distribution#feuille
? Commencez par l'argent : il peut bouger dans l'heure.
- La caisse est comptée à deux, devant l'agent.
- Primes encaissées, versements et solde sont rapprochés.
- Le compte bancaire professionnel est distinct du compte personnel.
- Les attestations reçues, utilisées et restantes tombent juste.
- Les quittances trop anciennes sont expliquées une par une.
- Aucun contrat n'est antidaté après un accident.
- Aucune déclaration de sinistre ne dort dans un tiroir.
- Les remises ont une autorisation.
- La réponse de l'agent est écrite dans le rapport.
- Le rapport est daté, signé et suivi d'un plan d'action.

# cloture | Avant de clôturer les comptes | compagnie | comptabilite#inventaire, comptabilite#arrieres, provisions#sap
? Au 31 décembre, ou à la fin d'un trimestre.
- Le total des primes est le même en production et en comptabilité.
- Les annulations de janvier ont été cherchées dans les contrats de décembre.
- Les primes non acquises sont calculées contrat par contrat.
- Les sinistres déclarés tard sont ouverts.
- Les gros dossiers ont une estimation récente.
- Les frais de gestion des sinistres sont ajoutés : 5 % au moins.
- Les primes impayées sont provisionnées selon leur âge.
- La part des réassureurs est calculée à part, sans réduire les provisions brutes.
- Les soldes des agents et des réassureurs sont confirmés par écrit.
- Chaque écart avec l'année passée a une explication.

# triangle | Avant de signer un calcul de provisions | compagnie | provisions#ibnr, provisions#limites, actuariat#erreur
? Le logiciel a fini. Le travail commence.
- Le triangle correspond aux paiements de la comptabilité.
- Les gros sinistres sont isolés et évalués à part.
- J'ai regardé chaque facteur, et je peux expliquer les plus étranges.
- Un changement de loi, de barème ou de rythme de paiement a été cherché.
- J'ai comparé avec une deuxième méthode.
- J'ai comparé les provisions de l'an dernier avec ce qui s'est passé.
- La marge d'erreur est écrite, pas seulement le chiffre.
- Une autre personne peut refaire le calcul avec mes notes.

# traite | Avant de signer un traité de réassurance | compagnie | reassurance#programme, reassurance2#signature
? Une virgule dans une définition peut coûter plus cher que la commission.
- Les branches couvertes et exclues sont les mêmes que dans nos contrats.
- La définition de l'événement et sa durée sont claires.
- La priorité et le plafond correspondent à notre test de catastrophe.
- Le coût d'une reconstitution est connu.
- Le délai pour déclarer un sinistre est réaliste, et le service sinistres le connaît.
- La note de chaque réassureur est récente.
- Aucun réassureur ne dépasse notre limite.
- Une clause permet de sortir si une note baisse.
- Les dépôts ou les lettres de garantie sont prévus.
- La personne qui signe en a le droit.

# sauvegarde | L'essai de sauvegarde du trimestre | compagnie | systemes#panne, systemes#droits
? Une copie que l'on n'a jamais essayée n'est pas une copie.
- Trois copies existent, sur deux supports, dont une loin du bâtiment.
- Une copie a été remise en place sur une machine vide.
- Le temps de remise en route a été mesuré.
- Dix dossiers pris au hasard sont complets.
- L'ordre de redémarrage est imprimé, avec les numéros de téléphone.
- Les comptes des personnes parties sont fermés.
- Les droits de paiement sont revus avec la direction financière.
- L'essai est daté et signé, avec ce qui a raté.

# conseil | Avant de voter au conseil d'administration | compagnie | gouvernance#dossier, gouvernance#conflit
? La veille, avec le dossier et un crayon.
- J'ai reçu le dossier assez tôt pour le lire.
- J'ai trouvé la mauvaise nouvelle du dossier.
- Je peux expliquer la décision sans mot technique.
- Je sais ce qui se passe si nous ne faisons rien.
- Je connais les limites de risque, et celles qui sont dépassées.
- Les personnes qui contrôlent ont donné leur avis.
- Je n'ai aucun intérêt personnel, ou je l'ai déclaré et je sors.
- Le procès-verbal précédent a été suivi d'effets.

# appel-offres | Avant de déposer une offre | agence | appeloffres#lire, appeloffres#dossier
? Trois jours avant la date limite, par quelqu'un qui n'a rien écrit.
- Le jour, l'heure et le lieu du dépôt sont vérifiés dans le cahier des charges.
- Chaque papier administratif est là, encore valable et signé.
- La garantie provisoire a le bon montant, la bonne durée et le bon nom.
- Chaque ligne de la grille de notation a sa réponse, dans le même ordre.
- Les écarts avec le cahier des charges sont écrits, pas cachés.
- Les prix sont les mêmes partout, en chiffres et en lettres.
- La taxe est comptée comme le demande l'acheteur.
- Les offres administrative, technique et financière sont séparées, si le cahier le demande.
- Nous aurons un reçu avec l'heure.
`;

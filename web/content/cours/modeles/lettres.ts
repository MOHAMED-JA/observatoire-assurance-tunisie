/** Texte de l'article 11 du code des assurances, tel que publié dans la rubrique Réglementation (comparé par les tests). */
export const ARTICLE_11 = "L'assureur peut suspendre le contrat d'assurance quand, l'assuré n'a pas payé à son échéance la prime ou la cotisation d'assurance ou la fraction de cette prime ou cotisation. La suspension ne prend effet que vingt jours après l'envoi à l'assuré, à son dernier domicile connu de l'assureur, et par lettre recommandée avec accusé de réception, d'une mise en demeure d'avoir à payer.\nCette lettre doit comporter une mention claire indiquant qu'elle est envoyée à titre de mise en demeure à l'assuré, rappeler la date de l'échéance de la prime et reproduire le texte du présent article.\nL'assureur a le droit, dix jours à partir de l'expiration du délai fixé à l'alinéa premier du présent article, de résilier le contrat ou d'en poursuivre l'exécution en justice.\nLa résiliation peut se faire par une déclaration de l'assureur contenue dans une lettre recommandée avec accusé de réception adressée à l'assuré.\nLe contrat suspendu ne reprend ses effets que le lendemain du jour où les primes arriérées auront été payées.\nLa résiliation fait que l'assureur ne peut plus réclamer le reliquat de la prime afférent à la période pendant laquelle le risque n'a pas couru.\nLa suspension ou la résiliation est sans effet à l'égard des tiers de bonne foi, bénéficiaires de l'assurance en vertu d'un transfert antérieur à tout sinistre et à la notification de la suspension ou de la résiliation.\nCependant en cas de sinistre, l'assureur peut opposer à ces tiers, à due concurrence, la compensation de la prime afférente à l'assurance dont ils revendiquent le bénéfice.";

/**
 * Lettres à remplir. Une lettre commence par « # identifiant | titre | groupe | chapitre#section | texte de loi ».
 * « ? » quand l'écrire, « ! » comment l'envoyer, « > » à qui, « = » l'objet, « + » une pièce à joindre ; le reste est le corps.
 * « {Étiquette|exemple} » est un champ. Un nombre écrit en chiffres doit figurer dans le chapitre cité (vérifié par les tests).
 */
export const LETTRES_TEXTE = `
# resilier | Résilier mon contrat à l'échéance | contrat | contrat#vie | Code des assurances, article 5
? Vous voulez partir. La lettre doit arriver au moins deux mois avant l'échéance. Envoyez-la deux semaines plus tôt, par prudence. L'assurance vie suit d'autres règles.
! Lettre recommandée avec accusé de réception, huissier, ou dépôt au bureau de l'assureur contre récépissé.
> La compagnie d'assurance
= Résiliation à l'échéance du contrat n° {Numéro du contrat|A-10452}
Je ne souhaite pas poursuivre mon contrat d'assurance {Type de contrat|habitation} n° {Numéro du contrat}. Je le résilie à son échéance du {Date d'échéance|31 mars 2027}, en application de l'article 5 du code des assurances.
Merci de me confirmer par écrit la date de fin de la garantie. S'il s'agit d'un véhicule, merci de joindre mon relevé de bonus-malus.
+ Copie des conditions particulières

# changement | Déclarer un changement du risque | contrat | contrat#declaration | Code des assurances, articles 7 et 9
? Un fait nouveau rend une de vos réponses fausses : travaux, nouvelle activité, autre conducteur, maison louée. Vous avez 8 jours pour l'écrire.
! Lettre recommandée. Gardez la preuve de l'envoi.
> La compagnie d'assurance
= Changement du risque assuré, contrat n° {Numéro du contrat|A-10452}
Je vous informe d'un changement qui concerne mon contrat n° {Numéro du contrat}. Depuis le {Date du changement|3 mai 2027}, la situation est la suivante : {Ce qui a changé|l'atelier stocke aussi des solvants}.
Merci de me confirmer par écrit que ma garantie continue. Si ce changement modifie ma prime, merci de m'envoyer l'avenant à signer.
+ Justificatif du changement : facture, bail ou photo

# baisse | Demander une baisse de prime | contrat | contrat#declaration | Code des assurances, article 9
? Le risque a diminué : alarme posée, activité arrêtée, stock réduit. Cette règle ne concerne pas l'assurance vie.
! Lettre recommandée avec accusé de réception, ou dépôt au bureau de l'assureur contre récépissé.
> La compagnie d'assurance
= Demande de diminution de prime, contrat n° {Numéro du contrat|A-10452}
Le risque couvert par mon contrat n° {Numéro du contrat} a diminué depuis le {Date du changement|3 mai 2027} : {Ce qui a diminué|le stock de solvants a été retiré}.
Je vous demande donc une diminution de ma prime, comme le permet l'article 9 du code des assurances. Merci de m'indiquer le nouveau montant. Si vous refusez, le même article me permet de résilier le contrat trente jours après la notification de cette demande.
+ Preuve de la diminution : facture, photo ou attestation

# vente-voiture | Vendre ma voiture : prévenir l'assureur | contrat | contrat#vie | Code des assurances, article 22
? Dès la vente. Le contrat est suspendu dix jours après, et disparaît au bout de deux mois sans accord nouveau.
! Lettre recommandée.
> La compagnie d'assurance
= Vente du véhicule {Immatriculation|000 TU 0000}, contrat n° {Numéro du contrat|A-10452}
J'ai vendu le véhicule {Marque et modèle|berline grise}, immatriculé {Immatriculation}, le {Date de la vente|12 avril 2027}. Il est assuré chez vous par le contrat n° {Numéro du contrat}.
Merci de m'écrire ce que devient ce contrat, ce que devient la prime déjà payée, et de me remettre mon relevé de bonus-malus. {Mon souhait|Je souhaite résilier ce contrat.}
+ Copie du contrat de vente

# deux-assureurs | Déclarer un deuxième assureur | contrat | contrat#combien | Code des assurances, article 18
? Le même bien est assuré chez deux compagnies. Chacune doit le savoir tout de suite. Envoyez une lettre à l'une et à l'autre.
! Lettre recommandée.
> Chaque compagnie concernée
= Autre assurance sur le même bien, contrat n° {Numéro du contrat|A-10452}
Je vous informe que le bien assuré par mon contrat n° {Numéro du contrat} est aussi couvert par une autre compagnie : {Nom de l'autre compagnie|Compagnie B}. La somme assurée chez elle est de {Somme assurée chez l'autre|30 000 DT}.
Merci d'enregistrer cette déclaration et de me confirmer sa réception.
+ Copie des conditions particulières de l'autre contrat

# copie-contrat | Demander une copie de mon contrat | contrat | contrat#documents | -
? Vous avez perdu vos papiers, ou vous n'avez jamais reçu les conditions générales.
! Courriel, ou dépôt à l'agence contre un reçu.
> L'agence ou la compagnie d'assurance
= Demande de documents, contrat n° {Numéro du contrat|A-10452}
Je n'ai pas en ma possession tous les documents de mon contrat n° {Numéro du contrat}. Merci de m'envoyer une copie du formulaire de déclaration du risque que j'ai signé, des conditions générales, des conditions particulières et de tous les avenants.
Merci aussi de m'indiquer la date de la prochaine échéance.
+ Copie de la carte d'identité

# mes-donnees | Obtenir une copie de mes données personnelles | contrat | conformite#donnees | Loi organique n° 2004-63 du 27 juillet 2004, article 40
? Vous voulez savoir ce qu'une compagnie garde sur vous. Elle a un mois pour répondre, sans frais.
! Lettre recommandée, ou tout moyen qui laisse une trace.
> La compagnie d'assurance
= Accès à mes données personnelles
Je vous demande une copie des données personnelles que vous détenez à mon sujet, en application de la loi organique n° 2004-63 du 27 juillet 2004.
Merci de préciser à quoi elles servent, d'où elles viennent et à qui elles ont été transmises. Si une information est fausse, je vous demanderai de la corriger.
+ Copie de la carte d'identité

# declarer | Déclarer un sinistre | sinistre | sinistre#premiers | Code des assurances, article 7
? Dès que vous le savez, et au plus tard dans les 5 jours ouvrés. Racontez les faits, sans désigner de coupable.
! Lettre recommandée, ou dépôt à l'agence contre un reçu daté.
> La compagnie d'assurance
= Déclaration de sinistre, contrat n° {Numéro du contrat|A-10452}
Je vous déclare le sinistre suivant, survenu le {Date du sinistre|12 avril 2027} vers {Heure|14 heures}, à l'adresse {Lieu du sinistre|12, rue des Oliviers, Sousse}.
Les faits : {Ce que vous avez vu|l'eau est venue du plafond de la cuisine}.
Les biens abîmés, à première vue : {Biens abîmés|le plafond, deux meubles et le parquet}. Cette liste peut être complétée.
J'ai pris les mesures d'urgence et je garde les objets abîmés à la disposition de l'expert. Merci de me donner un numéro de dossier et le nom de la personne qui le suit.
+ Photos numérotées
+ Factures ou preuves d'achat, si elles existent
+ Constat amiable ou procès-verbal, s'il y en a un

# declarer-vol | Déclarer un vol | sinistre | sinistre#premiers | Code des assurances, article 7
? Portez plainte d'abord. Le délai tombe à deux jours ouvrés pour un vol.
! Dépôt à l'agence contre un reçu daté, ou lettre recommandée.
> La compagnie d'assurance
= Déclaration de vol, contrat n° {Numéro du contrat|A-10452}
Je vous déclare un vol constaté le {Date du constat|12 avril 2027} vers {Heure|7 heures}, à l'adresse {Lieu du vol|12, rue des Oliviers, Sousse}.
Les faits : {Ce que vous avez constaté|la porte d'entrée était forcée}.
Les biens disparus : {Biens volés|un ordinateur, un téléviseur et des bijoux}. J'ai porté plainte le {Date de la plainte|12 avril 2027} au poste de {Poste de police|Sousse Médina}.
Si un bien est retrouvé, je vous préviendrai aussitôt.
+ Copie de la plainte
+ Factures, photos ou numéros de série
+ Pour une voiture : carte grise et toutes les clés

# prevenir-voisin | Écrire au voisin après un dégât des eaux | sinistre | habitation#eau | -
? L'eau vient de chez lui, ou de chez vous. Le ton reste cordial : vous le croiserez demain dans l'escalier.
! Remise en main propre, avec une copie signée et datée.
> Le voisin
= Dégât des eaux du {Date du sinistre|12 avril 2027}
Un dégât des eaux a touché {Ce qui est touché|le plafond de ma cuisine} le {Date du sinistre}. L'eau semble venir de {Origine probable|la salle de bains du dessus}.
Je vous propose de remplir ensemble un constat amiable, le {Date proposée|13 avril 2027} à {Heure proposée|18 heures}. Il ne désigne pas de coupable. Il permet à nos deux assureurs de travailler.
Merci de garder la pièce cassée et de prévenir votre assureur. Le mien est {Mon assureur|Compagnie A}, contrat n° {Numéro du contrat|A-10452}.

# prescription | Garder mes droits avant deux ans | sinistre | contrat#delais | Code des assurances, articles 14 et 15
? Votre dossier traîne et les deux ans approchent. Un appel n'arrête rien. Cette lettre, si.
! Lettre recommandée avec accusé de réception. C'est indispensable : sans elle, le délai continue.
> La compagnie d'assurance
= Demande d'indemnisation, sinistre n° {Numéro du sinistre|S-2210}
Le {Date du sinistre|12 avril 2026}, j'ai subi un sinistre déclaré sous le n° {Numéro du sinistre}. À ce jour, il n'est pas réglé.
Je vous demande par la présente le paiement de l'indemnité qui m'est due. Cette lettre recommandée interrompt la prescription, en application de l'article 15 du code des assurances.
Merci de me dire où en est le dossier et quelle pièce manque encore, s'il en manque une.
+ Copie de la déclaration de sinistre

# retard | Réclamer une indemnité en retard | sinistre | sinistre#litige | Code des assurances, article 10
? Le montant est accepté, mais l'argent n'arrive pas.
! Lettre recommandée avec accusé de réception.
> La compagnie d'assurance
= Mise en demeure de payer l'indemnité, sinistre n° {Numéro du sinistre|S-2210}
Vous m'avez proposé une indemnité de {Montant accepté|4 860 DT} pour le sinistre n° {Numéro du sinistre}. Je l'ai acceptée le {Date d'acceptation|2 mai 2027}. Le délai convenu est dépassé et je n'ai rien reçu.
Je vous mets en demeure de payer cette somme. L'article 10 du code des assurances prévoit des intérêts au taux légal, de plein droit, depuis la date où elle est devenue exigible.
Sans réponse de votre part, je saisirai votre service des réclamations, puis le Comité général des assurances.
+ Copie de l'accord signé
+ Relevé d'identité bancaire

# contre-expertise | Demander une contre-expertise | sinistre | sinistre#litige | -
? Vous n'êtes pas d'accord avec le montant ou avec la cause. Lisez d'abord la clause d'expertise : elle dit qui paie. Tant que vous discutez, ne signez pas de quittance définitive.
! Lettre recommandée avec accusé de réception.
> La compagnie d'assurance
= Désaccord avec l'expertise, sinistre n° {Numéro du sinistre|S-2210}
J'ai reçu le rapport d'expertise daté du {Date du rapport|28 avril 2027}. Je ne suis pas d'accord sur le point suivant : {Point contesté|le meuble de cuisine n'est pas compté}.
Je joins {Preuves jointes|la facture et deux devis}, qui donnent un montant de {Montant demandé|2 020 DT}.
Je demande une contre-expertise. Mon expert est {Nom de l'expert choisi|à désigner}. Merci de me proposer une date et de m'envoyer une copie complète du rapport.
+ Devis et factures
+ Photos

# contester-refus | Contester un refus | sinistre | sinistre#litige | Code des assurances, article 12
? La compagnie refuse de payer. Relisez la clause qu'elle invoque dans la version que vous avez signée.
! Lettre recommandée avec accusé de réception, au service des réclamations.
> Le service des réclamations de la compagnie
= Contestation du refus, sinistre n° {Numéro du sinistre|S-2210}
Par votre lettre du {Date du refus|10 mai 2027}, vous refusez de prendre en charge mon sinistre n° {Numéro du sinistre}. Le motif donné est : {Motif du refus|porte non verrouillée}.
Je conteste ce refus pour la raison suivante : {Ma raison|le rapport de police constate que la serrure a été forcée}.
Merci de m'indiquer la clause exacte du contrat que vous appliquez, la page où elle figure et les preuves sur lesquelles vous vous appuyez. L'article 12 du code des assurances annule les exclusions qui ne sont pas écrites en caractères très apparents. Je vous demande de réexaminer mon dossier.
+ Copie de la lettre de refus
+ Preuves : rapport, photos, témoignages

# saisir-cga | Saisir le Comité général des assurances | sinistre | sinistre#reclamation | Règlement du CGA n° 2023-01 du 15 septembre 2023
? Vous avez déjà réclamé par écrit et la compagnie maintient sa position. Cette lettre accompagne le formulaire signé du CGA. Il ne traite pas une affaire déjà devant le juge.
! Dépôt au bureau d'ordre contre un reçu, poste ou courriel.
> Le Comité général des assurances
= Réclamation contre {Nom de la compagnie|Compagnie A}, dossier n° {Numéro du sinistre|S-2210}
Je vous soumets un litige avec {Nom de la compagnie}. Il porte sur {Objet du litige|le refus d'indemniser un dégât des eaux}.
Les faits, dans l'ordre : {Résumé daté des faits|sinistre du 12 avril, refus du 10 mai}.
J'ai écrit à la compagnie le {Date de ma réclamation|15 mai 2027}. Elle a répondu : {Sa réponse|refus maintenu le 2 juin}.
Je demande {Ma demande|le paiement de 2 020 DT}. Aucune action en justice n'est en cours.
+ Formulaire de réclamation signé
+ Copie du contrat
+ Copie de la réclamation et de la réponse
+ Pièces du dossier

# victime-route | Demander réparation après un accident de la route | sinistre | auto#delais | Code des assurances, article 148
? Vous êtes victime de blessures. Vous avez un mois après avoir reçu le procès-verbal d'enquête.
! Lettre recommandée avec accusé de réception, ou tout moyen qui laisse une trace écrite.
> L'assureur du véhicule responsable
= Réclamation amiable, accident du {Date de l'accident|12 avril 2027}
J'ai été victime d'un accident de la circulation le {Date de l'accident} à {Lieu de l'accident|Hammamet}. Votre assuré conduisait le véhicule immatriculé {Immatriculation du responsable|000 TU 0000}. J'ai reçu le procès-verbal n° {Numéro du procès-verbal|345} le {Date de réception du procès-verbal|10 mai 2027}.
Je vous adresse une réclamation amiable, en application de l'article 148 du code des assurances. Merci de me présenter une offre pour chaque préjudice, dans le délai de six mois prévu par ce texte.
Ma profession : {Profession|carreleur}. Mon revenu mensuel : {Revenu mensuel|1 200 DT}. Mes blessures : {Blessures|fracture de la jambe}. L'organisme qui me verse déjà des sommes : {Caisse sociale|CNAM}.
+ Copie du procès-verbal
+ Certificats médicaux et comptes rendus
+ Preuves de revenus
+ Reçus des frais déjà payés

# avance-victime | Demander une avance quand la guérison dure | sinistre | corporel#parcours | Code des assurances, articles 164 et 165
? Quatre mois après votre réclamation, votre état n'est toujours pas stable. L'avance couvre au moins les soins et l'arrêt de travail.
! Lettre recommandée avec accusé de réception.
> L'assureur du véhicule responsable
= Demande d'avance, dossier n° {Numéro du dossier|C-0871}
Je vous ai adressé une réclamation amiable le {Date de ma réclamation|15 mai 2027}. Mon état de santé n'est pas encore consolidé, comme le montre le certificat joint.
Je vous demande de me proposer l'avance prévue par le code des assurances. Mes frais de soins atteignent {Frais de soins|1 850 DT} et mon arrêt de travail dure depuis le {Début de l'arrêt|12 avril 2027}.
Je vous préviendrai dès que mon médecin aura constaté la consolidation.
+ Certificat médical récent
+ Reçus des soins
+ Arrêts de travail

# fonds-garantie | Écrire au fonds de garantie des victimes | sinistre | auto#delais | Code des assurances, article 173
? Le responsable a fui ou n'était pas assuré, et il y a des blessés. Vous avez trois ans depuis que vous connaissez l'absence d'assurance. Le fonds ne répare pas les voitures. Il dépend de la loi de finances depuis 2025 : faites confirmer l'adresse d'envoi par le CGA.
! Lettre recommandée avec accusé de réception, ou tout moyen qui laisse une trace écrite.
> Le Fonds de garantie des victimes des accidents de la circulation
= Demande d'indemnisation, accident du {Date de l'accident|12 avril 2027}
J'ai été victime d'un accident de la circulation le {Date de l'accident} à {Lieu de l'accident|Hammamet}. {Situation du responsable|Le conducteur a pris la fuite et n'a pas été retrouvé.} Je l'ai appris le {Date où je l'ai appris|10 mai 2027}.
Je vous demande l'indemnisation de mes préjudices corporels : {Blessures|fracture de la jambe}.
Je justifie de ma nationalité tunisienne ou de ma résidence en Tunisie par la pièce jointe.
+ Copie du procès-verbal
+ Certificats médicaux
+ Preuves de revenus
+ Pièce d'identité ou titre de séjour

# beneficiaire | Changer la clause bénéficiaire | vie | etapesvie#clause | Code des assurances, articles 2, 39 et 40
? Mariage, naissance, divorce, décès d'un proche : relisez la ligne la plus importante du contrat. Ne vous arrêtez pas à la lettre : demandez l'avenant signé des deux parties.
! Lettre recommandée, ou dépôt contre un reçu.
> La compagnie d'assurance vie
= Changement de bénéficiaire, contrat n° {Numéro du contrat|V-3307}
Je souhaite modifier la clause bénéficiaire de mon contrat n° {Numéro du contrat}. Elle remplace toute clause antérieure.
La nouvelle clause est la suivante : « {Nouvelle clause|Mon conjoint, à défaut mes enfants nés ou à naître, à parts égales, à défaut mes héritiers} ».
Merci de m'envoyer l'avenant à signer et de me dire si un accord d'une autre personne est nécessaire.
+ Copie de la carte d'identité

# rachat | Demander le rachat de mon contrat | vie | vie#sortir | Code des assurances, article 42
? Vous voulez reprendre votre épargne. Demandez d'abord les chiffres : l'avantage fiscal peut être repris avant huit ans, et une avance suffit parfois. Une assurance décès temporaire ne se rachète pas.
! Lettre recommandée avec accusé de réception.
> La compagnie d'assurance vie
= Demande de rachat, contrat n° {Numéro du contrat|V-3307}
Avant de décider, je vous demande de m'écrire la valeur de rachat de mon contrat n° {Numéro du contrat} au {Date de calcul|30 juin 2027}, les frais retenus, l'impôt retenu et la somme que je recevrais. Merci d'indiquer aussi le montant et le coût d'une avance.
{Ma décision|Cette lettre est une demande de renseignements. Je vous confirmerai ma décision après votre réponse.}
+ Copie de la carte d'identité
+ Relevé d'identité bancaire

# reduction | Arrêter de payer sans perdre mon contrat | vie | vie#sortir | Code des assurances, article 41
? Vous ne pouvez plus verser. Après trois primes annuelles payées, le contrat continue avec un capital plus petit.
! Lettre recommandée avec accusé de réception.
> La compagnie d'assurance vie
= Demande de réduction, contrat n° {Numéro du contrat|V-3307}
Je ne peux plus payer les primes de mon contrat n° {Numéro du contrat}. J'ai déjà payé {Nombre de primes annuelles|cinq} primes annuelles.
Je vous demande de réduire le contrat, sans le résilier. Merci de m'écrire le nouveau capital garanti, la date d'effet et les garanties qui s'arrêtent.
Merci de me dire aussi si je pourrai reprendre les versements plus tard.
+ Copie du dernier reçu de prime

# deces-pret | Faire solder le prêt après un décès | vie | emprunteur#sinistre | -
? La personne décédée avait un prêt assuré. Écrivez à la banque et envoyez une copie à l'assureur. Le certificat médical part à part, sous pli fermé, au médecin-conseil.
! Lettre recommandée avec accusé de réception.
> La banque, avec copie à l'assureur du prêt
= Décès de {Nom de la personne décédée|M. ou Mme X}, prêt n° {Numéro du prêt|P-7782}
Je vous informe du décès de {Nom de la personne décédée}, survenu le {Date du décès|3 mars 2027}. Mon lien avec cette personne : {Mon lien|conjoint}. Le prêt n° {Numéro du prêt} était couvert par une assurance décès.
Merci de transmettre à l'assureur le tableau de remboursement et le capital restant dû au jour du décès, et de m'en donner une copie.
Je vous demande de suspendre les mensualités pendant l'étude du dossier, et de rendre celles qui auraient été prélevées après le décès. Quand le prêt sera soldé, merci de m'envoyer l'attestation de fin de dette et la mainlevée de l'hypothèque.
+ Acte de décès
+ Copie du contrat de prêt et de la notice d'assurance

# capital-deces | Demander le capital d'une assurance décès | vie | etapesvie#clause | Code des assurances, article 39
? Un proche est mort et vous pensez être bénéficiaire d'un contrat.
! Lettre recommandée avec accusé de réception.
> La compagnie d'assurance vie
= Demande de versement du capital décès, contrat n° {Numéro du contrat, s'il est connu|V-3307}
Je vous informe du décès de {Nom de la personne décédée|M. ou Mme X}, né ou née le {Date de naissance|5 juin 1961}, survenu le {Date du décès|3 mars 2027}.
Je pense être bénéficiaire du contrat n° {Numéro du contrat, s'il est connu}. Mon lien avec cette personne : {Mon lien|conjoint}. Merci de me confirmer l'existence du contrat et de m'envoyer la liste des pièces à fournir.
Merci d'adresser toute demande de renseignement médical par votre médecin-conseil.
+ Acte de décès
+ Copie de ma carte d'identité
+ Preuve du lien : extrait de naissance ou contrat de mariage

# fin-pret | Récupérer une part de prime après un remboursement anticipé | vie | emprunteur#anticipe | Code des assurances, article 42
? Vous avez remboursé votre prêt plus tôt. La loi ne donne pas de droit automatique : la réponse est dans votre contrat.
! Lettre recommandée, ou courriel avec accusé de lecture.
> L'assureur du prêt, avec copie à la banque
= Remboursement anticipé du prêt n° {Numéro du prêt|P-7782}
J'ai remboursé en totalité le prêt n° {Numéro du prêt} le {Date du remboursement|30 juin 2027}. La prime d'assurance avait été payée d'avance pour toute la durée.
Merci de m'indiquer si le contrat prévoit une ristourne dans ce cas, avec la clause et le détail du calcul. Si elle est due, merci de la verser sur le compte indiqué dans le relevé d'identité bancaire.
+ Attestation de remboursement de la banque
+ Relevé d'identité bancaire

# reserves | Écrire des réserves au transporteur | entreprise | transport#quai | -
? Des colis manquent ou sont abîmés. Écrivez les réserves sur le bon de livraison, puis envoyez cette lettre le jour même. Le contrat de transport peut fixer un délai très court.
! Lettre recommandée avec accusé de réception, copie à l'assureur.
> Le transporteur
= Réserves à la livraison, document de transport n° {Numéro du document de transport|BL-5521}
Nous avons reçu le {Date de livraison|4 juin 2027} à {Lieu de livraison|Radès} la marchandise suivante : {Marchandise|320 cartons de chaussures}.
À l'ouverture, nous avons constaté : {Constat précis|40 cartons manquants, plomb absent}. Ces réserves figurent sur le bon de livraison.
Nous vous tenons responsable de ce dommage, sous réserve de l'expertise. Un commissaire d'avaries passera le {Date de l'expertise|5 juin 2027}. Vous pouvez y assister.
+ Bon de livraison avec réserves
+ Photos du plomb et des colis

# mainlevee | Demander la mainlevée d'une caution | entreprise | caution#signer | -
? Les travaux sont reçus ou la dette est payée. Sans ce papier, le garant peut continuer à facturer.
! Lettre recommandée avec accusé de réception, copie au garant.
> Le bénéficiaire de la caution
= Demande de mainlevée, caution n° {Numéro de la caution|K-118}
La caution n° {Numéro de la caution}, d'un montant de {Montant de la caution|24 000 DT}, garantissait {Ce qui était garanti|la bonne fin des travaux de l'école}. Cette obligation est remplie depuis le {Date de fin|15 mai 2027}, comme le montre la pièce jointe.
Merci de nous envoyer la mainlevée signée, avec l'original de l'acte de caution, et d'en adresser une copie à notre garant : {Nom du garant|Compagnie A}.
+ Procès-verbal de réception, ou preuve du paiement

# transmettre-reclamation | Transmettre à l'assureur la réclamation d'un client | entreprise | responsabilites#reagir | Code des assurances, article 7
? Quelqu'un vous reproche un dommage. Transmettez sa lettre avant de répondre, même si vous pensez n'avoir rien fait. Ne promettez aucune somme.
! Lettre recommandée, ou dépôt à l'agence contre un reçu.
> L'assureur de responsabilité civile
= Réclamation d'un tiers, contrat n° {Numéro du contrat|R-2045}
Nous avons reçu le {Date de réception|6 mai 2027} une réclamation de {Nom du tiers|un client}. Cette personne nous reproche : {Ce qui est reproché|une intoxication après un repas le 1er mai}.
Nous n'avons reconnu aucune responsabilité et nous n'avons rien promis. Nous gardons à votre disposition {Preuves conservées|les relevés de température et les factures du jour}.
Merci d'ouvrir un dossier, de nous dire quoi répondre et qui défendra l'entreprise.
+ Copie de la réclamation
+ Copie de tout courrier de justice

# releve-sinistres | Demander mon relevé de sinistres | entreprise | pme#calendrier | -
? Vous préparez une mise en concurrence. Les autres compagnies demandent cinq ans de sinistres.
! Courriel, trois mois avant l'échéance.
> La compagnie d'assurance actuelle, ou le courtier
= Relevé de sinistres, contrat n° {Numéro du contrat|E-6014}
Nous préparons le renouvellement de nos assurances. Merci de nous envoyer le relevé des sinistres de notre contrat n° {Numéro du contrat} pour les cinq dernières années.
Pour chaque année, merci d'indiquer la prime, le nombre de sinistres, les montants payés et ceux qui restent à payer. Pour le contrat santé, des totaux suffisent, sans aucun nom.
Nous en avons besoin avant le {Date limite|15 septembre 2027}.

# relance | Rappeler une prime avant la mise en demeure | agence | distribution#recouvrement | -
? L'échéance est passée depuis 7 jours. Le premier message reste cordial : beaucoup d'oublis se règlent ainsi.
! Message, courriel ou lettre simple.
> Le client
= Votre prime du {Date d'échéance|1er mars 2027}
Votre contrat {Type de contrat|automobile} n° {Numéro du contrat|A-10452} est arrivé à échéance le {Date d'échéance}. Sauf erreur de notre part, la prime de {Montant de la prime|817,600 DT} n'est pas encore payée.
Vous pouvez régler à l'agence, par virement ou par {Autre moyen de paiement|carte}. Une difficulté ? Appelez-nous : nous chercherons une solution avant que la garantie ne soit menacée.
Si vous avez déjà payé, merci de nous envoyer le reçu et d'oublier ce message.

# mise-en-demeure | Mettre en demeure de payer la prime | agence | distribution#recouvrement | Code des assurances, article 11
? Le client n'a pas répondu aux relances. La lettre part de la compagnie, au dernier domicile connu. Elle doit recopier l'article 11, comme ci-dessous. Cette voie est fermée en assurance vie.
! Lettre recommandée avec accusé de réception. Gardez l'accusé : sans lui, la garantie n'est pas suspendue.
> Le client
= Mise en demeure de payer, contrat n° {Numéro du contrat|A-10452}
La prime de {Montant de la prime|817,600 DT} de votre contrat n° {Numéro du contrat} est arrivée à échéance le {Date d'échéance|1er mars 2027}. Elle reste impayée. La présente lettre vaut mise en demeure de payer.
Sans paiement, la garantie sera suspendue vingt jours après l'envoi de cette lettre. Dix jours plus tard, nous pourrons résilier le contrat ou en demander l'exécution en justice.
Si vous avez déjà payé, merci de nous contacter avec votre reçu.
Texte de l'article 11 du code des assurances :
[[ARTICLE-11]]

# resiliation-impaye | Résilier après une prime impayée | agence | distribution#recouvrement | Code des assurances, article 11
? Trente jours au moins ont passé depuis l'envoi de la mise en demeure, et rien n'est payé.
! Lettre recommandée avec accusé de réception.
> Le client
= Résiliation du contrat n° {Numéro du contrat|A-10452}
Nous vous avons envoyé une mise en demeure le {Date de la mise en demeure|1er avril 2027}. La prime de votre contrat n° {Numéro du contrat} n'a pas été payée. La garantie est suspendue depuis le {Date de suspension|21 avril 2027}.
Nous résilions donc ce contrat à la date du {Date de résiliation|1er mai 2027}, en application de l'article 11 du code des assurances. Ce contrat ne vous protège plus.
Il reste dû {Somme restant due|122 DT de prime nette, plus la taxe}, pour la seule période avant la résiliation. Si vous assurez un véhicule, souvenez-vous que la responsabilité civile est obligatoire.

# declaration-inexacte | Proposer une majoration après une réponse inexacte | agence | contrat#declaration | Code des assurances, article 8
? Vous découvrez une réponse fausse, avant tout sinistre, et rien ne prouve la mauvaise foi. Le client choisit : une prime juste, ou la fin du contrat.
! Lettre recommandée avec accusé de réception.
> Le client
= Mise à jour de votre contrat n° {Numéro du contrat|A-10452}
En relisant votre dossier, nous avons constaté une différence. Le formulaire indique : {Réponse du formulaire|atelier de couture}. La situation réelle est : {Situation constatée|atelier de couture avec stock de solvants}.
La prime qui correspond à ce risque est de {Nouvelle prime|1 000 DT} par an, au lieu de {Prime actuelle|750 DT}. Si vous l'acceptez, merci de nous renvoyer l'avenant joint, signé.
Sans votre accord, le contrat sera résilié dix jours après la notification de cette lettre, comme le prévoit l'article 8 du code des assurances. Nous vous rendrons alors la prime de la période non couverte.
+ Avenant à signer
+ Copie du formulaire de déclaration

# accuse-reception | Accuser réception d'un sinistre | agence | sinistre#parcours | -
? Le jour même. Le client cesse d'appeler quand il sait qui s'occupe de lui, et ce qui manque.
! Courriel ou lettre simple.
> Le client
= Votre sinistre du {Date du sinistre|12 avril 2027}, dossier n° {Numéro du dossier|S-2210}
Nous avons bien reçu votre déclaration le {Date de réception|13 avril 2027}. Votre dossier porte le numéro {Numéro du dossier}. {Nom du gestionnaire|Feten} le suit et répond au {Téléphone|numéro direct}.
Il nous manque : {Pièces manquantes|la facture du plombier}. Merci de l'envoyer avant le {Date limite|25 avril 2027}.
L'expert vous appellera avant le {Date de contact de l'expert|18 avril 2027}. Gardez les objets abîmés jusqu'à son passage. Cette lettre ne vaut pas encore accord sur la garantie.

# expliquer-indemnite | Expliquer une indemnité, ligne par ligne | agence | sinistre#ordre | -
? Avant le virement. Un client qui comprend le calcul conteste moins.
! Courriel ou lettre simple, avec la quittance à signer.
> Le client
= Votre indemnité, dossier n° {Numéro du dossier|S-2210}
Voici comment nous avons calculé votre indemnité.
Prix de remplacement à neuf : {Prix à neuf|12 000 DT}. Après déduction de l'usure : {Valeur après usure|7 200 DT}. Après application du capital déclaré : {Après règle proportionnelle|5 400 DT}. Franchise du contrat : {Franchise|540 DT}.
Nous vous versons donc {Indemnité versée|4 860 DT}, avant le {Date du virement|15 mai 2027}, après votre accord.
Si un chiffre vous surprend, appelez-nous avant de signer. Vous pouvez demander une contre-expertise.
+ Rapport d'expertise
+ Quittance à signer

# convoquer-medical | Convoquer à une expertise médicale | agence | corporel#medecin | Code des assurances, article 139
? Une victime doit être examinée. Elle est prévenue au moins quinze jours avant.
! Lettre recommandée avec accusé de réception.
> La victime
= Examen médical du {Date de l'examen|20 septembre 2027}, dossier n° {Numéro du dossier|C-0871}
Pour préparer l'offre d'indemnisation, nous vous demandons de rencontrer un médecin expert inscrit sur la liste officielle : {Nom du médecin|Dr X}. L'examen aura lieu le {Date de l'examen} à {Heure de l'examen|10 heures}, à l'adresse {Adresse de l'examen|cabinet du médecin, Tunis}.
Nous payons cet examen. Vous pouvez venir avec votre propre médecin, à vos frais.
Merci d'apporter vos radios, vos comptes rendus, vos ordonnances et une description de votre métier. Si la date ne vous convient pas, appelez-nous.

# recu-notice | Faire signer le reçu de la notice | agence | distribution#vendre | Règlement du CGA n° 3 de 2022
? Contrat collectif : santé, prévoyance ou prêt. C'est au souscripteur de prouver que l'adhérent a reçu la notice.
! Remise en main propre. Un exemplaire signé reste au dossier.
> L'employeur, la banque ou l'association qui a souscrit le contrat
= Reçu de la notice d'information, contrat collectif n° {Numéro du contrat|G-0450}
J'ai reçu ce jour la notice du contrat collectif n° {Numéro du contrat}, souscrit par {Souscripteur|la société Jasmin Meubles} auprès de {Nom de la compagnie|Compagnie A}.
On m'a expliqué les garanties, les exclusions, les démarches en cas de sinistre et les délais. J'ai pu poser mes questions.
La personne à contacter est {Personne à contacter|le service du personnel}.

# oui-si | Accepter un risque sous conditions | agence | grandrisque#decision | -
? Le risque deviendra bon après des travaux précis. Chaque travail a un délai et une preuve.
! Courriel avec accusé de réception, puis lettre signée.
> Le client ou son courtier
= Conditions de notre accord, {Site visité|usine de meubles}
Nous avons visité votre site le {Date de la visite|9 juin 2027}. Nous acceptons de l'assurer aux conditions suivantes.
Avant la prise d'effet : {Condition préalable|remettre en service la fermeture automatique de la porte coupe-feu}. Sans cela, le contrat ne commence pas.
Ensuite, avec une preuve pour chaque point : {Travaux et délais|vérifier les extincteurs sous 30 jours, former les équipes sous 90 jours}.
Ces conditions et la conséquence d'un retard seront écrites dans le contrat. Notre proposition reste valable jusqu'au {Date limite|30 juin 2027}.

# recours | Réclamer à l'assureur du responsable | metier | recours#calendrier | Convention hors IDA du 17 décembre 1993
? Vous avez payé votre assuré, et un autre conducteur est responsable. La compagnie adverse a 30 jours pour répondre.
! Séance entre compagnies, plateforme commune ou lettre recommandée.
> La compagnie du responsable
= Recours, notre dossier n° {Notre numéro de dossier|S-2210}, votre assuré {Nom de l'assuré adverse|M. ou Mme X}
Un accident a eu lieu le {Date de l'accident|12 avril 2027} à {Lieu de l'accident|Sousse} entre nos deux assurés. Le véhicule du vôtre est immatriculé {Immatriculation adverse|000 TU 0000}, contrat n° {Contrat adverse|B-7781}.
Selon le tableau des responsabilités, sa part est de {Part de responsabilité|75 %}. Le dommage s'élève à {Montant du dommage|6 000 DT}. Nous vous réclamons donc {Somme réclamée|4 500 DT}.
Merci de nous donner votre position dans les 30 jours. Un refus doit être motivé. À défaut d'accord, nous saisirons la commission de conciliation.
+ Constat ou procès-verbal
+ Rapport d'expert et facture

# avis-reassureur | Prévenir le réassureur d'un gros sinistre | metier | sinistregeant#trois-jours | -
? Dans les premières heures. Le traité fixe souvent un délai. Un ordre de grandeur suffit.
! Courriel, avec demande d'accusé de réception.
> Le réassureur, ou le courtier de réassurance
= Avis de sinistre, traité {Nom du traité|excédent de sinistre incendie 2027}
Nous vous déclarons le sinistre suivant. Assuré : {Nom de l'assuré|usine de meubles}. Date et heure : {Date et heure|14 juillet 2027, 3 heures}. Lieu : {Lieu|zone industrielle de Sousse}. Cause connue à ce jour : {Cause connue|en cours de recherche}.
Première estimation, pour l'ensemble du dommage : {Estimation totale|entre 6 et 9 millions de dinars}. Notre part, avant réassurance : {Notre part|40 %}. Cette estimation est provisoire.
L'expert désigné est {Nom de l'expert|cabinet X}. Nous vous enverrons un nouveau point le {Date du prochain point|21 juillet 2027}. Merci de nous dire si vous souhaitez envoyer un expert.

# mission-expert | Donner une mission à un expert automobile | metier | auto#expertise | Convention expertise automobile, FTUSA, 1993
? Dès que la garantie est vérifiée. Les délais de la convention partent de ce jour.
! Courriel ou plateforme, avec le constat.
> L'expert automobile
= Mission d'expertise, dossier n° {Numéro du dossier|S-2210}
Nous vous confions l'expertise du véhicule {Marque et modèle|citadine blanche}, immatriculé {Immatriculation|000 TU 0000}. Il est visible à {Lieu de visite|garage X, Sousse}. Contact : {Contact de l'assuré|nom et téléphone}.
Merci de décrire les dommages, de dire s'ils correspondent au choc déclaré, de chiffrer la réparation et la vétusté, et de contrôler les travaux avant votre rapport final.
Votre mission est technique. Elle ne porte ni sur la garantie ni sur les responsabilités. Au-dessus de 2 000 DT de dommage, votre constat préliminaire part sous dix jours chez l'assureur du responsable : {Assureur adverse|Compagnie B}.
+ Constat amiable
+ Photos envoyées par l'assuré
`;

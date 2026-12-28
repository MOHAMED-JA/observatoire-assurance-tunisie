/** Plan du cours, seule source de la numérotation des chapitres. */
export interface ChapitrePlan { id: string; titre: string; x: string; calculs?: string; }
export interface PartiePlan { titre: string; x: string; chapitres: ChapitrePlan[] }

export const PLAN: PartiePlan[] = [
  {
    titre: "Les bases", x: "Ce qu'il faut savoir avant d'ouvrir un premier dossier.",
    chapitres: [
      { id: "utilite", titre: "À quoi sert l'assurance", x: "Protéger une famille, garantir un prêt, financer un pays." },
      { id: "risque", titre: "Le risque et la mutualisation", x: "Pourquoi un groupe est prévisible quand une personne ne l'est pas.", calculs: "loi des grands nombres, moyenne et écart-type" },
      { id: "acteurs", titre: "Les acteurs du secteur", x: "Compagnies, agents, courtiers, réassureurs, experts, CGA, FTUSA : qui fait quoi." },
      { id: "contrat", titre: "Le contrat d'assurance", x: "Garanties, exclusions, délais : lire une police sans rien manquer." },
      { id: "prime", titre: "Le calcul de la prime", x: "De la première statistique au dernier millime de la quittance.", calculs: "prime pure, chargements, bonus-malus, franchise, prorata" },
      { id: "sinistre", titre: "Le sinistre et l'indemnisation", x: "De la déclaration au règlement, étape par étape.", calculs: "vétusté, règle proportionnelle, plafonds" },
      { id: "droit", titre: "Le cadre juridique", x: "Code des assurances, décrets, arrêtés, règlements du CGA : quel texte dit quoi, et comment le retrouver." },
    ],
  },
  {
    titre: "Les branches", x: "Chaque branche a ses garanties, ses chiffres et ses pièges.",
    chapitres: [
      { id: "auto", titre: "Automobile", x: "Responsabilité civile, dommages, constat amiable, indemnisation des blessés.", calculs: "barème corporel, coût d'un sinistre" },
      { id: "sante", titre: "Santé (groupe maladie)", x: "Le contrat d'entreprise, le bulletin de soins et le complément à la CNAM.", calculs: "remboursement, S/P d'un groupe" },
      { id: "incendie", titre: "Incendie et risques divers", x: "Habitation, commerce, usine, chantier, responsabilité.", calculs: "capitaux assurés, sous-assurance" },
      { id: "responsabilites", titre: "Les responsabilités professionnelles", x: "Médecin, avocat, architecte, restaurateur, industriel : la faute, la victime et la garantie.", calculs: "indemnité, perte de chance, plafonds" },
      { id: "transport", titre: "Transport, crédit, agricole", x: "Une cargaison, une facture impayée, une récolte." },
      { id: "vie", titre: "Assurance vie", x: "Décès, épargne, retraite et capitalisation.", calculs: "table de mortalité, valeur actuelle, provision mathématique" },
      { id: "emprunteur", titre: "L'assurance emprunteur", x: "Protéger un prêt, une famille et une maison, du premier versement au dernier.", calculs: "capital restant dû, prime, quotité" },
      { id: "takaful", titre: "Takaful", x: "Le fonds des participants, l'opérateur et le partage de l'excédent.", calculs: "wakala, moudharaba, excédent" },
    ],
  },
  {
    titre: "La vie quotidienne", x: "La maison, les voyages, les accidents et les grandes étapes : l'assurance vue par les familles.",
    chapitres: [
      { id: "habitation", titre: "L'assurance habitation", x: "Le feu, l'eau, le vol et la facture du voisin.", calculs: "inventaire, vétusté, responsabilité" },
      { id: "voyage", titre: "Voyage et assistance", x: "Visa, hôpital à l'étranger, rapatriement, carte orange.", calculs: "plafond et reste à payer" },
      { id: "accidentsvie", titre: "Les accidents de la vie", x: "Quand personne n'est responsable : capital, indemnité journalière et caisse.", calculs: "capital d'invalidité, indemnité journalière" },
      { id: "protectionjuridique", titre: "La protection juridique", x: "Faire valoir ses droits sans se ruiner.", calculs: "gain espéré, seuil et plafond" },
      { id: "handicap", titre: "Handicap et dépendance", x: "Les droits, le coût de l'aide, l'avenir d'un enfant.", calculs: "pension majorée, budget d'aide" },
      { id: "etapesvie", titre: "Les étapes d'une vie", x: "Mariage, enfant, divorce, retraite, héritage : que changer, et quand.", calculs: "capital décès, pension CNSS" },
      { id: "frontieres", titre: "Vivre entre deux pays", x: "Tunisiens à l'étranger, étrangers en Tunisie : voiture, maison, retraite.", calculs: "carrière partagée" },
    ],
  },
  {
    titre: "L'entreprise", x: "Protéger ceux qui travaillent, ceux qui dirigent, et tout ce qui tourne, flotte ou vole.",
    chapitres: [
      { id: "accidentstravail", titre: "Les accidents du travail", x: "La caisse, les délais, la rente et la place du contrat privé.", calculs: "indemnité journalière, rente" },
      { id: "prevoyance", titre: "Prévoyance et retraite complémentaire", x: "Ce qu'une entreprise peut offrir à son équipe.", calculs: "complément de salaire, capital retraite" },
      { id: "dirigeants", titre: "Personne-clé et dirigeants", x: "Assurer les têtes : le savoir, les associés, le gérant.", calculs: "marge perdue, rachat de parts" },
      { id: "machines", titre: "Machines, informatique et soleil", x: "Le boulon dans les rouleaux, le café sur le serveur, les panneaux du toit.", calculs: "bris de machine, arrêt" },
      { id: "navires", titre: "Navires, pêche et plaisance", x: "La mer, ses mots et ses propres lois.", calculs: "abordage, délaissement, limite" },
      { id: "avions", titre: "Avions et drones", x: "Qui paie ce qui tombe du ciel.", calculs: "coût d'une flotte" },
      { id: "caution", titre: "Caution et garanties", x: "« S'il ne paie pas, je paierai. »", calculs: "garanties d'un marché, commission" },
      { id: "pme", titre: "Assurer une PME de A à Z", x: "Sept visites pour ranger une boîte à chaussures.", calculs: "capitaux, franchise, budget" },
      { id: "activites", titre: "Le guide par activité", x: "Douze métiers, douze fiches, une question oubliée à chaque ligne.", calculs: "garder ou assurer" },
    ],
  },
  {
    titre: "Les sinistres", x: "Voir, mesurer, réclamer, juger, et tenir bon le jour où tout arrive en même temps.",
    chapitres: [
      { id: "expert", titre: "Le métier d'expert", x: "La visite, la cause, le chiffrage et le rapport.", calculs: "stock disparu, remise en état" },
      { id: "corporel", titre: "Le dommage corporel", x: "De l'hôpital à la signature, avec les deux barèmes officiels.", calculs: "valeur du point, dossier complet" },
      { id: "recours", titre: "Le recours entre compagnies", x: "Récupérer ce que l'on a payé pour un autre.", calculs: "partage, recours croisés, retard" },
      { id: "proces", titre: "Médiation, arbitrage, procès", x: "Quatre portes pour finir une dispute.", calculs: "signer ou plaider" },
      { id: "jurisprudence", titre: "Décisions de justice expliquées", x: "Quinze décisions, quinze leçons pour lundi matin.", calculs: "revenu non déclaré" },
      { id: "sinistregeant", titre: "Gérer un sinistre géant", x: "Soixante-douze heures, trois piles et une avance.", calculs: "équipe, avance, événement" },
    ],
  },
  {
    titre: "Vendre et servir", x: "Négocier, ouvrir sa porte, se faire connaître, et bien recevoir ceux qui entrent.",
    chapitres: [
      { id: "negocier", titre: "Négocier et répondre aux objections", x: "Écouter, défendre son prix et finir proprement.", calculs: "remise, franchise échangée" },
      { id: "ouvriragence", titre: "Ouvrir son agence ou son cabinet", x: "Le dossier, l'adresse, l'argent et les cent premiers jours.", calculs: "trésorerie, embauche" },
      { id: "marketing", titre: "Le marketing de l'assurance", x: "À qui parler, quoi promettre, combien dépenser.", calculs: "coût et valeur d'un client" },
      { id: "banqueassurance", titre: "La bancassurance", x: "L'assurance au guichet de la banque, en vrais chiffres.", calculs: "commission d'une agence" },
      { id: "appeloffres", titre: "Répondre à un appel d'offres", x: "Lire, décider, chiffrer et déposer la veille.", calculs: "note d'une offre, vrai coût" },
      { id: "accueil", titre: "L'accueil et la relation client", x: "La file, le téléphone, la colère et les mots simples.", calculs: "attente, note de recommandation" },
    ],
  },
  {
    titre: "La compagnie", x: "Ce qui se passe derrière le contrat.",
    chapitres: [
      { id: "distribution", titre: "La distribution", x: "Agents, courtiers, banques, vente en ligne.", calculs: "commissions" },
      { id: "produit", titre: "Créer un produit d'assurance", x: "D'un besoin entendu dans la rue à un contrat vendu, puis corrigé.", calculs: "prix, seuil de rentabilité" },
      { id: "reassurance", titre: "La réassurance", x: "Comment une compagnie s'assure à son tour.", calculs: "quote-part, excédent de plein, excédent de sinistre" },
      { id: "grandrisque", titre: "Souscrire un grand risque", x: "Visiter une usine, la noter, fixer un prix, placer le capital, accepter ou refuser.", calculs: "note pondérée, franchise, partage" },
      { id: "provisions", titre: "Les provisions techniques", x: "L'argent mis de côté pour les sinistres à venir, même ceux que personne n'a encore déclarés.", calculs: "primes non acquises, sinistres à payer, IBNR par triangle (chain ladder)" },
      { id: "actuariat", titre: "L'actuariat, deuxième niveau", x: "Un tarif à plusieurs critères, la confiance à accorder à un client, et la marge d'erreur d'une provision.", calculs: "méthode des marges, crédibilité, Bornhuetter-Ferguson, Mack" },
      { id: "placements", titre: "Les placements", x: "Le catalogue officiel des actifs admis, avec ses minimums et ses plafonds.", calculs: "répartition d'un portefeuille, couverture des provisions" },
      { id: "comptabilite", titre: "La comptabilité de l'assurance", x: "Les normes NC 26 à NC 31, et les écritures d'une prime, d'un sinistre et d'une provision." },
      { id: "comptes", titre: "Lire les comptes", x: "Bilan, comptes techniques, état de résultat d'une compagnie tunisienne." },
      { id: "ratios", titre: "Les ratios", x: "S/P, frais, ratio combiné, ROE : ce qu'ils disent et ce qu'ils cachent.", calculs: "tous les ratios, sur des comptes publiés" },
      { id: "solvabilite", titre: "Solvabilité et contrôle", x: "Ce que la loi exige pour qu'une compagnie tienne ses promesses.", calculs: "marge de solvabilité" },
      { id: "risques", titre: "Gérer les risques de la compagnie", x: "Dessiner la carte, fixer des limites, tester le pire, accorder les dates.", calculs: "test de résistance, duration" },
      { id: "valorisation", titre: "Combien vaut une compagnie ?", x: "Patrimoine, bénéfices, dividendes, portefeuille : quatre méthodes et les sociétés cotées à Tunis.", calculs: "actif net, PER, PBR, dividendes actualisés" },
      { id: "conformite", titre: "La conformité et le contrôle interne", x: "Connaître le client, déclarer un soupçon, protéger les données, contrôler sans bloquer.", calculs: "bénéficiaire effectif, seuils, note de risque" },
      { id: "fraude", titre: "La fraude à l'assurance", x: "Repérer un signe, vérifier, prouver, décider, sans jamais accuser à tort.", calculs: "coût par contrat, fiabilité d'une alerte, gain d'une vérification" },
      { id: "numerique", titre: "Le numérique et l'intelligence artificielle", x: "Vente en ligne, déclaration par photo, tarifs, modèles, cyber : ce qu'on leur confie, et leurs limites.", calculs: "entonnoir de vente, prix par coefficients, arrêt d'activité" },
    ],
  },
  {
    titre: "Diriger", x: "Fonder une compagnie, la conduire, payer ses impôts, la marier ou la sauver.",
    chapitres: [
      { id: "creercompagnie", titre: "Créer une compagnie", x: "Le capital, le dossier d'agrément et trois courbes, dont une laide.", calculs: "plan sur cinq ans, point d'équilibre" },
      { id: "gouvernance", titre: "La gouvernance", x: "Conseil, comités, conflits d'intérêts : qui décide, qui vérifie, qui sort de la pièce.", calculs: "prime d'un dirigeant" },
      { id: "equipes", titre: "Conduire des équipes", x: "Compter le travail, recruter, transmettre et mesurer sans abîmer.", calculs: "taille d'une équipe, coût d'un départ" },
      { id: "systemes", titre: "L'informatique et les données", x: "Le voyage d'un contrat, les clés, les copies et l'escalier jusqu'à la facture.", calculs: "coût d'une panne, doublons" },
      { id: "fiscalite", titre: "La fiscalité d'une compagnie", x: "L'impôt que l'on supporte et celui que l'on transporte, avec le calendrier.", calculs: "résultat fiscal, impôt, minimum, acomptes" },
      { id: "fusion", titre: "Fusion, redressement, liquidation", x: "Se marier, se soigner ou fermer, et ce que devient le contrat du client.", calculs: "parité d'échange, file des créanciers" },
      { id: "reassurance2", titre: "La réassurance, deuxième niveau", x: "Le prix d'un étage, la reconstitution, l'événement et la signature d'en face.", calculs: "taux d'un étage, reconstitution, commission à échelle" },
    ],
  },
  {
    titre: "Approfondir", x: "Apprivoiser le hasard, tenir un tableur, entrer dans les comptes du takaful.",
    chapitres: [
      { id: "probabilites", titre: "Probabilités et statistiques de zéro", x: "Huit tasses de café pour comprendre les chances, les moyennes et les fausses preuves.", calculs: "alarme, médiane, écart-type, Poisson, sondage" },
      { id: "tableur", titre: "Le tableur de l'assureur", x: "Un classeur à télécharger, dix fonctions et six contrôles avant d'envoyer.", calculs: "quittance, échéancier, tableau de bord, triangle" },
      { id: "takaful2", titre: "Takaful, deuxième niveau", x: "Le prix de la gestion, le partage du surplus, le prêt, et deux vrais comptes à lire.", calculs: "taux de wakala, partage, prêt sans intérêt" },
    ],
  },
  {
    titre: "Le secteur", x: "La Tunisie, ses voisins, le monde, demain, et vos débuts.",
    chapitres: [
      { id: "histoire", titre: "L'histoire de l'assurance", x: "De Babylone à Tunis Re : qui a inventé quoi, et pourquoi." },
      { id: "marche", titre: "Le marché tunisien", x: "Primes, branches et parts de marché, avec les données de l'Observatoire." },
      { id: "maghreb", titre: "Comparaison au Maghreb", x: "Tunisie, Algérie et Maroc, à définitions égales." },
      { id: "monde", titre: "L'assurance dans le monde et Solvabilité II", x: "Quatre pays, quatre idées, puis la règle européenne calculée à la main.", calculs: "besoin de capital, diversification, taux de couverture" },
      { id: "climat", titre: "Climat et catastrophes naturelles", x: "Crues, séismes, sécheresse : pourquoi c'est difficile à assurer, et qui paie.", calculs: "période de retour, fonds des calamités, contrat paramétrique" },
      { id: "micro", titre: "La microassurance", x: "Un contrat à deux dinars par mois : pourquoi c'est difficile, et comment y arriver.", calculs: "prime minimale, part rendue aux assurés" },
      { id: "ethique", titre: "Éthique et psychologie du risque", x: "Nos cinq erreurs face au danger, le prix juste, et six questions pour trancher.", calculs: "prix de la tranquillité, prix unique" },
      { id: "demain", titre: "L'assurance de demain", x: "Voiture sans conducteur, machine qui décide, vies plus longues : trier le certain du rêve.", calculs: "scénario automobile, prévention, trou de protection" },
      { id: "metiers", titre: "Les métiers et l'avenir", x: "Souscripteur, gestionnaire de sinistres, actuaire, inspecteur : le quotidien et les débouchés." },
      { id: "examen", titre: "L'examen final", x: "Cinquante questions, cinq problèmes, et la liste de ce qu'il faut relire." },
    ],
  },
];

const ORDRE = PLAN.flatMap((p) => p.chapitres.map((c) => c.id));
export const NB_CHAPITRES = ORDRE.length;
/** Numéro d'un chapitre, ou du suivant dans la liste s'il n'est pas au plan ; les renvois du texte passent par lui et suivent donc le plan. */
export const numero = (...ids: string[]): number => {
  const id = ids.find((x) => ORDRE.includes(x));
  if (!id) throw new Error(`Chapitre inconnu : ${ids.join(", ")}`);
  return ORDRE.indexOf(id) + 1;
};
const LISTE = PLAN.flatMap((p) => p.chapitres.map((c) => ({ partie: p.titre, c })));
export const partieDe = (id: string): string => LISTE[numero(id) - 1]!.partie;
export const planDe = (id: string): ChapitrePlan => LISTE[numero(id) - 1]!.c;
/** Chapitres voisins, pour passer de l'un à l'autre. */
export const voisins = (id: string): { avant?: ChapitrePlan; apres?: ChapitrePlan } => ({ avant: LISTE[numero(id) - 2]?.c, apres: LISTE[numero(id)]?.c });
export const IDS: readonly string[] = ORDRE;

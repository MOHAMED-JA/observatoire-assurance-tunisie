/** Dossiers à résoudre : des pièces, puis des décisions à prendre dans l'ordre. Chaque étape renvoie à la section qui donne la règle.
 *  Personnes et montants fictifs. Les calculs sont refaits par tests/unit/cours-pratique.test.ts. */
import type { Reponse } from "@/lib/cours/types";
import type { Lieu } from "./modeles";

export interface Etape { q: string; choix?: string[]; bonne?: number; reponse?: Reponse; pourquoi: string; ou: string }
export interface Dossier { id: string; titre: string; role: string; x: string; pieces: { titre: string; lignes: [string, string][] }[]; etapes: Etape[]; fin: string }
export const lieu = (x: string): Lieu => { const [c, s] = x.split("#"); return { c: c!, s: s! }; };

const calcul = (q: string, valeur: number, unite: Reponse["unite"], pourquoi: string, ou: string): Etape => ({ q, reponse: { label: "Votre réponse", valeur, unite }, pourquoi, ou });
const choix = (q: string, xs: string[], bonne: number, pourquoi: string, ou: string): Etape => ({ q, choix: xs, bonne, pourquoi, ou });

export const DOSSIERS: Dossier[] = [
  {
    id: "atelier", titre: "L'atelier de couture", role: "Gestionnaire de sinistres",
    x: "Un feu a touché l'atelier de Wided, à Ksar Hellal. Elle attend votre chiffre pour racheter ses machines.",
    pieces: [
      { titre: "Le contrat", lignes: [["Garantie", "incendie, valeur d'usage"], ["Capital déclaré, machines", "120 000 DT"], ["Franchise", "10 % du montant dû, 500 DT au moins"], ["Prime", "payée"]] },
      { titre: "La déclaration", lignes: [["Feu", "mardi 3 mars 2026"], ["Lettre envoyée", "lundi 9 mars 2026"], ["Week-end", "samedi et dimanche"]] },
      { titre: "Le rapport d'expert", lignes: [["Machines détruites, prix du neuf", "60 000 DT"], ["Usure", "30 %"], ["Valeur de toutes les machines", "160 000 DT"], ["Cause", "un câble réparé la veille par un électricien"]] },
    ],
    etapes: [
      choix("La déclaration est-elle dans les délais ?", ["Oui, elle arrive le quatrième jour ouvré", "Non, six jours ont passé", "Oui, il n'y a pas de délai pour un incendie"], 0, "Le délai est de 5 jours **ouvrés**. On compte mercredi, jeudi, vendredi, puis lundi : quatre jours. Le week-end ne compte pas.", "contrat#delais"),
      calcul("Quelle est la valeur d'usage des machines détruites ?", 42000, "DT", "On enlève l'usure : 60 000 × 70 % = **42 000 DT**.", "sinistre#vetuste"),
      calcul("Et après la règle proportionnelle ?", 31500, "DT", "Wided a déclaré 120 000 DT sur 160 000, soit 75 %. 42 000 × 75 % = **31 500 DT**.", "sinistre#sous"),
      calcul("Quel chèque part, une fois la franchise retirée ?", 28350, "DT", "10 % de 31 500 font 3 150 DT, plus que le minimum de 500. 31 500 − 3 150 = **28 350 DT**.", "sinistre#ordre"),
      choix("Le chèque est parti. Le dossier est-il fini ?", ["Oui, on le ferme", "Non : on demande à Wided de poursuivre l'électricien elle-même", "Non : on étudie un recours contre l'électricien"], 2, "Jasmin a payé : elle peut prendre la place de Wided et réclamer à celui qui a causé le feu. Le rapport de l'expert devient la première pièce.", "recours#droit"),
    ],
    fin: "Wided a racheté deux machines la même semaine. Et son nouveau contrat déclare 160 000 DT.",
  },
  {
    id: "carrefour", titre: "Le choc du carrefour", role: "Gestionnaire automobile",
    x: "Deux voitures, un feu, un constat. Le client de Jasmin, Anis, s'est fait heurter par l'arrière. Personne n'est blessé.",
    pieces: [
      { titre: "Le constat", lignes: [["Véhicules", "deux, tous deux assurés"], ["Signatures", "les deux conducteurs"], ["Choc", "par l'arrière, Anis était arrêté"]] },
      { titre: "L'expertise", lignes: [["Devis de réparation", "6 200 DT"], ["Valeur de la voiture avant le choc", "5 500 DT"], ["Épave", "1 200 DT"], ["Franchise", "aucune"]] },
    ],
    etapes: [
      choix("À qui Anis doit-il envoyer son constat ?", ["À l'assureur de l'autre conducteur", "À Jasmin, son assureur", "Au tribunal"], 1, "Deux véhicules, tous deux assurés, un constat signé, moins de 7 000 DT : la convention entre compagnies s'applique. Chacun s'adresse à son propre assureur.", "auto#materiel"),
      choix("Quelle est la part de responsabilité d'Anis ?", ["La moitié", "Toute", "Aucune"], 2, "Il était arrêté et a été heurté par l'arrière. Le barème met toute la responsabilité sur l'autre conducteur.", "auto#materiel"),
      choix("Faut-il réparer la voiture ?", ["Non : la réparation coûte plus cher que la voiture", "Oui, on paie 6 200 DT", "Oui, mais Anis paie 700 DT"], 0, "6 200 DT de travaux pour une voiture de 5 500 DT : elle est économiquement irréparable. On paie sa valeur, pas le devis.", "auto#materiel"),
      calcul("Anis veut garder l'épave. Combien reçoit-il ?", 4300, "DT", "5 500 − 1 200 = **4 300 DT**. Avec l'épave, il retrouve bien 5 500 DT de valeur.", "auto#materiel"),
    ],
    fin: "Anis a gardé l'épave. Son cousin mécanicien l'a remontée en six mois. Jasmin, elle, s'est fait rembourser par l'autre compagnie.",
  },
  {
    id: "boutique", titre: "La boutique qui ferme", role: "Agent général",
    x: "Une cliente vend son magasin et ferme son contrat. Le contrat prévoit que Jasmin rend la prime des jours non courus. À vous de compter juste, pour elle et pour vous.",
    pieces: [
      { titre: "Le contrat", lignes: [["Prime nette annuelle", "1 460 DT"], ["Taxe unique", "12 %"], ["Jours restants", "120 sur 365"], ["Votre commission", "20 % de la prime nette"]] },
      { titre: "Votre caisse de la semaine", lignes: [["Une quittance d'incendie, prime nette", "2 000 DT"], ["Payé par le client, taxe comprise", "2 240 DT"], ["Commission", "20 %"], ["Retenue à la source", "10 % de la commission"]] },
    ],
    etapes: [
      calcul("Quelle prime nette rend-on à la cliente ?", 480, "DT", "1 460 × 120 ÷ 365 = **480 DT**.", "prime#avenant"),
      calcul("Et combien reçoit-elle, taxe comprise ?", 537.6, "DT", "La taxe se rend aussi : 480 × 1,12 = **537,60 DT**.", "prime#avenant"),
      calcul("Combien devez-vous rendre sur votre commission ?", 96, "DT", "Vous aviez touché 20 % sur cette prime. 480 × 20 % = **96 DT**.", "prime#avenant"),
      calcul("Passez à la caisse de la semaine, sans compter la restitution. Combien versez-vous à Jasmin ?", 1880, "DT", "Commission : 2 000 × 20 % = 400 DT. Retenue : 40 DT. À verser : 2 240 − 400 + 40 = **1 880 DT**.", "distribution#feuille"),
      choix("Il vous manque 300 DT pour le loyer. La caisse des primes est pleine.", ["J'emprunte 300 DT jusqu'à vendredi", "Je n'y touche pas", "J'emprunte, mais je le note dans un cahier"], 1, "Les primes encaissées appartiennent à la compagnie. Un agent ne retient que sa commission. Même pour deux jours, même avec un cahier.", "distribution#feuille"),
    ],
    fin: "La cliente a ouvert un autre magasin, à Nabeul. Elle a appelé son ancien agent le premier jour.",
  },
  {
    id: "usine-sante", titre: "Le renouvellement de l'usine", role: "Souscripteur santé",
    x: "Une usine de 250 salariés renouvelle son contrat santé dans un mois. L'an dernier, elle a presque tout consommé.",
    pieces: [
      { titre: "Le contrat", lignes: [["Salariés", "250"], ["Prime par personne", "800 DT par an"], ["S/P visé par Jasmin", "80 %"]] },
      { titre: "L'année écoulée", lignes: [["Remboursements", "190 000 DT"], ["Hausse attendue des soins", "10 %"], ["D'où vient la dépense ?", "de milliers de petites ordonnances"]] },
    ],
    etapes: [
      calcul("Quel est le S/P de l'année ?", 95, "%", "Primes : 250 × 800 = 200 000 DT. 190 000 ÷ 200 000 = **95 %**.", "sante#sp"),
      calcul("Quelle prime totale faudrait-il l'an prochain ?", 261250, "DT", "Remboursements attendus : 190 000 × 1,10 = 209 000 DT. On divise par le S/P visé : 209 000 ÷ 0,80 = **261 250 DT**.", "sante#sp"),
      choix("Une hausse de plus de 30 % sera refusée. Quel levier regarder d'abord ?", ["Un plafond annuel par famille", "L'exclusion des malades chroniques", "Une petite franchise par ordonnance"], 2, "La dépense vient de milliers de petites ordonnances. Une petite franchise agit là où est la dépense. Un plafond annuel toucherait seulement les familles les plus malades.", "sante#leviers"),
      choix("Le directeur demande : « Dites-moi qui coûte cher. » Que répondez-vous ?", ["Je donne des totaux, jamais de noms", "Je donne les trois noms", "Je donne les noms, mais à lui seul"], 0, "Un dossier médical est confidentiel. L'employeur a droit à des totaux.", "sante#leviers"),
    ],
    fin: "L'usine a accepté une franchise de quelques dinars et une hausse plus douce. Les délégués ont lu l'explication avant la signature.",
  },
  {
    id: "pret", titre: "Le prêt de la maison", role: "Gestionnaire vie",
    x: "Hatem est mort en juin. Le couple remboursait un prêt. Son épouse, Lamia, vous appelle. Elle a surtout peur de perdre la maison.",
    pieces: [
      { titre: "L'assurance du prêt", lignes: [["Part couverte sur Hatem", "60 %"], ["Part couverte sur Lamia", "40 %"], ["Prime", "payée"]] },
      { titre: "La lettre de la banque", lignes: [["Dette au jour du décès", "90 000 DT"], ["Mensualités", "toujours prélevées depuis juin"]] },
    ],
    etapes: [
      calcul("Combien l'assurance paie-t-elle à la banque ?", 54000, "DT", "On prend la part couverte sur la personne décédée : 90 000 × 60 % = **54 000 DT**.", "emprunteur#quotite"),
      calcul("Quelle dette reste-t-il à Lamia ?", 36000, "DT", "90 000 − 54 000 = **36 000 DT**. « 60 plus 40, donc 100 % » : c'est vrai sur deux têtes, pas sur une.", "emprunteur#quotite"),
      choix("Le conseiller de la banque vous demande de quoi Hatem est mort.", ["Je lui réponds seulement si le dossier est accepté", "Je le lui dis : c'est son client", "Je lui envoie le certificat médical"], 0, "Le certificat va au médecin-conseil de la compagnie, et à personne d'autre. La banque reçoit une seule information : le dossier est accepté, ou non.", "emprunteur#sinistre"),
      choix("Les mensualités sont toujours prélevées. Que conseillez-vous à Lamia ?", ["D'attendre la fin du dossier", "De fermer son compte", "D'écrire à la banque : suspendre, et rendre ce qui a été pris en trop"], 2, "Une demande **écrite** arrête les prélèvements pendant l'étude, et garde une trace. Vous l'aidez à rédiger la lettre.", "emprunteur#sinistre"),
    ],
    fin: "Lamia garde la maison. La dette restante a été étalée. Et vous avez ajouté une phrase au formulaire de vente : « Que paierait l'autre, tout seul ? »",
  },
  {
    id: "triangle", titre: "Le triangle de décembre", role: "Actuaire",
    x: "Le 31 décembre 2025, il faut dire combien coûteront des accidents que personne ne connaît encore. On suppose que tout est payé au bout de trois ans.",
    pieces: [
      { titre: "Paiements cumulés, en milliers de dinars", lignes: [["Accidents de 2023", "800 après un an, 1 200 après deux, 1 260 après trois"], ["Accidents de 2024", "1 000 après un an, 1 500 après deux"], ["Accidents de 2025", "1 100 après un an"]] },
      { titre: "Les dossiers ouverts", lignes: [["Provisions déjà écrites par les gestionnaires", "500 milliers de dinars"]] },
    ],
    etapes: [
      calcul("De la première à la deuxième année, par combien les paiements sont-ils multipliés ?", 1.5, "", "On prend les années connues dans les deux colonnes : (1 200 + 1 500) ÷ (800 + 1 000) = **1,5**.", "provisions#ibnr"),
      calcul("Et de la deuxième à la troisième ?", 1.05, "", "Une seule année est connue : 1 260 ÷ 1 200 = **1,05**.", "provisions#ibnr"),
      calcul("Combien coûteront au total les accidents de 2025, en milliers de dinars ?", 1732.5, "", "1 100 × 1,5 × 1,05 = **1 732,5**.", "provisions#ibnr"),
      calcul("Combien reste-t-il à payer pour les trois années, en milliers de dinars ?", 707.5, "", "2023 : rien. 2024 : 1 500 × 1,05 − 1 500 = 75. 2025 : 1 732,5 − 1 100 = 632,5. Total : **707,5**.", "provisions#ibnr"),
      calcul("Quel montant faut-il ajouter aux dossiers déjà ouverts ?", 207.5, "", "Ce sont les IBNR : 707,5 − 500 = **207,5** milliers de dinars.", "provisions#ibnr"),
      choix("En 2025, le service a payé les dossiers deux fois plus vite que d'habitude. Le calcul tient-il encore ?", ["Oui, les chiffres sont les chiffres", "Non sans le corriger : il croit que l'avenir ressemble au passé", "Oui, il suffit d'arrondir vers le haut"], 1, "La méthode confondrait « plus vite » avec « plus cher ». On cherche d'abord ce qui a changé, puis on compare avec une deuxième méthode.", "provisions#limites"),
    ],
    fin: "La note de Dalila tient en une page : le chiffre, la marge d'erreur, et la phrase sur la vitesse de paiement. C'est cette phrase que le conseil a lue en premier.",
  },
  {
    id: "vingt-quatre-millions", titre: "L'usine à 24 millions", role: "Souscripteur de grands risques",
    x: "Un courtier vous propose une belle usine. Il veut une réponse avant midi.",
    pieces: [
      { titre: "Le risque", lignes: [["Capital à assurer", "24 MD"], ["Visite", "bonne, deux petits travaux demandés"]] },
      { titre: "La réassurance de Jasmin", lignes: [["Part gardée par risque, le plein", "2 MD"], ["Traité", "jusqu'à 9 pleins au-delà"], ["Au-delà", "à placer dossier par dossier"]] },
    ],
    etapes: [
      calcul("Quelle est la capacité de Jasmin avec son traité ?", 20, "MD", "2 MD gardés, plus 9 × 2 = 18 MD cédés : **20 MD**.", "reassurance#plein"),
      calcul("Combien faut-il placer en plus, chez d'autres réassureurs ?", 4, "MD", "24 − 20 = **4 MD**. C'est la cession facultative.", "reassurance#plein"),
      choix("Il est midi. Trois millions sur quatre sont placés. Que dites-vous au courtier ?", ["C'est bon, on finira cet après-midi", "C'est bon, mais n'en parlez pas", "Pas encore : je confirme quand tout est placé"], 2, "Un incendie n'attend pas l'après-midi. On confirme quand 100 % du capital est placé, et par écrit.", "grandrisque#placer"),
      calcul("Tout est signé. Un an plus tard, un feu coûte 6 MD. Combien Jasmin garde-t-elle à sa charge ?", 0.5, "MD", "Jasmin porte 2 MD sur 24. Cette part vaut pour chaque sinistre : 6 × 2 ÷ 24 = **0,5 MD**.", "reassurance#plein"),
      choix("L'assuré demande : « Et si un réassureur ne paie pas ? »", ["Jasmin vous doit tout, quoi qu'il arrive", "Vous attendrez son paiement", "Vous vous adresserez à lui directement"], 0, "L'assuré n'a signé qu'avec Jasmin. L'assureur reste seul débiteur, même si un réassureur est en retard.", "reassurance#pourquoi"),
    ],
    fin: "Le courtier a eu sa réponse à dix-huit heures. Depuis, il envoie ses dossiers trois jours plus tôt.",
  },
  {
    id: "trois-billets", titre: "Trois versements au guichet", role: "Responsable conformité",
    x: "Une agence vous signale une cliente aimable, qui paie toujours en billets. Rien ne dépasse 5 000 DT. Chaque fois.",
    pieces: [
      { titre: "Les versements du mois, en espèces", lignes: [["Lundi 5", "2 400 DT"], ["Mercredi 14", "1 500 DT"], ["Vendredi 23", "1 300 DT"]] },
      { titre: "La note de l'agence", lignes: [["Contrat", "un seul, signé ce mois-ci"], ["Question posée par la cliente", "« Et si j'annule en février, vous me faites un chèque ? »"], ["Origine de l'argent", "elle répond : « C'est personnel »"]] },
    ],
    etapes: [
      calcul("Quel total retenez-vous ?", 5200, "DT", "Les versements sont liés, on les additionne : 2 400 + 1 500 + 1 300 = **5 200 DT**.", "conformite#vigilance"),
      choix("Quelle vigilance s'applique ?", ["Simplifiée : aucun versement n'atteint 5 000 DT", "Normale", "Renforcée"], 2, "Dès 5 000 DT en espèces, même en plusieurs fois, la vigilance est renforcée.", "conformite#vigilance"),
      choix("La cliente n'explique pas l'origine de l'argent. Le doute reste. Que faites-vous ?", ["Je refuse et j'oublie", "Je déclare par écrit à la CTAF, sans attendre", "J'attends le mois de février pour voir"], 1, "On suspend l'opération et on déclare, même pour une simple tentative. La déclaration n'accuse personne : elle transmet un doute.", "conformite#soupcon"),
      choix("Elle téléphone : « Pourquoi mon dossier est-il bloqué ? »", ["« Nous avons dû vous déclarer, c'est la loi »", "« Demandez à l'agence, elle vous expliquera »", "« Votre dossier est en cours d'étude »"], 2, "Le client ne doit jamais apprendre qu'une déclaration existe. Le prévenir est un délit. La phrase courte est vraie, et elle suffit.", "conformite#soupcon"),
      choix("Le contrat prend fin en 2027. Jusqu'à quand garde-t-on les pièces, au moins ?", ["2032", "2036", "2037"], 2, "Dix ans après la **fin** du contrat, pas après la signature : 2027 + 10 = **2037**.", "conformite#vigilance"),
    ],
    fin: "Vous n'avez jamais su la suite, et c'est normal. L'agence, elle, a reçu un mot : « Bien vu. »",
  },
  {
    id: "facture", titre: "La troisième facture", role: "Enquêteur fraude",
    x: "Vol dans une boutique de téléphones. Le propriétaire présente trois factures. La troisième a une drôle de police d'écriture.",
    pieces: [
      { titre: "La déclaration", lignes: [["Facture 1", "2 200 DT"], ["Facture 2", "900 DT"], ["Facture 3", "1 400 DT"], ["Franchise", "300 DT"]] },
      { titre: "Vos notes", lignes: [["Serrure", "forcée, constatée par la police"], ["Coût d'une vérification", "600 DT"], ["Elle aboutit", "trois fois sur dix"], ["Un collègue", "« Il avait l'air nerveux »"]] },
    ],
    etapes: [
      calcul("En moyenne, combien rapporte la vérification, son coût retiré ?", 750, "DT", "Total demandé : 4 500 DT. 4 500 × 30 % = 1 350 DT, moins 600 = **750 DT**. On vérifie.", "fraude#enquete"),
      choix("Que vaut la phrase « il avait l'air nerveux » ?", ["Rien : c'est une impression", "C'est un début de preuve", "Elle suffit pour refuser"], 0, "On vient d'être cambriolé : qui ne serait pas nerveux ? On l'enlève du dossier. On garde ce qui est écrit et vérifiable.", "fraude#enquete"),
      choix("Le fournisseur écrit : « Nous n'avons jamais fait la facture 3. » Que faites-vous avant de décider ?", ["Je demande sa version au client, par écrit", "Je refuse tout, aujourd'hui", "J'appelle son voisin"], 0, "L'assuré s'explique **avant** la décision, pas après. Et l'on ne parle du doute à personne d'autre.", "fraude#enquete"),
      calcul("Il ne donne aucune explication. Les deux autres factures sont vraies. Le service juridique est d'accord pour payer la partie réelle. Combien ?", 2800, "DT", "2 200 + 900 = 3 100 DT. Moins la franchise de 300 : **2 800 DT**.", "fraude#decider"),
      choix("Quelle phrase mettez-vous dans la lettre ?", ["« Vous avez tenté de nous tromper »", "« Nous avons des raisons de douter de vous »", "« Le fournisseur indique, le 12 mai, n'avoir pas établi la facture 3 »"], 2, "Un fait, une date, une pièce jointe. Aucun mot sur l'honnêteté de la personne. Un juge pourrait la lire.", "fraude#decider"),
    ],
    fin: "Le client n'a pas contesté. Sa lettre de réponse tenait en un mot, et ce mot était « Bien ».",
  },
  {
    id: "impaye", titre: "La prime de février", role: "Chargé de recouvrement",
    x: "Un garagiste n'a pas payé sa prime. Puis un feu se déclare. Tout dépend maintenant de cinq dates.",
    pieces: [
      { titre: "Le calendrier de 2026", lignes: [["Échéance de la prime", "1er février"], ["Mise en demeure, recommandée", "2 mars"], ["Feu dans le garage", "25 mars"], ["Paiement de la prime", "26 mars"]] },
      { titre: "La lettre du 2 mars", lignes: [["Dit qu'il s'agit d'une mise en demeure", "oui"], ["Rappelle la date d'échéance", "oui"], ["Recopie l'article 11", "oui"]] },
    ],
    etapes: [
      choix("La lettre est-elle valable ?", ["Non, il fallait un huissier", "Oui, les trois mentions y sont", "Non, un appel suffisait"], 1, "Mise en demeure, date d'échéance, texte de l'article 11 : les trois mentions sont là. L'accusé de réception prouve l'envoi.", "distribution#recouvrement"),
      choix("Quand la garantie est-elle suspendue ?", ["Le 2 mars", "Le 22 mars", "Le 1er avril"], 1, "Vingt jours après la mise en demeure : 2 + 20 = le **22 mars**.", "distribution#recouvrement"),
      choix("Le feu du 25 mars est-il couvert ?", ["Oui, il a payé le lendemain", "Oui, à moitié", "Non : la garantie était suspendue"], 2, "Le 25 mars tombe pendant la suspension. Payer après le sinistre ne le fait pas revenir dans le contrat.", "distribution#recouvrement"),
      choix("Il a payé le 26 mars. Quand la garantie reprend-elle ?", ["Le 27 mars", "Le 1er avril", "Jamais"], 0, "Le lendemain du paiement. Un feu le 28 mars, lui, serait couvert.", "distribution#recouvrement"),
      choix("Et si la lettre avait oublié de recopier l'article 11 ?", ["La suspension pourrait tomber, et le feu serait à payer", "Cela ne changerait rien", "Il suffirait de l'envoyer après"], 0, "Les mentions sont obligatoires. Une lettre incomplète fait perdre l'effet attendu. Une phrase oubliée peut coûter un garage.", "distribution#recouvrement"),
    ],
    fin: "Personne n'a gagné, ce jour-là. Depuis, l'agence appelle quinze jours **avant** l'échéance. C'est l'appel le moins cher du métier.",
  },
  {
    id: "biscuits", titre: "Deux devis pour une biscuiterie", role: "Chef d'entreprise",
    x: "Pour une fois, vous êtes de l'autre côté du bureau. Votre biscuiterie a reçu deux offres. Elles ne disent pas la même chose.",
    pieces: [
      { titre: "Offre A", lignes: [["Prime par an", "5 000 DT"], ["Franchise par sinistre", "1 000 DT"]] },
      { titre: "Offre B", lignes: [["Prime par an", "4 200 DT"], ["Franchise par sinistre", "3 000 DT"]] },
      { titre: "Votre entreprise", lignes: [["Petit sinistre", "un tous les quatre ans, en moyenne"], ["Argent disponible, un mois normal", "2 000 DT"]] },
    ],
    etapes: [
      calcul("En moyenne, combien coûte l'offre A par an, franchise comprise ?", 5250, "DT", "Un sinistre tous les quatre ans : 1 000 ÷ 4 = 250 DT par an. 5 000 + 250 = **5 250 DT**.", "pme#franchise"),
      calcul("Et l'offre B ?", 4950, "DT", "3 000 ÷ 4 = 750 DT par an. 4 200 + 750 = **4 950 DT**. En moyenne, B est moins chère de 300 DT.", "pme#franchise"),
      choix("Le sinistre arrive en mars, un mois normal. Quelle offre pouvez-vous supporter ?", ["Les deux", "A seulement", "B seulement"], 1, "Avec B, il faut sortir 3 000 DT d'un coup, et vous en avez 2 000. La moyenne est bonne, mais ce mois-là, on ne paie pas avec une moyenne.", "pme#franchise"),
      choix("Vous choisissez A. Quelle question posez-vous encore avant de signer ?", ["« Offrez-vous un calendrier ? »", "« Que se passe-t-il si mon four s'arrête trois mois ? »", "« Êtes-vous la plus grande compagnie ? »"], 1, "Le four se répare. Les clients perdus, moins. C'est la perte d'exploitation, et elle ne se trouve ni dans A ni dans B.", "incendie#exploitation"),
    ],
    fin: "Vous avez signé A, avec la perte d'exploitation. Le calendrier était offert quand même.",
  },
  {
    id: "direction", titre: "Le mardi du comité", role: "Directeur ou directrice générale",
    x: "Un courtier vous propose 10 MD de primes nouvelles. Votre comité se réunit dans une heure. Voici la page que l'on vous a préparée.",
    pieces: [
      { titre: "Le compte de l'année, non-vie", lignes: [["Primes acquises", "50 MD"], ["Sinistres", "33 MD"], ["Frais", "14 MD"]] },
      { titre: "La solvabilité", lignes: [["Primes émises", "52 MD, dont 65 % conservés"], ["Sinistres moyens sur trois ans", "36 MD, dont 70 % conservés"], ["Marge dont vous disposez", "7,5 MD"]] },
      { titre: "L'offre du courtier", lignes: [["Primes nouvelles", "10 MD, dont 65 % conservés"], ["Rémunération demandée", "plus forte si les ventes montent"]] },
    ],
    etapes: [
      calcul("Quel est le ratio combiné ?", 94, "%", "Sinistres : 33 ÷ 50 = 66 %. Frais : 14 ÷ 50 = 28 %. Total : **94 %**. Le métier gagne 6 DT sur 100.", "ratios#combine"),
      calcul("Quelle marge la loi exige-t-elle aujourd'hui ?", 6.76, "MD", "Par les primes : 20 % × 52 × 65 % = 6,76 MD. Par les sinistres : 25 % × 36 × 70 % = 6,3 MD. On garde le plus élevé : **6,76 MD**.", "solvabilite#nonvie"),
      calcul("Et si vous acceptez les 10 MD, par le calcul des primes ?", 8.06, "MD", "20 % × 62 × 65 % = **8,06 MD**. Vous en avez 7,5.", "solvabilite#croissance"),
      choix("Que décidez-vous ?", ["J'accepte tout : le ratio combiné est bon", "Je refuse : grandir est dangereux", "J'accepte une partie, et je prépare du capital pour la suite"], 2, "Le métier gagne de l'argent, donc grandir a un sens. Mais il manquerait 0,56 MD de marge. On prend ce que l'on peut porter, et l'on prépare le reste.", "solvabilite#croissance"),
      choix("Le courtier veut gagner plus quand il vend plus. Que changez-vous ?", ["J'ajoute la qualité : sinistres, impayés, réclamations", "Rien, c'est motivant", "Je supprime toute commission"], 0, "Une prime sur les ventes seules peut récompenser une perte. On paie aussi ce qui fait un bon client.", "gouvernance#payer"),
    ],
    fin: "Le comité a duré quarante minutes. On vous a demandé comment vous aviez fait. Vous avez montré la page. Elle avait été lue avant.",
  },
];

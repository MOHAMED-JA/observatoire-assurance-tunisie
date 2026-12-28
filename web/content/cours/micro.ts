/** La microassurance : un petit prix oblige à tout repenser, du contrat au paiement. */
import { atelier, barres, calcul, chapitre, def, erreur, etapes, exo, formule, h3, liste, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { petitContrat } from "@/lib/cours/demain";
import { numero } from "./plan";

const MIN = "https://min-media.s3.eu-west-1.amazonaws.com/Mi_N_Landscape_of_Microinsurance_2024_EN_WEB_99acbe4a8a.pdf";
const A = petitContrat(40, 30, 0.15, 0.6), B = petitContrat(40, 5, 0.15, 0.6), ok = (a: number, b: number) => Math.abs(a - b) < 1e-6;
if (!ok(A.reste, -20) || !ok(A.seuil, 120) || !ok(B.reste, 5) || !ok(B.seuil, 20) || !ok((0.06 * 4 * 30) / 48, 0.15) || !ok((0.06 * 4 * 60) / 24, 0.6) || Math.round((12.7 / 903.2) * 1000) !== 14) throw new Error("micro : les calculs ne correspondent plus au texte.");

export function micro() {
  return chapitre("micro", {
    chapeau: "Celui qui a le plus besoin d'une assurance est souvent celui à qui personne ne la propose. Ce n'est pas de la méchanceté : c'est de l'arithmétique. Un contrat à 40 dinars coûte presque aussi cher à gérer qu'un contrat à 4 000. Voici comment des assureurs, dans le monde, ont retourné ce calcul.",
    objectifs: ["dire ce qu'est la microassurance, et ce qu'elle n'est pas ;", "calculer la prime sous laquelle un contrat perd de l'argent ;", "mesurer la valeur rendue aux assurés ;", "concevoir un contrat qui tient sur une page ;", "choisir un réseau de vente ;", "situer la Tunisie avec les chiffres publiés."],
    ouverture: {
      titre: "La machine à coudre de Zohra",
      blocs: [
        p("Zohra coud des robes dans une pièce de Kasserine. Une machine, une lampe, une cousine qui livre. Elle a emprunté 3 000 dinars pour acheter la machine. Elle rembourse chaque mois, sans jamais un jour de retard."),
        p("Un matin, elle est hospitalisée. Six nuits. Rien de grave. Mais pendant six jours, la machine se tait. La cousine n'a rien à livrer. Et la mensualité, elle, n'est pas malade."),
        p("À sa sortie, Zohra pose une question à Jalel, son conseiller de microcrédit : « Il n'existe pas une petite assurance ? **Petite, comme moi ?** »"),
      ],
      note: "Zohra, Jalel, leurs contrats et leurs prix sont fictifs. Les chiffres mondiaux et tunisiens signalés comme réels viennent de rapports publiés.",
    },
    sections: [
      section("quoi", "Petite, mais une vraie assurance",
        def("microassurance", "Assurance pensée pour les personnes à faible revenu : petite prime, contrat simple, paiement rapide. Les règles de la mutualisation restent les mêmes."),
        tableau("Ne pas confondre trois aides", ["", "Qui paie ?", "Ce que l'on reçoit"], [
          ["**Microassurance**", "l'assuré, par une petite prime", "un droit, écrit dans un contrat"],
          ["**Protection sociale**", "la collectivité", "un droit, écrit dans une loi"],
          ["**Entraide**", "la famille, le quartier", "ce que chacun peut donner ce jour-là"],
        ], { largeurs: [28, 34, 38] }),
        p("L'entraide est précieuse, mais elle a une faiblesse. Quand l'oued déborde, **tout le quartier** est mouillé le même jour. Celui qui devait aider a besoin d'aide. L'assurance va chercher l'argent plus loin."),
        h3("Où en est le monde ?"),
        reel("Le recensement de 2024", "Réseau mondial de la microassurance, données 2023, 37 pays, 294 assureurs qui ont répondu volontairement.", [
          ["Personnes couvertes", "", "344 millions"], ["Primes", "", "6,2 milliards de dollars"], ["Part de la population visée", "344 millions sur près de 3 milliards", "12 %", true],
        ], "Un an plus tôt : 331 millions de personnes et 5,8 milliards. Le monde avance, mais **88 personnes sur 100** restent dehors."),
      ),
      section("cout-fixe", "Le mur des frais",
        p("Pourquoi ne pas vendre simplement un contrat classique, en plus petit ? Parce qu'un contrat a des frais qui ne rétrécissent pas : saisir le client, imprimer, encaisser, relancer, archiver."),
        calcul("Le même contrat, deux façons de le gérer", "Prime de 40 DT. Commission : 15 %. Sinistres : 60 %. On compare un contrat géré à la main, 30 DT de frais fixes, et un contrat groupé, 5 DT.", [
          ["Commission", "40 × 15 %", "6 DT"], ["Sinistres", "40 × 60 %", "24 DT"], ["Reste, géré à la main", "40 − 6 − 24 − 30", "− 20 DT"], ["Reste, géré en groupe", "40 − 6 − 24 − 5", "5 DT", true],
        ], "Géré à la main, chaque client fait perdre 20 dinars. Vendre plus ne guérit rien : on perd plus vite."),
        h3("La prime la plus petite possible"),
        p("Sur chaque dinar, 15 centimes vont au vendeur et 60 aux sinistres. Il en reste 25 pour les frais fixes."),
        formule("Prime minimale", "÷", "frais fixes par contrat", "part qui reste sur un dinar"),
        calcul("Où commence la vie ?", "", [["Géré à la main", "30 ÷ 0,25", "120 DT"], ["Géré en groupe", "5 ÷ 0,25", "20 DT", true]], "Diviser les frais par six divise la prime minimale par six. **Voilà tout le secret de la microassurance.**"),
        barres("Où part une prime de 40 DT, gérée en groupe", { alt: "Répartition d'une prime de 40 dinars.", unite: "DT", dec: 0, items: [{ nom: "Sinistres payés aux assurés", v: 24, c: "prix", fort: true }, { nom: "Vendeur", v: 6, c: "taxe" }, { nom: "Gestion", v: 5, c: "cie" }, { nom: "Reste pour l'assureur", v: 5, c: "cie" }] }, { note: "Exemple fictif, hors taxes." }),
        atelier("petiteprime", "Trouvez la prime minimale", "Baissez les frais fixes, puis la commission. Regardez lequel des deux ouvre vraiment la porte."),
        h3("Cinq façons de baisser les frais"),
        liste("**Un seul contrat** pour tout un groupe, au lieu de mille.", "**Une prime cueillie en route** : avec la mensualité du crédit, la facture, la récolte.", "**Zéro questionnaire** de santé : on limite plutôt la somme et l'on pose un court délai d'attente.", "**Un montant fixe** par événement : pas d'expert, pas de calcul.", "**Le téléphone** pour déclarer et pour être payé."),
      ),
      section("valeur", "Combien revient aux assurés ?",
        p("Un prix bas ne suffit pas. Jalel a trouvé un contrat à 48 DT par an : 30 DT par nuit d'hôpital. Il allait le proposer à Zohra. Sa collègue Khadija l'arrête : « Attends. Fais le calcul. »"),
        calcul("Le calcul de Khadija", "Chaque année, 6 clients sur 100 passent en moyenne 4 nuits à l'hôpital.", [
          ["Coût moyen par client", "6 % × 4 × 30", "7,20 DT"], ["Part rendue aux assurés", "7,20 ÷ 48", "15 %", true],
        ], "Sur 100 dinars payés, 15 reviennent. Les 85 autres paient des frais et des bénéfices. Ce contrat est légal, simple, bon marché. Et mauvais."),
        p("« Un petit prix peut cacher une grosse marge, dit Khadija. Demande toujours **ce qui revient**. »"),
        p("Ils renégocient : 60 DT par nuit, pour 24 DT par an."),
        calcul("Le même contrat, réparé", "", [["Coût moyen par client", "6 % × 4 × 60", "14,40 DT"], ["Part rendue aux assurés", "14,40 ÷ 24", "60 %", true]]),
        p("Ce chiffre a un nom : la part des primes rendue en indemnités. Dans le monde, elle est souvent basse. Le recensement de 2024 le reconnaît, et montre quelque chose de très utile : **les contrats qui durent rendent plus**."),
        barres("Les contrats installés rendent davantage", { alt: "Part médiane des primes rendue aux assurés.", unite: "%", dec: 0, items: [{ nom: "Lancés depuis 2017", v: 18, c: "cout" }, { nom: "Lancés avant 2017", v: 25, c: "prix" }, { nom: "Moins de 500 000 clients", v: 21, c: "cout" }, { nom: "Plus de 500 000 clients", v: 30, c: "prix" }] }, { source: "Données réelles, valeurs médianes. Microinsurance Network, rapport 2024, 37 pays." }),
        p("Une seconde surprise : dans ce rapport, les contrats **obligatoires** rendent plus que les contrats volontaires. Une explication possible : les clients d'un contrat volontaire l'oublient, ou ne savent pas déclarer. Un droit que l'on ignore ne coûte rien à l'assureur, et ne vaut rien pour l'assuré."),
        erreur("Se réjouir de n'avoir aucun sinistre", "« Notre petit produit est formidable : personne ne réclame ! »",
          ["On félicite l'équipe", "Peut-être que **personne ne sait** qu'il est assuré."],
          ["On appelle vingt clients", "« Savez-vous que vous êtes couvert ? Savez-vous comment déclarer ? »"]),
      ),
      section("page", "Un contrat sur une page",
        p("Khadija prend une feuille. Une seule. Elle écrit gros, et elle s'interdit les mots que sa mère ne comprendrait pas."),
        tableau("La page de Zohra", ["Question", "Réponse écrite dans le contrat"], [
          ["**Que payez-vous ?**", "2 dinars par mois, avec votre mensualité."],
          ["**Que recevez-vous ?**", "60 dinars par nuit d'hôpital, jusqu'à 15 nuits par an."],
          ["**À partir de quand ?**", "30 jours après la signature. Pour un accident : tout de suite."],
          ["**Que faut-il envoyer ?**", "La photo du bulletin de sortie."],
          ["**Quand êtes-vous payée ?**", "Sous 5 jours, sur votre téléphone ou au guichet."],
          ["**Ce qui n'est pas couvert**", "Les nuits déjà prévues avant la signature."],
        ], { largeurs: [32, 68], note: "Modèle fictif, pour apprendre. Un vrai contrat contient aussi les mentions imposées par le code des assurances." }),
        p("Remarquez la dernière ligne. Il n'y a qu'**une exclusion**. Chaque exclusion ajoute une explication, un litige et une déception. Quand la somme est petite, il vaut souvent mieux payer que discuter."),
        h3("La vitesse vaut de l'argent"),
        p("Pour une famille sans épargne, 300 dinars dans quatre jours valent plus que 400 dinars dans deux mois. Entre-temps, il a fallu emprunter, ou vendre la machine. Dans le recensement de 2024, le délai médian des contrats de biens et de revenus allait de **4 jours** en Afrique à **45 jours** en Amérique latine."),
        etapes("Six nuits d'hôpital, cinq jours pour payer", { etapes: [
          { t: "Zohra envoie la photo", x: "Le bulletin de sortie suffit.", c: "prix", quand: "Jour 1" },
          { t: "On vérifie trois choses", x: "Le nom, les dates, la prime payée.", c: "cie", quand: "Jour 2" },
          { t: "On paie", x: "6 nuits × 60 DT = 360 DT.", c: "prix", quand: "Jour 4" },
          { t: "On contrôle après", x: "Un dossier sur vingt, tiré au sort. La fraude ne doit pas ralentir les dix-neuf autres.", c: "taxe", quand: "Jour 30" },
        ] }),
      ),
      section("vendre", "Vendre là où les gens sont déjà",
        p("Zohra n'entrera jamais dans une agence d'assurance. Mais elle voit Jalel tous les mois. Le bon réseau est celui en qui la personne a **déjà confiance**."),
        tableau("Quatre portes, quatre dangers", ["Le réseau", "Sa force", "Son danger"], [
          ["**La microfinance**", "Elle connaît le client et encaisse déjà", "Vendre pour protéger le prêt, et oublier la personne"],
          ["**Le téléphone**", "Partout, tout le temps, presque gratuit", "Un clic trop facile : le client ne sait pas qu'il a acheté"],
          ["**La coopérative**", "Elle parle la langue du métier", "Un seul sinistre peut toucher tous ses membres"],
          ["**La boutique**", "Elle est au coin de la rue", "Le vendeur ne sait pas répondre aux questions"],
        ], { largeurs: [22, 38, 40] }),
        p("Le premier danger est le plus courant. Une assurance attachée à un crédit rembourse le prêteur en cas de décès. C'est utile : la famille n'hérite pas de la dette. Mais il ne lui reste rien pour vivre. Un bon contrat prévoit **deux sommes** : le solde du prêt, et quelque chose pour la maison."),
        p("Et si le risque est la pluie ? On quitte la photo du bulletin pour le contrat qui paie selon un indice. " + `Son mécanisme et son défaut sont expliqués au chapitre ${numero("climat")}.`),
      ),
      section("tunisie", "En Tunisie : un début",
        p(`La base existe. Les institutions de microfinance peuvent vendre des contrats d'assurance depuis 2011, comme le raconte le chapitre ${numero("banqueassurance")}. Que donne cette porte, dix ans après ?`),
        reel("Le réseau de la microfinance en 2022", "Rapport annuel du CGA, en millions de dinars.", [["Primes vie vendues par ce réseau", "", "12,7"], ["Toutes les primes vie", "", "903,2"], ["Sa part", "12,7 ÷ 903,2", "1,4 %", true]], "En non-vie, le même tableau affiche zéro pour ce réseau."),
        p("Une autre trace se trouve dans des comptes publiés. En 2023, Enda Tamweel, institution de microfinance, a enregistré 2 973 656 DT de commissions, taxes comprises, pour la **collecte de primes de microassurance** auprès de ses clients, au profit de Maghrebia."),
        p("Fin 2019, la même institution signait un accord avec la CTAMA pour les petits agriculteurs et les éleveurs : incendie, grêle, serres, mortalité du bétail. Nous n'avons pas trouvé de bilan publié de cet accord."),
        liste(`**Au Maroc**, le chapitre ${numero("maghreb")} donne le nombre de contrats publié par l'autorité : la catégorie y existe officiellement.`, "**En Tunisie**, dans les textes réunis par l'Observatoire, nous n'avons trouvé ni définition ni statistique propre à la microassurance. Le total national est donc **non disponible**.", "**Le CGA** citait déjà son développement parmi ses objectifs dans ses rapports des années 2014 à 2019."),
        p("Ce que l'on ne compte pas, on l'améliore mal. Une définition, une ligne dans les statistiques, la part rendue aux assurés : trois chiffres suffiraient pour savoir si cette porte s'ouvre vraiment."),
      ),
      section("grille", "Avant de lancer : sept questions",
        liste("Quel malheur **précis** fait tomber cette famille ?", "Peut-elle payer la prime le mois où l'argent manque ?", "Le contrat tient-il sur une page ?", "Combien revient aux assurés sur 100 DT ?", "En combien de jours sont-ils payés ?", "Savent-ils qu'ils sont assurés ?", "Que devient le contrat quand le crédit est remboursé ?"),
        p("La dernière question fait échouer beaucoup de projets. Zohra a remboursé sa machine au mois de mai. Si l'assurance s'arrête ce jour-là, sans un mot, elle le découvrira à l'hôpital."),
        p("Khadija ajoute une ligne en bas de sa page : « Votre crédit est fini ? **Vous pouvez rester assurée. Répondez OUI.** » Puis elle tend la feuille à Jalel. « Lis-la à ta mère. Si elle pose une question, on recommence. »"),
      ),
    ],
    essentiel: [
      "La microassurance est une vraie assurance, avec un petit prix.",
      "L'obstacle, ce sont les frais fixes : on les divise, ou l'on renonce.",
      "Prime minimale = frais fixes ÷ part qui reste sur un dinar.",
      "Un prix bas ne prouve rien : regardez ce qui revient aux assurés.",
      "Une page, une exclusion, un paiement en quelques jours.",
      "En Tunisie, le total de la microassurance n'est pas publié.",
    ],
    exercices: [
      exo("La prime minimale", "Frais fixes : 8 DT par contrat. Commission : 10 %. Sinistres : 50 %. Quelle est la prime minimale ?", [["Prime minimale", 20, "DT"]], "Il reste 100 − 10 − 50 = 40 % de chaque dinar.", "8 ÷ 0,40 = **20 DT**."),
      exo("Bénéfice ou perte", "Prime : 30 DT. Frais fixes : 6 DT. Commission : 20 %. Sinistres : 50 %. Combien reste-t-il à l'assureur ?", [["Reste", 3, "DT"]], "30 − 6 − (30 × 20 %) − (30 × 50 %) = 30 − 6 − 6 − 15 = **3 DT**."),
      exo("La valeur rendue", "Prime : 36 DT. Chaque année, 5 clients sur 100 sont hospitalisés, 6 nuits en moyenne, à 40 DT la nuit. Quel est le coût moyen par client ? Quelle part revient ?", [["Coût moyen", 12, "DT"], ["Part rendue", 33.3, "%"]], "5 % × 6 × 40 = **12 DT**.", "12 ÷ 36 = **33,3 %**. Un tiers : c'est peu."),
      exo("Deux sommes au décès", "Prêt : 3 000 DT. Il reste 1 750 DT à rembourser. Le contrat verse 3 000 DT au décès, dont le solde du prêt au prêteur. Que reçoit la famille ?", [["Pour la famille", 1250, "DT"]], "3 000 − 1 750 = **1 250 DT**."),
      exo("Le poids du réseau", "Un réseau vend 18 MD de primes vie sur un marché de 1 200 MD. Quelle est sa part ?", [["Part", 1.5, "%"]], "18 ÷ 1 200 = **1,5 %**."),
    ],
    sources: [
      source("Microassurance dans le monde", "Microinsurance Network, The Landscape of Microinsurance 2024, données 2023", MIN),
      source("Réseaux de vente en Tunisie", "CGA, rapport annuel 2022, primes par réseau", "marche"),
      source("Commissions de collecte", "Enda Tamweel, états financiers au 31 décembre 2023, parties liées", "https://www.cmf.tn/sites/default/files/pdfs/emetteurs/informations/rapports-societes/enda_tamweel_efd311223.pdf"),
      source("Accord avec la CTAMA", "Managers, 3 janvier 2020", "https://managers.tn/2020/01/03/enda-tamweel-main-dans-la-main-avec-caisse-tunisienne-dassurances-mutuelles-agricoles/"),
      source("Objectifs du CGA", "rapports annuels du CGA, exercices 2014 à 2019"),
    ],
  });
}

"""Catalogue des sources vérifiées (voir docs/SOURCES.md). Ce sont des métadonnées, pas des valeurs."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class SourceDef:
    id: str
    nom: str
    url: str
    type: str
    frequence: str
    notes: str = ""


BCT_BASE = "https://www.bct.gov.tn/bct/siteprod/"

SOURCES: list[SourceDef] = [
    SourceDef("bct_indicateurs", "BCT : indicateurs monétaires et financiers quotidiens",
              BCT_BASE + "indicateurs.jsp", "html", "quotidienne"),
    SourceDef("bct_cours", "BCT : cours moyens du marché interbancaire",
              BCT_BASE + "cours.jsp", "html", "quotidienne"),
    SourceDef("bct_tmm", "BCT : taux moyen mensuel du marché monétaire (TMM)",
              BCT_BASE + "tableau_statistique_a.jsp?params=PL203105", "html", "mensuelle"),
    SourceDef("bct_taux_directeur", "BCT : taux d'intérêt directeur (série mensuelle)",
              BCT_BASE + "tableau_statistique_a.jsp?params=PL203260", "html", "evenementielle"),
    SourceDef("ins_ipc", "INS : indice des prix à la consommation",
              "https://www.ins.tn/", "xlsx", "mensuelle"),
    SourceDef("bvmt", "Bourse de Tunis : fiches des sociétés cotées", "https://tunis-stockexchange.com/emetteurs",
              "html", "quotidienne",
              "Site officiel de la Bourse de Tunis : code ISIN, marché, chiffres clés et ratios (BPA, PER, PBR, "
              "rendement). Les cours en séance passent par un flux réservé au site et ne sont pas repris."),
    SourceDef("cmf_indic_trim", "CMF : indicateurs d'activité trimestriels",
              "https://www.cmf.tn/?q=indicateurs-d-activit-", "pdf", "trimestrielle"),
    SourceDef("cmf_ape", "CMF : liste des sociétés faisant appel public à l'épargne (statut coté)",
              "https://www.cmf.tn/", "pdf", "evenementielle",
              "Section « sociétés admises à la cote » : source du statut coté, à la place de la BVMT."),
    SourceDef("cmf_etats", "CMF : états financiers annuels des sociétés",
              "https://www.cmf.tn/?q=consultation-des-tats-financier-des-soci-t-s-faisant-ape", "pdf", "annuelle",
              "États individuels au 31/12 (norme NCT 26) : bilan, états de résultat technique et état de résultat."),
    SourceDef("cmf_rapports", "CMF : rapports annuels des sociétés",
              "https://www.cmf.tn/?q=rapports-annuels-des-soci-t-s", "pdf", "annuelle"),
    SourceDef("cga_rapports", "CGA : rapports annuels du secteur des assurances",
              "https://www.cga.gov.tn/index.php?id=96&L=0", "html", "annuelle",
              "Liste complète (id=96) ; la date de publication vient de l'actualité (id=144) si elle existe."),
    SourceDef("rapports_texte", "CGA et FTUSA : texte intégral des rapports annuels du secteur (recherche, synthèse)",
              "https://www.cga.gov.tn/index.php?id=96&L=0", "pdf", "annuelle",
              "PDF des rapports listés par la veille (CGA id=96, FTUSA) ; texte extrait page par page, sans "
              "réécriture ; synthèse = phrases du rapport citant un chiffre clé du secteur, avec leur page."),
    SourceDef("ftusa_secteur", "FTUSA : primes par société, taux de pénétration et prime par habitant",
              "https://www.ftusanet.org/", "pdf", "annuelle",
              "Rapport annuel « L'assurance tunisienne en AAAA » : tableau de l'activité globale (affaires directes "
              "et acceptations) retenu seulement si la somme des sociétés égale le total publié ; nom absent du texte "
              "du PDF lu par OCR et gardé s'il désigne une société connue ; pénétration et densité citées "
              "par la FTUSA."),
    SourceDef("acaps_maroc", "ACAPS (Maroc) : marché marocain des assurances, pour la comparaison Tunisie-Maroc",
              "https://www.acaps.ma/fr/publications", "pdf", "annuelle",
              "« Le secteur des assurances et de la réassurance en chiffres » (primes par branche gardées avec un "
              "contrôle somme = total, pénétration, densité lue sur le graphique et recoupée avec le texte, Takaful "
              "gardé si vie + non-vie = total, micro-assurance) et rapport sectoriel annuel (tableau 2 : primes par "
              "entreprise, gardé si la somme égale le total). Montants en dirhams, jamais convertis."),
    SourceDef("cna_algerie", "CNA (Algérie) : marché algérien des assurances, pour la comparaison à trois pays",
              "https://cna.dz/notes-de-conjoncture/", "pdf", "trimestrielle",
              "Notes de conjoncture du 4e trimestre (tableau 1 : production du marché, sommes contrôlées ; production "
              "des dommages par branche ; sinistres réglés) et rapport annuel « L'assurance algérienne en chiffres » "
              "(production par société, gardée si chaque part recalculée retrouve la part publiée à 0,1 point). "
              "Listes relues chaque semaine ; documents relus seulement si un nouveau paraît. Montants en dinars "
              "algériens, jamais convertis."),
    SourceDef("cga_agents", "CGA : rapport annuel, distribution géographique des agents d'assurance",
              "https://www.cga.gov.tn/index.php?id=96&L=0", "pdf", "annuelle",
              "Annexe du rapport annuel : agents de chaque société par gouvernorat, d'après le plus récent rapport "
              "(PDF du site du CGA jusqu'en 2022, fichier public Google Drive lié par le CGA ensuite)."),
    SourceDef("cga_societes", "CGA : liste des sociétés (sites officiels), logos pris sur ces sites",
              "https://www.cga.gov.tn/index.php?id=148&L=0", "html", "mensuelle",
              "Le logo est lu sur le site officiel indiqué par la CGA ; à défaut, un monogramme est affiché."),
    SourceDef("sites_rapports", "Sites officiels des sociétés : rapports annuels et états financiers",
              "https://www.cga.gov.tn/index.php?id=148&L=0", "html", "mensuelle",
              "Site officiel donné par la CGA ; pages « rapport annuel », « états financiers » ou « investisseurs »."),
    SourceDef("cga_stats", "CGA : statistiques du marché de l'assurance",
              "https://www.cga.gov.tn/index.php?id=53&L=0", "html", "annuelle"),
    SourceDef("cga_reglementation", "CGA : cadre légal (code des assurances, textes, circulaires, règlements)",
              "https://www.cga.gov.tn/index.php?id=28&L=0", "pdf", "hebdomadaire",
              "Rubrique « Cadre légal » en français et en arabe : PDF du site du CGA ou fichiers publics Google Drive "
              "liés par le CGA. Texte extrait du PDF ; les PDF numérisés restent consultables en lien."),
    SourceDef("ftusa_reglementation", "FTUSA : cadre institutionnel, notes communes, conventions et tarifs",
              "https://www.ftusanet.org/cadre-institutionnel/code-des-assurances/", "html", "hebdomadaire",
              "Textes publiés en ligne sur le site de la FTUSA (français et arabe) et documents qui y sont liés."),
    SourceDef("jibaya_codes", "jibaya.tn (ministère des Finances) : code de l'IRPP et de l'IS, notes communes",
              "https://jibaya.tn/docs/code-de-lirpp-et-is-2026/", "pdf", "hebdomadaire",
              "Édition la plus récente du code (français et arabe) et notes communes relatives à l'assurance."),
    SourceDef("finances_lois", "Ministère des Finances : lois de finances",
              "https://www.finances.gov.tn/fr/loi_finance", "pdf", "quotidienne",
              "Page « Loi de finances » du ministère, lue chaque jour : lois de finances des deux années les plus "
              "récentes (celle de l'année suivante dès sa mise en ligne) ; jibaya.tn sert de seconde source."),
    SourceDef("transport_reglementation", "Ministère du Transport : code de commerce maritime",
              "https://www.transport.tn/fr/maritime/reglement", "pdf", "hebdomadaire",
              "Page « Réglementation » du transport maritime (français et arabe) ; seuls les codes suivis par "
              "l'observatoire sont retenus (le code de commerce maritime régit l'assurance maritime)."),
    SourceDef("bna_documents", "BNA (Banque Nationale Agricole) : code des obligations et des contrats",
              "http://www.bna.tn/documents/Code_des_obligations_et_des_contrats.pdf", "pdf", "hebdomadaire",
              "Édition du ministère de la Justice (réorganisation, loi n° 2005-87) mise en ligne par la BNA ; "
              "copie non officielle, seul le JORT fait foi."),
    SourceDef("jort_lapresse", "JORT : lois de finances mises en ligne par La Presse (copie non officielle)",
              "https://www.lapresse.tn/news-sitemap.xml", "pdf", "quotidienne",
              "Articles des 48 dernières heures du journal La Presse : les PDF joints à un article qui annonce une "
              "loi de finances sont retenus s'il s'agit d'un numéro du JORT contenant cette loi (loi de finances "
              "2027 : JORT n° 118 du 11/12/2026). Copie non officielle, seul le JORT fait foi ; remplacée par la "
              "version du ministère des Finances dès sa publication."),
    SourceDef("ftusa_rapport", "FTUSA : rapport annuel du marché",
              "https://www.ftusanet.org/rapports-annuels/", "pdf", "annuelle"),
    SourceDef("ftusa_actualites", "FTUSA : actualités",
              "https://www.ftusanet.org/actualites/", "html", "quotidienne",
              "Titre, court extrait et photo réduite, avec le lien vers l'article complet sur le site de la FTUSA."),
    SourceDef("cga_actualites", "CGA : actualités",
              "https://www.cga.gov.tn/index.php?id=143&L=0", "html", "quotidienne",
              "Titre (français et arabe publiés par le CGA), court extrait et photo réduite, avec le lien."),
    SourceDef("cmf_communiques", "CMF : communiqués des compagnies d'assurance",
              "https://www.cmf.tn/?q=informations-des-soci-t-s", "pdf", "quotidienne",
              "Communiqués des sociétés publiés par le CMF : seuls ceux des assureurs et réassureurs sont repris, avec "
              "un court extrait et le lien vers le document."),
]

# Sources qui ne sont pas lues à chaque passage : jours entre deux lectures réussies. La lecture a lieu au premier
# passage après ce délai (et non un jour fixe, qu'un passage retardé ou en échec ferait manquer).
RELECTURE_JOURS = {"cna_algerie": 7, "cga_societes": 30, "sites_rapports": 30}

SOURCES_BY_ID = {s.id: s for s in SOURCES}

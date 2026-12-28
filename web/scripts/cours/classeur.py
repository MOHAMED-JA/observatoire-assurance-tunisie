"""Classeur d'exercices du Grand Livre de l'Assurance (chapitre « Le tableur de l'assureur »).

Toutes les données sont fictives. Les formules restent vivantes. LibreOffice recalcule le fichier,
pour que les résultats s'affichent aussi sur un téléphone.
Usage : python3 scripts/cours/classeur.py public/documents
"""
import datetime as dt
import random
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule

NOM = "classeur-grand-livre-assurance.xlsx"
SITE = "https://mohamed-ja.github.io/observatoire-assurance-tunisie/"
NUIT, CREME, SAISIE, OK = "16324F", "F6F1E6", "FFF4C2", "DDEBD3"
fin = Side(style="thin", color="D5CDBD")
BORD = Border(bottom=fin)
DT, DT3, PC, NB, JJ = '#,##0', '#,##0.000', '0.0%', '0', 'dd/mm/yyyy'
wb = Workbook()


def feuille(nom, titre, aide, largeurs):
    ws = wb.create_sheet(nom)
    ws.sheet_view.showGridLines = False
    ws["A1"] = titre
    ws["A1"].font = Font(name="Calibri", size=16, bold=True, color=NUIT)
    ws["A2"] = aide
    ws["A2"].font = Font(name="Calibri", size=11, color="555555")
    for i, l in enumerate(largeurs, 1):
        ws.column_dimensions[get_column_letter(i)].width = l
    return ws


def entete(ws, ligne, noms, col=1):
    for i, n in enumerate(noms):
        c = ws.cell(ligne, col + i, n)
        c.font = Font(name="Calibri", bold=True, color="FFFFFF")
        c.fill = PatternFill("solid", fgColor=NUIT)
        c.alignment = Alignment(wrap_text=True, vertical="center", horizontal="left")
    ws.row_dimensions[ligne].height = 32


def met(ws, ref, v, f=None, saisie=False, gras=False):
    c = ws[ref]
    c.value = v
    c.border = BORD
    if f:
        c.number_format = f
    if saisie:
        c.fill = PatternFill("solid", fgColor=SAISIE)
    if gras:
        c.font = Font(name="Calibri", bold=True)
        c.fill = PatternFill("solid", fgColor=CREME)
    return c


# ---------------------------------------------------------------- Lisez-moi
ws = wb.active
ws.title = "Lisez-moi"
ws.sheet_view.showGridLines = False
ws.column_dimensions["A"].width = 24
ws.column_dimensions["B"].width = 92
ws["A1"] = "Classeur d'exercices du Grand Livre de l'Assurance"
ws["A1"].font = Font(name="Calibri", size=18, bold=True, color=NUIT)
ws["A2"] = "Toutes les données sont fictives. Aucune compagnie réelle n'est représentée."
ws["A2"].font = Font(name="Calibri", size=11, bold=True, color="B23A2E")
entete(ws, 4, ["Feuille", "À quoi elle sert"])
for i, (a, b) in enumerate([
    ("Paramètres", "Les taux, une seule fois. Changez une case jaune : tout le classeur suit."),
    ("Contrats", "Quarante contrats : la liste de départ."),
    ("Sinistres", "Quatorze sinistres, reliés aux contrats par leur numéro."),
    ("Quittance", "Choisissez une puissance et une classe : la quittance automobile se calcule."),
    ("Tableau de bord", "Primes, sinistres et S/P par branche et par agence."),
    ("Annulation", "Rendre la part de prime des jours qui restent."),
    ("Échéancier", "Couper une prime en plusieurs paiements, sans perdre un millime."),
    ("Triangle", "Le triangle de provisions du livre, avec des formules."),
    ("Takaful", "Du surplus à la réserve et à la distribution."),
    ("Hasard", "Moyenne, médiane, écart-type et loi de Poisson."),
    ("Fichier sale", "Un fichier reçu tel quel. Trouvez ses défauts avant de l'utiliser."),
    ("Contrôles", "Six vérifications. Une seule en rouge, et l'on n'envoie rien."),
], 5):
    met(ws, f"A{i}", a, gras=True)
    met(ws, f"B{i}", b)
for i, x in enumerate(["Case jaune : à vous d'écrire. Case blanche : une formule, on n'y touche pas.",
                       "Vos corrections restent chez vous : gardez toujours une copie du fichier d'origine.",
                       f"Observatoire Assurance Tunisie, licence CC BY 4.0. {SITE}"], 18):
    ws[f"A{i}"] = x

# ---------------------------------------------------------------- Paramètres
ws = feuille("Paramètres", "Paramètres", "Un taux n'existe qu'ici. Partout ailleurs, on vient le lire.", [46, 16, 70])
entete(ws, 4, ["Nom", "Valeur", "D'où vient-il ?"])
for i, (a, b, f, c) in enumerate([
    ("Taxe unique sur l'assurance automobile", 0.12, PC, "Code de la taxe unique, article 147 ; voir le chapitre sur la prime"),
    ("Fonds de garantie des victimes", 0.02, PC, "Loi 2024-48, article 18"),
    ("Attestation, en dinars", 0.8, DT3, "0,500 + 0,300 DT"),
    ("Fonds des assurés, en dinars", 3, DT3, "Loi 2026-22, article 34, à partir du 1er janvier 2027"),
    ("Date d'arrêté", dt.date(2027, 12, 31), JJ, "Exercice fictif"),
    ("Seuil d'alerte du S/P", 0.7, PC, "Choix de l'exercice"),
], 5):
    met(ws, f"A{i}", a)
    met(ws, f"B{i}", b, f, saisie=True)
    met(ws, f"C{i}", c)
entete(ws, 13, ["Puissance", "Prime de base", "Responsabilité civile, usage personnel"])
for i, (a, b) in enumerate([("2 CV", 94), ("3 à 4 CV", 110), ("5 à 6 CV", 140), ("7 à 10 CV", 170), ("11 à 14 CV", 220), ("15 CV et plus", 264)], 14):
    met(ws, f"A{i}", a)
    met(ws, f"B{i}", b, DT)
    met(ws, f"C{i}", "Circulaire n° 1/2017")
entete(ws, 22, ["Classe", "Coefficient", "Bonus-malus, usage personnel"])
for i, b in enumerate([0.7, 0.8, 0.9, 1, 1.2, 1.4, 1.6, 2, 2.5, 3, 3.5], 23):
    met(ws, f"A{i}", i - 22)
    ws[f"A{i}"].alignment = Alignment(horizontal="left")
    met(ws, f"B{i}", b, '0.0')
    met(ws, f"C{i}", "Décision du 8 mai 2019")

# ---------------------------------------------------------------- Contrats et sinistres
h = random.Random(int(sys.argv[2]) if len(sys.argv) > 2 else 5)
BR = {"Auto": (380, 1500), "Incendie": (900, 4200), "Santé": (1200, 5200), "Transport": (700, 2600)}
AG = ["Tunis", "Sfax", "Sousse", "Bizerte"]
contrats = []
for i in range(1, 41):
    b = h.choices(list(BR), [16, 8, 9, 7])[0]
    contrats.append((f"C{i:03d}", h.choices(AG, [4, 3, 2, 2])[0], b, dt.date(2027, 1, 1) + dt.timedelta(days=h.randrange(0, 300)), round(h.uniform(*BR[b]) / 10) * 10))
sin = []
for i, k in enumerate(sorted(h.sample(range(40), 14)), 1):
    c = contrats[k]
    paye = round(h.uniform(0.2, 1.5) * c[4] / 10) * 10
    prov = 0 if h.random() < .45 else round(h.uniform(.1, .8) * c[4] / 10) * 10
    sin.append((f"S{i:03d}", c[0], c[3] + dt.timedelta(days=h.randrange(3, (dt.date(2027, 12, 28) - c[3]).days)), paye, prov))
ws = feuille("Contrats", "Contrats", "Une ligne par contrat, une colonne par information, aucun total au milieu.", [12, 14, 14, 16, 16, 18])
entete(ws, 4, ["N° contrat", "Agence", "Branche", "Date d'effet", "Prime HT", "Prime acquise à l'arrêté"])
for i, c in enumerate(contrats, 5):
    for col, v, f in zip("ABCDE", c, [None, None, None, JJ, DT]):
        met(ws, f"{col}{i}", v, f)
    met(ws, f"F{i}", f"=ROUND(E{i}*MIN(1,('Paramètres'!$B$9-D{i}+1)/365),3)", DT3)
ws.freeze_panes = "A5"
ws.auto_filter.ref = "A4:F44"
ws = feuille("Sinistres", "Sinistres", "Les deux dernières colonnes vont chercher la branche et l'agence dans la feuille Contrats.", [12, 12, 16, 14, 14, 14, 14, 14])
entete(ws, 4, ["N° sinistre", "N° contrat", "Date", "Payé", "Provision", "Charge", "Branche", "Agence"])
for i, s in enumerate(sin, 5):
    for col, v, f in zip("ABCDE", s, [None, None, JJ, DT, DT]):
        met(ws, f"{col}{i}", v, f)
    met(ws, f"F{i}", f"=D{i}+E{i}", DT)
    met(ws, f"G{i}", f'=IFERROR(INDEX(Contrats!$C$5:$C$44,MATCH(B{i},Contrats!$A$5:$A$44,0)),"introuvable")')
    met(ws, f"H{i}", f'=IFERROR(INDEX(Contrats!$B$5:$B$44,MATCH(B{i},Contrats!$A$5:$A$44,0)),"introuvable")')
ws.freeze_panes = "A5"

# ---------------------------------------------------------------- Quittance
ws = feuille("Quittance", "Quittance automobile", "Choisissez dans les deux cases jaunes.", [44, 18, 44])
entete(ws, 4, ["Ligne", "Montant", "Comment"])
met(ws, "A5", "Puissance du véhicule"); met(ws, "B5", "5 à 6 CV", saisie=True)
met(ws, "A6", "Classe de bonus-malus"); met(ws, "B6", 5, saisie=True)
for l, dv in (("B5", "=Paramètres!$A$14:$A$19"), ("B6", "=Paramètres!$A$23:$A$33")):
    v = DataValidation(type="list", formula1=dv.replace("Paramètres", "'Paramètres'"), allow_blank=False)
    ws.add_data_validation(v); v.add(l)
for i, (a, b, c, g) in enumerate([
    ("Prime de base", "=INDEX('Paramètres'!B14:B19,MATCH(B5,'Paramètres'!A14:A19,0))", "On cherche la puissance dans le barème", False),
    ("Coefficient", "=INDEX('Paramètres'!B23:B33,MATCH(B6,'Paramètres'!A23:A33,0))", "On cherche la classe", False),
    ("Prime nette", "=ROUND(B7*B8,3)", "base × coefficient", True),
    ("Taxe unique", "=ROUND(B9*'Paramètres'!B5,3)", "prime nette × taux", False),
    ("Fonds de garantie des victimes", "=ROUND(B9*'Paramètres'!B6,3)", "prime nette × taux", False),
    ("Attestation", "='Paramètres'!B7", "montant fixe", False),
    ("Fonds des assurés", "='Paramètres'!B8", "montant fixe", False),
    ("Total à payer", "=SUM(B9:B13)", "somme des cinq lignes", True),
], 7):
    met(ws, f"A{i}", a, gras=g)
    met(ws, f"B{i}", b, '0.0' if i == 8 else DT3, gras=g)
    met(ws, f"C{i}", c, gras=g)

# ---------------------------------------------------------------- Tableau de bord
ws = feuille("Tableau de bord", "Tableau de bord", "Rien n'est recopié : chaque case additionne les deux listes.", [18, 14, 16, 14, 14, 16, 14, 18])
T = ["Primes HT", "Contrats", "Sinistres", "Charge", "Prime acquise", "S/P", "Signal"]
def bloc(l0, nom, valeurs, cc, cs):
    entete(ws, l0, [nom] + T)
    for i, v in enumerate(valeurs, l0 + 1):
        met(ws, f"A{i}", v)
        met(ws, f"B{i}", f"=SUMIFS(Contrats!$E$5:$E$44,Contrats!${cc}$5:${cc}$44,$A{i})", DT)
        met(ws, f"C{i}", f"=COUNTIFS(Contrats!${cc}$5:${cc}$44,$A{i})", NB)
        met(ws, f"D{i}", f"=COUNTIFS(Sinistres!${cs}$5:${cs}$18,$A{i})", NB)
        met(ws, f"E{i}", f"=SUMIFS(Sinistres!$F$5:$F$18,Sinistres!${cs}$5:${cs}$18,$A{i})", DT)
        met(ws, f"F{i}", f"=SUMIFS(Contrats!$F$5:$F$44,Contrats!${cc}$5:${cc}$44,$A{i})", DT)
    f = l0 + len(valeurs) + 1
    met(ws, f"A{f}", "Total", gras=True)
    for c in "BCDEF":
        met(ws, f"{c}{f}", f"=SUM({c}{l0 + 1}:{c}{f - 1})", DT, gras=True)
    for i in range(l0 + 1, f + 1):
        met(ws, f"G{i}", f'=IF(F{i}=0,"",E{i}/F{i})', PC, gras=i == f)
        met(ws, f"H{i}", f"=IF(G{i}=\"\",\"\",IF(G{i}>'Paramètres'!$B$10,\"à regarder\",\"normal\"))", gras=i == f)
    ws.conditional_formatting.add(f"H{l0 + 1}:H{f}", FormulaRule(formula=[f'H{l0 + 1}="à regarder"'], font=Font(bold=True, color="B23A2E")))
bloc(4, "Branche", list(BR), "C", "G")
bloc(12, "Agence", AG, "B", "H")

# ---------------------------------------------------------------- Annulation
ws = feuille("Annulation", "Annulation en cours d'année", "Le jour de la fin est couvert.", [38, 18, 44])
entete(ws, 4, ["Ligne", "Valeur", "Comment"])
for i, (a, b, f, s, c) in enumerate([
    ("Prime nette de l'année", 912.5, DT3, True, ""), ("Date d'effet", dt.date(2027, 3, 1), JJ, True, ""),
    ("Date de fin", dt.date(2027, 7, 8), JJ, True, ""),
    ("Jours couverts", "=B7-B6+1", NB, False, "deux dates se soustraient, plus un jour"),
    ("Jours restants", "=365-B8", NB, False, ""),
    ("Prime à rendre", "=ROUND(B5*B9/365,3)", DT3, False, "prime × jours restants ÷ 365"),
], 5):
    met(ws, f"A{i}", a, gras=i == 10); met(ws, f"B{i}", b, f, saisie=s, gras=i == 10); met(ws, f"C{i}", c, gras=i == 10)

# ---------------------------------------------------------------- Échéancier
ws = feuille("Échéancier", "Échéancier", "Le dernier paiement reçoit les millimes perdus par l'arrondi.", [24, 18, 18, 18])
met(ws, "A4", "Montant à payer"); met(ws, "B4", 1000, DT3, saisie=True)
met(ws, "A5", "Première échéance"); met(ws, "B5", dt.date(2027, 1, 15), JJ, saisie=True)
met(ws, "A6", "Nombre (1 à 12)"); met(ws, "B6", 3, NB, saisie=True)
entete(ws, 8, ["Rang", "Date", "Montant", "Reste après"])
for i in range(9, 21):
    met(ws, f"A{i}", f'=IF(ROW()-8<=$B$6,ROW()-8,"")', NB)
    met(ws, f"B{i}", f'=IF(A{i}="","",EDATE($B$5,A{i}-1))', JJ)
    met(ws, f"C{i}", f'=IF(A{i}="","",IF(A{i}=$B$6,ROUND($B$4-ROUND($B$4/$B$6,3)*($B$6-1),3),ROUND($B$4/$B$6,3)))', DT3)
    met(ws, f"D{i}", f'=IF(A{i}="","",ROUND($B$4-SUM($C$9:C{i}),3))', DT3)
met(ws, "A21", "Total", gras=True); met(ws, "B21", None, gras=True); met(ws, "C21", "=SUM(C9:C20)", DT3, gras=True); met(ws, "D21", None, gras=True)

# ---------------------------------------------------------------- Triangle
ws = feuille("Triangle", "Triangle de provisions", "Paiements cumulés, en milliers de dinars. Jaune : connu. Blanc : calculé.", [22, 14, 14, 14, 14, 16])
entete(ws, 4, ["Année de survenance", "Année 1", "Année 2", "Année 3", "Année 4", "Reste à payer"])
TR = [[1000, 1640, 1860, 1953], [1100, 1700, 1981], [1200, 1940], [1400]]
for i, l in enumerate(TR):
    r = 5 + i
    met(ws, f"A{r}", f"N − {3 - i}" if i < 3 else "N")
    for j in range(4):
        c = "BCDE"[j]
        if j < len(l):
            met(ws, f"{c}{r}", l[j], DT, saisie=True)
        else:
            met(ws, f"{c}{r}", f"={'BCDE'[j - 1]}{r}*{c}$10", '#,##0.0')
    met(ws, f"F{r}", f"=E{r}-{'BCDE'[len(l) - 1]}{r}", '#,##0.0')
met(ws, "A9", "Total", gras=True)
for c in "BCDE":
    met(ws, f"{c}9", None, gras=True)
met(ws, "F9", "=SUM(F5:F8)", '#,##0.0', gras=True)
met(ws, "A10", "Facteur de passage"); met(ws, "B10", None)
met(ws, "C10", "=SUM(C5:C7)/SUM(B5:B7)", '0.0000'); met(ws, "D10", "=SUM(D5:D6)/SUM(C5:C6)", '0.0000'); met(ws, "E10", "=E5/D5", '0.0000'); met(ws, "F10", None)

# ---------------------------------------------------------------- Takaful
ws = feuille("Takaful", "Le surplus d'un fonds takaful", "Code des assurances, articles 211 à 214, et règlement CGA n° 1/2022.", [46, 18, 60])
entete(ws, 4, ["Ligne", "Montant", "Comment"])
for i, (a, b, s, c) in enumerate([
    ("Cotisations nettes d'annulations", 8_000_000, True, ""), ("Surplus de l'année", 700_000, True, ""),
    ("Prêt sans intérêt encore dû", 100_000, True, "à rembourser en premier"), ("Déficit ancien reporté", 100_000, True, "à effacer avant de partager"),
    ("Réserve d'équilibrage déjà constituée", 900_000, True, ""),
    ("Reste à partager", "=MAX(0,B6-B7-B8)", False, "surplus − prêt − déficit ancien"),
    ("Réserve : versement obligatoire", "=IF(B9>=50%*B5,0,30%*B10)", False, "30 % du reste, tant que la réserve n'atteint pas 50 % des cotisations"),
    ("Distribution, au minimum", "=50%*B10", False, "la moitié du reste, sauf accord du CGA"),
    ("À décider entre réserve et distribution", "=B10-B11-B12", False, "le règlement interdit toute autre réserve"),
], 5):
    met(ws, f"A{i}", a, gras=i == 10); met(ws, f"B{i}", b, DT, saisie=s, gras=i == 10); met(ws, f"C{i}", c, gras=i == 10)

# ---------------------------------------------------------------- Hasard
ws = feuille("Hasard", "Le hasard", "Vingt sinistres à gauche. Changez-en un et regardez qui bouge.", [12, 16, 4, 40, 16])
entete(ws, 4, ["N°", "Coût, en dinars"])
for i, v in enumerate([300, 350, 400, 450, 500, 500, 550, 600, 650, 700, 750, 800, 850, 900, 950, 1000, 1100, 1250, 1400, 26000], 5):
    met(ws, f"A{i}", i - 4); met(ws, f"B{i}", v, DT, saisie=True)
entete(ws, 4, ["Résumé", "Valeur"], 4)
for i, (a, b, f) in enumerate([
    ("Moyenne", "=AVERAGE(B5:B24)", DT), ("Médiane", "=MEDIAN(B5:B24)", DT), ("Le plus petit", "=MIN(B5:B24)", DT), ("Le plus grand", "=MAX(B5:B24)", DT),
    ("Écart-type", "=STDEVP(B5:B24)", DT), ("Neuf sinistres sur dix coûtent au plus", "=PERCENTILE(B5:B24,0.9)", DT),
], 5):
    met(ws, f"D{i}", a); met(ws, f"E{i}", b, f)
entete(ws, 13, ["Loi de Poisson", "Chance"], 4)
met(ws, "D14", "Nombre moyen par mois"); met(ws, "E14", 2, '0.0', saisie=True)
for k in range(0, 8):
    met(ws, f"D{15 + k}", f"Exactement {k}"); met(ws, f"E{15 + k}", f"=POISSON({k},$E$14,FALSE)", PC)
met(ws, "D23", "8 ou plus"); met(ws, "E23", "=1-SUM(E15:E22)", PC)

# ---------------------------------------------------------------- Fichier sale
ws = feuille("Fichier sale", "Le fichier reçu", "Dix lignes, six défauts. À droite, les formules qui les trouvent.", [14, 14, 14, 16, 16, 18, 18, 16])
entete(ws, 4, ["N° contrat", "Agence", "Date d'effet", "Prime HT", "", "Vu combien de fois ?", "La prime est-elle un nombre ?", "Agence nettoyée"])
S = [("C101", "Tunis", dt.date(2027, 1, 12), 640), ("C102", "Sfax", dt.date(2027, 2, 3), 820), ("C103", "SFAX", dt.date(2027, 2, 9), "1 150"), ("C104", " Tunis ", dt.date(2027, 3, 1), 430),
     ("C102", "Sfax", dt.date(2027, 2, 3), 820), ("C105", "Sousse", dt.date(2072, 4, 14), 975), ("C106", "Bizerte", dt.date(2027, 4, 20), None), ("C107", "Tunis", dt.date(2027, 5, 2), 560),
     ("C108", "Sousse", dt.date(2027, 5, 30), 710), ("C109", "Tunis", dt.date(2027, 6, 11), 690)]
for i, s in enumerate(S, 5):
    for col, v, f in zip("ABCD", s, [None, None, JJ, DT]):
        met(ws, f"{col}{i}", v, f)
    met(ws, f"F{i}", f"=COUNTIF($A$5:$A$14,A{i})", NB)
    met(ws, f"G{i}", f'=IF(ISNUMBER(D{i}),"oui","NON")')
    met(ws, f"H{i}", f"=PROPER(TRIM(B{i}))")
met(ws, "A16", "Somme affichée", gras=True); met(ws, "D16", "=SUM(D5:D14)", DT, gras=True)
met(ws, "A17", "Somme juste", gras=True); met(ws, "D17", 640 + 820 + 1150 + 430 + 975 + 560 + 710 + 690, DT, gras=True)
ws["A18"] = "La somme juste compte C102 une seule fois et C103 pour 1 150. Il manque encore la prime de C106 : on la demande."
ws.conditional_formatting.add("F5:F14", FormulaRule(formula=["F5>1"], font=Font(bold=True, color="B23A2E")))
ws.conditional_formatting.add("G5:G14", FormulaRule(formula=['G5="NON"'], font=Font(bold=True, color="B23A2E")))

# ---------------------------------------------------------------- Contrôles
ws = feuille("Contrôles", "Contrôles avant envoi", "Tout doit être vert.", [60, 18, 18, 14])
entete(ws, 4, ["Question", "Trouvé", "Attendu", "Verdict"])
for i, (a, b, c, f) in enumerate([
    ("Les primes par branche font-elles le total de la liste ?", "='Tableau de bord'!B9", "=SUM(Contrats!E5:E44)", DT),
    ("Les primes par agence donnent-elles le même total ?", "='Tableau de bord'!B17", "=SUM(Contrats!E5:E44)", DT),
    ("La charge du tableau est-elle celle des sinistres ?", "='Tableau de bord'!E9", "=SUM(Sinistres!F5:F18)", DT),
    ("Numéros de contrat en double", "=SUMPRODUCT((COUNTIF(Contrats!A5:A44,Contrats!A5:A44)>1)*1)", 0, NB),
    ("Sinistres sans contrat", '=COUNTIF(Sinistres!G5:G18,"introuvable")', 0, NB),
    ("L'échéancier rend-il exactement le montant ?", "=ROUND('Échéancier'!C21,3)", "='Échéancier'!B4", DT3),
], 5):
    met(ws, f"A{i}", a); met(ws, f"B{i}", b, f); met(ws, f"C{i}", c, f); met(ws, f"D{i}", f'=IF(ROUND(B{i}-C{i},3)=0,"OK","ERREUR")')
ws.conditional_formatting.add("D5:D10", FormulaRule(formula=['D5="OK"'], fill=PatternFill("solid", bgColor=OK)))
ws.conditional_formatting.add("D5:D10", FormulaRule(formula=['D5<>"OK"'], font=Font(bold=True, color="FFFFFF"), fill=PatternFill("solid", bgColor="B23A2E")))

for w in wb.worksheets:
    w.page_setup.orientation, w.page_setup.fitToWidth, w.page_setup.fitToHeight = "landscape", 1, 0
    w.sheet_properties.pageSetUpPr.fitToPage = True
wb.properties.title = "Classeur d'exercices du Grand Livre de l'Assurance (données fictives)"
wb.properties.creator = "Observatoire Assurance Tunisie"

sortie = Path(sys.argv[1] if len(sys.argv) > 1 else "public/documents").resolve()
with tempfile.TemporaryDirectory() as d:
    brut = Path(d) / "brut" / NOM
    brut.parent.mkdir()
    wb.save(brut)
    subprocess.run(["soffice", f"-env:UserInstallation=file://{d}/profil", "--headless", "--convert-to", "xlsx:Calc MS Excel 2007 XML", "--outdir", d, str(brut)], check=True, capture_output=True, timeout=100)
    shutil.copy(Path(d) / NOM, sortie / NOM)
print(sortie / NOM)

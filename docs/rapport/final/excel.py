"""Génère Credit_Horizon_Registre_Risques.xlsx (registre, cartographie, classement, justifications) avec formules."""
import pathlib
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.formatting.rule import FormulaRule
from openpyxl.worksheet.formula import ArrayFormula

OUT = pathlib.Path(__file__).resolve().parents[3] / "Credit_Horizon_Registre_Risques.xlsx"
VIO = "57369A"
HEAD = Font(bold=True, color="FFFFFF"); HFILL = PatternFill("solid", fgColor=VIO)
thin = Side(style="thin", color="D8D0E8"); BOX = Border(left=thin, right=thin, top=thin, bottom=thin)
WRAP = Alignment(wrap_text=True, vertical="top")
CENTER = Alignment(horizontal="center", vertical="center", wrap_text=True)
F = {"crit": PatternFill("solid", fgColor="E06070"), "elev": PatternFill("solid", fgColor="F0AE6A"),
     "mod": PatternFill("solid", fgColor="F5DC80"), "faible": PatternFill("solid", fgColor="9DD4B3")}

R = [
 ("R01", "Octroi sur dossier incomplet ou incohérent", "Crédit",
  "Pièces incomplètes ; informations incohérentes (faits du cas). Pression sur les délais ; pas de liste de pièces opposable (hypothèse).",
  "Pertes sur créances ; garanties non mobilisables ; recouvrement difficile ; observations d'audit.", 5, 3,
  "Directeur des risques ; directeur commercial", "C01 ; C04",
  "Le défaut de complétude est un fait du cas, donc déjà observé.", "Impact limité par dossier mais cumulatif."),
 ("R02", "Décisions selon des critères non harmonisés", "Crédit",
  "Critères non harmonisés (fait du cas). Politique de crédit non formalisée ; pas de comité structuré (hypothèse).",
  "Sélection adverse ; portefeuille hétérogène ; décisions inexplicables à l'audit.", 4, 3,
  "Directeur général ; directeur des risques", "C02 ; C06",
  "L'hétérogénéité est un fait du cas, de fréquence inconnue.", "Effet progressif sur la qualité du portefeuille."),
 ("R03", "Dégradation du portefeuille sous pression des volumes", "Crédit",
  "Objectifs de volume en tension avec la qualité (fait du cas). Évaluation des commerciaux sans critère de qualité (H5).",
  "Hausse différée des impayés ; pertes ; tension sur la rentabilité et la liquidité.", 4, 5,
  "Directeur général", "C02 ; C03 ; C06 ; C07",
  "La tension volume/qualité est un fait du cas et les incitations jouent vers le volume.", "Atteinte potentielle à la viabilité de la stratégie et, par cascade, à la liquidité."),
 ("R04", "Retards de remboursement détectés tardivement", "Crédit",
  "Suivi des anomalies insuffisamment formalisé (fait du cas). Pas de calendrier d'alerte (hypothèse).",
  "Créances en souffrance ; coûts de recouvrement ; tension de trésorerie.", 3, 3,
  "Directeur financier", "C05",
  "Indice indirect ; le cas ne mentionne pas de retards déjà détectés tardivement.", "Impact croissant avec la durée du retard."),
 ("R05", "Tension de trésorerie liée à l'accélération des décaissements", "Liquidité",
  "Volonté d'accélérer les décisions (fait du cas). Production non reliée au plan de trésorerie (hypothèse).",
  "Financements d'urgence coûteux ; gel de décaissements ; image de fragilité.", 3, 4,
  "Directeur financier", "C05 ; C08",
  "La croissance accroît l'exposition, mais aucune donnée de trésorerie n'est fournie.", "Une rupture de liquidité affecte toute l'activité."),
 ("R06", "Inadéquation entre échéances des crédits et ressources", "Liquidité",
  "Croissance sans cadrage des ressources ; concentration des sources de refinancement (hypothèses).",
  "Refinancement récurrent ; dépendance à peu de financeurs ; croissance contrainte.", 2, 5,
  "Directeur financier ; direction générale", "C05",
  "Situation non établie par le cas, retenue comme risque structurel de la croissance.", "Une impasse de refinancement pourrait interrompre l'activité."),
 ("R07", "Décision hors délégation ou contournement du circuit", "Opérationnel",
  "Responsabilités d'autorisation imprécises (fait du cas). Pas de matrice de délégation signée ; conflit d'intérêts commercial.",
  "Décisions non opposables ; fraude interne possible ; responsabilité des dirigeants.", 4, 4,
  "Directeur général ; directeur des risques", "C02 ; C03",
  "L'imprécision des responsabilités d'autorisation est un fait du cas.", "Le contournement touche le crédit, la conformité et la réputation."),
 ("R08", "Anomalies non remontées et données de mauvaise qualité", "Opérationnel",
  "Suivi non formalisé ; informations incohérentes (faits du cas). Pas d'outil de registre (hypothèse).",
  "Dérives non mesurées ; décisions fondées sur des données peu fiables.", 4, 3,
  "Directeur des risques", "C01 ; C04 ; C08",
  "La formalisation insuffisante du suivi est un fait du cas.", "Pas de perte directe, mais effet multiplicateur sur les autres risques."),
]

wb = Workbook()

def header(ws, row, labels, widths=None):
    for j, lab in enumerate(labels, 1):
        c = ws.cell(row=row, column=j, value=lab); c.font = HEAD; c.fill = HFILL; c.alignment = CENTER; c.border = BOX
    if widths:
        for j, w in enumerate(widths, 1):
            ws.column_dimensions[chr(64 + j)].width = w

def level_rules(ws, rng, ref):
    ws.conditional_formatting.add(rng, FormulaRule(formula=[f"{ref}>=16"], fill=F["crit"]))
    ws.conditional_formatting.add(rng, FormulaRule(formula=[f"AND({ref}>=10,{ref}<=15)"], fill=F["elev"]))
    ws.conditional_formatting.add(rng, FormulaRule(formula=[f"AND({ref}>=5,{ref}<=9)"], fill=F["mod"]))
    ws.conditional_formatting.add(rng, FormulaRule(formula=[f"AND({ref}>=1,{ref}<=4)"], fill=F["faible"]))

# ---------- Registre ----------
ws = wb.active; ws.title = "Registre"
header(ws, 1, ["ID", "Risque (événement)", "Catégorie", "Causes", "Conséquences", "P", "G", "Criticité P×G", "Niveau",
               "Responsable", "Contrôles associés", "Justification de la cotation", "Clé de tri (technique)"],
       [6, 30, 12, 44, 38, 5, 5, 11, 10, 24, 18, 50, 11])
for i, r in enumerate(R, 2):
    vals = [r[0], r[1], r[2], r[3], r[4], r[5], r[6], f"=F{i}*G{i}",
            f'=IF(H{i}>=16,"Critique",IF(H{i}>=10,"Élevé",IF(H{i}>=5,"Modéré","Faible")))',
            r[7], r[8], f'="P="&F{i}&" : "&Justifications!C{i}&" G="&G{i}&" : "&Justifications!E{i}',
            f"=H{i}-ROW()/1000"]
    for j, v in enumerate(vals, 1):
        c = ws.cell(row=i, column=j, value=v); c.alignment = WRAP; c.border = BOX
    for j in (1, 6, 7, 8, 9):
        ws.cell(row=i, column=j).alignment = CENTER
    ws.row_dimensions[i].height = 62
level_rules(ws, "H2:I9", "$H2")
ws.freeze_panes = "B2"
ws["A11"] = "Seuils : 1–4 Faible ; 5–9 Modéré ; 10–15 Élevé ; 16–25 Critique. Cotations qualitatives (aucune donnée chiffrée sur le portefeuille, hypothèse H6). Modifier P ou G met à jour criticité, niveau, cartographie et classement."
ws["A11"].font = Font(italic=True); ws.merge_cells("A11:L11")
ws["A12"] = "Contrôles : C01 complétude ; C02 double validation ; C03 séparation des fonctions ; C04 anomalies et dérogations ; C05 retards et liquidité ; C06 qualité du portefeuille ; C07 concentration ; C08 reporting."
ws["A12"].font = Font(italic=True); ws.merge_cells("A12:L12")

# ---------- Cartographie ----------
cm = wb.create_sheet("Cartographie")
cm["B1"] = "Cartographie P × G des risques (calculée depuis l'onglet Registre)"; cm["B1"].font = Font(bold=True, size=13, color=VIO)
cm["B3"] = "P \\ G"; cm["B3"].font = HEAD; cm["B3"].fill = HFILL; cm["B3"].alignment = CENTER
glab = ["1 – Mineure", "2 – Limitée", "3 – Significative", "4 – Majeure", "5 – Critique"]
plab = {5: "5 – Quasi certain", 4: "4 – Probable", 3: "3 – Possible", 2: "2 – Peu probable", 1: "1 – Très improbable"}
cm.column_dimensions["A"].width = 3; cm.column_dimensions["B"].width = 20
for k in range(5):
    col = chr(67 + k); cm.column_dimensions[col].width = 18
    c = cm[f"{col}3"]; c.value = k + 1; c.number_format = '0" – G"'; c.font = HEAD; c.fill = HFILL; c.alignment = CENTER
    cm[f"{col}2"] = glab[k]; cm[f"{col}2"].alignment = CENTER; cm[f"{col}2"].font = Font(bold=True, color=VIO)
for n, p in enumerate([5, 4, 3, 2, 1]):
    row = 4 + n; cm.row_dimensions[row].height = 46
    c = cm[f"B{row}"]; c.value = p; c.number_format = '"P = "0'; c.font = HEAD; c.fill = HFILL; c.alignment = CENTER
    cm[f"A{row}"] = ""
    for k in range(5):
        col = chr(67 + k); ref = f"{col}{row}"
        f = (f'=TEXTJOIN(", ",TRUE,IF((Registre!$F$2:$F$9=$B{row})*(Registre!$G$2:$G$9={col}$3),Registre!$A$2:$A$9,""))'
             f'&CHAR(10)&"("&$B{row}*{col}$3&")"')
        cm[ref] = ArrayFormula(ref, f.replace("TEXTJOIN", "_xlfn.TEXTJOIN"))
        cm[ref].alignment = CENTER; cm[ref].border = BOX; cm[ref].font = Font(bold=True)
level_rules(cm, "C4:G8", "$B4*C$3")
cm["B10"] = "Lecture : chaque case indique les risques situés à ce croisement et, entre parenthèses, la criticité P × G."
cm["B11"] = "Couleurs (mise en forme conditionnelle sur P × G) :"
for n, (lab, key) in enumerate([("Faible (1–4)", "faible"), ("Modéré (5–9)", "mod"), ("Élevé (10–15)", "elev"), ("Critique (16–25)", "crit")]):
    c = cm.cell(row=12, column=3 + n, value=lab); c.fill = F[key]; c.alignment = CENTER
cm["B14"] = "Nombre de risques par niveau"; cm["B14"].font = Font(bold=True)
for n, lab in enumerate(["Critique", "Élevé", "Modéré", "Faible"]):
    cm.cell(row=15 + n, column=2, value=lab)
    cm.cell(row=15 + n, column=3, value=f'=COUNTIF(Registre!$I$2:$I$9,B{15 + n})')
cm.cell(row=19, column=2, value="Total").font = Font(bold=True)
cm.cell(row=19, column=3, value="=SUM(C15:C18)").font = Font(bold=True)

# ---------- Classement ----------
cl = wb.create_sheet("Classement")
header(cl, 1, ["Rang", "ID", "Risque", "Catégorie", "P", "G", "Criticité", "Niveau", "Responsable", "Contrôles"],
       [7, 7, 44, 13, 5, 5, 10, 10, 30, 20])
cols = {"B": "A", "C": "B", "D": "C", "E": "F", "F": "G", "G": "H", "H": "I", "I": "J", "J": "K"}
for i in range(2, 10):
    cl[f"A{i}"] = i - 1
    m = f"MATCH(LARGE(Registre!$M$2:$M$9,$A{i}),Registre!$M$2:$M$9,0)"
    for dst, src in cols.items():
        cl[f"{dst}{i}"] = f"=INDEX(Registre!${src}$2:${src}$9,{m})"
    for j in range(1, 11):
        c = cl.cell(row=i, column=j); c.border = BOX; c.alignment = CENTER if j in (1, 2, 5, 6, 7, 8) else WRAP
level_rules(cl, "G2:H9", "$G2")
cl["A11"] = "Tri par criticité décroissante (fonctions LARGE, INDEX et MATCH). À criticité égale, l'ordre du registre est conservé."
cl["A11"].font = Font(italic=True)

# ---------- Justifications ----------
ju = wb.create_sheet("Justifications")
header(ju, 1, ["ID", "P", "Justification de P", "G", "Justification de G", "Base"], [7, 5, 60, 5, 60, 22])
for i, r in enumerate(R, 2):
    base = "Fait du cas" if r[0] in ("R01", "R02", "R03", "R07", "R08") else "Hypothèse à vérifier"
    for j, v in enumerate([f"=Registre!A{i}", f"=Registre!F{i}", r[9], f"=Registre!G{i}", r[10], base], 1):
        c = ju.cell(row=i, column=j, value=v); c.border = BOX; c.alignment = CENTER if j in (1, 2, 4) else WRAP
    ju.row_dimensions[i].height = 34
ju["A11"] = "Échelle P : 1 très improbable · 2 peu probable · 3 possible · 4 probable · 5 quasi certain."
ju["A12"] = "Échelle G : 1 mineure · 2 limitée · 3 significative · 4 majeure · 5 critique."
ju["A13"] = "Règle : un risque fondé sur un fait du cas reçoit P = 4 ou 5 ; un risque fondé sur une hypothèse, P = 2 ou 3."

wb.save(OUT)
print(OUT)

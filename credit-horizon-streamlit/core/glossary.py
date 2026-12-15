"""Définitions d une phrase des termes financiers (infobulles)."""

GLOSSARY = {
    "coso": ("COSO 2013", "Référentiel international du contrôle interne qui l'organise en 5 composantes et 17 principes."),
    "maturite": ("Maturité", "Degré de développement d'une composante du contrôle interne, noté de 1 (initiale) à 5 (optimisée)."),
    "criticite": ("Criticité", "Produit de la probabilité par la gravité (P × G, de 1 à 25) qui classe un risque en faible, modéré, élevé ou critique."),
    "probabilite": ("Probabilité (P)", "Chance, notée de 1 à 5, que le risque se réalise sur la période étudiée."),
    "gravite": ("Gravité (G)", "Ampleur, notée de 1 à 5, des conséquences si le risque se réalise."),
    "risque": ("Risque", "Événement incertain qui, s'il se produit, empêche l'organisme d'atteindre un de ses objectifs."),
    "credit": ("Risque de crédit", "Risque qu'un emprunteur ne rembourse pas tout ou partie de son prêt."),
    "liquidite": ("Risque de liquidité", "Risque de ne pas disposer d'assez de trésorerie au bon moment pour faire face à ses engagements."),
    "operationnel": ("Risque opérationnel", "Risque de perte lié à une défaillance des processus, des personnes ou des systèmes."),
    "controle_interne": ("Contrôle interne", "Dispositif qui donne une assurance raisonnable que l'organisme atteint ses objectifs en maîtrisant ses risques."),
    "controle": ("Contrôle", "Vérification organisée qui réduit un risque : préventive avant la décision, détective après coup, corrective pour réparer."),
    "anomalie": ("Anomalie", "Écart constaté par rapport à une règle ou une procédure, enregistré pour être corrigé et suivi jusqu'à sa clôture."),
    "plan_action": ("Plan d'action", "Liste datée de mesures correctives, avec un responsable et un indicateur, pour réduire les risques prioritaires."),
    "cartographie": ("Cartographie des risques", "Matrice qui place chaque risque selon sa probabilité et sa gravité pour faire ressortir les priorités."),
    "appetence": ("Appétence au risque", "Niveau de risque qu'un organisme accepte de prendre pour atteindre ses objectifs, fixé par la direction."),
    "raci": ("Matrice RACI", "Tableau qui indique pour chaque activité qui réalise, qui est responsable final, qui est consulté et qui est informé."),
    "dossier": ("Dossier TPE", "Demande de crédit d'une très petite entreprise, avec ses pièces, son analyse et la décision prise."),
}

CATEGORY_TERM = {"Crédit": "credit", "Liquidité": "liquidite", "Opérationnel": "operationnel"}


def define(key: str) -> str:
    t = GLOSSARY.get(key)
    return f"{t[0]} : {t[1]}" if t else ""

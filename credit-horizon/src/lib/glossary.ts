// Rappel d'une phrase pour chaque terme financier cliquable de l'interface.
export const GLOSSARY: Record<string, { term: string; def: string }> = {
  coso: { term: "COSO 2013", def: "Référentiel international du contrôle interne qui l'organise en 5 composantes et 17 principes." },
  maturite: { term: "Maturité", def: "Degré de développement d'une composante du contrôle interne, noté de 1 (initiale) à 5 (optimisée)." },
  criticite: { term: "Criticité", def: "Produit de la probabilité par la gravité (P × G, de 1 à 25) qui classe un risque en faible, modéré, élevé ou critique." },
  probabilite: { term: "Probabilité (P)", def: "Chance, notée de 1 à 5, que le risque se réalise sur la période étudiée." },
  gravite: { term: "Gravité (G)", def: "Ampleur, notée de 1 à 5, des conséquences si le risque se réalise." },
  risque: { term: "Risque", def: "Événement incertain qui, s'il se produit, empêche l'organisme d'atteindre un de ses objectifs." },
  credit: { term: "Risque de crédit", def: "Risque qu'un emprunteur ne rembourse pas tout ou partie de son prêt." },
  liquidite: { term: "Risque de liquidité", def: "Risque de ne pas disposer d'assez de trésorerie au bon moment pour faire face à ses engagements." },
  operationnel: { term: "Risque opérationnel", def: "Risque de perte lié à une défaillance des processus, des personnes ou des systèmes." },
  controle_interne: { term: "Contrôle interne", def: "Dispositif qui donne une assurance raisonnable que l'organisme atteint ses objectifs en maîtrisant ses risques." },
  controle: { term: "Contrôle", def: "Vérification organisée qui réduit un risque : préventive avant la décision, détective après coup, corrective pour réparer." },
  anomalie: { term: "Anomalie", def: "Écart constaté par rapport à une règle ou une procédure, enregistré pour être corrigé et suivi jusqu'à sa clôture." },
  plan_action: { term: "Plan d'action", def: "Liste datée de mesures correctives, avec un responsable et un indicateur, pour réduire les risques prioritaires." },
  cartographie: { term: "Cartographie des risques", def: "Matrice qui place chaque risque selon sa probabilité et sa gravité pour faire ressortir les priorités." },
  appetence: { term: "Appétence au risque", def: "Niveau de risque qu'un organisme accepte de prendre pour atteindre ses objectifs, fixé par la direction." },
  raci: { term: "Matrice RACI", def: "Tableau qui indique pour chaque activité qui réalise, qui est responsable final, qui est consulté et qui est informé." },
  dossier: { term: "Dossier TPE", def: "Demande de crédit d'une très petite entreprise, avec ses pièces, son analyse et la décision prise." },
};

export const CATEGORY_TERM: Record<string, string> = { Crédit: "credit", Liquidité: "liquidite", Opérationnel: "operationnel" };

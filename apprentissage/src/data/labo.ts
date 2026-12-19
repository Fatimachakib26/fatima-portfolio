/**
 * Jeux de données (public/data) et mini-projets du Labo IA & Finance.
 * Toutes les données sont FICTIVES et générées par scripts/generate_data.py.
 */

export interface Dataset {
  file: string
  title: string
  owner: string
  rows: number
  target?: string
  description: string
  columns: [string, string][]
}

export const DATASETS: Dataset[] = [
  {
    file: 'credit_zenata.csv', title: 'Demandes de crédit à la consommation', owner: 'Banque Zénata · Casablanca', rows: 3000, target: 'defaut (8,2 %)',
    description: 'Dossiers de crédit des trois dernières années, avec le défaut observé dans les 12 mois.',
    columns: [['client_id', 'identifiant'], ['age', 'âge (ans)'], ['revenu_mensuel', 'revenu net mensuel (MAD)'], ['anciennete_emploi', 'ancienneté dans l’emploi (ans)'], ['type_contrat', 'CDI, CDD ou Indépendant'], ['taux_endettement', 'mensualités / revenu (0 à 1)'], ['nb_incidents_12m', 'incidents de paiement sur 12 mois'], ['montant_credit', 'montant demandé (MAD)'], ['duree_mois', 'durée du crédit'], ['ville', 'agence'], ['defaut', '1 = défaut (90 jours d’impayés)']],
  },
  {
    file: 'fraude_cartes_zenata.csv', title: 'Transactions par carte bancaire', owner: 'Banque Zénata · Casablanca', rows: 12000, target: 'fraude (1,1 %)',
    description: 'Transactions de cartes, dont une petite minorité (1,1 %) frauduleuse : un cas typique de classes déséquilibrées.',
    columns: [['transaction_id', 'identifiant'], ['montant', 'montant (MAD)'], ['heure', 'heure de la transaction (0-23)'], ['etranger', '1 = commerçant à l’étranger'], ['e_commerce', '1 = paiement en ligne'], ['nb_tx_24h', 'nombre de transactions de la carte sur 24 h'], ['distance_km', 'distance au domicile (km)'], ['nouveau_marchand', '1 = premier achat chez ce commerçant'], ['fraude', '1 = fraude confirmée']],
  },
  {
    file: 'churn_zenata.csv', title: 'Clients et attrition', owner: 'Banque Zénata · Casablanca', rows: 4000, target: 'churn (20,2 %)',
    description: 'Clients actifs il y a un an et indicateur de départ (clôture ou inactivité) dans les 12 mois.',
    columns: [['client_id', 'identifiant'], ['age', 'âge'], ['anciennete_ans', 'ancienneté du client'], ['nb_produits', 'nombre de produits détenus'], ['solde_moyen', 'solde moyen (MAD)'], ['nb_reclamations_12m', 'réclamations sur 12 mois'], ['appli_active', '1 = utilise l’application mobile'], ['segment', 'Particulier, Professionnel, Premium'], ['variation_solde_3m', 'variation du solde sur 3 mois (%)'], ['churn', '1 = parti dans les 12 mois']],
  },
  {
    file: 'segmentation_clients_zenata.csv', title: 'Comportement des clients (RFM)', owner: 'Banque Zénata · Casablanca', rows: 800,
    description: 'Indicateurs de récence, fréquence et montant des opérations, pour segmenter la clientèle.',
    columns: [['client_id', 'identifiant'], ['recence_jours', 'jours depuis la dernière opération'], ['frequence_12m', 'nombre d’opérations sur 12 mois'], ['montant_12m', 'montant des opérations sur 12 mois (MAD)'], ['nb_produits', 'produits détenus'], ['age', 'âge']],
  },
  {
    file: 'factures_boughaz.csv', title: 'Factures clients et retards de paiement', owner: 'Boughaz Industrie · Tanger', rows: 1500, target: 'retard_plus_30j (24,5 %)',
    description: 'Factures émises en 2026 par un équipementier industriel de Tanger, avec le retard de paiement observé.',
    columns: [['facture_id', 'identifiant'], ['secteur_client', 'secteur du client'], ['montant_ht', 'montant hors taxes (MAD)'], ['delai_contractuel_j', 'délai de paiement prévu (jours)'], ['retards_12m', 'retards de ce client sur 12 mois'], ['anciennete_client_ans', 'ancienneté de la relation'], ['client_export', '1 = client étranger'], ['mois_emission', 'mois d’émission'], ['retard_plus_30j', '1 = payé avec plus de 30 jours de retard']],
  },
]

export interface MiniProject {
  title: string
  dataset: string
  pitch: string
  steps: string[]
  deliverable: string
  lessons: string[] // slugs de leçons de la matière 17
}

export const MINI_PROJECTS: MiniProject[] = [
  {
    title: 'Grille de score complète pour la Banque Zénata', dataset: 'credit_zenata.csv',
    pitch: 'De la donnée brute à une grille de points présentable au comité crédit.',
    steps: ['Définir la cible et vérifier le taux de défaut', 'Découper en entraînement / test', 'Régression logistique et lecture des coefficients', 'Transformer en points (600 points pour une cote de 50:1, PDO = 20)', 'Comparer à un gradient boosting (AUC, Gini, KS)', 'Choisir un seuil par le coût et rédiger une note d’une page'],
    deliverable: 'Un notebook et une note d’une page pour le comité crédit.', lessons: ['scoring-logistique', 'arbres-boosting-evaluation'],
  },
  {
    title: 'Détecteur de fraude au moindre coût', dataset: 'fraude_cartes_zenata.csv',
    pitch: 'Trouver le seuil d’alerte qui minimise la facture totale : fraudes ratées + coût des vérifications.',
    steps: ['Mesurer le déséquilibre', 'Modèle pondéré (class_weight)', 'Courbe précision-rappel et PR-AUC', 'Coût total par seuil (fraude ratée : 2 500 MAD ; alerte : 20 MAD)', 'Recommandation de seuil et de capacité de l’équipe'],
    deliverable: 'Un graphique « coût total selon le seuil » et une recommandation chiffrée.', lessons: ['fraude-desequilibre'],
  },
  {
    title: 'Campagne de rétention ciblée', dataset: 'churn_zenata.csv',
    pitch: 'Qui appeler en priorité pour garder les clients, avec un budget limité ?',
    steps: ['Modèle de churn et AUC', 'Courbe de lift par décile', 'Valeur attendue d’un appel par client', 'Choisir le nombre de clients à cibler', 'Tableau de bord Streamlit (optionnel)'],
    deliverable: 'Une liste priorisée et le gain attendu de la campagne.', lessons: ['churn-ciblage'],
  },
  {
    title: 'Segmentation RFM et offres', dataset: 'segmentation_clients_zenata.csv',
    pitch: 'Créer 4 segments compréhensibles par le marketing et leur associer une action.',
    steps: ['Transformer (log) et standardiser', 'Choisir k (coude, silhouette)', 'Profiler et nommer les segments', 'Proposer une offre par segment'],
    deliverable: 'Un tableau de profils de segments et une proposition d’action par segment.', lessons: ['segmentation-clients'],
  },
  {
    title: 'Retards de paiement et BFR de Boughaz Industrie', dataset: 'factures_boughaz.csv',
    pitch: 'Prioriser les relances pour réduire le DSO de l’équipementier tangérois.',
    steps: ['Cadrer : décision, valeur, cible', 'Modèle de classification et lift', 'SHAP : pourquoi une facture est à risque', 'Chiffrer le cash libéré par une baisse du DSO', 'Présentation de 3 minutes au DAF'],
    deliverable: 'Une présentation de 5 diapositives pour le DAF.', lessons: ['cadrer-un-cas-ml', 'shap-presentation'],
  },
]

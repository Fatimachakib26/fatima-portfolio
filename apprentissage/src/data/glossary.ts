/**
 * Glossaire FR/EN de référence (toutes matières). Les glossaires des leçons rédigées
 * s'y ajoutent automatiquement sur la page Glossaire et dans les flashcards.
 */
import type { GlossaryEntry } from '@/lib/types'

export interface BaseGlossaryEntry extends GlossaryEntry {
  subject: string
}

const g = (subject: string, list: [string, string, string][]): BaseGlossaryEntry[] => list.map(([fr, en, def]) => ({ fr, en, def, subject }))

export const BASE_GLOSSARY: BaseGlossaryEntry[] = [
  ...g('Maths financières', [
    ['Actualisation', 'Discounting', 'Ramener un flux futur à sa valeur d’aujourd’hui en le divisant par $(1+i)^n$.'],
    ['Capitalisation', 'Compounding', 'Faire grossir un capital avec des intérêts qui produisent eux-mêmes des intérêts.'],
    ['Valeur actuelle nette (VAN)', 'Net present value (NPV)', 'Somme des flux actualisés moins l’investissement : la création de valeur d’un projet.'],
    ['Taux de rentabilité interne (TRI)', 'Internal rate of return (IRR)', 'Taux d’actualisation qui annule la VAN.'],
    ['Annuité', 'Annuity', 'Échéance constante versée à intervalles réguliers (remboursement d’un prêt).'],
    ['Duration', 'Duration', 'Durée de vie moyenne actualisée des flux d’une obligation ; mesure sa sensibilité aux taux.'],
    ['Convexité', 'Convexity', 'Courbure de la relation prix-taux d’une obligation ; corrige l’approximation par la duration.'],
    ['Coupon', 'Coupon', 'Intérêt périodique versé par une obligation.'],
  ]),
  ...g('Probabilités & stats', [
    ['Espérance', 'Expected value', 'Moyenne pondérée par les probabilités des valeurs possibles.'],
    ['Écart-type', 'Standard deviation', 'Racine carrée de la variance : dispersion autour de la moyenne.'],
    ['Intervalle de confiance', 'Confidence interval', 'Fourchette qui contient la vraie valeur avec un niveau de confiance donné (ex. 95 %).'],
    ['Valeur p', 'p-value', 'Probabilité d’observer un résultat au moins aussi extrême si l’hypothèse nulle est vraie.'],
    ['Hétéroscédasticité', 'Heteroskedasticity', 'Variance des résidus qui n’est pas constante.'],
    ['Multicolinéarité', 'Multicollinearity', 'Forte corrélation entre variables explicatives, qui rend les coefficients instables.'],
    ['Théorème central limite', 'Central limit theorem', 'La moyenne d’un grand échantillon suit approximativement une loi normale.'],
    ['Cote', 'Odds', 'Rapport $p/(1-p)$ entre la probabilité d’un événement et celle de son contraire.'],
  ]),
  ...g('Économie', [
    ['Sélection adverse', 'Adverse selection', 'Avant le contrat, la partie mieux informée (emprunteur risqué) est attirée en priorité.'],
    ['Aléa moral', 'Moral hazard', 'Après le contrat, changement de comportement parce que le risque est couvert.'],
    ['Taux directeur', 'Policy rate', 'Taux auquel la banque centrale refinance les banques (Bank Al-Maghrib, BCE).'],
    ['Création monétaire', 'Money creation', 'Les banques créent de la monnaie en accordant des crédits (« les crédits font les dépôts »).'],
    ['Inflation', 'Inflation', 'Hausse générale et durable des prix.'],
  ]),
  ...g('Comptabilité & analyse', [
    ['Bilan', 'Balance sheet', 'Photographie du patrimoine : emplois (actif) et ressources (passif) à une date.'],
    ['Compte de produits et charges (CPC)', 'Income statement', 'État marocain retraçant produits et charges de l’exercice (compte de résultat en France).'],
    ['Excédent brut d’exploitation (EBE)', 'EBITDA (proche)', 'Ressource dégagée par l’exploitation avant amortissements, intérêts et impôts.'],
    ['Capacité d’autofinancement (CAF)', 'Cash flow from operations (approx.)', 'Ressource interne générée par l’activité, disponible pour investir ou rembourser.'],
    ['Besoin en fonds de roulement (BFR)', 'Working capital requirement', 'Argent immobilisé dans les stocks et les créances, net des dettes fournisseurs.'],
    ['Fonds de roulement', 'Working capital', 'Ressources stables moins emplois stables.'],
    ['Délai de paiement clients', 'Days sales outstanding (DSO)', 'Nombre moyen de jours pour encaisser une vente.'],
    ['Soldes intermédiaires de gestion (SIG)', 'Intermediate management balances', 'Cascade d’indicateurs du chiffre d’affaires au résultat net.'],
  ]),
  ...g('Contrôle de gestion & FP&A', [
    ['Budget vs Réalisé', 'Budget vs Actual (BvA)', 'Comparaison des montants réels aux montants budgétés pour expliquer les écarts.'],
    ['Écart sur volume', 'Volume variance', 'Part de l’écart de CA due à des quantités différentes du budget.'],
    ['Écart sur prix', 'Price variance', 'Part de l’écart de CA due à des prix différents du budget.'],
    ['Prévision glissante', 'Rolling forecast', 'Prévision mise à jour chaque mois sur un horizon constant (ex. 12 mois).'],
    ['Seuil de rentabilité', 'Break-even point', 'Niveau d’activité pour lequel le résultat est nul.'],
    ['Indicateur clé de performance', 'Key performance indicator (KPI)', 'Mesure suivie régulièrement pour piloter un objectif.'],
    ['Inducteur', 'Driver', 'Variable opérationnelle qui explique un montant financier (volume, prix, effectif).'],
  ]),
  ...g('Montage & évaluation', [
    ['Dépenses d’investissement', 'Capital expenditure (CAPEX)', 'Achats d’actifs durables (machines, bâtiments).'],
    ['Coût moyen pondéré du capital', 'Weighted average cost of capital (WACC)', 'Rendement minimum exigé par l’ensemble des financeurs.'],
    ['Flux de trésorerie disponible', 'Free cash flow (FCF)', 'Trésorerie générée par l’activité après investissements et variation du BFR.'],
    ['Ratio de couverture du service de la dette', 'Debt service coverage ratio (DSCR)', 'Flux disponibles divisés par le service de la dette de la période.'],
    ['Valeur terminale', 'Terminal value', 'Valeur des flux au-delà de l’horizon explicite d’un DCF.'],
    ['Clause restrictive', 'Covenant', 'Engagement contractuel envers la banque (ex. DSCR ≥ 1,2).'],
  ]),
  ...g('Contrôle interne', [
    ['Séparation des tâches', 'Segregation of duties', 'Une même personne ne doit pas pouvoir initier, valider et enregistrer une opération.'],
    ['Cartographie des risques', 'Risk map', 'Représentation des risques selon leur probabilité et leur impact.'],
    ['Contrôle clé', 'Key control', 'Contrôle dont la défaillance laisserait passer une anomalie significative.'],
    ['Piste d’audit', 'Audit trail', 'Traçabilité permettant de reconstituer une opération de bout en bout.'],
  ]),
  ...g('Marchés & risques', [
    ['Frontière efficiente', 'Efficient frontier', 'Ensemble des portefeuilles offrant le meilleur rendement pour chaque niveau de risque.'],
    ['Bêta', 'Beta', 'Sensibilité d’un actif aux mouvements du marché.'],
    ['Option d’achat', 'Call option', 'Droit (non obligation) d’acheter un actif à un prix fixé.'],
    ['Probabilité de défaut', 'Probability of default (PD)', 'Probabilité qu’un emprunteur fasse défaut sur un horizon (souvent 1 an).'],
    ['Perte en cas de défaut', 'Loss given default (LGD)', 'Part de l’exposition perdue si le défaut survient.'],
    ['Exposition au défaut', 'Exposure at default (EAD)', 'Montant dû au moment du défaut.'],
    ['Valeur en risque', 'Value at Risk (VaR)', 'Perte maximale sur un horizon donné, avec un niveau de confiance donné.'],
    ['Test de résistance', 'Stress test', 'Simulation de l’effet d’un scénario extrême sur la banque.'],
    ['Actifs pondérés par les risques', 'Risk-weighted assets (RWA)', 'Actifs ajustés de leur risque, dénominateur du ratio de solvabilité.'],
  ]),
  ...g('IA & data', [
    ['Apprentissage supervisé', 'Supervised learning', 'Apprendre à prédire une cible connue à partir d’exemples étiquetés.'],
    ['Apprentissage non supervisé', 'Unsupervised learning', 'Découvrir une structure dans des données sans cible (ex. segmentation).'],
    ['Surapprentissage', 'Overfitting', 'Le modèle apprend le bruit de l’entraînement et généralise mal.'],
    ['Validation croisée', 'Cross-validation', 'Évaluer un modèle en le réentraînant sur plusieurs découpages des données.'],
    ['Hyperparamètre', 'Hyperparameter', 'Réglage choisi avant l’entraînement (profondeur d’arbre, taux d’apprentissage).'],
    ['Forêt aléatoire', 'Random forest', 'Moyenne de nombreux arbres entraînés sur des échantillons différents.'],
    ['Gradient boosting', 'Gradient boosting', 'Arbres ajoutés un à un, chacun corrigeant les erreurs des précédents.'],
    ['Variable retardée', 'Lag feature', 'Valeur passée d’une série utilisée comme variable explicative.'],
    ['Plongement', 'Embedding', 'Représentation d’un mot ou d’un document par un vecteur de nombres.'],
    ['Génération augmentée par recherche', 'Retrieval-augmented generation (RAG)', 'Un LLM répond en s’appuyant sur des passages retrouvés dans des documents.'],
    ['Hallucination', 'Hallucination', 'Réponse plausible mais fausse produite par un modèle génératif.'],
    ['Gestion du risque de modèle', 'Model risk management (MRM)', 'Cadre d’inventaire, de validation et de suivi des modèles.'],
  ]),
]

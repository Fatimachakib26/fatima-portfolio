/**
 * Programme complet : 22 matières réparties en 5 blocs (+ hors bloc), dans l'ordre pédagogique.
 * Une leçon est "disponible" dès qu'un fichier src/content/<id>/<slug>.mdx existe.
 */
import type { BlockId, Subject } from '../lib/types.ts'

export const BLOCKS: Record<BlockId, { title: string; short: string; color: string }> = {
  A: { title: 'Bloc A · Fondamentaux quantitatifs', short: 'Fondamentaux quantitatifs', color: '#C9B8F0' },
  B: { title: 'Bloc B · Économie', short: 'Économie', color: '#FCE7A0' },
  C: { title: 'Bloc C · Finance d’entreprise et contrôle', short: 'Finance d’entreprise', color: '#FFC8A8' },
  D: { title: 'Bloc D · Marchés et risques', short: 'Marchés et risques', color: '#A8D8F0' },
  E: { title: 'Bloc E · IA et IA appliquée à la finance', short: 'IA & finance', color: '#A8E6CF' },
  H: { title: 'Hors bloc · Stage et entretiens', short: 'Stage & entretiens', color: '#F4B8C8' },
}

export const SUBJECTS: Subject[] = [
  /* =========================================================== BLOC A */
  {
    id: 'analyse-algebre', num: 1, block: 'A', emoji: '📐', color: '#C9B8F0',
    title: 'Analyse et algèbre linéaire pour la finance et l’IA', short: 'Analyse & algèbre',
    description: 'Les outils mathématiques qui font tourner les modèles : dérivées pour mesurer une sensibilité, optimisation pour trouver le meilleur choix, gradient pour entraîner un modèle, matrices pour manipuler des portefeuilles et des jeux de données.',
    prerequisites: [],
    outcomes: ['Calculer et interpréter une dérivée comme une sensibilité', 'Résoudre un problème d’optimisation avec contrainte', 'Comprendre la descente de gradient qui entraîne un modèle', 'Manipuler matrices de covariance et valeurs propres'],
    chapters: [
      { slug: 'fonctions-derivees', title: 'Fonctions et dérivées : la sensibilité', summary: 'Dérivée, élasticité, approximation linéaire ; lien avec la duration d’une obligation.' },
      { slug: 'optimisation', title: 'Optimisation sans et avec contraintes', summary: 'Extremums, conditions du premier ordre, Lagrangien ; exemple du portefeuille de variance minimale.' },
      { slug: 'gradient', title: 'Gradient et descente de gradient', summary: 'Dérivées partielles, gradient, taux d’apprentissage : comment un modèle “apprend”.' },
      { slug: 'vecteurs-matrices', title: 'Vecteurs et matrices', summary: 'Produit matriciel, rendement et variance d’un portefeuille sous forme matricielle.' },
      { slug: 'systemes-inverse', title: 'Systèmes linéaires et matrice inverse', summary: 'Résoudre un système, moindres carrés, lien avec la régression.' },
      { slug: 'valeurs-propres', title: 'Valeurs propres et ACP', summary: 'Décomposition d’une matrice de covariance, facteurs de la courbe des taux.' },
    ],
  },
  {
    id: 'probabilites', num: 2, block: 'A', emoji: '🎲', color: '#B8C4F5',
    title: 'Probabilités', short: 'Probabilités',
    description: 'Le langage de l’incertitude : défaut d’un emprunteur, sinistre d’un assuré, rendement d’une action. Tu apprends à modéliser l’aléa avec les bonnes lois et à raisonner de façon conditionnelle.',
    prerequisites: [1],
    outcomes: ['Choisir une loi adaptée (Bernoulli, binomiale, Poisson, normale, log-normale)', 'Calculer espérance, variance et covariance', 'Utiliser les probabilités conditionnelles et Bayes', 'Comprendre le théorème central limite'],
    chapters: [
      { slug: 'evenements-conditionnement', title: 'Événements, conditionnement et Bayes', summary: 'Probabilité conditionnelle, indépendance, formule de Bayes appliquée à la fraude.' },
      { slug: 'lois-discretes', title: 'Lois discrètes', summary: 'Bernoulli (défaut), binomiale (portefeuille), Poisson (sinistres).' },
      { slug: 'lois-continues', title: 'Lois continues', summary: 'Uniforme, exponentielle, normale, log-normale (prix d’actifs).' },
      { slug: 'esperance-variance', title: 'Espérance, variance, covariance', summary: 'Moments, perte attendue, diversification.' },
      { slug: 'vecteurs-aleatoires', title: 'Vecteurs aléatoires et corrélation', summary: 'Lois jointes, corrélation, défauts corrélés.' },
      { slug: 'tcl-simulation', title: 'Loi des grands nombres, TCL et simulation', summary: 'Pourquoi la moyenne converge ; bases de Monte Carlo.' },
    ],
  },
  {
    id: 'statistiques-econometrie', num: 3, block: 'A', emoji: '📊', color: '#A8D8F0',
    title: 'Statistiques et économétrie', short: 'Stats & économétrie',
    description: 'Passer des données aux conclusions fiables : estimer, encadrer l’incertitude, tester une hypothèse et construire une régression linéaire dont on vérifie les hypothèses.',
    prerequisites: [2],
    outcomes: ['Construire un intervalle de confiance', 'Mener et interpréter un test (p-value)', 'Estimer et lire une régression linéaire multiple', 'Diagnostiquer hétéroscédasticité, autocorrélation et multicolinéarité'],
    chapters: [
      { slug: 'estimation', title: 'Estimation et biais', summary: 'Estimateurs, biais, variance, maximum de vraisemblance.' },
      { slug: 'intervalles-confiance', title: 'Intervalles de confiance', summary: 'Moyenne, proportion (taux de défaut), interprétation correcte.' },
      { slug: 'tests', title: 'Tests d’hypothèses', summary: 'H0, H1, p-value, erreurs de type I et II, test t, khi-deux.' },
      { slug: 'regression-simple', title: 'Régression linéaire simple', summary: 'MCO, bêta d’une action, R².' },
      { slug: 'regression-multiple', title: 'Régression linéaire multiple', summary: 'Interprétation ceteris paribus, variables indicatrices, significativité.' },
      { slug: 'hypotheses-diagnostics', title: 'Hypothèses du modèle et diagnostics', summary: 'Résidus, hétéroscédasticité, autocorrélation, multicolinéarité (VIF).' },
    ],
  },
  {
    id: 'maths-financieres', num: 4, block: 'A', emoji: '💰', color: '#FCE7A0',
    title: 'Mathématiques financières', short: 'Maths financières',
    description: 'La valeur temps de l’argent, base de toute décision financière : actualiser, capitaliser, comparer des projets et évaluer des obligations.',
    prerequisites: [1],
    outcomes: ['Actualiser et capitaliser des flux', 'Calculer une annuité et un tableau d’amortissement', 'Calculer VAN et TRI et décider', 'Évaluer une obligation, sa duration et sa convexité'],
    chapters: [
      { slug: 'interets', title: 'Intérêts simples et composés', summary: 'Capitalisation, taux équivalents, taux proportionnels.' },
      { slug: 'actualisation', title: 'Actualisation et valeur actuelle', summary: 'Valeur actuelle d’un flux et d’une suite de flux.' },
      { slug: 'annuites-emprunts', title: 'Annuités et emprunts', summary: 'Annuité constante, tableau d’amortissement d’un crédit immobilier.' },
      { slug: 'van-tri', title: 'VAN, TRI et délai de récupération', summary: 'Critères de choix d’investissement et leurs limites.' },
      { slug: 'obligations', title: 'Obligations et courbe des taux', summary: 'Prix, taux actuariel, coupon couru.' },
      { slug: 'duration-convexite', title: 'Duration et convexité', summary: 'Sensibilité du prix au taux, immunisation.' },
    ],
  },
  {
    id: 'glm-donnees-discretes', num: 5, block: 'A', emoji: '🔢', color: '#F4B8C8',
    title: 'Données discrètes et GLM', short: 'GLM',
    description: 'Modéliser ce qui n’est pas continu : un défaut (oui/non), un nombre de sinistres. La régression logistique et la régression de Poisson sont les outils de base du crédit et de l’assurance.',
    prerequisites: [2, 3],
    outcomes: ['Formuler un GLM (loi, lien, prédicteur linéaire)', 'Estimer et interpréter une régression logistique', 'Lire un odds ratio', 'Modéliser une fréquence de sinistres avec Poisson et exposition'],
    chapters: [
      { slug: 'cadre-glm', title: 'Le cadre des GLM', summary: 'Famille exponentielle, fonction de lien, vraisemblance.' },
      { slug: 'logistique', title: 'Régression logistique', summary: 'Logit, probabilité, estimation, application au défaut.' },
      { slug: 'odds-ratio', title: 'Odds, odds ratio et interprétation', summary: 'Lire un coefficient comme un multiplicateur de cote.' },
      { slug: 'poisson', title: 'Régression de Poisson et exposition', summary: 'Fréquence de sinistres, offset, surdispersion.' },
      { slug: 'qualite-ajustement', title: 'Qualité d’ajustement et sélection', summary: 'Déviance, AIC, tests de rapport de vraisemblance.' },
    ],
  },

  /* =========================================================== BLOC B */
  {
    id: 'microeconomie', num: 6, block: 'B', emoji: '🛒', color: '#C5E8A8',
    title: 'Microéconomie', short: 'Microéconomie',
    description: 'Comment décident consommateurs et entreprises, comment se forment les prix, et pourquoi l’information imparfaite explique le rationnement du crédit et la sélection adverse en assurance.',
    prerequisites: [1],
    outcomes: ['Analyser un choix du consommateur et du producteur', 'Comprendre l’équilibre et l’élasticité', 'Comparer concurrence parfaite, monopole et oligopole', 'Expliquer sélection adverse et aléa moral'],
    chapters: [
      { slug: 'consommateur', title: 'Le consommateur', summary: 'Préférences, contrainte budgétaire, demande, élasticité.' },
      { slug: 'producteur', title: 'Le producteur', summary: 'Fonction de production, coûts, offre.' },
      { slug: 'marches-equilibre', title: 'Marchés et équilibre', summary: 'Offre, demande, surplus, effets d’une taxe.' },
      { slug: 'concurrence-imparfaite', title: 'Concurrence imparfaite', summary: 'Monopole, oligopole, théorie des jeux élémentaire.' },
      { slug: 'asymetrie-information', title: 'Asymétrie d’information', summary: 'Sélection adverse, aléa moral, signal ; crédit et assurance.' },
    ],
  },
  {
    id: 'macroeconomie-monetaire', num: 7, block: 'B', emoji: '🏦', color: '#F8D3A0',
    title: 'Macroéconomie et économie monétaire', short: 'Macro & monnaie',
    description: 'Croissance, inflation, création monétaire et politique monétaire de Bank Al-Maghrib et de la BCE : comprendre comment une décision de taux se transmet au crédit, aux marchés et aux entreprises.',
    prerequisites: [6],
    outcomes: ['Lire les grands agrégats (PIB, inflation, chômage)', 'Expliquer la création monétaire par les banques', 'Comparer les cadres de Bank Al-Maghrib et de la BCE', 'Décrire les canaux de transmission aux taux et au crédit'],
    chapters: [
      { slug: 'agregats-croissance', title: 'Agrégats et croissance', summary: 'PIB, demande globale, sources de la croissance.' },
      { slug: 'inflation', title: 'Inflation et chômage', summary: 'Mesure, causes, courbe de Phillips.' },
      { slug: 'creation-monetaire', title: 'Monnaie et création monétaire', summary: 'Les crédits font les dépôts, rôle de la banque centrale.' },
      { slug: 'bam-bce', title: 'Politique monétaire : Bank Al-Maghrib et BCE', summary: 'Objectifs, instruments, taux directeur, régime de change du dirham.' },
      { slug: 'transmission', title: 'Transmission aux taux et au crédit', summary: 'Canaux des taux, du crédit, des anticipations, du change.' },
      { slug: 'politique-budgetaire', title: 'Politique budgétaire et dette publique', summary: 'Déficit, dette, interactions avec la politique monétaire.' },
    ],
  },

  /* =========================================================== BLOC C */
  {
    id: 'comptabilite', num: 8, block: 'C', emoji: '📒', color: '#FFC8A8',
    title: 'Comptabilité générale', short: 'Comptabilité',
    description: 'La partie double, le plan comptable marocain (CGNC) et le PCG français, les écritures courantes et la construction des états financiers : la matière première de toute analyse.',
    prerequisites: [],
    outcomes: ['Passer les écritures courantes (achats, ventes, TVA, paie)', 'Comparer CGNC et PCG', 'Passer les écritures d’inventaire', 'Construire bilan et CPC / compte de résultat'],
    chapters: [
      { slug: 'partie-double', title: 'La partie double et les comptes', summary: 'Débit, crédit, journal, grand livre, balance.' },
      { slug: 'cgnc-pcg', title: 'Plan comptable marocain et PCG français', summary: 'Classes de comptes, différences de présentation.' },
      { slug: 'operations-courantes', title: 'Opérations courantes', summary: 'Achats, ventes, TVA, règlements, paie.' },
      { slug: 'inventaire', title: 'Travaux d’inventaire', summary: 'Amortissements, provisions, régularisations.' },
      { slug: 'etats-financiers', title: 'États financiers', summary: 'Bilan, CPC / compte de résultat, ESG, tableau de financement.' },
    ],
  },
  {
    id: 'analyse-financiere', num: 9, block: 'C', emoji: '🔍', color: '#E6C3E8',
    title: 'Analyse financière', short: 'Analyse financière',
    description: 'Lire les comptes d’une entreprise pour juger sa rentabilité, sa solidité et sa trésorerie : SIG, ratios, BFR et diagnostic structuré.',
    prerequisites: [8],
    outcomes: ['Calculer les SIG et la CAF', 'Construire un bilan fonctionnel et calculer FR, BFR, trésorerie', 'Calculer et interpréter les ratios clés', 'Rédiger un diagnostic financier'],
    chapters: [
      { slug: 'sig-caf', title: 'SIG et capacité d’autofinancement', summary: 'Marge, valeur ajoutée, EBE, résultat d’exploitation, CAF.' },
      { slug: 'bilan-fonctionnel', title: 'Bilan fonctionnel, FR et BFR', summary: 'Équilibre financier, BFR en jours de CA.' },
      { slug: 'tresorerie', title: 'Tableau de flux de trésorerie', summary: 'Flux d’exploitation, d’investissement, de financement.' },
      { slug: 'ratios', title: 'Ratios de rentabilité, d’activité et de structure', summary: 'ROE, ROCE, rotation des stocks, DSO, levier.' },
      { slug: 'diagnostic', title: 'Diagnostic financier complet', summary: 'Méthode, effet de levier, rédaction des conclusions.' },
    ],
  },
  {
    id: 'controle-gestion-fpa', num: 10, block: 'C', emoji: '🎯', color: '#A8E0E0',
    title: 'Contrôle de gestion et FP&A', short: 'Contrôle de gestion & FP&A',
    description: 'Piloter la performance : calcul des coûts, seuil de rentabilité, construction budgétaire, Budget vs Réalisé, analyse des écarts, rolling forecast et tableaux de bord — le cœur de ton stage chez Expleo.',
    prerequisites: [8, 9],
    outcomes: ['Calculer coûts complets, variables et seuil de rentabilité', 'Construire un budget cohérent', 'Décomposer un écart en effet prix, volume et mix', 'Mettre en place un rolling forecast et un tableau de bord'],
    chapters: [
      { slug: 'couts', title: 'Calcul des coûts', summary: 'Coûts complets, sections, coûts variables, ABC.' },
      { slug: 'seuil-rentabilite', title: 'Seuil de rentabilité et levier opérationnel', summary: 'Marge sur coût variable, point mort, sensibilité.' },
      { slug: 'budget', title: 'Construction budgétaire', summary: 'Budget des ventes, de production, de trésorerie.' },
      { slug: 'budget-vs-realise', title: 'Budget vs Réalisé et analyse des écarts', summary: 'Écarts prix, volume, mix ; commentaire de gestion.' },
      { slug: 'rolling-forecast', title: 'Prévisions glissantes (rolling forecast)', summary: 'Re-prévoir chaque mois, drivers, scénarios.' },
      { slug: 'tableaux-de-bord', title: 'Tableaux de bord et KPI', summary: 'Choisir ses indicateurs, Power BI, storytelling.' },
    ],
  },
  {
    id: 'montage-financier', num: 11, block: 'C', emoji: '🏗️', color: '#F5B8B0',
    title: 'Montage financier et finance d’entreprise', short: 'Montage financier',
    description: 'Financer et évaluer un projet industriel de bout en bout : CAPEX, BFR, plan de financement, coût du capital, structure financière, couverture de la dette et évaluation par DCF.',
    prerequisites: [4, 9],
    outcomes: ['Construire un plan de financement et les flux de trésorerie disponibles', 'Calculer le WACC', 'Dimensionner une dette avec le DSCR', 'Évaluer une entreprise par DCF et tester sa robustesse'],
    chapters: [
      { slug: 'capex-bfr', title: 'CAPEX, BFR et flux de trésorerie disponibles', summary: 'Construire les flux d’un projet industriel à Tanger.' },
      { slug: 'plan-financement', title: 'Plan de financement', summary: 'Ressources, emplois, équilibre année par année.' },
      { slug: 'wacc', title: 'Coût du capital (WACC)', summary: 'Coût des fonds propres (CAPM), coût de la dette, poids.' },
      { slug: 'structure-capital', title: 'Structure du capital', summary: 'Levier, Modigliani-Miller, arbitrage dette / fonds propres.' },
      { slug: 'dscr', title: 'Dette, DSCR et covenants', summary: 'Capacité de remboursement, sculpting, ratios bancaires.' },
      { slug: 'dcf', title: 'Évaluation DCF et stress tests', summary: 'Valeur terminale, sensibilités, scénarios.' },
    ],
  },
  {
    id: 'controle-interne-audit', num: 12, block: 'C', emoji: '🛡️', color: '#B8D0F5',
    title: 'Contrôle interne et audit', short: 'Contrôle interne',
    description: 'Maîtriser les risques d’une organisation : référentiel COSO, cartographie des risques, contrôles clés, séparation des tâches et prévention de la fraude.',
    prerequisites: [8],
    outcomes: ['Expliquer les 5 composantes du COSO', 'Construire une cartographie des risques', 'Concevoir et tester un contrôle clé', 'Repérer les signaux de fraude'],
    chapters: [
      { slug: 'coso', title: 'Le référentiel COSO', summary: 'Environnement de contrôle, évaluation des risques, activités, information, pilotage.' },
      { slug: 'cartographie', title: 'Cartographie des risques', summary: 'Probabilité × impact, risque brut et résiduel.' },
      { slug: 'controles-cles', title: 'Contrôles clés et tests', summary: 'Préventif / détectif, manuel / automatique, échantillonnage.' },
      { slug: 'separation-taches', title: 'Séparation des tâches', summary: 'Matrice des incompatibilités, droits dans SAP.' },
      { slug: 'fraude', title: 'Fraude : triangle et détection', summary: 'Pression, opportunité, rationalisation ; analytique d’audit.' },
    ],
  },

  /* =========================================================== BLOC D */
  {
    id: 'marches-portefeuille', num: 13, block: 'D', emoji: '📈', color: '#F0B8D8',
    title: 'Marchés financiers et gestion de portefeuille', short: 'Marchés & portefeuille',
    description: 'Actions, taux et dérivés ; diversification de Markowitz, CAPM, valorisation d’options par Black-Scholes et par Monte Carlo — en lien avec tes projets PyPortfolioOpt et LSMC.',
    prerequisites: [2, 4],
    outcomes: ['Calculer rendement et risque d’un portefeuille', 'Construire une frontière efficiente', 'Utiliser le CAPM', 'Valoriser une option (Black-Scholes, Monte Carlo)'],
    chapters: [
      { slug: 'actifs-marches', title: 'Actifs et marchés', summary: 'Actions, obligations, Bourse de Casablanca, Euronext.' },
      { slug: 'rendement-risque', title: 'Rendement et risque', summary: 'Rendements, volatilité, corrélation.' },
      { slug: 'markowitz', title: 'Markowitz et frontière efficiente', summary: 'Diversification, portefeuille tangent, ratio de Sharpe.' },
      { slug: 'capm', title: 'CAPM et modèles à facteurs', summary: 'Bêta, droite de marché, alpha.' },
      { slug: 'derives', title: 'Produits dérivés', summary: 'Forwards, futures, options, swaps.' },
      { slug: 'black-scholes', title: 'Black-Scholes et grecques', summary: 'Formule, hypothèses, delta, gamma, vega.' },
      { slug: 'monte-carlo', title: 'Monte Carlo et options américaines', summary: 'Simulation, LSMC (Longstaff-Schwartz).' },
    ],
  },
  {
    id: 'risques-financiers', num: 14, block: 'D', emoji: '⚖️', color: '#D4E8B0',
    title: 'Gestion des risques financiers', short: 'Risques financiers',
    description: 'Mesurer et encadrer les risques d’une banque : crédit (PD, LGD, EAD), marché (VaR, stress tests), liquidité, risque opérationnel, et les exigences de Bâle III.',
    prerequisites: [2, 3, 13],
    outcomes: ['Calculer une perte attendue PD × LGD × EAD', 'Calculer une VaR historique et paramétrique', 'Concevoir un stress test', 'Expliquer les ratios de Bâle III (solvabilité, LCR, NSFR)'],
    chapters: [
      { slug: 'risque-credit', title: 'Risque de crédit : PD, LGD, EAD', summary: 'Perte attendue, perte inattendue, notation.' },
      { slug: 'var', title: 'Risque de marché : VaR et Expected Shortfall', summary: 'Historique, paramétrique, Monte Carlo, backtesting.' },
      { slug: 'stress-tests', title: 'Stress tests', summary: 'Scénarios macro, sensibilités, reverse stress test.' },
      { slug: 'liquidite', title: 'Risque de liquidité', summary: 'Gaps, LCR, NSFR.' },
      { slug: 'risque-operationnel', title: 'Risque opérationnel', summary: 'Catégories bâloises, collecte des pertes, KRI.' },
      { slug: 'bale-3', title: 'Bâle III et fonds propres', summary: 'Ratio de solvabilité, coussins, IFRS 9 en bref.' },
    ],
  },

  /* =========================================================== BLOC E */
  {
    id: 'python-data-reporting', num: 15, block: 'E', emoji: '🐍', color: '#C8C0F0',
    title: 'Python, data et reporting pour la finance', short: 'Python & reporting',
    description: 'Automatiser ce qui prend des heures dans Excel : charger, nettoyer, agréger, contrôler et publier un reporting avec pandas, Power BI et Streamlit.',
    prerequisites: [],
    outcomes: ['Manipuler des données comptables avec pandas', 'Nettoyer et contrôler un fichier (doublons, valeurs manquantes)', 'Automatiser un reporting mensuel', 'Publier un tableau de bord Power BI ou Streamlit'],
    chapters: [
      { slug: 'bases-python', title: 'Bases de Python pour financiers', summary: 'Types, fonctions, boucles, lecture de fichiers.' },
      { slug: 'pandas', title: 'pandas : tables, filtres, agrégats', summary: 'groupby, merge, pivot : le tableau croisé dynamique en code.' },
      { slug: 'nettoyage', title: 'Nettoyage et qualité des données', summary: 'Valeurs manquantes, doublons, formats, contrôles.' },
      { slug: 'automatisation', title: 'Automatiser le reporting', summary: 'Excel en sortie, graphiques, planification.' },
      { slug: 'power-bi', title: 'Power BI pour la finance', summary: 'Modèle de données, DAX de base, Budget vs Réalisé.' },
      { slug: 'streamlit', title: 'Applications Streamlit', summary: 'Un tableau de bord interactif en quelques lignes.' },
    ],
  },
  {
    id: 'ml-fondamentaux', num: 16, block: 'E', emoji: '🤖', color: '#B0E8D8',
    title: 'Machine learning : fondamentaux', short: 'ML fondamentaux',
    description: 'Les principes qui valent pour tous les modèles : apprentissage supervisé et non supervisé, compromis biais-variance, validation croisée, métriques, arbres, forêts aléatoires, boosting et clustering.',
    prerequisites: [3, 15],
    outcomes: ['Distinguer supervisé et non supervisé', 'Diagnostiquer sur- et sous-apprentissage', 'Évaluer un modèle par validation croisée', 'Comprendre arbres, forêts, boosting et k-means'],
    chapters: [
      { slug: 'panorama', title: 'Panorama du machine learning', summary: 'Supervisé, non supervisé, vocabulaire, cycle de vie.' },
      { slug: 'biais-variance', title: 'Biais, variance et généralisation', summary: 'Sous- et sur-apprentissage, régularisation.' },
      { slug: 'validation-croisee', title: 'Découpage et validation croisée', summary: 'Train / validation / test, k-fold, fuite de données.' },
      { slug: 'metriques', title: 'Métriques de régression et de classification', summary: 'MAE, RMSE, précision, rappel, AUC.' },
      { slug: 'arbres-forets', title: 'Arbres de décision et forêts aléatoires', summary: 'Partitions, impureté, bagging.' },
      { slug: 'boosting', title: 'Gradient boosting', summary: 'Correction séquentielle des erreurs, XGBoost, hyperparamètres.' },
      { slug: 'clustering', title: 'Clustering', summary: 'k-means, choix de k, standardisation.' },
    ],
  },
  {
    id: 'ml-finance', num: 17, block: 'E', emoji: '💳', color: '#A8E6CF',
    title: 'Machine learning appliqué à la finance', short: 'ML appliqué à la finance',
    description: 'Le cœur de ton projet : construire, évaluer, expliquer et défendre des modèles qui servent une vraie décision financière — scoring de crédit, détection de fraude, churn, segmentation clients — à la Banque Zénata (Casablanca) et chez Boughaz Industrie (Tanger).',
    prerequisites: [5, 16],
    outcomes: ['Cadrer un cas ML à partir d’une décision métier et de sa valeur', 'Construire et évaluer un modèle de scoring (logistique et boosting)', 'Traiter un problème déséquilibré comme la fraude avec une logique de coûts', 'Expliquer un modèle avec SHAP et le présenter à un directeur financier'],
    chapters: [
      { slug: 'cadrer-un-cas-ml', title: 'Cadrer un cas de ML en finance', summary: 'Partir de la décision, chiffrer la valeur, choisir la cible, éviter la fuite de données.' },
      { slug: 'scoring-logistique', title: 'Credit scoring (1) : régression logistique et grille de score', summary: 'Probabilité de défaut, odds, coefficients, transformation en points.' },
      { slug: 'arbres-boosting-evaluation', title: 'Credit scoring (2) : boosting et évaluation', summary: 'Forêts, gradient boosting, AUC, Gini, KS, choix du seuil par le coût.' },
      { slug: 'fraude-desequilibre', title: 'Détection de fraude et classes déséquilibrées', summary: 'Précision, rappel, PR-AUC, pondération, coût d’une alerte.' },
      { slug: 'churn-ciblage', title: 'Churn : prédire l’attrition et cibler la rétention', summary: 'Lift, déciles, valeur client, budget de campagne.' },
      { slug: 'segmentation-clients', title: 'Segmentation clients : RFM et k-means', summary: 'Standardiser, choisir k, nommer et utiliser les segments.' },
      { slug: 'shap-presentation', title: 'Explicabilité SHAP, monitoring et présentation au DAF', summary: 'SHAP global et local, motifs de refus, PSI, raconter un modèle.' },
    ],
    flow: `flowchart LR
  L1["1 · Cadrer un cas ML"] --> L2["2 · Scoring logistique"]
  L2 --> L3["3 · Boosting & évaluation"]
  L3 --> L4["4 · Fraude & déséquilibre"]
  L3 --> L5["5 · Churn & ciblage"]
  L1 --> L6["6 · Segmentation"]
  L4 --> L7["7 · SHAP, monitoring, DAF"]
  L5 --> L7
  L6 --> L7`,
  },
  {
    id: 'series-temporelles', num: 18, block: 'E', emoji: '⏱️', color: '#FFD8B8',
    title: 'Séries temporelles et prévision', short: 'Séries temporelles',
    description: 'Prévoir un chiffre d’affaires, des encaissements ou une demande : décomposition, méthodes de référence, lissage exponentiel, ARIMA, XGBoost avec retards, backtesting et intervalles — exactement ce que tu as fait chez Expleo, en plus rigoureux.',
    prerequisites: [3, 16],
    outcomes: ['Décomposer une série (tendance, saisonnalité)', 'Construire une référence naïve et la battre', 'Ajuster lissage exponentiel, ARIMA et XGBoost avec lags', 'Backtester et choisir entre MAE, MAPE et RMSE'],
    chapters: [
      { slug: 'decomposition', title: 'Tendance, saisonnalité, bruit', summary: 'Décomposition additive et multiplicative.' },
      { slug: 'methodes-reference', title: 'Méthodes de référence', summary: 'Naïve, naïve saisonnière, moyenne mobile.' },
      { slug: 'lissage', title: 'Lissage exponentiel', summary: 'Simple, Holt, Holt-Winters.' },
      { slug: 'arima', title: 'Stationnarité et ARIMA', summary: 'Différenciation, ACF/PACF, SARIMA.' },
      { slug: 'xgboost-lags', title: 'XGBoost avec variables retardées', summary: 'Lags, moyennes glissantes, calendrier.' },
      { slug: 'backtesting-metriques', title: 'Backtesting et métriques', summary: 'Fenêtre glissante, MAE, MAPE, RMSE.' },
      { slug: 'intervalles', title: 'Intervalles de prévision', summary: 'Quantiles, conformal, communication de l’incertitude.' },
    ],
  },
  {
    id: 'deep-learning-nlp', num: 19, block: 'E', emoji: '🧠', color: '#D8C8F0',
    title: 'Deep learning et NLP pour la finance', short: 'Deep learning & NLP',
    description: 'Réseaux de neurones, intuition des LSTM et des Transformers, et leur usage sur du texte financier : sentiment des news, analyse de rapports annuels, extraction d’informations.',
    prerequisites: [16],
    outcomes: ['Expliquer un réseau de neurones et la rétropropagation', 'Comprendre l’intuition des LSTM et de l’attention', 'Construire une analyse de sentiment sur des news financières', 'Extraire des informations structurées d’un rapport'],
    chapters: [
      { slug: 'reseaux-neurones', title: 'Réseaux de neurones', summary: 'Neurone, couches, activation, rétropropagation.' },
      { slug: 'entrainement', title: 'Entraîner un réseau', summary: 'Optimiseurs, régularisation, sur-apprentissage.' },
      { slug: 'lstm', title: 'Séquences et LSTM', summary: 'Mémoire, séries financières, limites.' },
      { slug: 'transformers', title: 'Attention et Transformers', summary: 'Self-attention, embeddings, modèles pré-entraînés.' },
      { slug: 'sentiment', title: 'Analyse de sentiment financier', summary: 'News, communiqués, lexiques et modèles.' },
      { slug: 'extraction', title: 'Extraction d’informations', summary: 'Entités, montants, dates dans les rapports.' },
    ],
  },
  {
    id: 'ia-generative-agents', num: 20, block: 'E', emoji: '✨', color: '#F8E0A8',
    title: 'IA générative et agents en finance', short: 'IA générative & agents',
    description: 'Utiliser les LLM de façon professionnelle : prompt engineering, RAG sur des documents financiers, agents outillés, automatisation de la clôture et du reporting — en connaissant leurs limites et le risque d’hallucination.',
    prerequisites: [19],
    outcomes: ['Rédiger des prompts fiables et vérifiables', 'Concevoir un RAG sur des rapports financiers', 'Décrire un agent et ses garde-fous', 'Évaluer et limiter les hallucinations'],
    chapters: [
      { slug: 'llm', title: 'Comment fonctionne un LLM', summary: 'Tokens, prédiction du mot suivant, fenêtre de contexte.' },
      { slug: 'prompt-engineering', title: 'Prompt engineering', summary: 'Rôle, contexte, format, exemples, vérification.' },
      { slug: 'rag', title: 'RAG sur documents financiers', summary: 'Découpage, embeddings, recherche, citation des sources.' },
      { slug: 'agents', title: 'Agents et outils', summary: 'Planification, appels d’outils, humain dans la boucle.' },
      { slug: 'cloture-reporting', title: 'Automatiser clôture et reporting', summary: 'Rapprochements, commentaires d’écarts, contrôles.' },
      { slug: 'limites', title: 'Limites, hallucinations et évaluation', summary: 'Tests, jeux d’évaluation, coûts, confidentialité.' },
    ],
  },
  {
    id: 'gouvernance-ia', num: 21, block: 'E', emoji: '🏛️', color: '#C0D8E8',
    title: 'Gouvernance, éthique et réglementation de l’IA en finance', short: 'Gouvernance de l’IA',
    description: 'Déployer l’IA de façon responsable : biais et équité, explicabilité, gestion du risque de modèle, AI Act européen, et protection des données personnelles au Maroc (loi 09-08, CNDP).',
    prerequisites: [17],
    outcomes: ['Mesurer un biais et choisir une métrique d’équité', 'Mettre en place un cadre de gestion du risque de modèle', 'Situer un cas d’usage dans l’AI Act', 'Appliquer les principes de la loi 09-08 et le rôle de la CNDP'],
    chapters: [
      { slug: 'biais-equite', title: 'Biais et équité', summary: 'Sources de biais, métriques d’équité, arbitrages.' },
      { slug: 'explicabilite', title: 'Explicabilité', summary: 'Global, local, droit à l’explication.' },
      { slug: 'model-risk', title: 'Gestion du risque de modèle', summary: 'Inventaire, validation indépendante, monitoring.' },
      { slug: 'ai-act', title: 'L’AI Act européen', summary: 'Approche par les risques, systèmes à haut risque (dont le scoring de crédit).' },
      { slug: 'cndp-maroc', title: 'Protection des données au Maroc', summary: 'Loi 09-08, CNDP, comparaison avec le RGPD.' },
    ],
  },

  /* =========================================================== HORS BLOC */
  {
    id: 'entretiens-stage', num: 22, block: 'H', emoji: '🎤', color: '#E8C8B8',
    title: 'Préparation aux entretiens et au stage de fin d’études', short: 'Entretiens & stage',
    description: 'Décrocher le stage de fin d’études de février 2027 avec pré-embauche : pitch, études de cas, questions techniques finance et IA, et valorisation de tes projets avec la méthode STAR. La page « Entretiens » rassemble déjà tout le matériel.',
    prerequisites: [],
    outcomes: ['Pitcher ton profil en 30 secondes et en 2 minutes', 'Résoudre une étude de cas à voix haute', 'Répondre aux questions techniques finance et IA', 'Raconter tes projets avec la méthode STAR'],
    chapters: [
      { slug: 'pitch', title: 'Construire ton pitch', summary: 'Accroche, preuve, projection.' },
      { slug: 'cibles', title: 'Cibler les entreprises et les postes', summary: 'FP&A, contrôle, risques, data en banque, assurance, industrie.' },
      { slug: 'etudes-de-cas', title: 'Réussir une étude de cas', summary: 'Structurer, chiffrer, recommander.' },
      { slug: 'questions-techniques', title: 'Questions techniques finance et IA', summary: 'Les incontournables et comment y répondre.' },
      { slug: 'star', title: 'Valoriser ses projets avec STAR', summary: 'Situation, tâche, action, résultat.' },
    ],
  },
]

export const subjectById = (id: string) => SUBJECTS.find((s) => s.id === id)
export const subjectByNum = (n: number) => SUBJECTS.find((s) => s.num === n)

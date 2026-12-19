/**
 * Formules de référence de toutes les matières (pour la page Formulaire et les flashcards).
 * Les formules propres à une leçon rédigée sont dans l'export `formulas` de son fichier MDX
 * et s'ajoutent automatiquement au Formulaire.
 */
import type { FormulaSpec } from '@/lib/types'

export interface BaseFormula extends FormulaSpec {
  subject: string // titre court de la matière
  subjectId: string
}

const f = (subjectId: string, subject: string, list: FormulaSpec[]): BaseFormula[] => list.map((x) => ({ ...x, subject, subjectId }))

export const BASE_FORMULAS: BaseFormula[] = [
  ...f('analyse-algebre', 'Analyse & algèbre', [
    { id: 'gradient-descent', name: 'Descente de gradient', tex: '\\theta_{k+1} = \\theta_k - \\eta\\,\\nabla L(\\theta_k)', vars: [['\\theta', 'paramètres du modèle'], ['\\eta', 'taux d’apprentissage (taille du pas)'], ['\\nabla L', 'gradient de la fonction de perte : direction de plus forte hausse']], note: 'On avance dans la direction opposée au gradient pour faire baisser l’erreur.' },
    { id: 'elasticite', name: 'Élasticité', tex: 'e = \\frac{\\Delta y / y}{\\Delta x / x} \\approx \\frac{dy}{dx}\\cdot\\frac{x}{y}', vars: [['e', 'variation en % de y pour 1 % de variation de x']] },
    { id: 'var-portefeuille-matrice', name: 'Variance d’un portefeuille (forme matricielle)', tex: '\\sigma_p^2 = w^\\top \\Sigma\\, w', vars: [['w', 'vecteur des poids des actifs'], ['\\Sigma', 'matrice de variance-covariance des rendements']] },
  ]),
  ...f('probabilites', 'Probabilités', [
    { id: 'bayes', name: 'Formule de Bayes', tex: 'P(A\\mid B) = \\frac{P(B\\mid A)\\,P(A)}{P(B)}', vars: [['P(A\\mid B)', 'probabilité de A sachant B (ex. fraude sachant alerte)'], ['P(A)', 'probabilité a priori (taux de base)']] },
    { id: 'esperance', name: 'Espérance (loi discrète)', tex: 'E[X] = \\sum_i x_i\\, p_i', vars: [['x_i', 'valeurs possibles'], ['p_i', 'probabilités associées']] },
    { id: 'variance', name: 'Variance', tex: 'V(X) = E[X^2] - E[X]^2', vars: [['V(X)', 'dispersion autour de la moyenne ; l’écart-type est sa racine']] },
    { id: 'poisson-loi', name: 'Loi de Poisson', tex: 'P(N = k) = e^{-\\lambda}\\,\\frac{\\lambda^k}{k!}', vars: [['\\lambda', 'nombre moyen d’événements (ex. sinistres par an)'], ['k', 'nombre d’événements observés']] },
  ]),
  ...f('statistiques-econometrie', 'Stats & économétrie', [
    { id: 'ic-moyenne', name: 'Intervalle de confiance d’une moyenne', tex: '\\bar{x} \\pm z_{1-\\alpha/2}\\,\\frac{s}{\\sqrt{n}}', vars: [['\\bar x', 'moyenne de l’échantillon'], ['s', 'écart-type de l’échantillon'], ['n', 'taille de l’échantillon'], ['z_{1-\\alpha/2}', '1,96 pour un niveau de 95 %']] },
    { id: 'ic-proportion', name: 'Intervalle de confiance d’une proportion', tex: '\\hat{p} \\pm z_{1-\\alpha/2}\\sqrt{\\frac{\\hat p (1-\\hat p)}{n}}', vars: [['\\hat p', 'proportion observée (ex. taux de défaut)']] },
    { id: 'mco-pente', name: 'Pente des MCO (régression simple)', tex: '\\hat\\beta_1 = \\frac{\\mathrm{Cov}(x, y)}{V(x)}, \\quad \\hat\\beta_0 = \\bar y - \\hat\\beta_1 \\bar x', vars: [['\\hat\\beta_1', 'variation moyenne de y quand x augmente de 1']] },
    { id: 'r2', name: 'Coefficient de détermination', tex: 'R^2 = 1 - \\frac{\\sum (y_i - \\hat y_i)^2}{\\sum (y_i - \\bar y)^2}', vars: [['R^2', 'part de la variance de y expliquée par le modèle']] },
  ]),
  ...f('maths-financieres', 'Maths financières', [
    { id: 'capitalisation', name: 'Capitalisation (intérêts composés)', tex: 'C_n = C_0\\,(1 + i)^n', vars: [['C_0', 'capital placé'], ['i', 'taux par période'], ['n', 'nombre de périodes']] },
    { id: 'actualisation', name: 'Valeur actuelle', tex: 'VA = \\frac{F_n}{(1 + i)^n}', vars: [['F_n', 'flux reçu dans n périodes'], ['i', 'taux d’actualisation']] },
    { id: 'taux-equivalent', name: 'Taux mensuel équivalent', tex: 'i_m = (1 + i_a)^{1/12} - 1', vars: [['i_a', 'taux annuel'], ['i_m', 'taux mensuel donnant le même résultat']] },
    { id: 'annuite', name: 'Annuité constante d’un emprunt', tex: 'a = C_0\\,\\frac{i}{1 - (1 + i)^{-n}}', vars: [['C_0', 'montant emprunté'], ['i', 'taux par période'], ['n', 'nombre d’échéances']] },
    { id: 'van', name: 'Valeur actuelle nette (VAN)', tex: 'VAN = -I_0 + \\sum_{t=1}^{n} \\frac{F_t}{(1 + k)^t}', vars: [['I_0', 'investissement initial'], ['F_t', 'flux de trésorerie de l’année t'], ['k', 'taux d’actualisation (souvent le WACC)']], note: 'Projet acceptable si VAN > 0.' },
    { id: 'tri', name: 'Taux de rentabilité interne (TRI)', tex: '\\sum_{t=0}^{n} \\frac{F_t}{(1 + TRI)^t} = 0', vars: [['TRI', 'taux qui annule la VAN']], note: 'Projet acceptable si TRI > coût du capital.' },
    { id: 'prix-obligation', name: 'Prix d’une obligation', tex: 'P = \\sum_{t=1}^{n} \\frac{C}{(1 + r)^t} + \\frac{N}{(1 + r)^n}', vars: [['C', 'coupon annuel'], ['N', 'valeur de remboursement'], ['r', 'taux actuariel du marché']] },
    { id: 'duration', name: 'Duration de Macaulay', tex: 'D = \\frac{1}{P}\\sum_{t=1}^{n} t\\,\\frac{F_t}{(1 + r)^t}', vars: [['D', 'durée de vie moyenne des flux, pondérée par leur valeur actuelle']] },
    { id: 'sensibilite', name: 'Sensibilité et convexité', tex: '\\frac{\\Delta P}{P} \\approx -\\frac{D}{1 + r}\\,\\Delta r + \\frac{1}{2}\\,C\\,(\\Delta r)^2', vars: [['D/(1+r)', 'duration modifiée (sensibilité)'], ['C', 'convexité'], ['\\Delta r', 'variation du taux']] },
  ]),
  ...f('glm-donnees-discretes', 'GLM', [
    { id: 'logit-base', name: 'Modèle logit', tex: '\\ln\\frac{p}{1 - p} = \\beta_0 + \\sum_j \\beta_j x_j', vars: [['p', 'probabilité de l’événement (défaut)'], ['p/(1-p)', 'cote (odds)']] },
    { id: 'odds-ratio-base', name: 'Odds ratio', tex: 'OR_j = e^{\\beta_j}', vars: [['OR_j', 'facteur multiplicatif de la cote quand x_j augmente de 1']] },
    { id: 'poisson-glm', name: 'Régression de Poisson avec exposition', tex: '\\ln E[N] = \\ln(\\text{exposition}) + \\beta_0 + \\sum_j \\beta_j x_j', vars: [['N', 'nombre de sinistres'], ['\\text{exposition}', 'durée de couverture (offset)']] },
  ]),
  ...f('microeconomie', 'Microéconomie', [
    { id: 'elasticite-prix', name: 'Élasticité-prix de la demande', tex: 'e_{p} = \\frac{\\Delta Q / Q}{\\Delta P / P}', vars: [['e_p', 'généralement négative ; |e| > 1 : demande élastique']] },
    { id: 'profit-max', name: 'Condition de maximisation du profit', tex: 'R_m = C_m', vars: [['R_m', 'recette marginale'], ['C_m', 'coût marginal']] },
  ]),
  ...f('macroeconomie-monetaire', 'Macro & monnaie', [
    { id: 'fisher', name: 'Relation de Fisher', tex: '(1 + i) = (1 + r)(1 + \\pi) \\;\\Rightarrow\\; r \\approx i - \\pi', vars: [['i', 'taux nominal'], ['r', 'taux réel'], ['\\pi', 'inflation']] },
    { id: 'taylor', name: 'Règle de Taylor', tex: 'i = r^* + \\pi + 0{,}5(\\pi - \\pi^*) + 0{,}5\\,(y - y^*)', vars: [['r^*', 'taux réel neutre'], ['\\pi^*', 'cible d’inflation'], ['y - y^*', 'écart de production (en %)']] },
  ]),
  ...f('analyse-financiere', 'Analyse financière', [
    { id: 'bfr', name: 'Besoin en fonds de roulement', tex: 'BFR = \\text{Stocks} + \\text{Créances clients} - \\text{Dettes fournisseurs}', vars: [['BFR', 'argent immobilisé par le cycle d’exploitation']] },
    { id: 'tresorerie-nette', name: 'Trésorerie nette', tex: 'TN = FR - BFR', vars: [['FR', 'fonds de roulement = ressources stables − emplois stables']] },
    { id: 'dso', name: 'Délai clients (DSO)', tex: 'DSO = \\frac{\\text{Créances clients TTC}}{\\text{CA TTC}} \\times 360', vars: [['DSO', 'nombre moyen de jours pour être payé']] },
    { id: 'roe', name: 'Rentabilité des capitaux propres', tex: 'ROE = \\frac{\\text{Résultat net}}{\\text{Capitaux propres}}', vars: [] },
    { id: 'levier', name: 'Effet de levier financier', tex: 'ROE = ROCE + (ROCE - i)\\,\\frac{D}{CP}', vars: [['ROCE', 'rentabilité économique après impôt'], ['i', 'coût de la dette après impôt'], ['D/CP', 'levier : dette / capitaux propres']] },
    { id: 'caf', name: 'CAF (méthode additive)', tex: 'CAF = RN + DAP - RAP - PCEA + VNCEC', vars: [['RN', 'résultat net'], ['DAP / RAP', 'dotations / reprises (non décaissées)'], ['PCEA', 'produits de cession'], ['VNCEC', 'valeur nette comptable des éléments cédés']] },
  ]),
  ...f('controle-gestion-fpa', 'Contrôle de gestion & FP&A', [
    { id: 'seuil', name: 'Seuil de rentabilité', tex: 'SR = \\frac{\\text{Charges fixes}}{\\text{Taux de marge sur coût variable}}', vars: [['SR', 'chiffre d’affaires à partir duquel le résultat devient positif']] },
    { id: 'levier-op', name: 'Levier opérationnel', tex: 'LO = \\frac{\\Delta R / R}{\\Delta CA / CA} = \\frac{MCV}{R}', vars: [['MCV', 'marge sur coût variable'], ['R', 'résultat']] },
    { id: 'ecart-prix', name: 'Écart sur prix (ventes)', tex: 'E/P = (P_r - P_b) \\times Q_r', vars: [['P_r, P_b', 'prix réel, prix budgété'], ['Q_r', 'quantité réelle']] },
    { id: 'ecart-volume', name: 'Écart sur volume (ventes)', tex: 'E/V = (Q_r - Q_b) \\times P_b', vars: [['Q_b', 'quantité budgétée']], note: 'E/P + E/V = CA réel − CA budgété.' },
  ]),
  ...f('montage-financier', 'Montage financier', [
    { id: 'wacc', name: 'Coût moyen pondéré du capital (WACC)', tex: 'WACC = \\frac{E}{D + E}\\,k_E + \\frac{D}{D + E}\\,k_D\\,(1 - \\tau)', vars: [['E, D', 'valeur des fonds propres et de la dette'], ['k_E', 'coût des fonds propres'], ['k_D', 'coût de la dette avant impôt'], ['\\tau', 'taux d’impôt sur les sociétés']] },
    { id: 'capm', name: 'CAPM (MEDAF)', tex: 'k_E = r_f + \\beta\\,(E[R_m] - r_f)', vars: [['r_f', 'taux sans risque'], ['\\beta', 'sensibilité de l’action au marché'], ['E[R_m] - r_f', 'prime de risque du marché']] },
    { id: 'fcf', name: 'Flux de trésorerie disponible (FCF)', tex: 'FCF = EBIT\\,(1 - \\tau) + D\\&A - CAPEX - \\Delta BFR', vars: [['D\\&A', 'dotations aux amortissements'], ['\\Delta BFR', 'variation du BFR']] },
    { id: 'dscr', name: 'Ratio de couverture du service de la dette', tex: 'DSCR_t = \\frac{CFADS_t}{\\text{Intérêts}_t + \\text{Principal}_t}', vars: [['CFADS', 'flux disponibles pour le service de la dette']], note: 'Les banques exigent souvent un DSCR minimum de 1,2 à 1,3.' },
    { id: 'gordon', name: 'Valeur terminale (Gordon-Shapiro)', tex: 'VT_n = \\frac{FCF_{n+1}}{WACC - g}', vars: [['g', 'taux de croissance perpétuelle (< WACC)']] },
  ]),
  ...f('marches-portefeuille', 'Marchés & portefeuille', [
    { id: 'rdt-portefeuille', name: 'Rendement espéré d’un portefeuille', tex: 'E[R_p] = \\sum_i w_i\\,E[R_i]', vars: [['w_i', 'poids de l’actif i']] },
    { id: 'var-2-actifs', name: 'Variance d’un portefeuille à deux actifs', tex: '\\sigma_p^2 = w_1^2\\sigma_1^2 + w_2^2\\sigma_2^2 + 2\\,w_1 w_2\\,\\rho_{12}\\,\\sigma_1\\sigma_2', vars: [['\\rho_{12}', 'corrélation entre les deux actifs']] },
    { id: 'sharpe', name: 'Ratio de Sharpe', tex: 'S = \\frac{E[R_p] - r_f}{\\sigma_p}', vars: [['S', 'rendement excédentaire par unité de risque']] },
    { id: 'black-scholes', name: 'Black-Scholes (call européen)', tex: 'C = S\\,N(d_1) - K e^{-rT} N(d_2),\\quad d_1 = \\frac{\\ln(S/K) + (r + \\sigma^2/2)\\,T}{\\sigma\\sqrt{T}},\\; d_2 = d_1 - \\sigma\\sqrt{T}', vars: [['S', 'prix du sous-jacent'], ['K', 'prix d’exercice'], ['T', 'maturité (années)'], ['\\sigma', 'volatilité'], ['N', 'fonction de répartition de la loi normale']] },
    { id: 'parite', name: 'Parité call-put', tex: 'C - P = S - K e^{-rT}', vars: [['C, P', 'prix du call et du put européens de même K et T']] },
  ]),
  ...f('risques-financiers', 'Risques financiers', [
    { id: 'el', name: 'Perte attendue', tex: 'EL = PD \\times LGD \\times EAD', vars: [['PD', 'probabilité de défaut à 1 an'], ['LGD', 'perte en cas de défaut (en % de l’exposition)'], ['EAD', 'exposition au moment du défaut']] },
    { id: 'var-param', name: 'VaR paramétrique (rendements normaux, moyenne nulle)', tex: 'VaR_{\\alpha, h} = z_\\alpha\\,\\sigma_{1j}\\,\\sqrt{h}\\;\\times V', vars: [['z_\\alpha', '2,33 à 99 %, 1,65 à 95 %'], ['\\sigma_{1j}', 'volatilité journalière'], ['h', 'horizon en jours'], ['V', 'valeur du portefeuille']] },
    { id: 'solvabilite', name: 'Ratio de solvabilité', tex: '\\text{Ratio} = \\frac{\\text{Fonds propres réglementaires}}{\\text{Actifs pondérés par les risques (RWA)}}', vars: [] },
    { id: 'lcr', name: 'Liquidity Coverage Ratio', tex: 'LCR = \\frac{\\text{Actifs liquides de haute qualité}}{\\text{Sorties nettes de trésorerie sur 30 jours}} \\geq 100\\,\\%', vars: [] },
  ]),
  ...f('ml-fondamentaux', 'ML fondamentaux', [
    { id: 'standardisation', name: 'Standardisation', tex: 'z = \\frac{x - \\mu}{\\sigma}', vars: [['\\mu, \\sigma', 'moyenne et écart-type de la variable (calculés sur l’entraînement)']] },
    { id: 'gini-impurete', name: 'Impureté de Gini (arbres)', tex: 'G = 1 - \\sum_k p_k^2', vars: [['p_k', 'proportion de la classe k dans le nœud']] },
    { id: 'logloss', name: 'Log-loss (entropie croisée binaire)', tex: 'L = -\\frac{1}{n}\\sum_i \\big[y_i \\ln \\hat p_i + (1 - y_i)\\ln(1 - \\hat p_i)\\big]', vars: [['y_i', 'vraie classe (0/1)'], ['\\hat p_i', 'probabilité prédite']] },
  ]),
  ...f('series-temporelles', 'Séries temporelles', [
    { id: 'naive-saison', name: 'Prévision naïve saisonnière', tex: '\\hat y_{t+h} = y_{t+h-m}', vars: [['m', 'période saisonnière (12 pour des données mensuelles)']] },
    { id: 'ses', name: 'Lissage exponentiel simple', tex: '\\hat y_{t+1} = \\alpha\\,y_t + (1 - \\alpha)\\,\\hat y_t', vars: [['\\alpha', 'poids de la dernière observation (0 < α < 1)']] },
    { id: 'mae', name: 'MAE', tex: 'MAE = \\frac{1}{n}\\sum |y_t - \\hat y_t|', vars: [] },
    { id: 'mape', name: 'MAPE', tex: 'MAPE = \\frac{100}{n}\\sum \\left|\\frac{y_t - \\hat y_t}{y_t}\\right|', vars: [], note: 'Instable quand y est proche de 0.' },
    { id: 'rmse', name: 'RMSE', tex: 'RMSE = \\sqrt{\\frac{1}{n}\\sum (y_t - \\hat y_t)^2}', vars: [], note: 'Pénalise davantage les grosses erreurs.' },
  ]),
]

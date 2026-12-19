/**
 * Matériel de la page « Entretiens » : pitch, questions techniques par thème,
 * études de cas et histoires STAR. Les chiffres entre crochets [ … ] sont à remplacer
 * par TES vrais résultats : ne jamais annoncer un chiffre que tu ne peux pas justifier.
 */

export const PITCH = {
  short: `Je suis Fatima Zahrae, élève-ingénieure en 5e année de génie financier à l’EMSI Tanger, spécialisée en ingénierie financière et IA. Mon fil conducteur : mettre la data et le machine learning au service des décisions financières. Chez Expleo, j’ai construit une prévision du chiffre d’affaires en Python avec XGBoost, comparée à ARIMA et à une méthode naïve, expliquée avec SHAP et restituée dans des tableaux de bord Budget vs Réalisé. Je cherche un stage de fin d’études de 4 mois à partir de février 2027, avec une perspective d’embauche, en FP&A, contrôle de gestion, risques ou data en banque, assurance ou entreprise.`,
  long: `Bonjour, je suis Fatima Zahrae, élève-ingénieure en 5e année de génie financier à l’EMSI Tanger, spécialisation ingénierie financière et intelligence artificielle.

Ce qui me caractérise, c’est la double compétence : je parle le langage du directeur financier et celui du data scientist. Côté finance, j’ai une base solide en comptabilité — avec un stage en cabinet comptable et un stage à la DGI, où j’ai vu la fiscalité de l’intérieur — et en finance d’entreprise : j’ai réalisé le montage financier complet d’une unité industrielle au Maroc, du CAPEX au BFR, avec VAN, TRI, WACC, DSCR et stress tests.

Côté IA, mon expérience la plus marquante est mon stage FP&A chez Expleo : j’ai développé une prévision du chiffre d’affaires en Python. J’ai comparé XGBoost à ARIMA et à une méthode naïve, parce qu’un modèle complexe n’a de valeur que s’il bat une référence simple. J’ai utilisé SHAP pour expliquer les prévisions aux équipes finance, et j’ai livré des tableaux de bord Power BI et Streamlit pour suivre le Budget vs Réalisé et analyser les écarts.

J’ai aussi travaillé sur du credit scoring par machine learning, sur le pricing d’options par Monte Carlo avec la méthode de Longstaff-Schwartz, et sur l’optimisation de portefeuille.

Aujourd’hui, je cherche un stage de fin d’études de 4 mois à partir de février 2027, avec une perspective de pré-embauche, sur un poste où la finance est augmentée par l’IA : FP&A, contrôle de gestion, risques ou data, en banque, en assurance ou en entreprise. Ce qui m’attire chez vous, c’est [raison précise liée à l’entreprise : un projet, un métier, une transformation en cours].`,
  tips: [
    'Termine toujours par une phrase sur l’entreprise : c’est elle qui prouve que tu ne récites pas.',
    'Un chiffre par expérience, mais seulement un chiffre que tu peux expliquer et défendre.',
    'Version 30 secondes pour un salon ou un appel ; version 2 minutes pour « Présentez-vous ».',
    'Adapte l’ordre : pour un poste risques, commence par le scoring ; pour un poste FP&A, par Expleo.',
    'Entraîne-toi à voix haute, chronomètre-toi, puis enregistre-toi une fois : tu entendras les hésitations.',
  ],
}

export interface TechTheme {
  theme: string
  items: { q: string; a: string }[]
}

export const TECH_QUESTIONS: TechTheme[] = [
  {
    theme: 'Finance d’entreprise et évaluation',
    items: [
      { q: 'Qu’est-ce que la VAN et pourquoi la préférer au TRI ?', a: 'La VAN est la somme des flux futurs actualisés au coût du capital, moins l’investissement : elle mesure la valeur créée, en dirhams ou en euros. Le TRI est le taux qui annule la VAN. La VAN est préférable pour comparer des projets exclusifs : le TRI ignore la taille du projet, peut être multiple quand les flux changent de signe plusieurs fois, et suppose un réinvestissement des flux au TRI lui-même.' },
      { q: 'Comment calcules-tu un WACC ?', a: 'WACC $= \\frac{E}{D+E}k_E + \\frac{D}{D+E}k_D(1-\\tau)$. Le coût des fonds propres vient du **CAPM** ($r_f + \\beta \\times$ prime de marché), le coût de la dette du taux d’emprunt marginal, corrigé de l’économie d’impôt. Les poids se calculent idéalement en valeur de marché, sur la structure cible. Au Maroc, on part souvent des taux des bons du Trésor pour le taux sans risque.' },
      { q: 'Que mesure le DSCR et quel niveau une banque attend-elle ?', a: 'Le DSCR rapporte le flux disponible pour le service de la dette (CFADS) aux intérêts plus le principal de la période. Un DSCR de 1,3 signifie qu’on génère 1,30 dirham pour 1 dirham à rembourser. Les banques demandent typiquement un minimum de 1,2 à 1,3 selon le risque du projet ; c’est souvent un covenant.' },
      { q: 'Quelles sont les grandes étapes d’un DCF ?', a: '1) Projeter les flux de trésorerie disponibles (EBIT après impôt + amortissements − CAPEX − variation du BFR) sur 5 à 10 ans ; 2) les actualiser au WACC ; 3) ajouter une valeur terminale (Gordon) actualisée ; 4) passer de la valeur d’entreprise à la valeur des fonds propres en retirant la dette nette ; 5) tester les hypothèses clés (WACC, croissance perpétuelle, marge) par des sensibilités.' },
      { q: 'Pourquoi le BFR est-il un sujet pour une entreprise industrielle à Tanger ?', a: 'Parce qu’une entreprise qui exporte vers l’Europe ou travaille pour l’automobile a souvent des stocks importants et des délais clients longs : une croissance du chiffre d’affaires consomme de la trésorerie avant d’en rapporter. Réduire le DSO de quelques jours peut libérer autant de cash qu’une ligne de crédit.' },
    ],
  },
  {
    theme: 'Contrôle de gestion et FP&A',
    items: [
      { q: 'Comment analyses-tu un écart Budget vs Réalisé sur le chiffre d’affaires ?', a: 'Je décompose l’écart total en **effet volume** $(Q_r - Q_b) \\times P_b$ et **effet prix** $(P_r - P_b) \\times Q_r$, puis si besoin en effet mix entre produits. Ensuite je remonte aux causes opérationnelles (un client perdu, une hausse tarifaire, un retard de production), je distingue ce qui est ponctuel de ce qui est structurel, et je propose une action ou une révision de la prévision.' },
      { q: 'Quelle est la différence entre budget et rolling forecast ?', a: 'Le budget est fixé une fois par an : c’est un engagement et une référence. Le rolling forecast est mis à jour chaque mois ou trimestre sur un horizon constant (par exemple 12 mois glissants) : c’est un outil de pilotage qui intègre les dernières informations. Les deux sont complémentaires.' },
      { q: 'Comment as-tu évalué ton modèle de prévision chez Expleo ?', a: 'Par un backtesting : je simule le passé comme si j’étais à chaque date, j’entraîne sur l’historique disponible et je prévois les mois suivants. Je compare MAE, MAPE et RMSE aux références (naïve, naïve saisonnière, ARIMA). Un modèle n’est retenu que s’il bat la référence de façon stable, pas sur un seul mois. [Ajoute tes vrais chiffres.]' },
      { q: 'Quels KPI mettrais-tu dans un tableau de bord pour un DAF ?', a: 'Peu d’indicateurs, chacun relié à une décision : chiffre d’affaires et marge vs budget et vs N−1, EBITDA, BFR en jours (DSO, DIO, DPO), trésorerie et prévision de trésorerie à 13 semaines, et 2 ou 3 indicateurs opérationnels moteurs (carnet de commandes, taux de service). Avec, pour chaque écart significatif, un commentaire.' },
      { q: 'Qu’est-ce que le seuil de rentabilité et à quoi sert-il ?', a: 'C’est le chiffre d’affaires pour lequel la marge sur coûts variables couvre exactement les charges fixes : SR = CF / taux de MCV. Il sert à mesurer la marge de sécurité, à tester un scénario de baisse d’activité et à arbitrer entre coûts fixes et variables.' },
    ],
  },
  {
    theme: 'Comptabilité et analyse financière',
    items: [
      { q: 'Quelle différence entre résultat et trésorerie ?', a: 'Le résultat suit la logique d’engagement (une vente est enregistrée quand elle est facturée), la trésorerie suit les encaissements et décaissements. Une entreprise rentable peut manquer de cash si ses clients paient tard ou si elle investit beaucoup : d’où l’importance du BFR et du tableau de flux.' },
      { q: 'Cite trois différences de présentation entre le CGNC marocain et le PCG français.', a: 'Le CGNC présente un bilan en masses (financement permanent, actif immobilisé, actif circulant, trésorerie), un CPC distinguant exploitation, financier et non courant, et impose l’ESG (état des soldes de gestion) et le tableau de financement dans le modèle normal. Le PCG français présente un compte de résultat en exploitation, financier et exceptionnel, et le tableau de flux n’y est pas obligatoire pour toutes les entreprises.' },
      { q: 'Comment juges-tu la solidité financière d’une entreprise en 5 minutes ?', a: 'Rentabilité (marge d’EBE, ROCE vs coût du capital), structure (dette nette / EBE, gearing), liquidité (trésorerie, BFR en jours et son évolution), et qualité des flux (la CAF couvre-t-elle les investissements et les remboursements ?). Puis je cherche la tendance sur 3 ans plutôt qu’une photo.' },
    ],
  },
  {
    theme: 'Marchés et risques',
    items: [
      { q: 'Explique la perte attendue d’un portefeuille de crédits.', a: 'EL = PD × LGD × EAD. Pour un prêt de 200 000 MAD, une PD de 2 % et une LGD de 45 %, la perte attendue vaut 1 800 MAD. Elle est couverte par les provisions et la tarification ; la perte inattendue, elle, est couverte par les fonds propres.' },
      { q: 'Qu’est-ce que la VaR et quelle est sa principale limite ?', a: 'La VaR à 99 % sur 1 jour est la perte qui ne sera dépassée qu’un jour sur cent dans des conditions normales. Sa limite : elle ne dit rien de l’ampleur des pertes au-delà de ce seuil, d’où l’Expected Shortfall (moyenne des pertes au-delà de la VaR), privilégiée par Bâle pour le risque de marché.' },
      { q: 'Pourquoi diversifier réduit-il le risque ?', a: 'Parce que la variance d’un portefeuille dépend des corrélations : tant que les actifs ne sont pas parfaitement corrélés, leurs variations se compensent en partie. On réduit le risque spécifique ; le risque de marché, lui, ne se diversifie pas.' },
      { q: 'Que valorises-tu avec Monte Carlo plutôt qu’avec Black-Scholes ?', a: 'Les produits sans formule fermée : options asiatiques, à barrière, sur plusieurs sous-jacents, ou options américaines. Pour l’exercice anticipé, j’ai utilisé Longstaff-Schwartz (LSMC) : on estime par régression la valeur de continuation à chaque date pour décider d’exercer ou non.' },
    ],
  },
  {
    theme: 'Machine learning',
    items: [
      { q: 'Comment évites-tu le surapprentissage ?', a: 'En évaluant toujours sur des données jamais vues (test hors temps), par validation croisée, en limitant la complexité (profondeur des arbres, régularisation, arrêt anticipé du boosting) et en comparant à un modèle simple. Si le score d’entraînement est très supérieur au score de test, c’est un signal d’alerte.' },
      { q: 'Accuracy de 99 % sur la fraude : bon modèle ?', a: 'Pas forcément : avec 1 % de fraudes, un modèle qui dit « jamais de fraude » a 99 % d’accuracy et ne sert à rien. Il faut regarder le rappel (part des fraudes détectées), la précision (part des alertes justifiées), la PR-AUC, et surtout le coût total : fraudes ratées plus coût de traitement des alertes.' },
      { q: 'Logistique ou XGBoost pour un scoring de crédit ?', a: 'Je commence par une régression logistique : interprétable, stable, facile à valider et à transformer en grille de points. Je teste ensuite un gradient boosting : s’il apporte un gain significatif d’AUC sur l’échantillon hors temps, je l’envisage avec SHAP pour l’expliquer et un dispositif de monitoring. Le choix final dépend aussi des exigences réglementaires et de la gouvernance de la banque.' },
      { q: 'Qu’est-ce que SHAP, en une phrase pour un DAF ?', a: 'SHAP répartit une prédiction entre les variables, comme on répartit un écart Budget vs Réalisé entre ses causes : « ce dossier a une probabilité de défaut de 18 % au lieu de 8 % en moyenne, dont +6 points dus à l’endettement et +3 points aux incidents de paiement ».' },
      { q: 'Qu’est-ce qu’une fuite de données ?', a: 'Utiliser pour entraîner une information qui ne serait pas disponible au moment de la décision réelle (par exemple le nombre de relances après l’octroi du crédit). Le modèle paraît excellent en test et s’effondre en production. Je l’évite en datant chaque variable et en découpant les données dans le temps.' },
      { q: 'Comment présentes-tu l’AUC à un non-technicien ?', a: 'Si je tire au hasard un client qui fera défaut et un client qui remboursera, l’AUC est la probabilité que le modèle donne le score de risque le plus élevé au bon client. 0,5, c’est le hasard ; 0,75, c’est un bon modèle de scoring ; au-delà de 0,9 sur du crédit, je vérifie qu’il n’y a pas de fuite.' },
    ],
  },
  {
    theme: 'Séries temporelles et prévision',
    items: [
      { q: 'Pourquoi comparer à une méthode naïve ?', a: 'Parce que c’est la référence gratuite : « le mois prochain ressemblera au même mois de l’an dernier ». Si un modèle complexe ne la bat pas nettement en backtesting, il n’apporte pas de valeur et ajoute du risque.' },
      { q: 'MAE, MAPE ou RMSE : laquelle choisir ?', a: 'MAE si l’on veut une erreur moyenne en unités monétaires, facile à expliquer ; MAPE pour comparer des séries d’échelles différentes, sauf si des valeurs sont proches de zéro ; RMSE si les grosses erreurs coûtent particulièrement cher. En FP&A, je présente souvent MAE en MAD et MAPE en %.' },
      { q: 'Comment XGBoost peut-il prévoir une série temporelle ?', a: 'On transforme la série en tableau : chaque ligne est une date, avec en variables les valeurs passées (lags 1, 2, 12), des moyennes glissantes et le calendrier (mois, jours ouvrés). Attention : il ne sait pas extrapoler une tendance au-delà de ce qu’il a vu, et chaque variable doit être connue à la date de prévision.' },
    ],
  },
  {
    theme: 'IA générative et gouvernance',
    items: [
      { q: 'Qu’est-ce qu’un RAG et pourquoi l’utiliser en finance ?', a: 'Le RAG fait chercher au LLM les passages pertinents dans une base documentaire (rapports annuels, procédures, contrats) avant de répondre, en citant ses sources. On réduit les hallucinations, on garde les données à jour sans réentraîner, et on peut vérifier chaque réponse.' },
      { q: 'Quels risques vois-tu à utiliser un LLM dans la clôture comptable ?', a: 'Hallucinations, erreurs de calcul, confidentialité des données, absence de piste d’audit, dépendance à un fournisseur. Je l’utilise pour des tâches assistées (rédiger un premier commentaire d’écart, rapprocher des libellés) avec un humain qui valide et des contrôles automatiques sur les chiffres.' },
      { q: 'Le scoring de crédit est-il concerné par l’AI Act ?', a: 'Oui : l’évaluation de la solvabilité des personnes physiques figure parmi les systèmes d’IA à haut risque (annexe III). Cela implique gestion des risques, qualité des données, documentation, traçabilité, supervision humaine et robustesse. Au Maroc, les données personnelles relèvent de la loi 09-08 et de la CNDP.' },
    ],
  },
  {
    theme: 'Questions comportementales',
    items: [
      { q: 'Parle-moi d’une difficulté rencontrée en stage.', a: 'Utilise STAR : une situation précise (données incomplètes, délai serré), ta tâche, les actions que TU as menées (je dis « j’ai », pas « on a »), un résultat mesurable et ce que tu en as appris. Termine par ce que tu referais différemment.' },
      { q: 'Pourquoi la finance ET l’IA ?', a: 'Parce que les décisions financières reposent sur des prévisions et des risques, et que les données permettent de les améliorer — à condition de rester rigoureuse et explicable. Mon stage chez Expleo m’a montré que le vrai défi n’est pas le modèle, c’est qu’il soit compris et utilisé par les équipes finance.' },
      { q: 'Où te vois-tu dans 3 ans ?', a: 'Sur un poste où je fais le pont entre la finance et la data : par exemple contrôleuse de gestion ou analyste FP&A qui automatise et améliore les prévisions, ou analyste risques qui développe et surveille des modèles. Avec une expertise reconnue sur un métier, pas seulement sur des outils.' },
    ],
  },
]

export interface CaseStudy {
  id: string
  title: string
  context: string
  questions: string[]
  method: string[]
  answer: string
  pitfalls: string[]
}

export const CASES: CaseStudy[] = [
  {
    id: 'ecart',
    title: 'Analyser un écart Budget vs Réalisé',
    context: 'Boughaz Industrie (Tanger) avait budgété pour le 1er trimestre 10 000 pièces à 120 MAD, soit un CA de 1 200 000 MAD. Le réalisé est de 9 000 pièces à 126 MAD, soit 1 134 000 MAD. Le DAF te demande d’expliquer l’écart en 5 minutes.',
    questions: ['Quel est l’écart total ?', 'Décompose-le en effet volume et effet prix.', 'Que recommandes-tu ?'],
    method: ['Calculer l’écart total et dire s’il est favorable ou défavorable.', 'Effet volume au prix budgété, effet prix sur les quantités réelles.', 'Vérifier que la somme des effets redonne l’écart total.', 'Chercher les causes opérationnelles, distinguer ponctuel et structurel.', 'Recommander et réviser la prévision.'],
    answer: `**Écart total** : 1 134 000 − 1 200 000 = **−66 000 MAD** (défavorable, −5,5 %).

**Effet volume** : (9 000 − 10 000) × 120 = **−120 000 MAD**.
**Effet prix** : (126 − 120) × 9 000 = **+54 000 MAD**.
Vérification : −120 000 + 54 000 = −66 000 ✓.

**Lecture** : la hausse de prix de 5 % a compensé près de la moitié de la perte de volume. Questions à poser : la baisse de volume vient-elle de la hausse de prix (élasticité), d’un client automobile qui a décalé ses commandes, ou d’une capacité de production limitée ?

**Recommandation** : si la baisse est ponctuelle (commande décalée), maintenir la prévision annuelle ; si elle est liée au prix, mesurer l’élasticité avant de généraliser la hausse ; dans tous les cas, mettre à jour le rolling forecast du trimestre suivant.`,
    pitfalls: ['Calculer l’effet prix sur les quantités budgétées : la somme ne redonne plus l’écart total.', 'S’arrêter aux chiffres sans proposer de cause ni d’action.', 'Oublier de dire si l’écart est favorable ou défavorable.'],
  },
  {
    id: 'scoring',
    title: 'Construire un modèle de scoring',
    context: 'La Banque Zénata (Casablanca) veut automatiser l’octroi des crédits à la consommation. Elle dispose de 3 000 dossiers des trois dernières années, avec un taux de défaut de 8,2 %. On te demande comment tu construirais le modèle.',
    questions: ['Comment définis-tu la cible ?', 'Quelles étapes suis-tu ?', 'Comment évalues-tu et choisis-tu le seuil ?', 'Quels risques ?'],
    method: ['Définir le défaut (ex. 90 jours d’impayés dans les 12 mois après l’octroi).', 'Lister les variables disponibles AU MOMENT de la demande, écarter les fuites.', 'Découper dans le temps (train / validation / test hors temps).', 'Référence : régression logistique, puis boosting.', 'AUC/Gini, KS, calibration, puis seuil choisi par le coût.', 'SHAP, motifs de refus, monitoring (PSI), gouvernance.'],
    answer: `**Cible** : défaut = 90 jours d’impayés dans les 12 mois suivant l’octroi. Elle doit correspondre à la définition utilisée par la gestion des risques.

**Données** : revenu, endettement, ancienneté, type de contrat, incidents passés, montant et durée — uniquement ce qui est connu à la date de la demande. J’écarte tout ce qui arrive après (relances, recouvrement).

**Modèles** : une régression logistique comme référence (interprétable, transformable en grille de score), puis un gradient boosting. Je garde le boosting seulement s’il apporte un gain stable sur l’échantillon hors temps.

**Évaluation** : AUC (et Gini = 2 × AUC − 1), KS, calibration des probabilités par décile. **Seuil** : pas 0,5 ! Je le choisis en minimisant le coût attendu (un défaut accepté coûte bien plus cher qu’un bon client refusé), en lien avec l’appétit au risque de la banque.

**Mise en production** : motifs de refus lisibles (SHAP), suivi mensuel de la stabilité de la population (PSI) et des performances, validation indépendante. C’est un système à haut risque au sens de l’AI Act, et les données personnelles relèvent de la loi 09-08 au Maroc.`,
    pitfalls: ['Prendre un seuil de 0,5 par défaut alors que le défaut est rare.', 'Juger le modèle sur l’accuracy.', 'Mélanger les périodes (découpage aléatoire) et surestimer la performance.', 'Oublier les clients refusés dans le passé (biais de sélection : on ne connaît la cible que des acceptés).'],
  },
  {
    id: 'daf',
    title: 'Présenter un modèle d’IA à un directeur financier',
    context: 'Tu as construit un modèle qui prédit les retards de paiement de plus de 30 jours des clients de Boughaz Industrie. Le DAF n’est pas technicien et te donne 3 minutes : « Est-ce que je peux m’en servir ? »',
    questions: ['Comment structures-tu tes 3 minutes ?', 'Quels chiffres montres-tu ?', 'Comment parles-tu des limites ?'],
    method: ['Commencer par la décision et la valeur, pas par l’algorithme.', 'Montrer une preuve simple (lift, exemple concret).', 'Expliquer un cas avec SHAP en langage métier.', 'Annoncer limites, risques et suivi.', 'Finir par une demande claire.'],
    answer: `**1. La décision (30 s)** : « Chaque mois, le service recouvrement relance environ 500 factures sans priorité. Le modèle classe les factures par risque de retard pour relancer d’abord les plus risquées. »

**2. La preuve (60 s)** : « Testé sur les 6 derniers mois, qu’il n’avait jamais vus, les 20 % de factures les mieux classées concentrent [X] % des retards réels, contre 20 % au hasard. » Un seul graphique : la courbe de lift ou les retards captés par décile.

**3. Un exemple (45 s)** : « Cette facture de 240 000 MAD est classée à risque : le client a eu 3 retards cette année et son secteur, le textile, a des délais plus longs. » Le DAF doit reconnaître la logique métier.

**4. Limites et garde-fous (30 s)** : « Le modèle aide à prioriser, il ne décide pas ; il est moins fiable pour les nouveaux clients ; je suivrai chaque mois sa performance. »

**5. La demande (15 s)** : « Je propose un test de 3 mois sur la moitié du portefeuille, et on compare le DSO des deux moitiés. »`,
    pitfalls: ['Parler de XGBoost, d’hyperparamètres ou d’AUC sans traduction.', 'Promettre une précision parfaite.', 'Ne pas chiffrer la valeur (cash libéré, jours de DSO gagnés).', 'Oublier de proposer un test mesurable.'],
  },
  {
    id: 'projet',
    title: 'Évaluer un projet d’investissement',
    context: 'Boughaz Industrie envisage une nouvelle ligne de production à Tanger : investissement de 10 MMAD, flux de trésorerie disponibles de 2,8 MMAD par an pendant 5 ans, pas de valeur résiduelle. WACC de 10 %. Le DAF veut une recommandation.',
    questions: ['Calcule la VAN.', 'Le TRI est-il supérieur au WACC ?', 'Quels tests de robustesse ferais-tu ?'],
    method: ['Actualiser les flux au WACC (facteur d’annuité).', 'Calculer la VAN et conclure.', 'Encadrer le TRI.', 'Stress tests : flux −20 %, WACC +2 points, retard d’un an.', 'Recommandation avec conditions.'],
    answer: `**Facteur d’annuité** à 10 % sur 5 ans : $\\frac{1 - 1{,}1^{-5}}{0{,}1} = 3{,}7908$.
**VAN** = −10 + 2,8 × 3,7908 = −10 + 10,614 = **+0,61 MMAD** > 0 : le projet crée de la valeur.

**TRI** : à 12 %, le facteur vaut 3,6048, donc VAN = −10 + 10,093 = +0,09 ; à 13 %, il vaut 3,5172, donc VAN = −0,15. Le TRI est d’environ **12,4 %**, supérieur au WACC de 10 %.

**Robustesse** : si les flux baissent de 10 % (2,52 MMAD/an), la VAN devient −10 + 2,52 × 3,7908 = **−0,45 MMAD**. La marge de sécurité est faible : il suffit d’environ −5,8 % sur les flux (2,64 MMAD) pour annuler la VAN.

**Recommandation** : projet acceptable mais fragile. Avant de décider : sécuriser les volumes (contrats clients), négocier le CAPEX, étudier le phasage, et présenter un scénario bas au comité.`,
    pitfalls: ['Conclure sur la seule VAN sans tester sa sensibilité.', 'Actualiser avec un taux qui ne correspond pas au risque du projet.', 'Confondre bénéfice comptable et flux de trésorerie.'],
  },
]

export interface StarStory {
  project: string
  situation: string
  task: string
  action: string
  result: string
  followUps: string[]
}

export const STAR_STORIES: StarStory[] = [
  {
    project: 'Prévision du chiffre d’affaires — stage FP&A chez Expleo',
    situation: 'L’équipe FP&A construisait ses prévisions de chiffre d’affaires surtout à la main, dans Excel, ce qui prenait du temps et rendait les écarts difficiles à expliquer.',
    task: 'Développer une prévision du CA plus fiable et expliquable, et la restituer dans des outils de suivi Budget vs Réalisé.',
    action: 'J’ai préparé les données historiques en Python (pandas), construit des variables retardées et calendaires, entraîné un modèle XGBoost et je l’ai comparé à ARIMA et à une méthode naïve par backtesting. J’ai utilisé SHAP pour expliquer les prévisions, puis j’ai développé des tableaux de bord Power BI et Streamlit pour suivre le Budget vs Réalisé et analyser les écarts.',
    result: '[À compléter avec tes vrais chiffres : MAPE du modèle vs naïve et ARIMA, temps gagné, utilisateurs du tableau de bord.] Ce que j’en retiens : un modèle n’est adopté que s’il est expliqué dans le langage de la finance.',
    followUps: ['Pourquoi XGBoost a-t-il battu (ou non) ARIMA ?', 'Comment as-tu évité la fuite de données dans les lags ?', 'Qu’as-tu montré avec SHAP au contrôleur de gestion ?', 'Comment le modèle serait-il maintenu après ton départ ?'],
  },
  {
    project: 'Credit scoring par machine learning',
    situation: 'Projet académique : prédire le défaut de paiement d’emprunteurs à partir de données de crédit déséquilibrées.',
    task: 'Construire un modèle performant, expliquer ses décisions et choisir un seuil pertinent.',
    action: 'J’ai nettoyé les données, comparé une régression logistique à des modèles d’arbres et de boosting, traité le déséquilibre de classes, évalué avec l’AUC, la précision et le rappel plutôt que l’accuracy, et expliqué les prédictions avec SHAP.',
    result: '[À compléter : AUC obtenue, modèle retenu et pourquoi.] J’ai appris qu’un bon score technique ne suffit pas : le seuil doit refléter le coût d’un défaut par rapport à un bon client refusé.',
    followUps: ['Comment as-tu traité le déséquilibre ?', 'Pourquoi pas l’accuracy ?', 'Comment fixer le seuil d’octroi ?'],
  },
  {
    project: 'Montage financier d’une unité industrielle au Maroc',
    situation: 'Étude de faisabilité financière d’un projet industriel nécessitant un investissement lourd et un financement bancaire.',
    task: 'Déterminer si le projet est rentable et finançable, et identifier ses risques.',
    action: 'J’ai construit le modèle complet : CAPEX, BFR, plan de financement, flux de trésorerie disponibles, WACC, VAN et TRI, DSCR année par année, puis des stress tests sur les volumes, les prix et les taux.',
    result: '[À compléter : VAN, TRI, DSCR minimum, scénario le plus défavorable.] La leçon : la rentabilité ne suffit pas, il faut que le profil de remboursement de la dette soit compatible avec les flux.',
    followUps: ['Comment as-tu calculé le WACC ?', 'Quel DSCR minimum et pourquoi ?', 'Quel stress test a le plus d’impact ?'],
  },
  {
    project: 'Pricing d’options par Monte Carlo (LSMC)',
    situation: 'Projet de finance quantitative : valoriser des options, y compris américaines, sans formule fermée.',
    task: 'Implémenter une valorisation par simulation et la valider.',
    action: 'J’ai simulé des trajectoires de prix (mouvement brownien géométrique), validé le Monte Carlo sur une option européenne contre Black-Scholes, puis implémenté Longstaff-Schwartz : régression de la valeur de continuation pour décider de l’exercice anticipé.',
    result: '[À compléter : écart avec Black-Scholes, intervalle de confiance, nombre de simulations.] J’ai appris à toujours valider une méthode numérique sur un cas où la solution exacte est connue.',
    followUps: ['Pourquoi une régression dans LSMC ?', 'Comment réduire la variance de l’estimateur ?', 'Quelle convergence avec le nombre de trajectoires ?'],
  },
  {
    project: 'Optimisation de portefeuille (PyPortfolioOpt)',
    situation: 'Projet : construire un portefeuille d’actions optimisé selon le couple rendement-risque.',
    task: 'Estimer rendements et covariances, construire la frontière efficiente et choisir un portefeuille.',
    action: 'J’ai estimé les rendements et la matrice de covariance, construit la frontière efficiente, identifié le portefeuille de variance minimale et celui de Sharpe maximal, puis discuté la sensibilité aux estimations.',
    result: '[À compléter : Sharpe obtenu, contraintes de poids, backtest éventuel.] Limite retenue : l’optimisation amplifie les erreurs d’estimation des rendements, d’où l’intérêt de contraintes ou de méthodes plus robustes.',
    followUps: ['Pourquoi les poids optimaux sont-ils parfois extrêmes ?', 'Que changerait un modèle de covariance « shrinkée » ?'],
  },
]

# CRÉDIT HORIZON · RISK INTELLIGENCE — site autonome

`../credit_horizon_site.html` est la plateforme complète en **un seul fichier HTML** (aucun serveur, aucune dépendance externe) :
il suffit de l'ouvrir dans un navigateur. Les modifications sont conservées dans le navigateur (stockage local).

Modules : dashboard, registre des risques (ajout / modification / suppression / recherche), cartographie 5 × 5,
analyse des dossiers TPE en temps réel, diagnostic COSO, fiches de contrôle, suivi des actions et anomalies,
gouvernance RACI, appétence au risque, Risk Advisor (moteur d'analyse intégré), exports CSV/JSON, journal d'audit.

Reconstruire le fichier après une modification des sources :

```bash
cd credit-horizon-site
npm install
node build.mjs          # écrit ../credit_horizon_site.html
```

Les moteurs (`src/logic/`) sont les mêmes que ceux de la version Next.js ; les données (`src/seed.json`) sont celles du rapport EMSI.
Le rapport PDF complet est fourni à part : `../Credit_Horizon_Rapport_Risques.pdf`.

## Interface (refonte décembre 2026)

- **Navigation** : menu court de 6 entrées (Accueil, Analyser un crédit, Dossiers, Risques, Contrôle interne, Cours ; Paramètres et Administration en bas). Les pages d'une rubrique s'ouvrent par des onglets en haut de la page. Barre du haut : recherche globale (`/` ou `Ctrl+K`), mode simplifié / expert, thème, aide, profil.
- **Tableau de bord** : message d'accueil, bouton « Analyser un crédit », 4 indicateurs interprétés, liste « À traiter », actions rapides ; les indicateurs détaillés s'ouvrent à la demande (ouverts d'office en mode expert).
- **Synthèse de direction** : en une page, les 3 risques prioritaires, les contrôles à renforcer, les anomalies à traiter, le plan d'action (responsables, échéances), la comparaison avant/après contrôle (objectifs) et le scénario de récession sévère, tous calculés à partir des données.
- **Présentation du projet** et **mode soutenance** : page d'identité (EMSI, autrices, encadrante, origine des données) et visite guidée en 9 étapes pour la démonstration.
- **Origine des données** : étiquette « Données réelles · SBA, États-Unis (USD) » ou « Simulation · portefeuille marocain fictif (MAD) ».
- **Nouveau dossier** : saisie en 6 étapes avec barre de progression, messages d'erreur par champ, exemple prérempli **fictif**, brouillon conservé dans le navigateur, récapitulatif avant enregistrement.
- **Mode simplifié** (par défaut) / **mode expert** (PD, LGD, EAD, perte attendue, IFRS 9, COSO détaillés).
- **Tableaux** : tri par colonne et filtre pour les tableaux de 8 lignes ou plus.
- **Accessibilité** : clavier (Alt+1…9, Échap), focus visible, infobulles sur les termes techniques, thème clair/sombre, réduction des animations respectée, interface en arabe (affichage de droite à gauche ; le contenu académique reste en français).
- **Autonomie** : police Inter et icônes Lucide intégrées dans le fichier HTML ; aucune ressource externe n'est nécessaire.

Construction : `npm install` puis `node build.mjs` (génère `../credit_horizon_site.html`).

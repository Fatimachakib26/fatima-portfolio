École Marocaine des Sciences de l’Ingénieur

EMSI Tanger

RAPPORT DE PROJET

Contrôle interne et Gestion des risques financiers · Fiche projet 05/06

Filière : Génie Financier – Actuariat & Finance · 5e année

Crédit Horizon

Risque de crédit, responsabilités et appétence qualitative au risque

Dossier d’analyse, de diagnostic et de recommandations

Organisme étudié : Crédit Horizon (cas fictif de financement des très petites entreprises)

RÉALISÉ PAR

Fatima Zahrae CHAKIB  
Inass MOUICHOU

Groupe : **\[À COMPLÉTER\]**

Encadré par : **Mme Zineb ELMENZHI**

Tanger · Décembre 2026 · Année universitaire 2026-2027

# Résumé exécutif

## Problématique

Comment Crédit Horizon, organisme de financement de TPE engagé dans une stratégie de croissance, peut-il réconcilier croissance et prudence en structurant son appétence au risque et ses contrôles internes ?

## Diagnostic

- **Deux risques prioritaires.** Sur huit risques cotés qualitativement (probabilité × gravité), deux sont critiques : R03, dégradation du portefeuille sous la pression des volumes (criticité 20), et R07, décision hors délégation ou contournement du circuit (16). Cinq risques sont élevés, un est modéré.
- **Deux composantes COSO faibles.** L’environnement de contrôle (responsabilités d’autorisation imprécises) et les activités de contrôle (pièces incomplètes, critères non harmonisés) sont les plus exposés ; le pilotage reste réactif, faute de registre des anomalies.
- **Un conflit volume/qualité non arbitré.** L’avis de la fonction risques n’est pas opposable, aucune règle écrite ne fixe ce qui est accepté ou refusé et aucun arbitrage n’est tracé : sous pression commerciale, le volume l’emporte par défaut.

## Recommandations clés

| N°  | Recommandation                                                                                                                       | Responsable                                   |
|-----|--------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------|
| 1   | Formaliser par écrit les délégations d’autorisation et confier l’autorisation à la DG / au comité de crédit (contre R07).            | Directeur général                             |
| 2   | Imposer une checklist de pièces obligatoires avec règle de blocage, vérifiée par la fonction risques (C01, contre R01).              | Directeur commercial et directeur des risques |
| 3   | Instaurer la double validation (avis risques motivé puis autorisation) et la séparation des fonctions (C02, C03, contre R03 et R07). | Directeur général et directeur des risques    |
| 4   | Ouvrir un registre unique des anomalies et dérogations, revu chaque mois (C04, contre R08).                                          | Directeur des risques                         |
| 5   | Adopter la charte d’appétence et intégrer un critère de qualité dans les objectifs commerciaux (contre R03).                         | Directeur général                             |

**Méthode.** Analyse strictement qualitative, sans modèle PD/LGD ni donnée chiffrée sur le portefeuille. Les faits du cas, les hypothèses de travail (H1 à H6) et les propositions sont distingués tout au long du rapport. Les trois décisions attendues de la direction figurent à la fin de la conclusion.

# Introduction

Le financement des très petites entreprises (TPE) exige de répondre vite, sur des dossiers souvent peu documentés, sans dégrader la qualité des engagements. Crédit Horizon, organisme fictif étudié ici, est dans cette situation : ses équipes commerciales veulent accélérer les décisions pour augmenter les volumes, tandis que sa fonction risques insiste sur la qualité des dossiers. Le sujet relie les deux enseignements du semestre : la gouvernance de l’octroi relève du contrôle interne ; les risques de crédit, de liquidité et opérationnels qui en découlent relèvent de la gestion des risques financiers.

Comment réconcilier les objectifs de croissance et de prudence en structurant l’appétence au risque et les contrôles internes ?

Notre thèse est que le conflit entre croissance et prudence n’est pas une fatalité : il devient dangereux lorsqu’aucune règle ne l’arbitre. Le rapport présente l’organisation et la méthode (partie 1), analyse et hiérarchise les risques (partie 2), examine la gouvernance de l’octroi (partie 3), diagnostique le contrôle interne selon COSO (partie 4) et propose un plan d’amélioration (partie 5).

# 1. Présentation de l’organisation et méthode

## 1.1 Faits du cas

Crédit Horizon finance des TPE et poursuit une stratégie de croissance. Le cas ne fournit ni historique, ni taille, ni chiffre d’activité : aucun n’est inventé. Il établit cinq dysfonctionnements.

**Tableau 1.1 – Dysfonctionnements constatés dans le cas**

| N°     | Fait du cas                                                            | Lecture de contrôle interne                        |
|--------|------------------------------------------------------------------------|----------------------------------------------------|
| **D1** | Dossiers présentant des pièces incomplètes                             | Contrôle documentaire défaillant avant décision    |
| **D2** | Décisions prises selon des critères non harmonisés                     | Pas de politique d’octroi commune et opposable     |
| **D3** | Suivi des anomalies insuffisamment formalisé                           | Remontée et pilotage des anomalies défaillants     |
| **D4** | Objectifs de volumes en tension avec la qualité du portefeuille        | Conflit d’objectifs non arbitré                    |
| **D5** | Informations incohérentes et responsabilités d’autorisation imprécises | Données non fiabilisées ; délégations non établies |

## 1.2 Informations complémentaires et hypothèses

Le périmètre couvre l’octroi (de la demande au décaissement), le suivi des remboursements, le traitement des anomalies et la gouvernance associée. La modélisation quantitative (PD, LGD), la tarification, le contentieux et la comptabilité sont exclus. Les informations absentes du cas sont posées comme hypothèses de travail et signalées comme telles dans tout le rapport.

**Tableau 1.2 – Hypothèses de travail (informations non fournies par le cas)**

| N°     | Hypothèse                                                                                    | Conséquence pour l’analyse                    |
|--------|----------------------------------------------------------------------------------------------|-----------------------------------------------|
| **H1** | Une direction générale et des fonctions commerciale, finance et risques distinctes existent. | Base de l’analyse des acteurs et du RACI      |
| **H2** | Le statut juridique n’est pas connu.                                                         | Aucun texte marocain n’est présumé applicable |
| **H3** | Un comité de crédit existe ou peut être institué.                                            | Instance d’autorisation proposée              |
| **H4** | Une fonction de contrôle interne ou d’audit indépendante existe ou peut être créée.          | Revue des contrôles (« troisième ligne »)     |
| **H5** | Les objectifs commerciaux sont suivis par le volume, sans critère de qualité.                | Mécanisme de dégradation de R03               |
| **H6** | Aucune donnée chiffrée sur le portefeuille n’est disponible.                                 | Cotations P et G qualitatives                 |

## 1.3 Méthode et référentiels

La démarche suit cinq étapes : identification et cotation des risques ; analyse des acteurs et RACI ; diagnostic COSO ; conception de la charte, des contrôles et de la grille ; recommandations et plan d’action. Trois natures d’énoncés sont distinguées : les **faits du cas** (D1 à D5), les **hypothèses** (H1 à H6 et mentions « à vérifier ») et les **propositions** de bonnes pratiques, qui ne sont pas présentées comme des obligations.

**Référentiels.** Le diagnostic suit le cadre COSO 2013 (cinq composantes, dix-sept principes). La cotation probabilité × gravité est cohérente avec ISO 31000:2018. Les principes du Comité de Bâle sur le risque de crédit (2025) et les orientations de l’EBA sur l’octroi (2020) servent de sources de bonnes pratiques, non de normes applicables. Le modèle des trois lignes de l’IIA (2020) sert de grille de lecture des rôles. Les textes marocains sont traités sous condition de statut (section 4.2).

## 1.4 Échelles de cotation et seuils

Chaque risque reçoit une probabilité (P) et une gravité (G) de 1 à 5. Ces échelles sont des conventions du dossier, fondées sur des critères qualitatifs.

**Tableau 1.3 – Échelles de probabilité (P) et de gravité (G)**

| Note | Probabilité (P)                                    | Gravité (G)                                                     |
|------|----------------------------------------------------|-----------------------------------------------------------------|
| 1    | **Très improbable** : aucun indice dans le cas     | **Mineure** : absorbable, correction simple                     |
| 2    | **Peu probable** : possible, non établi par le cas | **Limitée** : impact local (un dossier, une équipe)             |
| 3    | **Possible** : indices indirects dans le cas       | **Significative** : plusieurs dossiers ou fiabilité du suivi    |
| 4    | **Probable** : dysfonctionnement établi par le cas | **Majeure** : qualité du portefeuille, liquidité, conformité    |
| 5    | **Quasi certain** : défaut déjà observé            | **Critique** : menace durable sur la stratégie ou la continuité |

**Tableau 1.4 – Seuils de criticité (criticité = P × G)**

| Criticité | Niveau   | Traitement attendu                                                                |
|-----------|----------|-----------------------------------------------------------------------------------|
| 1 à 4     | Faible   | Acceptable ; surveillance courante                                                |
| 5 à 9     | Modéré   | Acceptable sous contrôle ; indicateur de suivi attribué                           |
| 10 à 15   | Élevé    | Mesure de maîtrise prioritaire ; revue trimestrielle par la direction des risques |
| 16 à 25   | Critique | Renforcement immédiat ; plan d’action suivi par la direction générale             |

# 2. Analyse des risques

## 2.1 Identification et typologie

Chaque risque est décrit par sa cause, l’événement redouté et sa conséquence. Le registre compte quatre risques de crédit (R01 à R04), deux de liquidité (R05, R06) et deux opérationnels (R07, R08). Cinq risques découlent directement d’un fait du cas (R01, R02, R03, R07, R08) ; trois reposent en partie sur une hypothèse (R04, R05, R06). Les justifications détaillées des notes figurent en annexe A.

## 2.2 Registre des risques

**Tableau 2.1 – Registre des risques (modèle A du livret)**

| ID      | Événement                                                     | Catég.    | Cause principale                                                                  | Conséquence                                              | P   | G   | P × G | Responsable                    | Mesure de contrôle associée |
|---------|---------------------------------------------------------------|-----------|-----------------------------------------------------------------------------------|----------------------------------------------------------|-----|-----|-------|--------------------------------|-----------------------------|
| **R01** | Octroi sur dossier incomplet ou incohérent                    | Crédit    | Pièces incomplètes ; informations incohérentes (faits)                            | Pertes sur créances ; garanties non mobilisables         | 5   | 3   | 15    | Dir. risques ; dir. commercial | C01 ; C04                   |
| **R02** | Décisions selon des critères non harmonisés                   | Crédit    | Pas de grille commune (fait)                                                      | Sélection adverse ; décisions inexplicables              | 4   | 3   | 12    | DG ; dir. risques              | C02 ; C06                   |
| **R03** | Dégradation du portefeuille sous pression des volumes         | Crédit    | Objectifs de volume en tension avec la qualité (fait) ; sans critère qualité (H5) | Hausse différée des impayés ; pertes                     | 4   | 5   | 20    | DG                             | C02 ; C03 ; C06 ; C07       |
| **R04** | Retards de remboursement détectés tardivement                 | Crédit    | Suivi peu formalisé (fait) ; pas de calendrier d’alerte (hyp.)                    | Créances en souffrance ; coûts de recouvrement           | 3   | 3   | 9     | Dir. financier                 | C05                         |
| **R05** | Tension de trésorerie liée à l’accélération des décaissements | Liquidité | Accélération voulue (fait) ; production non reliée à la trésorerie (hyp.)         | Financements d’urgence coûteux ; gel de décaissements    | 3   | 4   | 12    | Dir. financier                 | C05 ; C08                   |
| **R06** | Inadéquation entre échéances des crédits et ressources        | Liquidité | Croissance sans cadrage des ressources (hyp.)                                     | Refinancement récurrent ; dépendance à peu de financeurs | 2   | 5   | 10    | Dir. financier ; DG            | C05                         |
| **R07** | Décision hors délégation ou contournement du circuit          | Opérat.   | Responsabilités d’autorisation imprécises (fait)                                  | Décisions non opposables ; fraude interne possible       | 4   | 4   | 16    | DG ; dir. risques              | C02 ; C03                   |
| **R08** | Anomalies non remontées et données de mauvaise qualité        | Opérat.   | Suivi non formalisé ; informations incohérentes (faits)                           | Dérives non mesurées ; décisions sur données peu fiables | 4   | 3   | 12    | Dir. risques                   | C01 ; C04 ; C08             |

Les risques fondés sur un fait du cas ont une probabilité de 4 ou 5, ceux fondés sur une hypothèse de 2 ou 3 ; la gravité 5 vise R03 et R06, qui menacent la stratégie ou la continuité.

## 2.3 Cartographie et priorités

**Figure 2.1 – Cartographie P × G des huit risques**

\[Matrice 5 × 5 : voir la figure 2.1 du PDF – R01 en P5/G3 ; R02 et R08 en P4/G3 ; R07 en P4/G4 ; R03 en P4/G5 ; R04 en P3/G3 ; R05 en P3/G4 ; R06 en P2/G5.\]

Source : élaboration propre à partir du tableau 2.1.

La matrice place deux risques en zone critique (R03 : 20 ; R07 : 16), cinq en zone élevée (R01 : 15 ; R02, R05, R08 : 12 ; R06 : 10) et un en zone modérée (R04 : 9). Aucun risque n’est faible, ce qui est cohérent avec un cas construit sur des dysfonctionnements déjà constatés.

- **Priorité 1 – R03 et R07.** R03 est le risque central : il traduit la tension volume/qualité et agit sur tout le portefeuille, avec retard. R07 en est la porte d’entrée : tant que personne n’est clairement habilité à autoriser, la pression commerciale peut s’exercer sur la décision.
- **Priorité 2 – R01** (probabilité maximale), puis **R02, R05, R08** (12) et **R06** (gravité maximale malgré une probabilité faible).
- **Interactions.** R07 permet R01, qui alimente R02 puis R03 ; R08 empêche de voir cette chaîne se former. R03 et R04 réduisent les encaissements et aggravent R05 ; une tension de liquidité peut à son tour pousser à produire davantage, ce qui réalimente R03.

Les risques R01 à R04 et R07 ont donc une origine commune : une gouvernance de l’octroi incomplète. C’est elle que la partie 3 examine.

# 3. Gouvernance

## 3.1 Parties prenantes et responsabilités

**Tableau 3.1 – Objectifs, conflits et responsabilités des parties prenantes (H1, H3, H4)**

| Acteur                            | Objectif                                             | Risque de conflit                                                                             | Responsabilité de maîtrise proposée                                              |
|-----------------------------------|------------------------------------------------------|-----------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------|
| **Fonction commerciale**          | Augmenter les volumes ; décider vite                 | Présenter les dossiers sous un jour favorable ; contourner les contrôles pour gagner du temps | Dossier complet et sincère ; aucune autorisation                                 |
| **Fonction risques**              | Préserver la qualité des dossiers et du portefeuille | Perçue comme un frein ; avis contourné sans trace                                             | Vérification des pièces ; avis motivé ; registre des anomalies                   |
| **Fonction finance**              | Équilibrer encaissements et décaissements            | Pression pour décaisser vite ; voit les retards tard                                          | Décaissement après autorisation conforme ; suivi des retards et de la trésorerie |
| **DG / comité de crédit** (H3)    | Croissance durable                                   | Arbitrer en faveur du volume sans le tracer                                                   | Délégations écrites ; autorisation ; arbitrage tracé ; charte                    |
| **Contrôle interne / audit** (H4) | Assurance indépendante                               | Absence ou manque d’indépendance (à vérifier)                                                 | Revue périodique des contrôles et des droits                                     |

Le conflit central oppose la fonction commerciale (volume, rapidité) et la fonction risques (qualité, prudence). Seule la direction générale peut le trancher, à condition que ses arbitrages soient écrits. La fonction risques n’est utile que si son avis ne peut pas être écarté sans motivation ; la finance, qui ne voit les mauvaises décisions qu’à travers les retards, ne peut pas être le seul filet de sécurité.

## 3.2 Circuits de validation et d’alerte

**Circuit de validation proposé.** (1) Le chargé d’affaires constitue le dossier et coche la checklist ; (2) un analyste de la fonction risques, distinct, vérifie les pièces et la cohérence (C01) ; (3) la fonction risques émet un avis motivé ; (4) la DG ou le comité de crédit autorise dans la limite de sa délégation écrite (C02) ; un avis défavorable ne peut être écarté qu’au niveau supérieur et par écrit ; (5) la finance décaisse uniquement sur décision conforme.

**Circuit d’alerte proposé.** **N1** : toute anomalie est inscrite au registre le jour de sa détection (C04). **N2** : en l’absence de régularisation ou en cas de répétition, remontée au directeur des risques puis au directeur commercial. **N3** : remontée immédiate à la DG pour une anomalie significative, un avis contesté, un dépassement de délégation ou une tension de liquidité.

## 3.3 Schéma de gouvernance : actuel et proposé

**Figure 3.1 – Gouvernance de l’octroi : situation actuelle (faits du cas) → organisation proposée**

\[Schéma : voir la figure 3.1 du PDF. À gauche, la situation actuelle : direction générale sous objectifs de volume, pression commerciale sur une autorisation sans titulaire clair (D5), avis des risques non opposable, dossiers incomplets (D1), registre des anomalies absent (D3). À droite, l’organisation proposée : DG / comité de crédit (A/R) qui autorise dans une délégation écrite, avis motivé obligatoire des risques (C01, C02), décaissement par la finance sur décision conforme, registre C04 et escalade N1–N3, revue indépendante du contrôle interne (C03).\]

Source : élaboration propre. Panneau de gauche : faits du cas D1 à D5 uniquement ; panneau de droite : proposition fondée sur les hypothèses H1, H3 et H4.

Le passage de l’actuel au proposé tient en quatre changements : l’autorisation est attribuée à une instance identifiée (et non plus diffuse), l’avis des risques devient un passage obligatoire, la finance ne décaisse que sur décision conforme et les anomalies sont tracées puis escaladées.

## 3.4 Matrice RACI des décisions

**Tableau 3.2 – Matrice RACI (R : réalise ; A : assume la responsabilité finale ; C : consulté ; I : informé)**

| Activité                          | Chargé d’affaires | Dir. commerciale | Fonction finance | Fonction risques | DG / comité de crédit | Contrôle interne |
|-----------------------------------|-------------------|------------------|------------------|------------------|-----------------------|------------------|
| 1\. Réception de la demande       | R                 | **A**            | –                | I                | –                     | –                |
| 2\. Constitution du dossier       | R                 | **A**            | –                | C                | –                     | –                |
| 3\. Vérification des pièces       | C                 | C                | –                | **A/R**          | I                     | –                |
| 4\. Analyse commerciale           | R                 | **A**            | C                | I                | –                     | –                |
| 5\. Analyse des risques           | C                 | I                | C                | **A/R**          | –                     | –                |
| 6\. Avis de la fonction risques   | I                 | I                | –                | **A/R**          | I                     | –                |
| 7\. Autorisation du crédit        | –                 | C                | C                | C                | **A/R**               | I                |
| 8\. Décaissement                  | I                 | I                | **A/R**          | C                | I                     | I                |
| 9\. Suivi des remboursements      | C                 | I                | **A/R**          | I                | I                     | –                |
| 10\. Déclaration d’un incident    | R                 | C                | R                | **A**            | I                     | I                |
| 11\. Traitement des anomalies     | C                 | R                | R                | **A**            | I                     | C                |
| 12\. Priorisation des corrections | –                 | C                | C                | R                | **A**                 | C                |
| 13\. Suivi des recommandations    | I                 | R                | R                | C                | **A**                 | R                |
| 14\. Révision des procédures      | –                 | C                | C                | R                | **A**                 | C                |

Chacune des quatorze activités compte exactement un A. Aucun acteur ne cumule de rôle R ou A sur la constitution (1, 2, 4), le contrôle (3, 5, 6) et l’autorisation (7) ; l’autorisation (DG) est distincte de l’exécution du décaissement (finance). La matrice simplifiée « Réalise / Valide / Est informé » figure en annexe D.

# 4. Diagnostic du contrôle interne

## 4.1 Les cinq composantes COSO

Chaque composante est appréciée à partir des faits du cas (« constat ») ou, à défaut, d’une « hypothèse à vérifier ». Le détail des dix-sept principes figure en annexe C.

**Tableau 4.1 – Diagnostic du contrôle interne par composante COSO**

| Composante                                 | Constat (C) / hypothèse (H)                                                                                                 | Appréciation | Risques            | Recommandations (§ 5.4)                                                      |
|--------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------|--------------|--------------------|------------------------------------------------------------------------------|
| **Environnement de contrôle** (P1–P5)      | C : responsabilités d’autorisation imprécises ; volume en tension avec la qualité. H : pas de règle de conflits d’intérêts. | Insuffisant  | R03, R07           | n° 3, 4 : délégations écrites, charte, critère de qualité dans les objectifs |
| **Évaluation des risques** (P6–P9)         | C : objectifs non alignés sur la qualité. H : pas de cartographie documentée ; fraude non évaluée.                          | Partiel      | R02, R03, R05, R06 | n° 2, 3, 7, 8 : registre P × G revu chaque trimestre                         |
| **Activités de contrôle** (P10–P12)        | C : pièces incomplètes ; critères non harmonisés.                                                                           | Insuffisant  | R01, R02, R07      | n° 1, 2, 4 : contrôles C01 à C03 ; grille commune                            |
| **Information et communication** (P13–P15) | C : informations incohérentes. H : pas de canal d’alerte formalisé.                                                         | Partiel      | R04, R05, R08      | n° 5, 6, 7 : registre des anomalies, reporting contrôlé                      |
| **Pilotage et surveillance** (P16–P17)     | C : suivi des anomalies peu formalisé. H : pas de plan correctif suivi jusqu’à clôture.                                     | Réactif      | R04, R08           | n° 5, 6 : plan d’action daté, revue des contrôles par le contrôle interne    |

Sur les dix-sept principes, sept reposent sur un constat, deux associent constat et hypothèse, huit sont des hypothèses à vérifier. Le cas établit donc avec certitude les faiblesses d’organisation et de documentation, mais pas celles qui touchent à l’éthique, à la fraude ou aux systèmes d’information. Les deux composantes les plus faibles, l’environnement de contrôle et les activités de contrôle, sont précisément celles qui portent les deux risques critiques (R07 et R03).

## 4.2 Textes marocains : références conditionnelles

Le statut de Crédit Horizon n’étant pas connu (H2), aucune obligation réglementaire n’est affirmée. S’il s’agit d’un établissement relevant de Bank Al-Maghrib, la loi n° 103-12, la circulaire n° 4/W/2014 sur le contrôle interne et la directive n° 1W2024 sur le risque de liquidité devraient être examinées en priorité. S’il relève de l’AMMC, la circulaire n° 02/2022 ne vise que la vigilance (LBC-FT) et la circulaire n° 01/23 que le financement collaboratif. À défaut, COSO, Bâle et l’EBA restent des références de bonne pratique.

# 5. Plan d’amélioration

## 5.1 Charte qualitative d’appétence au risque

La charte proposée est qualitative : elle ne repose sur aucun modèle PD/LGD et les éventuels seuils chiffrés seront fixés par la direction à partir de données réelles. Elle pose quatre principes : la qualité du portefeuille prime sur le volume à court terme ; toute décision respecte une délégation écrite ; toute dérogation est motivée, validée au bon niveau et tracée ; l’avis de la fonction risques ne peut être modifié par la fonction commerciale. Elle est approuvée par la direction générale, revue chaque année et vérifiée par le contrôle interne.

**Tableau 5.1 – Niveaux d’acceptation du risque par catégorie**

| Catégorie        | Accepté sous contrôle                                                 | Soumis à autorisation renforcée                                 | Inacceptable                                                                             |
|------------------|-----------------------------------------------------------------------|-----------------------------------------------------------------|------------------------------------------------------------------------------------------|
| **Crédit**       | Dossier complet, analysé par les risques, autorisé dans la délégation | Dérogation motivée ; avis défavorable porté au niveau supérieur | Décaissement sans pièce obligatoire ou sans avis des risques                             |
| **Liquidité**    | Décaissements prévus dans le plan de trésorerie validé                | Accélération des décaissements au-delà du plan                  | Décaissement sans visibilité de trésorerie                                               |
| **Opérationnel** | Rôles séparés ; décisions et dérogations tracées                      | Remplacement temporaire d’un décideur, documenté                | Cumul constitution–analyse–autorisation ; anomalie dissimulée ; décision hors délégation |

## 5.2 Contrôles organisationnels

**Tableau 5.2 – Les huit contrôles organisationnels (fiches détaillées en annexe B)**

| Contrôle                                  | Nature                | Risques       | Responsable                           | Fréquence                                      |
|-------------------------------------------|-----------------------|---------------|---------------------------------------|------------------------------------------------|
| **C01** – Complétude des dossiers         | Préventif             | R01, R08      | Analyste risques                      | Chaque dossier, avant l’avis                   |
| **C02** – Double validation des décisions | Préventif             | R02, R03, R07 | Instance délégataire                  | Chaque décision                                |
| **C03** – Séparation des fonctions        | Préventif             | R03, R07      | DG (rôles) ; contrôle interne (revue) | Attribution des droits ; revue semestrielle    |
| **C04** – Anomalies et dérogations        | Détectif et correctif | R01, R08      | Fonction risques                      | Continue ; revue mensuelle                     |
| **C05** – Retards et liquidité            | Détectif              | R04, R05, R06 | Fonction finance                      | Hebdomadaire (retards) ; mensuelle (liquidité) |
| **C06** – Qualité du portefeuille         | Détectif et correctif | R02, R03      | Fonction risques                      | Trimestrielle                                  |
| **C07** – Concentration                   | Détectif              | R03           | Fonction risques                      | Mensuelle                                      |
| **C08** – Contrôle du reporting           | Détectif              | R05, R08      | Fonction finance                      | Chaque clôture                                 |

Chaque risque est couvert par au moins un contrôle ; R03 l’est par quatre. R04 et R06 ne dépendent que de C05, point de fragilité à surveiller. Les contrôles insuffisants aujourd’hui sont ceux de l’octroi : il n’existe ni vérification indépendante des pièces, ni double validation, ni registre des anomalies (C01, C02, C04).

## 5.3 Grille de vérification des dossiers

Renseignée par l’analyste de la fonction risques pour chaque demande, avant l’avis, la grille outille le contrôle C01 et alimente le registre des anomalies (C04).

**Tableau 5.3 – Grille de vérification d’un dossier de crédit**

| Pièce / contrôle                           | Type de crédit            | Présente (Oui/Non/N/A) | Cohérence vérifiée | Visa / date | Observation |
|--------------------------------------------|---------------------------|------------------------|--------------------|-------------|-------------|
| Formulaire de demande signé                | Tous                      | ☐ O ☐ N ☐ N/A          | ☐                  |             |             |
| Pièce d’identité du dirigeant              | Tous                      | ☐ O ☐ N ☐ N/A          | ☐                  |             |             |
| Documents d’identification de l’entreprise | Tous                      | ☐ O ☐ N ☐ N/A          | ☐                  |             |             |
| Justificatifs d’activité et de revenus     | Tous                      | ☐ O ☐ N ☐ N/A          | ☐                  |             |             |
| Relevés financiers                         | Selon le produit          | ☐ O ☐ N ☐ N/A          | ☐                  |             |             |
| Objet du financement et échéancier         | Tous                      | ☐ O ☐ N ☐ N/A          | ☐                  |             |             |
| Justificatifs des garanties                | Crédit garanti            | ☐ O ☐ N ☐ N/A          | ☐                  |             |             |
| Pièces propres au type de crédit           | Liste à fixer par produit | ☐ O ☐ N ☐ N/A          | ☐                  |             |             |
| Concordance des noms, montants et dates    | Tous                      | ☐ O ☐ N ☐ N/A          | ☐                  |             |             |
| Avis motivé de la fonction risques joint   | Tous                      | ☐ O ☐ N ☐ N/A          | ☐                  |             |             |
| Décision conforme à la délégation          | Tous                      | ☐ O ☐ N ☐ N/A          | ☐                  |             |             |

**Règle de blocage.** Toute pièce obligatoire absente ou toute incohérence significative suspend la présentation du dossier à la décision jusqu’à régularisation, ou jusqu’à une dérogation autorisée au niveau de la délégation et inscrite au registre (C04).

## 5.4 Recommandations

Chaque recommandation suit la chaîne risque → faiblesse → action → responsable → critère de suivi. Les recommandations 1 à 4 et 6 reposent sur des constats du cas ; 5, 7 et 8 sur des hypothèses à vérifier.

**Tableau 5.4 – Huit recommandations**

| N° · risque | Faiblesse (composante COSO)                                    | Action                                                                                          | Responsable                     | Critère de suivi                                 |
|-------------|----------------------------------------------------------------|-------------------------------------------------------------------------------------------------|---------------------------------|--------------------------------------------------|
| **1 · R01** | Complétude non vérifiée (activités de contrôle ; constat)      | Checklist obligatoire et règle de blocage (C01, grille 5.3)                                     | Dir. commercial ; dir. risques  | Part des dossiers complets au premier contrôle   |
| **2 · R02** | Critères non harmonisés (évaluation des risques ; constat)     | Grille d’analyse commune ; revue des dérogations (C02, C06)                                     | Dir. risques ; comité de crédit | Décisions documentées ; nombre de dérogations    |
| **3 · R03** | Volume contre qualité (environnement de contrôle ; constat)    | Charte ; critère de qualité dans les objectifs ; revue trimestrielle ; concentration (C06, C07) | Directeur général               | Part des dérogations ; concentration par segment |
| **4 · R07** | Autorisations imprécises (environnement de contrôle ; constat) | Délégations écrites ; double validation ; séparation des rôles (C02, C03)                       | Directeur général               | Autorisations hors délégation (cible : aucune)   |
| **5 · R04** | Pas de circuit d’alerte (information ; hypothèse)              | État des échéances par ancienneté ; alerte attribuée (C05)                                      | Dir. financier                  | Retards par ancienneté ; délai d’alerte          |
| **6 · R08** | Anomalies non tracées (pilotage ; constat)                     | Registre unique ; revue mensuelle ; reporting contrôlé (C04, C08)                               | Dir. risques                    | Anomalies clôturées dans le délai                |
| **7 · R05** | Prévision de liquidité absente (évaluation ; hypothèse)        | Prévision glissante de trésorerie ; seuil d’escalade (C05, C08)                                 | Dir. financier ; DG             | Écart prévision / réalisé                        |
| **8 · R06** | Échéances non confrontées (évaluation ; hypothèse)             | Tableau des échéances crédits / ressources (C05)                                                | Dir. financier ; DG             | Écarts de maturité signalés                      |

## 5.5 Plan d’action et indicateurs

**Tableau 5.5 – Plan d’action sur douze semaines (échéances indicatives)**

| Prio.  | Action                                                               | Responsable                     | Échéance   | Livrable / preuve              |
|--------|----------------------------------------------------------------------|---------------------------------|------------|--------------------------------|
| **P1** | Formaliser les délégations et désigner l’instance d’autorisation     | Directeur général               | Sem. 1–2   | Matrice des pouvoirs signée    |
| **P1** | Mettre en service la checklist et la règle de blocage (C01)          | Dir. commercial et dir. risques | Sem. 1–2   | Grille signée par dossier      |
| **P1** | Instaurer la double validation et la séparation des rôles (C02, C03) | DG et dir. risques              | Sem. 2–3   | Procédure ; droits par rôle    |
| **P1** | Ouvrir le registre des anomalies et dérogations (C04)                | Dir. risques                    | Sem. 2–3   | Registre ; règles d’escalade   |
| **P2** | Adopter la grille commune d’analyse                                  | Dir. risques                    | Sem. 3–5   | Grille validée                 |
| **P2** | Suivi des retards et prévision de trésorerie (C05)                   | Dir. financier                  | Sem. 3–6   | État des échéances ; prévision |
| **P2** | Suivi de la concentration (C07)                                      | Dir. risques                    | Sem. 5–7   | Tableau de concentration       |
| **P3** | Tableau de bord et contrôle du reporting (C08)                       | Dir. risques et dir. financier  | Sem. 7–9   | Reporting validé               |
| **P3** | Approuver la charte et sensibiliser les équipes                      | Directeur général               | Sem. 9–10  | Charte signée                  |
| **P3** | Évaluer l’efficacité des contrôles                                   | Contrôle interne (H4)           | Sem. 10–12 | Rapport de revue               |

**Tableau 5.6 – Indicateurs de pilotage (seuils à fixer par la direction à partir de données réelles)**

| Indicateur                            | Calcul                                                           | Contrôle suivi |
|---------------------------------------|------------------------------------------------------------------|----------------|
| Dossiers complets au premier contrôle | Dossiers complets ÷ dossiers reçus                               | C01            |
| Décisions conformes                   | Décisions respectant délégation et double validation ÷ décisions | C02, C03       |
| Part des dérogations                  | Décisions dérogatoires ÷ décisions                               | C04            |
| Taux de clôture des anomalies         | Anomalies clôturées dans le délai ÷ anomalies échues             | C04            |
| Retards de remboursement              | Dossiers en retard par tranche d’ancienneté                      | C05            |
| Écart de trésorerie                   | Flux réalisés − flux prévus                                      | C05, C08       |
| Concentration                         | Exposition d’un segment ÷ exposition totale                      | C07            |
| Délais de reporting                   | Reportings transmis à temps ÷ reportings attendus                | C08            |

## 5.6 Articulation des deux enseignements

Le tableau 5.7 relie chaque défaut de gouvernance de l’octroi (contrôle interne) aux risques et au conflit d’objectifs qu’il produit (gestion des risques financiers), puis à sa parade.

**Tableau 5.7 – Du fait du cas à l’indicateur**

| Fait du cas                    | Risques       | Conflit d’objectifs                        | Parade                                 | Contrôles · reco.            | Indicateur                          |
|--------------------------------|---------------|--------------------------------------------|----------------------------------------|------------------------------|-------------------------------------|
| D1 – Pièces incomplètes        | R01, R08      | Vitesse de décision contre vérification    | Checklist et blocage                   | C01, C04 · 1                 | Dossiers complets                   |
| D2 – Critères non harmonisés   | R02           | Refuser coûte au décideur exposé au volume | Grille commune ; revue des dérogations | C02, C06 · 2                 | Dérogations                         |
| D3 – Anomalies non formalisées | R04, R08      | Aucun arbitre ne voit la dérive            | Registre ; escalade                    | C04, C05, C08 · 5, 6         | Clôture des anomalies               |
| D4 – Volume contre qualité     | R03, R05, R06 | Croissance contre prudence                 | Charte ; critère de qualité            | C02, C03, C06, C07 · 3, 7, 8 | Concentration ; écart de trésorerie |
| D5 – Autorisations imprécises  | R07, R01, R02 | Le commercial peut instruire et valider    | Délégations ; autorisation distincte   | C01, C02, C03, C08 · 1, 4, 6 | Décisions conformes                 |

# Conclusion

La question posée était de savoir comment Crédit Horizon peut réconcilier croissance et prudence. Les cinq parties convergent vers la même réponse.

- **Risques prioritaires.** R03, dégradation du portefeuille sous la pression des volumes (20), et R07, décision hors délégation (16), sont critiques ; R01 (15) les suit de près. Ils ont une origine commune : une gouvernance de l’octroi incomplète.
- **Contrôles insuffisants.** Il n’existe aujourd’hui ni vérification indépendante des pièces, ni double validation, ni registre des anomalies ; l’environnement de contrôle et les activités de contrôle sont les composantes COSO les plus faibles.
- **Décisions à prendre.** La direction doit écrire les règles qu’elle applique aujourd’hui de façon implicite : qui autorise, sur quelles pièces, avec quel avis, et comment les écarts sont tracés.

La croissance reste donc possible, à condition d’être encadrée : le conflit entre croissance et prudence n’est pas une fatalité dès lors qu’une charte, des délégations écrites et quelques contrôles ciblés l’arbitrent. Ces conclusions restent conditionnées par les limites du cas : statut juridique inconnu, cotations qualitatives, informations complémentaires posées comme hypothèses. Avant une mise en œuvre réelle, il faudrait qualifier juridiquement l’organisme, tester la grille sur un échantillon de dossiers et fixer des seuils chiffrés à partir de données réelles.

### Décisions attendues de la direction

| N°  | Décision                                                                                                                                                     | Responsable                                   | Échéance indicative |
|-----|--------------------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------|---------------------|
| 1   | Signer la matrice des délégations et confier l’autorisation de tout crédit à la DG / au comité de crédit (R07).                                              | Directeur général                             | Semaines 1–2        |
| 2   | Rendre obligatoires la checklist des pièces et la règle de blocage avant tout passage en décision (C01 ; R01, R08).                                          | Directeur commercial et directeur des risques | Semaines 1–2        |
| 3   | Imposer la double validation (avis risques motivé puis autorisation), séparer les rôles et ouvrir le registre des anomalies (C02, C03, C04 ; R03, R07, R08). | Directeur général et directeur des risques    | Semaines 2–3        |

# Références bibliographiques

*Format APA 7. Intitulés et dates relevés sur les sites officiels en novembre 2026 ; les textes marocains n’ont pas tous été lus dans leur intégralité.*

Autorité bancaire européenne. (2020). *Orientations relatives à l’octroi et au suivi des prêts* (EBA/GL/2020/06). https://www.eba.europa.eu/

Autorité Marocaine du Marché des Capitaux. (2022). *Circulaire n° 02/2022 relative aux obligations de vigilance et de veille interne*. https://www.ammc.ma/

Autorité Marocaine du Marché des Capitaux. (2023). *Circulaire n° 01/23 relative aux sociétés de financement collaboratif*. https://www.ammc.ma/

Bank Al-Maghrib. (2014). *Circulaire n° 4/W/2014 relative au contrôle interne des établissements de crédit*. https://www.bkam.ma/

Bank Al-Maghrib. (2024). *Directive n° 1W2024 relative à la gestion du risque de liquidité et à l’évaluation de l’adéquation de la liquidité interne*. https://www.bkam.ma/

Basel Committee on Banking Supervision. (2021). *Revisions to the principles for the sound management of operational risk* (BCBS d515). Bank for International Settlements. https://www.bis.org/bcbs/publ/d515.htm

Basel Committee on Banking Supervision. (2025). *Principles for the management of credit risk* (BCBS d595). Bank for International Settlements. https://www.bis.org/bcbs/publ/d595.htm

Committee of Sponsoring Organizations of the Treadway Commission. (2013). *Internal control – Integrated framework*. COSO. https://www.coso.org/

École Marocaine des Sciences de l’Ingénieur. (2026). *Livret de projet – Génie Financier, 5e année : fiche projet 05/06, annexes méthodologiques et grille d’évaluation* \[Document pédagogique non publié\]. EMSI Tanger.

École Marocaine des Sciences de l’Ingénieur. (2026). *Contrôle interne ; Gestion des risques financiers* \[Supports de cours et de travaux dirigés non publiés\]. EMSI Tanger.

Institute of Internal Auditors. (2020). *The IIA’s three lines model: An update of the three lines of defense*. https://www.theiia.org/

International Organization for Standardization. (2018). *Management du risque – Lignes directrices* (ISO 31000:2018). https://www.iso.org/

Royaume du Maroc. (2014). *Loi n° 103-12 relative aux établissements de crédit et organismes assimilés*, promulguée par le dahir n° 1-14-193 du 24 décembre 2014. Bulletin officiel. https://adala.justice.gov.ma/

# Annexe A – Registre détaillé des risques

Toutes les colonnes du modèle A du livret sont reprises pour chaque risque. « Fait » renvoie aux dysfonctionnements D1 à D5 ; « hypothèse » signale un élément à vérifier.

**Tableau A.1 – Registre détaillé des huit risques**

| Rubrique           | Contenu                                                                                                                                                                                                  |
|--------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| R01                | Octroi sur dossier incomplet ou incohérent                                                                                                                                                               |
| Événement          | Un crédit est autorisé et décaissé alors que des pièces obligatoires manquent ou que les informations du dossier se contredisent (identité, activité, revenus, garanties).                               |
| Catégorie          | Crédit : incapacité de l’emprunteur à rembourser, d’origine documentaire.                                                                                                                                |
| Causes             | Directes : pièces incomplètes ; informations incohérentes (faits). Indirectes : pression sur les délais ; pas de liste de pièces opposable (hypothèse).                                                  |
| Conséquences       | Pertes sur créances ; garanties non mobilisables ; recouvrement difficile ; observations d’audit ; atteinte à la réputation.                                                                             |
| P · G · P × G      | 5 · 3 · **15 – Élevé**                                                                                                                                                                                   |
| Justification      | P = 5 : le défaut de complétude est un fait du cas, donc déjà observé. G = 3 : impact limité par dossier mais cumulatif.                                                                                 |
| Responsable        | Directeur des risques (contrôle) ; directeur commercial (constitution)                                                                                                                                   |
| Mesure de contrôle | C01 – Complétude indépendante avant décision ; C04 – Registre des anomalies et dérogations                                                                                                               |
| R02                | Décisions selon des critères non harmonisés                                                                                                                                                              |
| Événement          | Des dossiers comparables reçoivent des décisions différentes selon le décideur, sans grille commune.                                                                                                     |
| Catégorie          | Crédit : qualité de l’octroi dégradée par l’hétérogénéité des critères.                                                                                                                                  |
| Causes             | Directe : critères non harmonisés (fait). Indirectes : politique de crédit non formalisée ; pas de comité structuré (hypothèse).                                                                         |
| Conséquences       | Sélection adverse ; portefeuille hétérogène ; contestations ; décisions inexplicables à l’audit.                                                                                                         |
| P · G · P × G      | 4 · 3 · **12 – Élevé**                                                                                                                                                                                   |
| Justification      | P = 4 : l’hétérogénéité est un fait du cas, de fréquence inconnue. G = 3 : effet progressif sur la qualité du portefeuille.                                                                              |
| Responsable        | Directeur général (politique) ; directeur des risques (grille)                                                                                                                                           |
| Mesure de contrôle | C02 – Double validation selon grille commune ; C06 – Revue de la qualité du portefeuille                                                                                                                 |
| R03                | Dégradation du portefeuille sous pression des volumes                                                                                                                                                    |
| Événement          | Des objectifs fondés sur le volume conduisent à accepter des dossiers plus risqués ; la qualité se dégrade avec un décalage dans le temps.                                                               |
| Catégorie          | Crédit, au niveau du portefeuille.                                                                                                                                                                       |
| Causes             | Directe : volumes en tension avec la qualité (fait). Indirectes : évaluation des commerciaux sans critère de qualité ; croissance sans suivi de la concentration (hypothèses) ; arbitrage non formalisé. |
| Conséquences       | Hausse des impayés à moyen terme ; pertes ; tension sur la rentabilité et la liquidité.                                                                                                                  |
| P · G · P × G      | 4 · 5 · **20 – Critique**                                                                                                                                                                                |
| Justification      | P = 4 : la tension est un fait du cas et les incitations jouent vers le volume. G = 5 : atteinte potentielle à la viabilité de la stratégie et, par cascade, à la liquidité.                             |
| Responsable        | Directeur général                                                                                                                                                                                        |
| Mesure de contrôle | C02 – Double validation ; C03 – Séparation des fonctions ; C06 – Revue du portefeuille et objectifs incluant la qualité ; C07 – Concentration                                                            |
| R04                | Retards de remboursement détectés tardivement                                                                                                                                                            |
| Événement          | Des échéances impayées ne sont pas repérées ou escaladées à temps ; le traitement amiable intervient trop tard.                                                                                          |
| Catégorie          | Crédit, après l’octroi.                                                                                                                                                                                  |
| Causes             | Directe : suivi des anomalies insuffisamment formalisé (fait). Indirectes : pas de calendrier d’alerte ; relances mal réparties (hypothèses).                                                            |
| Conséquences       | Créances en souffrance ; coûts de recouvrement ; garanties moins efficaces ; tension de trésorerie.                                                                                                      |
| P · G · P × G      | 3 · 3 · **9 – Modéré**                                                                                                                                                                                   |
| Justification      | P = 3 : indice indirect ; le cas ne mentionne pas de retards déjà détectés tardivement. G = 3 : impact croissant avec la durée du retard.                                                                |
| Responsable        | Directeur financier                                                                                                                                                                                      |
| Mesure de contrôle | C05 – Surveillance des retards et de la liquidité                                                                                                                                                        |
| R05                | Tension de trésorerie liée à l’accélération des décaissements                                                                                                                                            |
| Événement          | La cadence des décaissements dépasse les encaissements et les ressources, sans anticipation par la finance.                                                                                              |
| Catégorie          | Liquidité : incapacité à honorer des engagements à court terme.                                                                                                                                          |
| Causes             | Directe : volonté d’accélérer les décisions (fait). Indirecte : plan de production non relié au plan de trésorerie (hypothèse).                                                                          |
| Conséquences       | Financements d’urgence plus coûteux ; gel de décaissements ; image de fragilité.                                                                                                                         |
| P · G · P × G      | 3 · 4 · **12 – Élevé**                                                                                                                                                                                   |
| Justification      | P = 3 : la croissance accroît l’exposition, mais aucune donnée de trésorerie n’est fournie. G = 4 : une rupture de liquidité affecte toute l’activité.                                                   |
| Responsable        | Directeur financier                                                                                                                                                                                      |
| Mesure de contrôle | C05 – Surveillance des retards et de la liquidité ; C08 – Contrôle du reporting                                                                                                                          |
| R06                | Inadéquation entre échéances des crédits et ressources                                                                                                                                                   |
| Événement          | Les crédits accordés ont des échéances plus longues que les ressources mobilisées, d’où un besoin de refinancement récurrent.                                                                            |
| Catégorie          | Liquidité structurelle.                                                                                                                                                                                  |
| Causes             | Directe : financement développé sans cadrage des ressources (hypothèse). Indirecte : concentration des sources de refinancement (hypothèse).                                                             |
| Conséquences       | Dépendance à peu de financeurs ; coût de refinancement accru ; croissance contrainte.                                                                                                                    |
| P · G · P × G      | 2 · 5 · **10 – Élevé**                                                                                                                                                                                   |
| Justification      | P = 2 : situation non établie par le cas, retenue comme risque structurel de la croissance. G = 5 : une impasse de refinancement pourrait interrompre l’activité.                                        |
| Responsable        | Directeur financier ; direction générale                                                                                                                                                                 |
| Mesure de contrôle | C05 – Suivi de la liquidité ; charte d’appétence (§ 5.1)                                                                                                                                                 |
| R07                | Décision hors délégation ou contournement du circuit                                                                                                                                                     |
| Événement          | Un crédit est autorisé par une personne non habilitée, ou un même collaborateur constitue, analyse et valide un dossier.                                                                                 |
| Catégorie          | Opérationnel : processus et responsabilités mal définis.                                                                                                                                                 |
| Causes             | Directe : responsabilités d’autorisation imprécises (fait). Indirectes : pas de matrice de délégation signée ; conflit d’intérêts lié aux objectifs commerciaux.                                         |
| Conséquences       | Décisions non opposables ; exposition à la fraude interne ; observations d’audit ; responsabilité des dirigeants.                                                                                        |
| P · G · P × G      | 4 · 4 · **16 – Critique**                                                                                                                                                                                |
| Justification      | P = 4 : l’imprécision des responsabilités est un fait du cas. G = 4 : le contournement touche à la fois le crédit, la conformité et la réputation.                                                       |
| Responsable        | Directeur général (délégations) ; directeur des risques (contrôle)                                                                                                                                       |
| Mesure de contrôle | C02 – Double validation ; C03 – Séparation des fonctions                                                                                                                                                 |
| R08                | Anomalies non remontées et données de mauvaise qualité                                                                                                                                                   |
| Événement          | Des anomalies relevées sur les dossiers ne sont ni tracées ni escaladées ; les mêmes erreurs se répètent.                                                                                                |
| Catégorie          | Opérationnel : processus de suivi déficient et information peu fiable.                                                                                                                                   |
| Causes             | Directes : suivi insuffisamment formalisé ; informations incohérentes (faits). Indirectes : pas d’outil de registre ; pas de culture de remontée (hypothèse).                                            |
| Conséquences       | Dérives non mesurées ; décisions fondées sur des données peu fiables ; réponses tardives aux alertes.                                                                                                    |
| P · G · P × G      | 4 · 3 · **12 – Élevé**                                                                                                                                                                                   |
| Justification      | P = 4 : la formalisation insuffisante est un fait du cas. G = 3 : pas de perte directe, mais effet multiplicateur sur les autres risques.                                                                |
| Responsable        | Directeur des risques                                                                                                                                                                                    |
| Mesure de contrôle | C04 – Registre des anomalies et dérogations ; C08 – Contrôle du reporting ; C01                                                                                                                          |

# Annexe B – Fiches des huit contrôles

Les fréquences proposées sont indicatives ; aucune cible chiffrée n’est inventée : elles seront fixées par la direction.

**Tableau B.1 – Fiches synthétiques des contrôles C01 à C08**

| Élément               | Description                                                                                                     |
|-----------------------|-----------------------------------------------------------------------------------------------------------------|
| C01                   | Contrôle de complétude des dossiers                                                                             |
| Nature · objectif     | Préventif. Empêcher qu’un dossier incomplet ou incohérent n’atteigne la décision.                               |
| Risques · responsable | R01, R08. Analyste de la fonction risques, distinct du chargé d’affaires ; supervision : directeur des risques. |
| Fréquence · preuve    | Chaque dossier, avant l’avis. Grille de vérification signée et datée ; motif de retour tracé.                   |
| Indicateur            | Part des dossiers complets au premier contrôle ; retours par motif.                                             |
| En cas d’anomalie     | Retour du dossier ; inscription au registre (C04) ; escalade au directeur commercial si répétition.             |
| C02                   | Double validation des décisions de crédit                                                                       |
| Nature · objectif     | Préventif. Éviter qu’une seule personne décide et garantir le respect des délégations.                          |
| Risques · responsable | R02, R03, R07. Instance délégataire (DG ou comité de crédit) ; supervision : directeur général.                 |
| Fréquence · preuve    | Chaque décision. Fiche de décision signée, avis risques joint.                                                  |
| Indicateur            | Part des décisions conformes à la délégation ; avis défavorables outrepassés.                                   |
| En cas d’anomalie     | Décision suspendue ; décaissement bloqué ; remontée à la DG.                                                    |
| C03                   | Séparation des fonctions commerciales, de risques et d’autorisation                                             |
| Nature · objectif     | Préventif. Empêcher qu’un même collaborateur constitue, analyse et autorise un crédit.                          |
| Risques · responsable | R03, R07. DG (attribution des rôles) ; contrôle interne (revue).                                                |
| Fréquence · preuve    | À l’attribution des droits ; revue semestrielle. Tableau des droits par rôle ; compte rendu de revue.           |
| Indicateur            | Cumuls de rôles détectés lors de la revue.                                                                      |
| En cas d’anomalie     | Retrait immédiat des droits cumulés ; analyse des décisions concernées.                                         |
| C04                   | Suivi des anomalies et des dérogations                                                                          |
| Nature · objectif     | Détectif et correctif. Tracer chaque anomalie et dérogation et en assurer la correction.                        |
| Risques · responsable | R01, R08. Fonction risques (tenue du registre) ; supervision : DG.                                              |
| Fréquence · preuve    | Tenue continue ; revue mensuelle. Registre à jour ; compte rendu de revue.                                      |
| Indicateur            | Anomalies ouvertes par ancienneté ; dérogations régularisées dans le délai.                                     |
| En cas d’anomalie     | Escalade à la DG au-delà du délai fixé ; plan d’action avec responsable.                                        |
| C05                   | Surveillance des retards et de la liquidité                                                                     |
| Nature · objectif     | Détectif. Repérer tôt les impayés et les tensions de trésorerie.                                                |
| Risques · responsable | R04, R05, R06. Fonction finance ; supervision : DG.                                                             |
| Fréquence · preuve    | Hebdomadaire (retards) ; mensuelle (liquidité). État des retards daté ; plan de trésorerie validé.              |
| Indicateur            | Dossiers en retard par ancienneté ; décaissements prévus rapportés aux ressources.                              |
| En cas d’anomalie     | Alerte à la direction ; ajustement ou gel des décaissements ; relance renforcée.                                |
| C06                   | Revue périodique de la qualité du portefeuille                                                                  |
| Nature · objectif     | Détectif et correctif. Vérifier que la croissance ne se fait pas au détriment de la qualité.                    |
| Risques · responsable | R02, R03. Fonction risques ; supervision : DG.                                                                  |
| Fréquence · preuve    | Trimestrielle. Rapport trimestriel ; procès-verbal d’arbitrage.                                                 |
| Indicateur            | Respect de la charte et des délégations ; ancienneté des anomalies.                                             |
| En cas d’anomalie     | Plan correctif : resserrement des critères, révision des objectifs commerciaux.                                 |
| C07                   | Suivi de la concentration du portefeuille                                                                       |
| Nature · objectif     | Détectif. Repérer une exposition excessive à un secteur, une activité, une zone ou une clientèle.               |
| Risques · responsable | R03. Fonction risques ; supervision : DG.                                                                       |
| Fréquence · preuve    | Mensuelle. Tableau de concentration commenté.                                                                   |
| Indicateur            | Part des expositions par segment (seuils à définir à partir de données réelles).                                |
| En cas d’anomalie     | Analyse renforcée ; proposition de limites à la direction.                                                      |
| C08                   | Contrôle du reporting                                                                                           |
| Nature · objectif     | Détectif. Garantir que la direction décide sur des informations cohérentes, complètes et à jour.                |
| Risques · responsable | R05, R08. Fonction finance ; supervision : DG.                                                                  |
| Fréquence · preuve    | Chaque clôture. Reporting validé ; rapprochements ; journal des corrections.                                    |
| Indicateur            | Anomalies de reporting détectées ; respect des délais de transmission.                                          |
| En cas d’anomalie     | Correction, documentation de l’écart et diffusion d’une version rectifiée.                                      |

# Annexe C – Diagnostic des dix-sept principes COSO

**Tableau C.1 – Diagnostic provisoire par principe (intitulés en traduction libre)**

| N°  | Principe                                    | Composante    | Nature               | Diagnostic provisoire                                                                                     |
|-----|---------------------------------------------|---------------|----------------------|-----------------------------------------------------------------------------------------------------------|
| P1  | Engagement envers l’intégrité et l’éthique  | Environnement | Hypothèse            | Code d’éthique et règles de conflits d’intérêts à vérifier ; la pression sur les volumes accroît l’enjeu. |
| P2  | Surveillance par l’organe de gouvernance    | Environnement | Hypothèse            | Organe compétent selon le statut juridique (H2).                                                          |
| P3  | Structures, pouvoirs et responsabilités     | Environnement | Constat              | Responsabilités d’autorisation imprécises (D5).                                                           |
| P4  | Engagement envers la compétence             | Environnement | Hypothèse            | Formation des chargés d’affaires à la qualité documentaire.                                               |
| P5  | Responsabilisation de chacun                | Environnement | Constat et hypothèse | Tension volume/qualité (D4) ; performance mesurée sans critère de qualité (H5).                           |
| P6  | Objectifs adaptés                           | Évaluation    | Constat              | Objectifs de volume non alignés sur la qualité (D4).                                                      |
| P7  | Identification et analyse des risques       | Évaluation    | Constat              | Critères non harmonisés (D2) ; cartographie inexistante (hypothèse).                                      |
| P8  | Évaluation du risque de fraude              | Évaluation    | Hypothèse            | Dossiers falsifiés, collusion : non évalués.                                                              |
| P9  | Analyse des changements importants          | Évaluation    | Hypothèse            | Effets de la croissance sur les risques non analysés.                                                     |
| P10 | Activités de contrôle                       | Activités     | Constat              | Dossiers incomplets : contrôles à l’octroi insuffisants (D1).                                             |
| P11 | Contrôles généraux informatiques            | Activités     | Hypothèse            | Droits d’accès et traçabilité dans l’outil de gestion.                                                    |
| P12 | Politiques et procédures                    | Activités     | Constat              | Procédures non appliquées de façon homogène (D2).                                                         |
| P13 | Information pertinente et de qualité        | Information   | Constat              | Informations incohérentes (D5).                                                                           |
| P14 | Communication interne                       | Information   | Hypothèse            | Circuit d’alerte entre fonctions non défini.                                                              |
| P15 | Communication externe                       | Information   | Hypothèse            | Clients, financeurs, autorités selon le statut.                                                           |
| P16 | Évaluations continues ou ponctuelles        | Pilotage      | Constat              | Suivi des anomalies insuffisamment formalisé (D3).                                                        |
| P17 | Évaluation et communication des déficiences | Pilotage      | Constat et hypothèse | Formalisation insuffisante (D3) ; pas de plan correctif suivi (hypothèse).                                |

Bilan : 7 constats, 2 constats et hypothèses, 8 hypothèses. Les intitulés doivent être confrontés au texte officiel du COSO avant toute citation.

# Annexe D – Matrice des acteurs

Cette matrice traduit le RACI (tableau 3.2) : « Réalise » regroupe les rôles R, « Valide » le rôle A, « Est informé » les rôles I (les rôles C, consultés, sont indiqués entre parenthèses).

**Tableau D.1 – Matrice Réalise / Valide / Est informé**

| Décision / activité               | Réalise                                                      | Valide                          | Est informé                                                                        |
|-----------------------------------|--------------------------------------------------------------|---------------------------------|------------------------------------------------------------------------------------|
| 1\. Réception de la demande       | Chargé d’affaires                                            | Direction commerciale           | Fonction risques                                                                   |
| 2\. Constitution du dossier       | Chargé d’affaires                                            | Direction commerciale           | (Fonction risques consultée)                                                       |
| 3\. Vérification des pièces       | Fonction risques (analyste)                                  | Fonction risques (A/R)          | DG ; (chargé d’affaires et dir. commerciale consultés)                             |
| 4\. Analyse commerciale           | Chargé d’affaires                                            | Direction commerciale           | Fonction risques ; (finance consultée)                                             |
| 5\. Analyse des risques           | Fonction risques                                             | Fonction risques (A/R)          | Dir. commerciale ; (chargé d’affaires et finance consultés)                        |
| 6\. Avis de la fonction risques   | Fonction risques                                             | Fonction risques (A/R)          | Chargé d’affaires ; dir. commerciale ; DG                                          |
| **7. Autorisation du crédit**     | **DG / comité de crédit**, sur la base de l’avis des risques | **DG / comité de crédit (A/R)** | Contrôle interne ; (dir. commerciale, finance et risques consultées)               |
| 8\. Décaissement                  | Fonction finance                                             | Fonction finance (A/R)          | Chargé d’affaires ; dir. commerciale ; DG ; contrôle interne ; (risques consultés) |
| 9\. Suivi des remboursements      | Fonction finance                                             | Fonction finance (A/R)          | Dir. commerciale ; risques ; DG ; (chargé d’affaires consulté)                     |
| 10\. Déclaration d’un incident    | Chargé d’affaires ; fonction finance                         | Fonction risques                | DG ; contrôle interne ; (dir. commerciale consultée)                               |
| 11\. Traitement des anomalies     | Dir. commerciale ; fonction finance                          | Fonction risques                | DG ; (chargé d’affaires et contrôle interne consultés)                             |
| 12\. Priorisation des corrections | Fonction risques                                             | DG / comité de crédit           | (Dir. commerciale, finance et contrôle interne consultés)                          |
| 13\. Suivi des recommandations    | Dir. commerciale ; finance ; contrôle interne                | DG / comité de crédit           | Chargé d’affaires ; (risques consultés)                                            |
| 14\. Révision des procédures      | Fonction risques                                             | DG / comité de crédit           | (Dir. commerciale, finance et contrôle interne consultés)                          |

# Annexe E – Check-list de conformité au livret

**Tableau E.1 – Conformité aux consignes du livret et de la fiche projet 05/06**

| Exigence                                                                   | Où dans le dossier                                | Statut                |
|----------------------------------------------------------------------------|---------------------------------------------------|-----------------------|
| Corps du rapport de 12 à 16 pages, hors annexes                            | Introduction → conclusion                         | Respecté              |
| Page de garde : sujet, noms, groupe, filière, année                        | Page de garde                                     | Groupe à compléter    |
| Résumé exécutif d’une page au plus                                         | Résumé exécutif                                   | Respecté              |
| Huit risques (crédit, liquidité, opérationnel) avec causes et conséquences | § 2.2 ; annexe A                                  | Respecté              |
| Cartographie P × G avec échelles et seuils expliqués                       | § 1.4 ; § 2.3                                     | Respecté              |
| Analyse des quatre fonctions et des conflits d’objectifs                   | § 3.1 ; § 5.6                                     | Respecté              |
| Schéma de gouvernance actuel et proposé                                    | § 3.3 (figure 3.1)                                | Respecté              |
| RACI : un seul A par activité, séparation des fonctions                    | § 3.4 ; annexe D                                  | Respecté              |
| Cinq composantes COSO ; textes marocains sous condition                    | § 4.1 ; § 4.2 ; annexe C                          | Respecté              |
| Charte d’appétence qualitative, sans PD/LGD                                | § 5.1                                             | Respecté              |
| Au moins cinq contrôles organisationnels                                   | § 5.2 ; annexe B (huit contrôles)                 | Respecté              |
| Grille de vérification des dossiers                                        | § 5.3                                             | Respecté              |
| Au moins cinq recommandations avec responsables et suivi                   | § 5.4 (huit)                                      | Respecté              |
| Plan d’action et indicateurs                                               | § 5.5                                             | Respecté              |
| Articulation des deux enseignements                                        | § 5.6                                             | Respecté              |
| Hypothèses signalées ; aucune donnée chiffrée inventée                     | § 1.2 et tout le rapport                          | Respecté              |
| Tableaux et figures titrés et numérotés ; pages numérotées                 | Ensemble du document                              | Respecté              |
| Bibliographie au format APA 7                                              | Références bibliographiques                       | Respecté              |
| Fichier Excel : registre, cartographie, classement, justifications         | Fichier Credit_Horizon_Registre_Risques.xlsx      | Livré séparément      |
| Note de décision d’une page pour la direction                              | Fichier Credit_Horizon_Note_de_decision.pdf       | Livrée séparément     |
| Soutenance orale                                                           | Plan de présentation (10–12 diapositives, 12 min) | À préparer et répéter |

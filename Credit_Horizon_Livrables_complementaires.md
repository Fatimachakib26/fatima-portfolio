# Crédit Horizon : corrections, note de décision, Excel, plan d'oral et auto-vérification

Fichiers livrés à la racine du dépôt :

| Fichier | Contenu |
|---|---|
| `Credit_Horizon_Rapport_Final.pdf` | Rapport corrigé, 26 pages, dont un corps de 14 pages (p. 4 à 17) et les annexes A à E |
| `Credit_Horizon_Rapport_Final.md` | Texte intégral du rapport et tous ses tableaux, en Markdown |
| `Credit_Horizon_Note_de_decision.pdf` | Note de décision d'une page pour la direction générale |
| `Credit_Horizon_Registre_Risques.xlsx` | Classeur Excel à 4 onglets, avec formules et mise en forme conditionnelle |
| `docs/rapport/final/` | Sources et scripts de génération (`build.py`, `excel.py`, `tomd.py`) |

---

## 1. Liste des modifications

1. Le chapitre « Cadre théorique » est supprimé. Il est remplacé par 5 lignes sur les référentiels (§ 1.3) et 4 lignes sur les textes marocains conditionnels (§ 4.2).
2. La méthodologie est réduite à l'essentiel (§ 1.3) : 5 étapes et 3 natures d'énoncés.
3. Le plan est refondu selon l'ordre imposé : présentation et méthode, analyse des risques, gouvernance, diagnostic du contrôle interne, plan d'amélioration.
4. Le corps passe de 20 à 14 pages (introduction → conclusion, p. 4 à 17).
5. Remerciements, abstract, mots-clés et liste séparée des acronymes sont supprimés ; une ligne de sigles est placée sous le sommaire.
6. La thèse « le conflit n'est pas une fatalité » n'apparaît plus que 2 fois : dans l'introduction et dans la conclusion.
7. Page de garde : ajout de « Groupe : [À COMPLÉTER] », de la filière et de l'année universitaire ; suppression de « VERSION CONDENSÉE » ; date fixée à décembre 2026.
8. Le résumé exécutif est réécrit sur une page : problématique en 1 phrase, diagnostic en 3 puces, 5 recommandations avec leur responsable.
9. Ajout de la figure 3.1, schéma de gouvernance actuel → proposé, avec légende. Le panneau « actuel » ne repose que sur les faits D1 à D5.
10. Le registre (tableau 2.1) retrouve la colonne « Mesure de contrôle associée » (C01 à C08).
11. Les justifications de cotation passent en annexe A ; le corps ne garde que la règle de cotation.
12. La grille de vérification devient un tableau (tableau 5.3) à 6 colonnes, suivi de la règle de blocage.
13. La charte est condensée en 4 principes et un tableau des niveaux d'acceptation (tableau 5.1).
14. Le tableau des recommandations reçoit les colonnes « Responsable » et « Critère de suivi » ; chaque recommandation indique si elle repose sur un constat ou sur une hypothèse.
15. Le tableau COSO reçoit une colonne d'appréciation (insuffisant, partiel, réactif) et renvoie aux numéros des recommandations.
16. La conclusion est réécrite pour converger sur 3 points (risques prioritaires, contrôles insuffisants, décisions) ; elle se termine par l'encadré « Décisions attendues de la direction ».
17. Toute mention d'une « version intégrale » est supprimée.
18. Les annexes A à E sont refaites : A registre détaillé, B fiches des 8 contrôles, C 17 principes COSO, D matrice des acteurs, E check-list de conformité.
19. L'ancienne annexe G (PD, LGD, IFRS 9, stress test, données SBA) est supprimée, ainsi que l'ancienne annexe F (correspondance avec les cours).
20. La bibliographie est homogénéisée en APA 7. La circulaire BAM 4/W/2018, qui ne reposait que sur une source de presse, est retirée.
21. Tous les tableaux et figures sont titrés au-dessus et numérotés en continu par partie (tableaux 1.1 à 5.7, A.1 à E.1 ; figures 2.1 et 3.1), avec leur source.
22. Les tableaux sont en 10 pt au minimum, le corps en 11 pt et l'interligne à 1,3.
23. Le sommaire est calculé automatiquement à partir des pages réelles. Les en-têtes nomment la partie en cours (le sommaire n'est plus étiqueté « Introduction générale »).
24. Aucune valeur P, G ou P × G et aucun identifiant (R01–R08, C01–C08, D1–D5, H1–H6) n'a été modifié. Aucune donnée chiffrée n'a été ajoutée.

---

## 2. Rapport corrigé

Le texte intégral, partie par partie et avec tous les tableaux, se trouve dans `Credit_Horizon_Rapport_Final.md`. La version mise en page est `Credit_Horizon_Rapport_Final.pdf`.

| Partie | Pages (PDF) |
|---|---|
| Page de garde | 1 |
| Résumé exécutif | 2 |
| Sommaire | 3 |
| Introduction | 4 |
| 1. Présentation de l'organisation et méthode | 5–6 |
| 2. Analyse des risques | 7–8 |
| 3. Gouvernance | 9–11 |
| 4. Diagnostic du contrôle interne | 12 |
| 5. Plan d'amélioration | 13–16 |
| Conclusion et décisions attendues | 17 |
| Références bibliographiques | 18 |
| Annexes A à E | 19–26 |

---

## 3. Note de décision (texte de `Credit_Horizon_Note_de_decision.pdf`)

**À :** Directeur général de Crédit Horizon · **De :** Fatima Zahrae Chakib et Inass Mouichou, groupe [À COMPLÉTER] · **Date :** décembre 2026

### Encadrer la croissance du crédit sans la freiner

**En bref.** Nous voulons accorder plus de crédits, mais aujourd'hui personne ne sait exactement qui a le droit de les autoriser. Des dossiers incomplets passent et les erreurs ne sont pas notées. Si rien ne change, les impayés augmenteront dans quelques mois, quand il sera trop tard pour corriger. Trois décisions simples, à prendre dans les trois prochaines semaines, suffisent à reprendre la main.

**Trois faiblesses**

1. **Personne n'est clairement responsable de l'autorisation des crédits.** Un crédit peut être accordé par une personne qui n'en a pas le pouvoir, ou par celle qui a monté le dossier (R07, critique).
2. **La pression sur les volumes passe avant la qualité.** L'avis des risques peut être ignoré sans trace et des dossiers incomplets sont acceptés (R03, critique ; R01, élevé).
3. **Les anomalies ne sont pas suivies.** Aucun registre ne recense les dossiers incomplets, les dérogations ou les erreurs (R08, élevé).

**Trois actions prioritaires**

| N° | Action | Responsable | Échéance |
|---|---|---|---|
| 1 | Signer une matrice des délégations : seuls la DG ou le comité de crédit autorisent un crédit, dans des limites écrites | Directeur général | Semaines 1–2 |
| 2 | Rendre obligatoire la liste des pièces : un dossier incomplet n'est pas présenté à la décision | Directeur commercial et directeur des risques | Semaines 1–2 |
| 3 | Deux signatures par crédit (avis des risques puis autorisation), rôles séparés, registre des anomalies revu chaque mois | Directeur général et directeur des risques | Semaines 2–3 |

**Ce que cela change.**

- Chaque crédit a un décideur identifié et une trace écrite.
- La fonction risques devient une étape obligatoire et rapide.
- La direction suit chaque mois trois indicateurs simples : la part des dossiers complets, les décisions conformes et les anomalies ouvertes.

Ces mesures ne demandent ni outil coûteux ni recrutement.

**Notre recommandation : prendre ces trois décisions maintenant.** La croissance reste l'objectif ; il s'agit seulement de fixer, par écrit, qui décide et sur quelles pièces.

---

## 4. Contenu du classeur Excel (`Credit_Horizon_Registre_Risques.xlsx`)

Les valeurs ont été vérifiées après recalcul dans LibreOffice.

### Onglet « Registre » (lignes 2 à 9)

| Col. | Contenu | Formule (ligne 2) |
|---|---|---|
| A–E | ID, risque, catégorie, causes, conséquences | saisie |
| F, G | P, G | saisie (5, 3 pour R01, etc.) |
| H | Criticité | `=F2*G2` |
| I | Niveau | `=IF(H2>=16,"Critique",IF(H2>=10,"Élevé",IF(H2>=5,"Modéré","Faible")))` |
| J, K | Responsable, contrôles associés | saisie |
| L | Justification | `="P="&F2&" : "&Justifications!C2&" G="&G2&" : "&Justifications!E2` |
| M | Clé de tri technique (départage des ex æquo) | `=H2-ROW()/1000` |

Une mise en forme conditionnelle colore H et I selon les seuils : vert de 1 à 4, jaune de 5 à 9, orange de 10 à 15, rouge de 16 à 25.

Valeurs obtenues :

| ID | P | G | Criticité | Niveau |
|---|---|---|---|---|
| R01 | 5 | 3 | 15 | Élevé |
| R02 | 4 | 3 | 12 | Élevé |
| R03 | 4 | 5 | 20 | Critique |
| R04 | 3 | 3 | 9 | Modéré |
| R05 | 3 | 4 | 12 | Élevé |
| R06 | 2 | 5 | 10 | Élevé |
| R07 | 4 | 4 | 16 | Critique |
| R08 | 4 | 3 | 12 | Élevé |

### Onglet « Cartographie »

La matrice 5 × 5 a P de 5 à 1 en lignes et G de 1 à 5 en colonnes. Chaque case contient une formule matricielle qui liste les risques situés à ce croisement :

`=TEXTJOIN(", ",TRUE,IF((Registre!$F$2:$F$9=$B4)*(Registre!$G$2:$G$9=C$3),Registre!$A$2:$A$9,""))&CHAR(10)&"("&$B4*C$3&")"`

Une mise en forme conditionnelle colore chaque case selon `$B4*C$3`. Un compteur par niveau utilise `=COUNTIF(Registre!$I$2:$I$9,"Critique")`.

Résultat :

| P \ G | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| 5 | | | R01 (15) | | |
| 4 | | | R02, R08 (12) | R07 (16) | R03 (20) |
| 3 | | | R04 (9) | R05 (12) | |
| 2 | | | | | R06 (10) |
| 1 | | | | | |

Compteurs : 2 critiques, 5 élevés, 1 modéré, 0 faible, soit 8 risques.

### Onglet « Classement »

Chaque ligne est retrouvée par `=INDEX(Registre!$A$2:$A$9,MATCH(LARGE(Registre!$M$2:$M$9,$A2),Registre!$M$2:$M$9,0))`.

Ordre obtenu :

1. R03 (20)
2. R07 (16)
3. R01 (15)
4. R02 (12)
5. R05 (12)
6. R08 (12)
7. R06 (10)
8. R04 (9)

### Onglet « Justifications »

Pour chaque risque, l'onglet donne :

- P et G, liés au registre (`=Registre!F2`) ;
- la justification de P et la justification de G ;
- la base de la cotation : « fait du cas » pour R01, R02, R03, R07 et R08, « hypothèse à vérifier » pour R04, R05 et R06.

Il rappelle aussi les échelles et la règle de cotation.

---

## 5. Plan de la présentation orale

La présentation compte 12 diapositives pour 12 minutes. **FZC** = Fatima Zahrae Chakib, **IM** = Inass Mouichou. La parole est répartie à égalité : environ 6 minutes chacune.

| N° | Titre | Message clé | Contenu | Oratrice | Durée |
|---|---|---|---|---|---|
| 1 | Crédit Horizon : croître sans dégrader le portefeuille | Le sujet relie gouvernance de l'octroi et risque de crédit | Titre, noms, groupe, encadrante | FZC | 0:30 |
| 2 | Le cas et la problématique | Cinq faits, une question | D1 à D5 ; problématique ; cas fictif, aucune donnée chiffrée | FZC | 1:00 |
| 3 | Méthode | Qualitative, traçable, sans PD/LGD | 5 étapes ; faits / hypothèses H1–H6 / propositions ; échelles P et G ; seuils | FZC | 1:00 |
| 4 | Huit risques | Quatre de crédit, deux de liquidité, deux opérationnels | Registre résumé (ID, risque, P, G, P × G, contrôle) | FZC | 1:00 |
| 5 | Cartographie | Deux risques critiques : R03 et R07 | Matrice 5 × 5 ; chaîne R07 → R01 → R02 → R03 ; boucle vers la liquidité | FZC | 1:15 |
| 6 | Gouvernance actuelle → proposée | Aujourd'hui, personne n'autorise clairement | Figure 3.1 commentée : 4 changements | IM | 1:15 |
| 7 | RACI | Un seul responsable final par décision | Activités clés : vérification (risques), autorisation (DG / comité), décaissement (finance) ; séparation des rôles | IM | 1:00 |
| 8 | Diagnostic COSO | Environnement et activités de contrôle insuffisants | Tableau des 5 composantes ; 7 constats, 2 mixtes, 8 hypothèses ; BAM/AMMC sous condition (H2) | IM | 1:00 |
| 9 | Charte et contrôles | Ce qui ne se négocie jamais | 3 niveaux d'acceptation ; 8 contrôles ; grille de vérification et règle de blocage | IM | 1:15 |
| 10 | Recommandations et plan d'action | Commencer par l'octroi | 8 recommandations ; plan P1 / P2 / P3 sur 12 semaines ; indicateurs | IM | 1:00 |
| 11 | Décisions attendues de la direction | Trois décisions en trois semaines | Délégations (DG, sem. 1–2) ; checklist et blocage (commercial et risques, sem. 1–2) ; double validation et registre (DG et risques, sem. 2–3) | FZC | 1:00 |
| 12 | Conclusion | Encadrer la croissance plutôt que la freiner | Réponse à la problématique ; limites (statut, cotations qualitatives) ; questions | FZC et IM | 0:45 |

**Préparation aux questions.** Chacune doit pouvoir justifier toute cotation P et G (annexe A) et expliquer le choix de ne pas utiliser de PD/LGD. Il faut aussi pouvoir dire pourquoi les textes de Bank Al-Maghrib ne sont pas présumés applicables (H2).

---

## 6. Auto-vérification

| Consigne | Respectée | Où |
|---|---|---|
| Corps de 12 à 16 pages, hors annexes | Oui (14 pages) | p. 4 à 17 |
| Strictement qualitatif, sans PD/LGD | Oui | § 1.2, § 5.1 ; ancienne annexe G supprimée |
| Hypothèses signalées comme telles | Oui | Tableau 1.2 ; mentions « hyp. » et « à vérifier » partout |
| A4, 11 pt, tableaux ≥ 10 pt, interligne 1,15–1,5 | Oui (11 pt, tableaux 10 pt, interligne 1,3) | Ensemble du document |
| Tableaux titrés et numérotés, pages numérotées | Oui | Tableaux 1.1 à E.1 ; figures 2.1 et 3.1 |
| Bibliographie APA 7 homogène | Oui | p. 18 |
| Circulaire BAM 4/W/2018 traitée | Oui (retirée) | Références |
| Page de garde avec sujet, noms, groupe, filière, année | Oui, le groupe reste à compléter | p. 1 |
| « VERSION CONDENSÉE » retirée ; date décembre 2026 | Oui | p. 1 |
| Résumé exécutif d'une page : problématique, 3 puces, 3 à 5 recommandations avec responsables | Oui (5 recommandations) | p. 2 |
| Plan imposé, dans l'ordre | Oui | Sommaire, p. 3 |
| Cadre théorique supprimé : 4–6 lignes sur les référentiels, 3–4 lignes sur les textes marocains | Oui | § 1.3 ; § 4.2 |
| Remerciements, abstract et mots-clés supprimés | Oui | – |
| Thèse « pas une fatalité » au plus 2 fois | Oui (2) | Introduction ; conclusion |
| Schéma de gouvernance actuel → proposé, avec légende | Oui | Figure 3.1, p. 10 |
| Registre avec « Mesure de contrôle associée » | Oui | Tableau 2.1 ; annexe A |
| Grille de vérification en tableau, avec règle de blocage | Oui | Tableau 5.3 |
| Aucune mention de « version intégrale » | Oui | – |
| Annexes A à E conformes ; pas de PD, LGD, IFRS 9, stress test ni données SBA | Oui | p. 19 à 26 |
| Annexe D cohérente avec le RACI ; autorisation sous DG / comité (A/R) | Oui | Tableau D.1, ligne 7 |
| Encadré « Décisions attendues » : 3 décisions, responsable, échéance, cohérentes avec P1 | Oui | Conclusion, p. 17 ; tableau 5.5 |
| Chaque risque couvert par au moins 1 contrôle et 1 recommandation | Oui | Tableaux 2.1, 5.2, 5.4 |
| Chaque activité du RACI a exactement un A | Oui (vérifié par script : 14 sur 14) | Tableau 3.2 |
| Numérotation séquentielle des tableaux et figures | Oui | Ensemble du document |
| Sommaire conforme aux pages réelles | Oui (calculé automatiquement) | p. 3 |
| En-têtes indiquant la bonne partie | Oui | Ensemble du document |
| Valeurs P, G, P × G et identifiants inchangés | Oui | Registre et Excel |
| Aucune donnée chiffrée inventée | Oui | – |
| Note de décision d'une page | Oui | `Credit_Horizon_Note_de_decision.pdf` |
| Excel : registre, cartographie 5 × 5 colorée, classement, justifications, formules `=P*G` et SI | Oui | `Credit_Horizon_Registre_Risques.xlsx` |
| Plan d'oral : 10 à 12 diapositives, 12 minutes, répartition de la parole | Oui (12 diapositives) | Section 5 ci-dessus |
| Numéro de groupe | **Non, à compléter** | Page de garde ; note de décision |

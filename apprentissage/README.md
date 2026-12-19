# Finance & IA — plateforme d’apprentissage personnelle

Plateforme 100 % statique, entièrement en français, pour maîtriser la finance, l’IA et l’IA appliquée à la finance.
22 matières en 5 blocs (+ préparation aux entretiens). La matière 17 « Machine learning appliqué à la finance » est entièrement rédigée (7 leçons) et sert de modèle de qualité.

Chaque leçon contient obligatoirement : une **vidéo animée** (7 à 9 scènes, voix off), des **exercices corrigés** (3 ou 4, avec indices et solutions) et un **QCM de 10 questions**.

- **Pile technique** : React 19 + Vite + TypeScript, Tailwind CSS, MDX (une leçon = un fichier), KaTeX, Mermaid, Prism, Pyodide (exécution Python dans le navigateur, chargée au premier clic).
- **Données** : jeux CSV fictifs dans `public/data/` (Banque Zénata à Casablanca, Boughaz Industrie à Tanger).
- **Progression** : stockée dans le navigateur (`localStorage`, clé `fz-progress-v1`) — leçons terminées, scores QCM, exercices réussis, vidéos vues, série de jours.

---

## 1. Lancer le projet

Prérequis : Node.js 20 ou plus récent (et Python 3 avec pandas / scikit-learn pour les scripts de vérification).

```bash
cd apprentissage
npm install
npm run dev          # http://localhost:5173
```

Autres commandes :

| Commande | Rôle |
|---|---|
| `npm run build` | vérifie les types (`tsc -b`) puis construit le site dans `dist/` |
| `npm run preview` | sert le site construit (`dist/`) en local |
| `npm run check` | contrôle la complétude de chaque leçon (objectifs, 7–9 scènes, 3–4 exercices avec 2 indices, 10 questions × 4 options expliquées, ordre des sections…) |
| `npm run verify:python` | exécute **tous** les blocs ```` ```python ```` des leçons et compare leur sortie au bloc ```` ```output ```` qui suit |
| `npm run data` | régénère les jeux de données fictifs (`scripts/generate_data.py`, graines fixes) |

Avant chaque publication : `npm run check && npm run verify:python && npm run build`.

## 2. Déployer

Le site est statique : il suffit de servir le dossier `dist/`. Les fichiers de réécriture pour le routage côté client sont déjà fournis.

**Vercel** : importer le dépôt, définir *Root Directory* = `apprentissage`. Vercel détecte Vite (build `npm run build`, sortie `dist`). `vercel.json` renvoie toutes les routes vers `index.html`.

**Netlify** : *Base directory* = `apprentissage`, commande `npm run build`, dossier publié `apprentissage/dist`. `netlify.toml` et `public/_redirects` gèrent les routes.

**Sous-dossier** (ex. GitHub Pages) : construire avec `npx vite build --base=/mon-sous-dossier/` ; le routeur et les liens utilisent `import.meta.env.BASE_URL`.

## 3. Organisation des fichiers

```
apprentissage/
├── public/data/                  jeux de données CSV (fictifs)
├── scripts/                      génération des données, contrôles de contenu et de code
├── src/
│   ├── content/<matiere>/<chapitre>.mdx   une leçon par fichier
│   ├── content/_modele/lecon-modele.mdx   gabarit à copier (ignoré par le site)
│   ├── data/curriculum.ts        matières, chapitres, blocs, couleurs
│   ├── data/formulas.ts, glossary.ts, interview.ts, labo.ts
│   ├── components/mdx/           encadrés, exercices, formules, schémas
│   ├── components/video/         lecteur vidéo, scènes, graphiques animés
│   ├── components/quiz/          QCM
│   ├── pages/                    tableau de bord, matière, leçon, révision, formulaire, glossaire, labo, entretiens
│   └── lib/                      chargement des leçons, progression, voix, Pyodide, recherche
└── remark-heading-id.ts          identifiants de titres {/* #id */}
```

## 4. Ajouter une leçon à partir du gabarit

1. Vérifie que la matière et le chapitre existent dans `src/data/curriculum.ts` (`id` de la matière, `slug` du chapitre).
2. Copie le gabarit :
   ```bash
   cp src/content/_modele/lecon-modele.mdx src/content/<id-matiere>/<slug-chapitre>.mdx
   ```
3. Remplis les exports : `meta` (titre, durée, 1 à 3 objectifs, idée en une phrase), `video`, `exercises`, `formulas`, `quiz`, `interview`, `glossary`.
4. Rédige le corps dans cet ordre exact, avec ces identifiants :
   `## 📘 Définitions {/* #definitions */}` → `## 🗺️ Schéma {/* #schema */}` → `## 🧮 Formules {/* #formules */}` → `## 🔢 Exemple chiffré pas à pas {/* #exemple */}` → `## ⚠️ Pièges fréquents {/* #pieges */}` → `## ✅ 5 notions à retenir {/* #retenir */}` → `## ✏️ Exercices pratiques {/* #exercices */}`.
   Les objectifs, l’idée, la vidéo, le QCM, les questions d’entretien, le glossaire et le bouton « Marquer comme terminée » sont ajoutés automatiquement par la page.
5. Lance `npm run check && npm run verify:python`, puis `npm run dev` pour relire la leçon. La leçon apparaît d’elle-même dans la matière, la recherche, la révision, le formulaire et le glossaire.

**Composants disponibles dans une leçon** : `<Definition>`, `<EnClair>`, `<Piege>`, `<Entretien>`, `<ARetenir>`, `<EnPython>`, `<FormuleLibre>`, `<Highlight color="rose">` (surligneur), `<Formule id="…" />`, `<Graphique spec={{…}} caption="…" />`, `<Exercise>` / `<Enonce>` / `<Indice>` / `<Solution>`, et les schémas `<SchemaSigmoide>`, `<MatriceConfusion>`, `<SchemaDecoupage>`, `<SchemaArbre>`. Un bloc ```` ```mermaid ```` est rendu en diagramme.

## 5. Écrire une vidéo

`export const video = { title, scenes: [...] }` avec **7 à 9 scènes** (environ 2 minutes). Chaque scène a un `title` et un texte `say` lu par la synthèse vocale du navigateur (meilleure voix fr-FR disponible). Le texte est découpé en phrases ; la scène attend la fin de la dernière phrase. Sans voix disponible, le lecteur bascule automatiquement en sous-titres minutés.

| Type | Champs | Usage |
|---|---|---|
| `title` | `subtitle` | ouverture |
| `bullets` | `bullets: string[]` | idées clés, récapitulatif |
| `formula` | `steps: { tex, note? }[]` | calcul affiché étape par étape (KaTeX) |
| `timeline` | `points: { label, value? }[]`, `flows: { from, to, label, kind: 'actualisation' \| 'capitalisation' }[]` | flux dans le temps, flèches d’actualisation / capitalisation |
| `compare` | `left`, `right` : `{ label, value, format?: 'pct' \| 'mad' \| 'num' \| 'eur', decimals? }`, `verdict` | deux chiffres qui défilent + verdict |
| `chart` | `chart: ChartSpec`, `caption?` | graphiques animés (voir ci-dessous) |
| `code` | `code`, `output?` | code tapé ligne par ligne, puis résultat |
| `pipeline` | `steps: { label, detail? }[]` | données → variables → modèle → évaluation → explication → décision |

Graphiques (`ChartSpec.kind`) : `bar`, `line`, `distribution` (lois normales + seuil), `waterfall` (budget vs réalisé, décomposition SHAP), `forecast` (prévision vs réel avec intervalle), `frontier` (frontière efficiente), `roc`, `scatter` (segments + centres). Les types exacts sont dans `src/lib/types.ts`.

Règles de rédaction :
- **`say` est écrit comme on parle** : aucun symbole (`%`, `+`, `=`, `/`, `×`, `<`, `>`, `$`, `\`). Écris « vingt et un virgule trois pour cent ». `npm run check` refuse les symboles.
- La vidéo reprend **l’exemple chiffré de la leçon, avec les mêmes nombres**.
- Chaque animation est une fonction pure du temps `t ∈ [0, 1]` de la scène : pour un nouveau type, ajoute-le dans `src/components/video/Scenes.tsx` sans état interne.

Raccourcis du lecteur : espace / K (lecture), ← → / J L (scène précédente / suivante), M (muet), C (sous-titres), F (plein écran).

## 6. Ajouter un exercice et un jeu de données

**Exercice** : déclare-le dans `export const exercises` (`id`, `title`, `kind` parmi `calcul`, `cas`, `python`, `excel`, `daf`, `level` 1 à 4, `dataset?`), puis écris dans le corps :

```mdx
<Exercise id="ex3">
<Enonce>…</Enonce>
<Indice>Premier indice</Indice>
<Indice>Second indice, plus précis</Indice>
<Solution>
Solution détaillée, code commenté et résultat attendu.
</Solution>
</Exercise>
```

Pour un exercice Python, mets le code dans un bloc ```` ```python ```` immédiatement suivi d’un bloc ```` ```output ```` contenant la sortie **exacte** : `npm run verify:python` l’exécute et compare. Les blocs d’une même leçon partagent leurs variables (comme dans le navigateur) : un second bloc peut réutiliser les résultats du premier. Le bouton « Exécuter » charge Pyodide (numpy, pandas, scikit-learn) au premier clic ; les bibliothèques `shap`, `xgboost`, `lightgbm` et `streamlit` n’y sont pas disponibles : indique-le dans l’énoncé.

**Jeu de données** :
1. Ajoute sa génération dans `scripts/generate_data.py` (graine fixe, données fictives), puis `npm run data`.
2. Déclare-le dans `src/data/labo.ts` (`DATASETS` : fichier, titre, propriétaire fictif, nombre de lignes, cible, colonnes) pour qu’il apparaisse dans le Labo.
3. Dans le code Python, lis-le avec `pd.read_csv("data/mon_fichier.csv")` : le même chemin fonctionne dans Pyodide et dans `verify:python`.

## 7. Pièges de syntaxe MDX

- **Identifiants de titres** : écris `## Titre {/* #mon-id */}`. La forme `{#mon-id}` est interprétée comme une expression JavaScript et casse la compilation.
- **Accolades et chevrons dans le texte** : `{` ouvre une expression et `<` une balise. Dans le texte courant, écris `&lt;` ou reformule ; dans une formule KaTeX, préfère `\lt` et `\gt` (ou `\leq`, `\geq`).
- **Antislashs dans les exports** : dans une chaîne JavaScript (`tex: '…'`), double-les : `'\\frac{a}{b}'`. Dans le corps Markdown, un seul suffit : `$\frac{a}{b}$`.
- **Décimales en KaTeX** : écris `0{,}75`, sinon KaTeX ajoute une espace après la virgule.
- **Markdown dans un composant** : laisse une ligne vide après la balise ouvrante et avant la balise fermante (`<EnClair>` + ligne vide + tableau + ligne vide + `</EnClair>`), sinon le tableau ou la liste n’est pas interprété.
- **Commentaires** : en dehors d’un export, utilise `{/* … */}` ; un `//` isolé devient du texte. Dans un export, les commentaires `//` sont permis à l’intérieur des crochets.
- **Une ligne vide** sépare chaque `export const` du suivant et du corps.
- **Apostrophes** : dans les chaînes entre `'…'`, utilise l’apostrophe typographique `’` ou échappe `\'`.

---

Contenu fictif à visée pédagogique : les entités « Banque Zénata » et « Boughaz Industrie », les clients et les chiffres des jeux de données sont inventés.

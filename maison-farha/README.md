# Maison Farha — plateforme événementielle

Plateforme web de Maison Farha (Tanger) : présentation des services, création guidée d’événement en 9 étapes, simulateur de budget relié aux tarifs administrables, personnalisation avec aperçu, demandes de devis, espace client, Farha Assistant et tableau de bord d’administration.
Interface en **français, arabe, darija marocaine et anglais**, avec un vrai affichage de droite à gauche (RTL) pour l’arabe et la darija.

Architecture, parcours, données et choix de design : voir [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Démarrage

Prérequis : **Node.js 22.13 ou plus récent** (la base SQLite intégrée `node:sqlite` est utilisée, aucun serveur de base de données à installer).

```bash
npm install
npm run admin:create -- admin@votre-domaine.ma "un-mot-de-passe-solide" "Votre nom"
npm start
```

Le site est alors disponible sur http://localhost:3000 et l’administration sur http://localhost:3000/admin.
Au premier lancement, la base `data/farha.db` est créée et remplie avec le catalogue de départ (catégories, prestations, options de personnalisation, styles, FAQ).

## Démo autonome (sans installation)

```bash
npm run build:demo
```

Produit `dist/maison-farha-demo.html` : un seul fichier qui s’ouvre d’un double-clic. Le vrai code du serveur y tourne dans le navigateur (SQLite en WebAssembly) et les données restent dans ce navigateur. Administration : `admin@demo.farha` / `demo-admin-2026`. Pas d’envoi d’images ni d’IA dans la démo ; c’est un outil de test, pas la version à mettre en ligne.

## Variables d’environnement

| Variable | Rôle | Défaut |
|---|---|---|
| `PORT`, `HOST` | Adresse d’écoute | `3000`, `0.0.0.0` |
| `DATA_DIR` | Dossier de la base SQLite et des images envoyées | `./data` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Crée un compte administrateur au démarrage s’il n’existe pas (mot de passe ≥ 10 caractères) | — |
| `COOKIE_SECURE=1` | Cookie de session réservé à HTTPS (à activer en production) | désactivé |
| `TRUST_PROXY=1` | Lire l’IP client dans `X-Forwarded-For` (derrière un proxy/hébergeur) | désactivé |
| `ANTHROPIC_API_KEY` | Active les réponses libres de Farha Assistant (IA). Clé lue **uniquement côté serveur** | — |
| `FARHA_AI=0` | Désactive l’IA même si une clé est présente | — |
| `FARHA_AI_MODEL` | Identifiant du modèle Claude utilisé par l’assistant (voir la documentation Anthropic) ; requis avec la clé pour activer l’IA | — |

Aucune clé ni information confidentielle n’est envoyée au navigateur.

## Tests

```bash
npm test          # tests de l’API (17 scénarios : catalogue, projets, devis, comptes, admin, sécurité)
npm run test:e2e  # parcours complet dans un navigateur (Playwright + Chromium requis)
```

Le test de bout en bout couvre : accueil en 4 langues et RTL, configurateur complet jusqu’à l’envoi du devis, espace client, assistant guidé, bouton WhatsApp non configuré, connexion admin, changement de statut, note interne vs réponse visible, modification d’un prix, réglage du numéro WhatsApp, affichage mobile en arabe.
Les deux suites utilisent une base temporaire et ne touchent pas `data/`.

## Mise en ligne

L’application a besoin d’un hébergement **Node.js avec un disque persistant** (VPS, Render, Railway, Fly.io…) : GitHub Pages ne peut pas l’exécuter.

**Render (fichiers prêts)** : le `render.yaml` à la racine du dépôt et le `Dockerfile` de ce dossier décrivent le service (Docker, disque persistant de 1 Go monté sur `/var/data`, HTTPS). Sur render.com : *New → Blueprint*, choisir ce dépôt, puis renseigner `ADMIN_EMAIL` et `ADMIN_PASSWORD`. Le disque persistant nécessite une offre payante (plan *Starter*) : sans lui, les devis et réglages seraient effacés à chaque redémarrage.
Streamlit Cloud ne convient pas : il n’exécute que des applications Python.
En production : `COOKIE_SECURE=1`, HTTPS obligatoire, `TRUST_PROXY=1` si un proxy est devant l’application, et sauvegarde régulière du dossier `DATA_DIR`.

## Ce qui reste à renseigner ou à connecter

Rien n’a été inventé : les éléments ci-dessous doivent être fournis par Maison Farha.

- **Tarifs** : toutes les prestations, options et packs sont créés **sans prix**. Tant qu’un tarif n’est pas saisi dans l’administration, le site affiche « Prix à confirmer » et la demande de devis reste possible. Le tableau de bord indique le nombre de prestations sans prix.
- **Numéro WhatsApp, e-mail, téléphone, Instagram** : à saisir dans *Administration → Paramètres*. Tant que le numéro WhatsApp est vide, les boutons WhatsApp expliquent qu’il sera bientôt disponible et proposent le formulaire de contact.
- **Photos** : les visuels actuels sont des illustrations provisoires marquées « Visuel provisoire ». Les vraies photos s’ajoutent depuis l’administration (JPEG, PNG ou WebP, 6 Mo maximum).
- **Partenaires** : aucun partenaire n’est pré-rempli ; les prestations « partenaire » (beauté, photo/vidéo…) sont signalées comme telles sans nom.
- **Textes provisoires** : descriptions de prestations, packs, inspirations et FAQ sont des propositions modifiables dans l’administration, en 4 langues.
- **IA de Farha Assistant** : sans `ANTHROPIC_API_KEY` et `FARHA_AI_MODEL`, l’assistant fonctionne en mode guidé (questions une par une, idées, budget, résumé, FAQ, passage à l’équipe). Avec une clé, il répond aussi aux questions libres, sans jamais inventer de prix ni confirmer une réservation.
- **Non inclus dans cette version** : notifications par e-mail/SMS (aucun serveur d’envoi configuré — les demandes apparaissent dans l’administration), paiement en ligne, génération d’images et 3D.

## Choix à connaître

- Le compte client est **facultatif** : un projet est enregistré sur l’appareil (jeton secret) et peut être rattaché à un compte plus tard.
- L’interface d’administration est en **français** (outil interne) ; tous les contenus visibles par les clientes se saisissent en 4 langues.
- Une demande de devis n’est **jamais présentée comme une réservation** : seul le passage au statut « Confirmé » par l’équipe la confirme.

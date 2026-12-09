# Maison Farha — Architecture et conception (MVP)

Ce document répond à la « méthode de travail » du cahier des charges : architecture, pages et navigation,
parcours client, données, design. Il décrit ce qui est **réellement implémenté** dans ce dossier.

---

## 1. Architecture technique

```
Navigateur (SPA légère, JS natif, sans build)
  ├─ public/index.html            coquille unique, routes en History API
  ├─ public/js/app.js             routeur, en-tête, pied de page, langue, WhatsApp
  ├─ public/js/pages/*.js         pages (accueil, services, configurateur, galerie, compte, contact, admin)
  ├─ public/js/assistant.js       Farha Assistant (moteur guidé + mode IA optionnel)
  ├─ public/js/locales/*.js       fr · ar · dar (darija) · en
  └─ shared/pricing.js            moteur d'estimation (le MÊME fichier côté serveur et côté navigateur)
        │  fetch JSON (cookies httpOnly, en-tête anti-CSRF)
        ▼
Serveur Node.js ≥ 22.13 (aucun framework)
  ├─ server/index.js              serveur HTTP, fichiers statiques, en-têtes de sécurité
  ├─ server/lib/http.js           routeur, lecture JSON, cookies, limitation de débit, erreurs
  ├─ server/lib/auth.js           mots de passe (scrypt), sessions (jeton aléatoire, haché en base)
  ├─ server/routes/public.js      catalogue, paramètres publics, contact
  ├─ server/routes/projects.js    projets clients, estimation serveur, demandes de devis, suivi
  ├─ server/routes/account.js     inscription, connexion, espace client
  ├─ server/routes/admin.js       tableau de bord (CRUD, devis, statuts, notes, images)
  ├─ server/routes/assistant.js   mode IA de Farha Assistant (Claude, clé côté serveur uniquement)
  └─ server/db.js + seed.js       schéma SQLite (node:sqlite), migrations, contenu initial SANS prix
        ▼
data/farha.db (SQLite, fichier unique)   data/uploads/ (images téléversées)
```

Choix clés :
- **Zéro framework, une seule dépendance** (`@anthropic-ai/sdk`, utilisée uniquement si une clé est configurée).
  Le serveur démarre avec `npm start`, sans compilation ; la base est un fichier SQLite facile à sauvegarder.
- **Le calcul d'estimation est partagé** (`shared/pricing.js`) : le navigateur l'utilise pour le total en direct,
  le serveur le recalcule pour chaque sauvegarde et chaque demande de devis (le client ne peut pas imposer un prix).
- **Aucun prix inventé** : le contenu initial ne contient aucun tarif. Tant qu'un tarif est vide, le site affiche
  « Prix à confirmer » et la demande de devis reste possible.
- **Séparation des données** : les routes `/api/admin/*` exigent le rôle `admin` ; un projet n'est lisible que par
  son propriétaire (compte) ou par le détenteur de son jeton secret (projet anonyme sur l'appareil).

## 2. Pages et navigation

| Route | Contenu |
|---|---|
| `/` | Accueil : promesse, bouton « Créer mon événement », événements, étapes, services, inspirations, contact |
| `/services` | Les 6 catégories et leurs prestations (prix ou « Prix à confirmer », Maison Farha / partenaire) |
| `/creer` | Configurateur en 9 étapes + simulateur de budget en direct |
| `/inspirations` | Galerie filtrable (événement, thème, couleurs), enregistrement des favoris |
| `/contact` | Formulaire de contact + WhatsApp |
| `/compte` | Connexion / inscription, projets, estimations, demandes de devis et réponses, favoris |
| `/admin` | Tableau de bord privé (rôle administrateur) |

En-tête : logo, Services, Inspirations, Créer mon événement, Contact, Mon espace, sélecteur de langue.
Flottants : Farha Assistant (bas, côté fin de lecture) et WhatsApp.

## 3. Parcours client « Créer mon événement »

1. **Événement** — type de célébration.
2. **Informations** — date, ville, lieu, invités, précisions.
3. **Budget** — budget global (facultatif).
4. **Style** — thème, palette de couleurs, ambiance, style de décoration, inspirations.
5. **Prestations** — ajout / retrait libre par catégorie, quantités.
6. **Personnalisation** — modèles prédéfinis avec aperçu (gâteau, sablés, cadeaux invités…).
7. **Propositions** — variantes « Essentielle / Votre sélection / Prestige », packs, inspirations assorties.
8. **Récapitulatif** — tout le projet + estimation détaillée.
9. **Demande de devis** — coordonnées, consentement, envoi ; option d'envoi du récapitulatif par WhatsApp.

Le projet est enregistré automatiquement (localement et sur le serveur) : on peut revenir en arrière,
fermer la page, revenir plus tard. Aucun compte n'est exigé ; un compte permet de retrouver le projet
sur un autre appareil.

## 4. Simulateur de budget

- Modes de tarification par prestation : **forfait**, **par invité**, **par unité** (avec quantité minimale).
- Options de personnalisation : chaque valeur peut avoir un supplément ; une option marquée « influence le prix »
  dont le supplément n'est pas renseigné rend la ligne « à confirmer ».
- Dépassement de budget → suggestions calculées, jamais appliquées sans clic de la cliente :
  remplacement par une prestation de la même **famille** et de **niveau** inférieur (ex. fleurs naturelles → fleurs
  artificielles, buffet complet → formule essentielle), option moins coûteuse (taille de gâteau), quantité réduite.
- Mention systématique : estimation indicative ; le devis final dépend des disponibilités, quantités,
  prestataires et de la validation de Maison Farha.

## 5. Farha Assistant

- **Moteur guidé (toujours disponible, sans clé)** : accueil, questions une par une sur ce qui manque au projet,
  idées par type d'événement, explication de l'estimation, suggestions budget avec bouton « Appliquer »,
  récapitulatif, FAQ administrable, passage à un humain (WhatsApp / formulaire). Quatre langues.
- **Mode IA (optionnel)** : si `ANTHROPIC_API_KEY` est défini sur le serveur, les questions libres sont envoyées
  au modèle Claude avec le contexte du projet. La clé ne quitte jamais le serveur. L'IA ne peut rien modifier :
  elle conseille, la cliente décide.
- Règles : ne jamais confirmer une réservation, ne jamais inventer de prix, proposer un contact humain.

## 6. Données (SQLite)

| Table | Rôle |
|---|---|
| `categories` | 6 catégories de services (textes en 4 langues, ordre, actif) |
| `services` | prestations : catégorie, mode de prix, prix (nullable), unité, quantités, famille, niveau, prestataire (Maison Farha / partenaire), image, aperçu |
| `service_options`, `option_values` | personnalisation : type (choix, texte, date), rôle d'aperçu, supplément (nullable) |
| `event_types` | types d'événements |
| `style_options` | thèmes, palettes (couleurs), ambiances, styles de décoration |
| `inspirations` | galerie (événements, thèmes, palette, image ou visuel provisoire) |
| `packs`, `pack_items` | formules regroupant plusieurs prestations (prix nullable) |
| `partners` | partenaires externes et leurs prestations |
| `faqs` | réponses de Farha Assistant |
| `settings` | WhatsApp, e-mail, Instagram, adresse, texte de mentions… |
| `users`, `sessions` | comptes clientes et administrateurs, sessions |
| `projects` | projet de la cliente (JSON), estimation serveur, jeton secret haché |
| `quotes`, `quote_messages` | demandes de devis, statut, notes internes / réponses visibles par la cliente |
| `saved_inspirations` | favoris des clientes connectées |
| `contact_messages` | messages du formulaire de contact |

Statuts de devis : Nouvelle demande · En cours d'étude · Devis envoyé · En attente de confirmation · Confirmé · Terminé · Annulé.

## 7. Design

Palette : crème `#FBF7F2`, blanc cassé `#FFFDF9`, beige `#EFE6DA`, rose poudré `#EBCFC8`, champagne `#E9DCC3`,
doré discret `#B39256`, texte brun profond `#3B302B`.
Typographies : Cormorant Garamond (titres) + Jost (texte) ; en arabe et darija : Amiri (titres) + Tajawal (texte).
Cartes arrondies, ombres très douces, beaucoup d'espace, animations d'apparition discrètes (désactivées si
« réduire les animations » est demandé par le système). Mise en page RTL complète en arabe et darija.

Les photographies réelles ne sont pas fournies : chaque carte affiche un **visuel provisoire** (dégradé de la palette
+ pictogramme, libellé « Visuel provisoire ») jusqu'à ce que l'administrateur téléverse une photo.

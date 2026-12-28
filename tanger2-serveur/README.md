# Serveur sécurisé de la plateforme DPA

Petit serveur Node.js, sans dépendance, qui protège la plateforme « DPA Finance 360° » (Département financier DPA).

| Avant (page seule) | Avec ce serveur |
|---|---|
| Mots de passe vérifiés dans le navigateur, empreintes visibles dans le code de la page | Mots de passe vérifiés par le serveur (PBKDF2-SHA256, 200 000 itérations, sel propre à chaque compte) |
| N'importe qui peut lire la page et contourner l'écran de connexion | La page n'est envoyée qu'après connexion, sans aucun mot de passe de démonstration |
| Données dans le navigateur de chaque personne (ou dans la base claude.ai) | Base partagée sur le serveur, droits d'écriture selon le rôle (jury et auditeur en lecture seule) |
| Verrouillage contournable en rechargeant la page | Verrouillage côté serveur : 5 échecs par compte et par adresse IP (délai doublé à chaque récidive), blocage de l'adresse après 20 échecs en 15 minutes |
| Pas de trace côté serveur | Journal `donnees/journal-serveur.log` : connexions, échecs, écritures (qui, quoi, quand) |

Autres protections :
- cookie de session `HttpOnly`, `SameSite=Strict`, `Secure` derrière HTTPS (tunnel Cloudflare) ;
- session fermée après 30 minutes d'inactivité et au bout de 10 heures ;
- requête refusée si elle vient d'un autre site (en-tête obligatoire et contrôle de l'origine) ;
- en-têtes de sécurité : CSP, `X-Frame-Options: DENY`, `nosniff` ;
- la piste d'audit ne peut être ni modifiée ni effacée ;
- le serveur écoute seulement sur la machine (`127.0.0.1`) : l'accès extérieur passe par le tunnel.

Les comptes sont dans `utilisateurs.json`. Ce fichier n'est jamais publié : il est exclu par `.gitignore`. L'application Streamlit `tanger2-app` lit ce même fichier, ce qui donne les mêmes identifiants pour les deux applications.

## Commandes

```bash
node serveur.mjs init                          # crée les 10 comptes, mots de passe aléatoires affichés une seule fois
node serveur.mjs motdepasse comptable          # change un mot de passe (10 caractères minimum, majuscule, minuscule, chiffre)
node serveur.mjs ajouter prenom.nom comptable "Prénom Nom"
node serveur.mjs supprimer prenom.nom
node serveur.mjs liste
node serveur.mjs --page ~/DPA-Plateforme/index.html --port 5173   # démarre le serveur
node --test                                    # tests automatiques
```

Rôles possibles : admin, lecteur, superviseur, comptable, stagiaire, analyste, controleur, interne, auditeur, rh.

## Installation sur le Mac (à la place de Vite)

1. Arrêter l'ancien démarrage automatique :
   `launchctl unload ~/Library/LaunchAgents/com.dpa.plateforme.plist`
2. Créer le dossier et y placer `serveur.mjs` et `connexion.html` :
   `mkdir -p ~/DPA-Plateforme/serveur && mv ~/Downloads/serveur.mjs ~/Downloads/connexion.html ~/DPA-Plateforme/serveur/`
3. Remplacer la page par la dernière version, en gardant l'ancienne :
   `cp ~/DPA-Plateforme/index.html ~/DPA-Plateforme/index-ancien.html && mv ~/Downloads/index.html ~/DPA-Plateforme/index.html`
4. Créer les comptes, puis noter les mots de passe affichés :
   `cd ~/DPA-Plateforme/serveur && node serveur.mjs init`
5. Essayer : `node serveur.mjs --page ~/DPA-Plateforme/index.html`, puis ouvrir http://localhost:5173. Arrêter avec Ctrl + C.
6. Démarrage automatique :
   `sed -e "s#__HOME__#$HOME#g" -e "s#__NODE__#$(which node)#g" ~/Downloads/com.dpa.plateforme.plist > ~/Library/LaunchAgents/com.dpa.plateforme.plist && launchctl load ~/Library/LaunchAgents/com.dpa.plateforme.plist`

Le tunnel Cloudflare n'a pas besoin d'être modifié : il vise toujours `localhost:5173`.

## Limites

- Les sessions sont gardées en mémoire. Un redémarrage du serveur oblige donc chacun à se reconnecter.
- La base est un fichier JSON adapté à une petite équipe, pas à des milliers d'utilisateurs.
- Sauvegardez régulièrement le dossier `donnees/`.
- Les versions publiques (GitHub Pages, Vercel, lien claude.ai) restent des démonstrations avec connexion dans le navigateur. Les vraies données doivent passer par ce serveur.

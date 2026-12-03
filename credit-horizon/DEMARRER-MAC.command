#!/bin/bash
cd "$(dirname "$0")"
# Récupère la dernière version si le dossier vient de git
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Mise à jour depuis git..."
  git pull --ff-only || echo "Mise à jour impossible (modifications locales ?) : démarrage de la version actuelle."
fi
npm install
# Vide l'ancien cache pour afficher les dernières modifications
rm -rf .next
(sleep 10; open http://localhost:3000) &
npm run dev

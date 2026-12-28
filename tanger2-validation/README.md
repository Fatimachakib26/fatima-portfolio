# Validation indépendante des résultats

Compare le moteur JavaScript de la plateforme (`tanger2/index.html`) au moteur Python (`tanger2-app/model.py`,
réplique du modèle Excel), sur 3 montages × 8 situations × 8 indicateurs.

```bash
node exporter_resultats.js   # extrait le moteur de la page et écrit resultats_plateforme.json
pip install numpy
python valider.py            # attendu : 192/192 valeurs identiques
```

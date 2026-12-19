"""
Génère les jeux de données FICTIFS utilisés dans les exercices (public/data).
Graine fixe : relancer ce script redonne exactement les mêmes fichiers.

  - credit_zenata.csv            : demandes de crédit de la Banque Zénata (Casablanca)
  - fraude_cartes_zenata.csv     : transactions par carte (fraude rare, ~1,5 %)
  - churn_zenata.csv             : clients particuliers (attrition)
  - segmentation_clients_zenata.csv : comportement des clients (RFM)
  - factures_boughaz.csv         : factures clients de Boughaz Industrie (Tanger)

Usage : python3 scripts/generate_data.py
"""
from pathlib import Path
import numpy as np
import pandas as pd

OUT = Path(__file__).resolve().parent.parent / "public" / "data"
OUT.mkdir(parents=True, exist_ok=True)


def sigmoid(z):
    return 1 / (1 + np.exp(-z))


# ---------------------------------------------------------------- crédit
def credit(n=3000, seed=17):
    rng = np.random.default_rng(seed)
    age = rng.integers(21, 66, n)
    contrat = rng.choice(["CDI", "CDD", "Indépendant"], n, p=[0.6, 0.2, 0.2])
    revenu = np.round(np.exp(rng.normal(np.log(9000), 0.5, n)) / 100) * 100
    anciennete = np.clip(np.round(rng.gamma(2.0, 3.0, n)), 0, age - 20)
    endettement = np.round(np.clip(rng.beta(2.2, 5, n) * 0.8, 0.03, 0.75), 3)
    incidents = rng.poisson(0.35, n)
    duree = rng.choice([12, 24, 36, 48, 60, 84], n, p=[.1, .2, .25, .2, .15, .1])
    montant = np.round(np.clip(revenu * rng.uniform(3, 25, n), 10000, 600000) / 1000) * 1000
    ville = rng.choice(["Casablanca", "Rabat", "Tanger", "Marrakech", "Fès", "Agadir"], n,
                       p=[.35, .18, .15, .12, .1, .1])
    z = (-3.1
         + 4.2 * (endettement - 0.25)
         + 0.85 * incidents
         - 0.55 * (np.log(revenu) - np.log(9000))
         - 0.04 * (anciennete - 5)
         + 0.45 * (contrat == "CDD") + 0.35 * (contrat == "Indépendant")
         + 0.006 * (duree - 36)
         - 0.012 * (age - 40))
    defaut = rng.binomial(1, sigmoid(z))
    return pd.DataFrame({
        "client_id": [f"ZB{100000 + i}" for i in range(n)],
        "age": age, "revenu_mensuel": revenu.astype(int), "anciennete_emploi": anciennete.astype(int),
        "type_contrat": contrat, "taux_endettement": endettement, "nb_incidents_12m": incidents,
        "montant_credit": montant.astype(int), "duree_mois": duree, "ville": ville, "defaut": defaut,
    })


# ---------------------------------------------------------------- fraude
def fraude(n=12000, seed=7):
    rng = np.random.default_rng(seed)
    montant = np.round(np.exp(rng.normal(np.log(350), 1.0, n)), 2)
    poids = np.array([1, .6, .4, .3, .3, .5, 1, 2, 3, 4, 4.5, 5, 5.5, 5, 4.5, 4.5,
                      5, 5.5, 6, 5.5, 4.5, 3.5, 2.5, 1.5])
    heure = rng.choice(np.arange(24), n, p=poids / poids.sum())
    etranger = rng.binomial(1, 0.06, n)
    ecommerce = rng.binomial(1, 0.3, n)
    nb_tx_24h = rng.poisson(2.5, n)
    distance = np.round(rng.exponential(12, n), 1)
    nouveau = rng.binomial(1, 0.15, n)
    nuit = ((heure <= 5) | (heure >= 23)).astype(int)
    z = (-6.6 + 2.0 * etranger + 1.2 * ecommerce + 0.55 * (nb_tx_24h - 2.5)
         + 0.6 * (np.log(montant) - np.log(350)) + 1.8 * nuit + 0.02 * distance + 1.4 * nouveau)
    y = rng.binomial(1, sigmoid(z))
    return pd.DataFrame({
        "transaction_id": [f"TX{500000 + i}" for i in range(n)],
        "montant": montant, "heure": heure, "etranger": etranger, "e_commerce": ecommerce,
        "nb_tx_24h": nb_tx_24h, "distance_km": distance, "nouveau_marchand": nouveau, "fraude": y,
    })


# ---------------------------------------------------------------- churn
def churn(n=4000, seed=21):
    rng = np.random.default_rng(seed)
    age = rng.integers(19, 76, n)
    anciennete = np.clip(np.round(rng.exponential(6, n)), 0, 40).astype(int)
    produits = rng.choice([1, 2, 3, 4, 5], n, p=[.32, .33, .2, .1, .05])
    solde = np.round(np.exp(rng.normal(np.log(15000), 1.0, n)) / 10) * 10
    reclam = rng.poisson(0.5, n)
    appli = rng.binomial(1, 0.55, n)
    segment = rng.choice(["Particulier", "Professionnel", "Premium"], n, p=[.7, .2, .1])
    variation = np.round(rng.normal(0, 18, n), 1)
    z = (-1.55 - 0.45 * (produits - 2) + 0.75 * reclam - 0.9 * appli - 0.05 * (anciennete - 6)
         - 0.03 * variation + 0.35 * (segment == "Professionnel") - 0.01 * (age - 45))
    y = rng.binomial(1, sigmoid(z))
    return pd.DataFrame({
        "client_id": [f"ZC{200000 + i}" for i in range(n)],
        "age": age, "anciennete_ans": anciennete, "nb_produits": produits, "solde_moyen": solde.astype(int),
        "nb_reclamations_12m": reclam, "appli_active": appli, "segment": segment,
        "variation_solde_3m": variation, "churn": y,
    })


# ---------------------------------------------------------------- segmentation
def segmentation(n=800, seed=3):
    rng = np.random.default_rng(seed)
    # 4 profils latents : fidèles premium, actifs moyens, occasionnels, endormis
    profils = rng.choice(4, n, p=[.15, .40, .30, .15])
    rec = [8, 25, 70, 220]; freq = [60, 30, 10, 2]; mont = [180000, 60000, 20000, 6000]
    recence = np.clip(np.round(rng.normal([rec[p] for p in profils], [r * .35 for r in [rec[p] for p in profils]])), 1, 365)
    frequence = np.clip(np.round(rng.normal([freq[p] for p in profils], [f * .3 for f in [freq[p] for p in profils]])), 1, None)
    montant = np.round(np.exp(rng.normal(np.log([mont[p] for p in profils]), 0.35)) / 10) * 10
    produits = np.clip([rng.poisson(l) for l in [[4.0, 2.5, 1.6, 1.2][p] for p in profils]], 1, 6)
    age = rng.integers(20, 75, n)
    return pd.DataFrame({
        "client_id": [f"ZS{300000 + i}" for i in range(n)],
        "recence_jours": recence.astype(int), "frequence_12m": frequence.astype(int),
        "montant_12m": montant.astype(int), "nb_produits": produits, "age": age,
    })


# ---------------------------------------------------------------- factures Boughaz
def factures(n=1500, seed=11):
    rng = np.random.default_rng(seed)
    secteur = rng.choice(["Automobile", "Aéronautique", "Textile", "Agroalimentaire", "Distribution"], n,
                         p=[.35, .15, .2, .15, .15])
    montant = np.round(np.exp(rng.normal(np.log(120000), 0.8, n)) / 100) * 100
    delai = rng.choice([30, 60, 90], n, p=[.3, .5, .2])
    retards = rng.poisson(1.0, n)
    anciennete = rng.integers(0, 16, n)
    export = rng.binomial(1, 0.4, n)
    mois = rng.integers(1, 13, n)
    z = (-1.9 + 0.7 * retards + 0.012 * (delai - 60) - 0.08 * (anciennete - 5)
         + 0.6 * (secteur == "Textile") + 0.3 * (secteur == "Distribution") - 0.4 * (secteur == "Aéronautique")
         + 0.25 * (np.log(montant) - np.log(120000)) - 0.3 * export)
    y = rng.binomial(1, sigmoid(z))
    return pd.DataFrame({
        "facture_id": [f"BI-2026-{i:05d}" for i in range(n)],
        "secteur_client": secteur, "montant_ht": montant.astype(int), "delai_contractuel_j": delai,
        "retards_12m": retards, "anciennete_client_ans": anciennete, "client_export": export,
        "mois_emission": mois, "retard_plus_30j": y,
    })


if __name__ == "__main__":
    for name, df in [("credit_zenata", credit()), ("fraude_cartes_zenata", fraude()), ("churn_zenata", churn()),
                     ("segmentation_clients_zenata", segmentation()), ("factures_boughaz", factures())]:
        df.to_csv(OUT / f"{name}.csv", index=False)
        target = [c for c in ["defaut", "fraude", "churn", "retard_plus_30j"] if c in df]
        rate = f" — taux cible {df[target[0]].mean():.1%}" if target else ""
        print(f"{name}.csv : {len(df)} lignes{rate}")

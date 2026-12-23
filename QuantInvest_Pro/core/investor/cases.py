"""Trois cas de présentation comparables : même montant, même durée, même objectif ;
seules les réponses sur le risque changent, donc le profil et la répartition."""
from __future__ import annotations

from core.investor.profile import LETTERS, QUESTIONS, compute_profile

COMMON = {"initial": 50_000, "monthly": 1_000, "years": 10, "goal": 220_000}   # MAD, marché Maroc

# answers : indice de la réponse choisie (0 = A … 3 = D) pour chaque question du test
CASES = {
    "conservateur": {
        "titre": "Cas 1 · Investisseur sécuritaire",
        "answers": {"crash": 0, "achat": 0, "suivi": 0, "horizon": 2, "perte": 0},
        "weights": {"monetaire": .60, "obligations": .35, "or": .05},
        "loss": .05,
        "idee": "Veut surtout préserver son capital : vendrait tout en cas de forte baisse, accepte 5 % de perte.",
    },
    "equilibre": {
        "titre": "Cas 2 · Investisseur équilibré",
        "answers": {"crash": 1, "achat": 1, "suivi": 1, "horizon": 2, "perte": 1},
        "weights": {"actions": .45, "obligations": .35, "monetaire": .10, "or": .10},
        "loss": .20,
        "idee": "Accepte un peu de risque : choisit des fonds diversifiés, limite la casse, accepte 20 % de perte.",
    },
    "agressif": {
        "titre": "Cas 3 · Investisseur croissance",
        "answers": {"crash": 2, "achat": 2, "suivi": 2, "horizon": 2, "perte": 2},
        "weights": {"actions": .75, "obligations": .15, "or": .05, "immobilier": .05},
        "loss": .40,
        "idee": "Vise la croissance : garde ses placements pendant une forte baisse, accepte 40 % de perte.",
    },
}


def answers_text(key: str) -> list[tuple[str, str, str]]:
    """(question, réponse choisie, lettre) pour un cas."""
    a = CASES[key]["answers"]
    return [(q, opts[a[k]], LETTERS[a[k]]) for k, q, opts in QUESTIONS]


def profile_of(key: str):
    return compute_profile(CASES[key]["answers"])

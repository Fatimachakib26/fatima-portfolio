"""
Test du profil d'investisseur (5 questions, réponses A, B, C ou D) et calcul du profil.

Grille de lecture : la lettre la plus fréquente donne le profil.
  A → Sécuritaire ; B → Équilibré ; C → Croissance ; D → Spéculateur.
  En cas d'égalité, le profil le plus prudent est retenu.
Des règles de prudence peuvent ensuite PLAFONNER le profil (jamais le relever) :
  - argent nécessaire dans 1 à 2 ans → Sécuritaire au maximum ;
  - tout vendre après une forte baisse → Équilibré au maximum.
La plateforme ne propose ni crypto ni effet de levier : un Spéculateur reçoit un plan Croissance, le plus dynamique ici.
« Modéré » n'est pas un résultat du test : c'est un plan intermédiaire entre Sécuritaire et Équilibré.
"""
from __future__ import annotations

import re
from collections import Counter
from dataclasses import dataclass

LETTERS = "ABCD"
# (clé, question, [réponse A, réponse B, réponse C, réponse D]) ; montants écrits en MAD, voir `in_currency`
QUESTIONS = [
    ("crash", "Vous placez 10 000 MAD. Une semaine plus tard, il reste 7 000 MAD. Que faites-vous ?",
     ["Je vends tout maintenant et je dors tranquille", "Je vends la moitié pour limiter la casse",
      "Je ne touche à rien, ça va remonter", "J'ajoute 3 000 MAD : c'est en solde"]),
    ("achat", "Vous avez 5 000 MAD sur votre compte aujourd'hui. Où les mettez-vous en premier ?",
     ["Compte d'épargne ou dépôt à terme, sans risque", "Fonds diversifié (ETF monde ou OPCVM), tranquille",
      "2 ou 3 actions d'entreprises que je connais", "Crypto, action très volatile ou effet de levier"]),
    ("suivi", "À quelle fréquence regardez-vous votre appli de banque ou d'investissement ?",
     ["Jamais, ou une fois par an", "Une fois par mois", "Une fois par semaine",
      "Tous les jours, plusieurs fois par jour"]),
    ("horizon", "Quand aurez-vous besoin de cet argent ?",
     ["Dans 1 à 2 ans : voiture, apport immobilier…", "Dans 3 à 5 ans", "Dans 10 ans minimum",
      "Jamais : c'est pour la retraite ou mes enfants"]),
    ("perte", "Sur 10 000 MAD placés, quelle perte pouvez-vous encaisser sans changer vos plans ?",
     ["500 MAD au maximum", "2 000 MAD au maximum", "4 000 MAD au maximum",
      "Les 10 000 MAD, si le gain possible est énorme"]),
]
ORDER = ["conservateur", "modere", "equilibre", "agressif"]
BY_LETTER = {"A": "conservateur", "B": "equilibre", "C": "agressif", "D": "agressif"}
SPECULATOR = "Spéculateur"
ACCEPTED_LOSS = [0.05, 0.20, 0.40, 1.0]     # réponses à « perte » : 500, 2 000, 4 000 ou 10 000 sur 10 000
YEARS = [2, 4, 10, 20]                      # durée utilisée dans les simulations pour chaque réponse à « horizon »


def in_currency(text: str, ccy: str) -> str:
    """Montants du test dans la devise de l'investisseur, sans coupure de ligne dans un montant."""
    return re.sub(r"(?<=\d) (?=\d{3})", "\u00a0", text).replace(" MAD", f"\u00a0{ccy}")


def accepted_loss(answers: dict | None) -> float | None:
    """Baisse acceptée (fraction positive), ou None si la question n'a pas de réponse."""
    i = (answers or {}).get("perte")
    return None if i is None else ACCEPTED_LOSS[i]


@dataclass(frozen=True)
class ProfileDef:
    cle: str
    nom: str
    description: str
    objectif: str
    vol_max: float                     # volatilité annuelle maximale visée
    perte_max: float                   # baisse maximale acceptable (indicative)
    bornes: dict                       # classe → (minimum, maximum)
    horizon_conseille: int             # années
    rendement_indicatif: str
    regle: str = ""                    # lecture du questionnaire


PROFILES = {
    "conservateur": ProfileDef(
        "conservateur", "Sécuritaire",
        "Priorité absolue à la sécurité du capital et à la liquidité. Répartition orientée vers les supports sans "
        "risque ou à faible volatilité (dépôts à terme, fonds monétaires, obligations à court terme).",
        "Protéger le capital et rester disponible.",
        0.05, 0.08, {"actions": (0.0, 0.15), "obligations": (0.30, 0.85), "or": (0.0, 0.10), "immobilier": (0.0, 0.05),
                    "monetaire": (0.0, 0.60)},
        2, "faible et stable", "majorité de A"),
    "modere": ProfileDef(
        "modere", "Modéré",
        "Recherche d'un rendement légèrement supérieur à l'inflation avec une prise de risque limitée. Majorité "
        "d'actifs sécurisés (obligations, monétaire), complétée par une petite poche d'actions (15 % à 30 %).",
        "Battre l'inflation en limitant les variations.",
        0.08, 0.12, {"actions": (0.15, 0.30), "obligations": (0.40, 0.80), "or": (0.0, 0.15), "immobilier": (0.0, 0.05),
                    "monetaire": (0.0, 0.40)},
        3, "modéré", "plan intermédiaire"),
    "equilibre": ProfileDef(
        "equilibre", "Équilibré",
        "Acceptation des fluctuations à moyen terme pour dynamiser l'épargne. Répartition généralement partagée "
        "autour de 50 % d'actifs sécurisés ou obligataires et 50 % d'actions ou de fonds diversifiés.",
        "Faire croître l'épargne en limitant les fortes baisses.",
        0.12, 0.20, {"actions": (0.40, 0.60), "obligations": (0.30, 0.55), "or": (0.0, 0.15), "immobilier": (0.0, 0.10),
                    "monetaire": (0.0, 0.20)},
        5, "moyen", "majorité de B"),
    "agressif": ProfileDef(
        "agressif", "Croissance",
        "Forte tolérance à la volatilité et horizon long. Portefeuille majoritairement investi en actions, ETF, "
        "immobilier coté ou actifs plus risqués pour viser une performance élevée.",
        "Maximiser la croissance du capital sur 10 ans ou plus.",
        0.20, 0.35, {"actions": (0.70, 1.00), "obligations": (0.0, 0.25), "or": (0.0, 0.10), "immobilier": (0.0, 0.10),
                    "monetaire": (0.0, 0.10)},
        8, "élevé mais irrégulier", "majorité de C ou de D"),
}


@dataclass
class ProfileResult:
    lettre: str                  # lettre la plus fréquente (la plus prudente en cas d'égalité)
    compte: dict                 # nombre de réponses par lettre
    profil_brut: str             # d'après la seule grille de lecture
    profil: str                  # après règles de prudence
    contributions: list          # (question, réponse, lettre)
    plafonds: list               # règles de prudence appliquées (texte)

    @property
    def detail(self) -> str:
        n = self.compte[self.lettre]
        return f"{n} réponse{'s' if n > 1 else ''} {self.lettre} sur {len(QUESTIONS)}"


def profile_letter(count: dict) -> str:
    """Lettre majoritaire ; à égalité, la plus prudente."""
    return max(LETTERS, key=lambda x: (count.get(x, 0), -LETTERS.index(x)))


def investor_name(letter: str, profile: str) -> str:
    """Nom du profil de l'investisseur : « Spéculateur » pour une majorité de D non plafonnée."""
    return SPECULATOR if letter == "D" and profile == "agressif" else PROFILES[profile].nom


def compute_profile(answers: dict[str, int]) -> ProfileResult:
    """`answers` : clé de question → indice de la réponse choisie (0 = A … 3 = D)."""
    missing = [q for q, *_ in QUESTIONS if q not in answers]
    if missing:
        raise ValueError(f"Questions sans réponse : {', '.join(missing)}.")
    contributions = []
    for key, label, opts in QUESTIONS:
        idx = answers[key]
        if not 0 <= idx < len(opts):
            raise ValueError(f"Réponse invalide pour « {label} ».")
        contributions.append((label, opts[idx], LETTERS[idx]))
    found = Counter(x for *_, x in contributions)
    count = {x: found[x] for x in LETTERS}
    letter = profile_letter(count)
    brut = BY_LETTER[letter]
    rank, caps = ORDER.index(brut), []
    rules = [("horizon", "conservateur", "Vous aurez besoin de cet argent dans 1 à 2 ans : profil limité à Sécuritaire "
                                         "(pas le temps de récupérer après une baisse)."),
             ("crash", "equilibre", "Vous vendriez tout après une forte baisse : profil limité à Équilibré (vendre à ce "
                                    "moment rend la perte définitive).")]
    for key, limit, text in rules:
        if answers[key] == 0 and rank > ORDER.index(limit):
            rank = ORDER.index(limit)
            caps.append(text)
    if investor_name(letter, ORDER[rank]) == SPECULATOR:
        caps.append("Cette plateforme ne propose ni crypto ni effet de levier : le niveau Croissance est le plus "
                    "dynamique ici.")
    return ProfileResult(letter, count, brut, ORDER[rank], contributions, caps)


# Une phrase par profil, et ce qu'il vaut mieux éviter
TAGLINES = {
    "Sécuritaire": "Vous voulez préserver votre capital, sans stress.",
    "Modéré": "Vous acceptez de petites variations pour battre l'inflation.",
    "Équilibré": "Un peu de risque pour de la croissance, sans paniquer.",
    "Croissance": "Vous acceptez les montagnes russes pour viser plus de croissance.",
    SPECULATOR: "Vous jouez pour gagner gros, et vous pouvez perdre gros.",
}
AVOID = {
    "Sécuritaire": "les actions seules, la crypto et l'effet de levier. Ils peuvent perdre en une semaine plus que ce que vous acceptez.",
    "Modéré": "la crypto, l'effet de levier et une grosse part d'actions.",
    "Équilibré": "tout placer sur une ou deux entreprises, et vendre dans la panique après une baisse.",
    "Croissance": "l'effet de levier, et tout placer sur une seule entreprise ou un seul secteur.",
    SPECULATOR: "emprunter pour investir, et miser l'argent dont vous avez besoin. Avec la crypto ou l'effet de levier, on peut tout perdre.",
}

# « Je ne sais pas » : explication simple + réponse PRUDENTE suggérée (l'utilisateur doit la valider)
DONT_KNOW = {
    "crash": ("Beaucoup de débutants vendent pendant une forte baisse, souvent au pire moment. En cas de doute, "
              "choisissez la première réponse.", 0),
    "achat": ("Si vous n'avez jamais acheté d'actions ou de fonds, choisissez la première réponse.", 0),
    "suivi": ("Regardez l'historique de votre téléphone, ou choisissez la première réponse.", 0),
    "horizon": ("Pensez aux dépenses déjà prévues : logement, études, mariage, santé. En cas de doute, choisissez la "
                "première réponse.", 0),
    "perte": ("Imaginez que vos 10 000 MAD n'affichent plus que 8 000 MAD. Si cela vous empêche de dormir, choisissez la "
              "première réponse.", 0),
}


ANSWERS_VERSION = 3               # 3 : test de 5 questions A/B/C/D
KEPT = ("market", "currency", "residence", "initial", "monthly")


def upgrade_answers(saved: dict) -> dict:
    """Brouillon d'un ancien questionnaire : les questions ont changé, seuls les montants sont repris."""
    if saved.get("version_reponses") == ANSWERS_VERSION:
        return saved
    return {"step": 0, "reached": 0, **{k: saved[k] for k in (*KEPT, "sauve_le") if k in saved}}


LIMITS = ("Ce profil est une **estimation** tirée de vos réponses, pas un diagnostic certain : une réponse peut "
          "être donnée au hasard, la situation change avec le temps, et personne ne sait vraiment comment il "
          "réagira à une forte baisse avant de l'avoir vécue. Le questionnaire ne connaît ni vos dettes, ni vos "
          "projets précis, ni votre fiscalité. **Au Maroc**, pour ouvrir un compte-titres ou souscrire à des OPCVM "
          "(auprès d'une société de bourse ou d'une banque), vous devrez remplir le questionnaire réglementaire "
          "client prévu par l'AMMC (loi 43-05) : situation financière, connaissances et origine des fonds.")


def influence(result: ProfileResult) -> list[tuple[str, str, str]]:
    """(question, réponse, effet) : les réponses qui tirent le profil vers la prudence ou le risque."""
    effect = {"A": "pousse vers la prudence", "C": "pousse vers le risque", "D": "pousse fortement vers le risque"}
    return [(q, a, effect[x]) for q, a, x in result.contributions if x in effect]


def coherence_alerts(answers: dict[str, int], profile_key: str, initial: float, horizon: int,
                     reserve: float | None = None, expenses: float | None = None, ccy: str = "") -> list[str]:
    """Incohérences entre le profil retenu, les montants et les réponses, en langage simple."""
    p = PROFILES[profile_key]
    alerts = []
    u = f" {ccy}" if ccy else ""
    accepted = accepted_loss(answers)
    if p.perte_max > accepted + 1e-9:
        msg = (f"Vous avez dit accepter une perte de {accepted:.0%} sur un an, mais un profil {p.nom} peut "
               f"connaître des baisses de {p.perte_max:.0%}")
        if initial > 0:
            msg += (f" : sur {initial:,.0f}{u}, cela fait {initial * p.perte_max:,.0f}{u} au lieu de "
                    f"{initial * accepted:,.0f}{u}").replace(",", " ")
        alerts.append(msg + (". Même ce profil, le plus prudent, peut baisser : gardez la part que vous ne pouvez pas "
                             "risquer sur un compte ou un dépôt sans risque." if profile_key == "conservateur"
                             else ". Revoyez votre réponse ou choisissez un profil plus prudent."))
    if expenses and expenses > 0 and reserve is not None and reserve < 3 * expenses:
        alerts.append(f"Votre réserve disponible ({reserve:,.0f}{u}) couvre moins de 3 mois de dépenses "
                      f"({3 * expenses:,.0f}{u}). Gardez d'abord cette épargne de précaution sur un compte "
                      "disponible, et n'investissez que le surplus.".replace(",", " "))
    if answers.get("part") == 0 and profile_key != "conservateur":
        alerts.append("Ce placement représente plus de 75 % de votre épargne : une forte baisse toucherait "
                      "l'essentiel de vos économies. Envisagez un montant plus faible ou un profil plus prudent.")
    if horizon < p.horizon_conseille:
        alerts.append(f"Horizon de {horizon} an(s) court pour un profil {p.nom} (conseillé : {p.horizon_conseille} "
                      "ans ou plus) : allongez l'horizon ou choisissez un profil plus prudent.")
    return alerts

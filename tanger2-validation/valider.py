"""Validation indépendante des résultats de la plateforme DPA Finance 360°.

Recalcule les 24 combinaisons (3 montages x 8 situations) avec le moteur Python
(model.py de tanger2-app/ ou modele-python/, réplique du modèle Excel) et les compare aux résultats
exportés par la plateforme (resultats_plateforme.json).

    pip install numpy
    python valider.py
"""
import json, sys
from pathlib import Path

ICI = Path(__file__).resolve().parent
for d in (ICI / "modele-python", ICI.parent / "tanger2-app"):
    if (d / "model.py").exists():
        sys.path.insert(0, str(d))
        break
import model as M  # noqa: E402

CHAMPS = [("besoin", "Besoin de financement", "MDH"), ("van", "VAN projet", "MDH"), ("tri", "TRI projet", "%"),
          ("tri_fp", "TRI FP", "%"), ("dscr_min", "DSCR min", "x"), ("levier_max", "Levier max", "x"),
          ("treso_min", "Trésorerie min", "MDH"), ("wacc", "WACC", "%")]
TOL = {"MDH": 0.05, "%": 0.0001, "x": 0.005}


def main():
    plat = json.loads((ICI / "resultats_plateforme.json").read_text(encoding="utf-8"))
    n = ecarts = 0
    for cle, ref in plat.items():
        sc, cas = cle.split("|")
        k = M.run(M.SCENARIOS[sc], M.CASES[cas], M.Market())["kpi"]
        for champ, lib, u in CHAMPS:
            n += 1
            p, py = ref[champ], float(k[lib])
            if abs(p - py) > TOL[u]:
                ecarts += 1
                print(f"ÉCART  {sc} · {cas:<24} {lib:<22} plateforme {p:12.4f}   Python {py:12.4f}")
    print(f"\n{n - ecarts}/{n} valeurs identiques (tolérances : 0,05 MDH, 0,01 point, 0,005x).")
    return 1 if ecarts else 0


if __name__ == "__main__":
    raise SystemExit(main())

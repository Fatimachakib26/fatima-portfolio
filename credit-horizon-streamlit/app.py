"""Crédit Horizon — version Streamlit.

Projet EMSI Tanger · Génie Financier 5e année
Module « Contrôle et gestion des risques financiers »
Fatima Zahrae CHAKIB & Inass MOUICHOU · Encadrante : Mme Zineb ELMENZHI

Lancement :  streamlit run app.py
Les données (risques, contrôles, COSO, plan d'action…) sont dans data.json.
Statuts, historique, anomalies et avancements sont des données fictives de démonstration.
"""
import json
import re
from pathlib import Path

import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

st.set_page_config(page_title="Crédit Horizon", page_icon="🌸", layout="wide")

DATA = json.loads((Path(__file__).parent / "data.json").read_text(encoding="utf-8"))
GLOSS = DATA["glossary"]

PINK = {"950": "#4a0f2e", "900": "#651a41", "800": "#83224f", "700": "#a32c62", "600": "#c0407a",
        "500": "#de6b9d", "300": "#f5bdd4", "100": "#fbe1ec", "50": "#fdf2f7"}
LEVEL_HEX = {"Faible": "#16a34a", "Modéré": "#eab308", "Élevé": "#f97316", "Critique": "#dc2626"}
LEVELS = ["Faible", "Modéré", "Élevé", "Critique"]
CAT_HEX = {"Crédit": "#2563eb", "Liquidité": "#ea580c", "Opérationnel": "#a855f7"}
CAT_TERM = {"Crédit": "credit", "Liquidité": "liquidite", "Opérationnel": "operationnel"}
TREATMENT = {
    "Faible": "Acceptable ; surveillance courante.",
    "Modéré": "Acceptable sous contrôle ; indicateur de suivi attribué.",
    "Élevé": "Mesure de maîtrise prioritaire ; revue trimestrielle par la direction des risques.",
    "Critique": "Renforcement immédiat ; plan d'action et suivi par la direction générale.",
}


# --------------------------------------------------------------------------- utilitaires
def level(score: int) -> str:
    if score >= 16:
        return "Critique"
    if score >= 10:
        return "Élevé"
    if score >= 5:
        return "Modéré"
    return "Faible"


def ids(s) -> list[str]:
    return [x for x in re.split(r"[,;\s]+", str(s or "")) if x]


def g(key: str) -> str:
    """Définition d'une phrase (infobulle)."""
    e = GLOSS.get(key)
    return f"{e['term']} : {e['def']}" if e else ""


def badge(lvl: str, score: int | None = None) -> str:
    c = LEVEL_HEX[lvl]
    txt = f"{lvl} · {score}" if score is not None else lvl
    return (f"<span style='display:inline-block;padding:2px 10px;border-radius:999px;font-size:.8rem;"
            f"font-weight:600;color:{c};background:{c}1a;border:1px solid {c}55'>● {txt}</span>")


def demo(txt="Démo") -> str:
    return (f"<span style='display:inline-block;padding:1px 8px;border-radius:6px;font-size:.7rem;"
            f"font-weight:700;color:#7c3aed;background:#f3e8ff'>🧪 {txt}</span>")


def first_sentence(t: str) -> str:
    s = re.split(r"(?<=[.;])\s", str(t or ""))[0]
    return re.sub(r"\s*;\s*$", ".", s)


risks = []
for r in DATA["risks"]:
    r = dict(r)
    r["score"] = r["probability"] * r["gravity"]
    r["level"] = level(r["score"])
    risks.append(r)
risks_by_id = {r["id"]: r for r in risks}
controls = DATA["controls"]
components = DATA["components"]
principles = DATA["principles"]
actions = DATA["actions"]
anomalies = DATA["anomalies"]

# KPI
K = dict(
    total=len(risks),
    critical=sum(r["level"] == "Critique" for r in risks),
    high=sum(r["level"] == "Élevé" for r in risks),
    avg=sum(r["score"] for r in risks) / len(risks),
    covered=sum(any(r["id"] in ids(c["risk_ids"]) for c in controls) for r in risks),
    operational=sum(c["status"] in ("Opérationnel", "Efficace") for c in controls),
    n_controls=len(controls),
    maturity=sum(c["maturity"] for c in components) / len(components),
    deficient=sum(p["assessment"] == "Déficient" for p in principles),
    open_anom=sum(a["status"] != "Clôturée" for a in anomalies),
    closed_anom=sum(a["status"] == "Clôturée" for a in anomalies),
    progress=round(sum(a["progress"] for a in actions) / len(actions)),
)

# --------------------------------------------------------------------------- style
st.markdown(f"""
<style>
.stApp {{ background:#fbf1f5; color:#2b1a22; }}
[data-testid="stSidebar"] {{ background:{PINK['900']}; }}
[data-testid="stSidebar"] * {{ color:#fff !important; }}
h1, h2, h3 {{ color:{PINK['900']} !important; }}
[data-testid="stMetric"] {{ background:#fff; border:1px solid {PINK['100']}; border-radius:16px; padding:14px 16px;
  box-shadow:0 2px 10px rgba(131,34,79,.07); }}
[data-testid="stMetricValue"] {{ color:{PINK['900']}; }}
.card {{ background:#fff; border:1px solid {PINK['100']}; border-radius:16px; padding:16px 18px;
  box-shadow:0 2px 10px rgba(131,34,79,.07); height:100%; }}
.card h4 {{ margin:0 0 8px 0; font-size:.78rem; letter-spacing:.06em; text-transform:uppercase; color:{PINK['700']}; }}
.hero {{ background:{PINK['800']}; color:#fff; border-radius:16px; padding:16px 20px; font-size:1.15rem; font-weight:600; margin-bottom:12px; }}
.block {{ background:{PINK['50']}; border:1px solid {PINK['100']}; border-radius:12px; padding:12px 14px; margin-bottom:10px; }}
.block b.t {{ display:block; color:{PINK['800']}; font-size:.85rem; text-transform:uppercase; letter-spacing:.05em; margin-bottom:4px; }}
.block p {{ font-size:1.08rem; line-height:1.6; margin:0; }}
.note {{ font-size:.85rem; color:#64748b; }}
</style>
""", unsafe_allow_html=True)

# --------------------------------------------------------------------------- navigation
st.sidebar.markdown("## 🌸 CRÉDIT HORIZON\n<small>RISK INTELLIGENCE</small>", unsafe_allow_html=True)
PAGES = ["Dashboard exécutif", "Registre des risques", "Cartographie", "Diagnostic COSO",
         "Contrôle interne", "Suivi & anomalies", "Glossaire"]
page = st.sidebar.radio("Navigation", PAGES, label_visibility="collapsed")
st.sidebar.markdown("---")
st.sidebar.caption("Projet EMSI Tanger · Génie Financier 5e année\n\nFatima Zahrae CHAKIB · Inass MOUICHOU\n\n"
                   "Encadrante : Mme Zineb ELMENZHI")
st.markdown(f"<div class='note'>🧪 <b>Environnement de démonstration</b> – cas académique fictif EMSI. "
            f"Les éléments marqués « Démo » sont des données de démonstration.</div>", unsafe_allow_html=True)


# --------------------------------------------------------------------------- composants
def heatmap(height=420):
    z = [[p * gv for gv in range(1, 6)] for p in range(5, 0, -1)]
    scale = [[0, "#bbf7d0"], [4.5 / 25, "#bbf7d0"], [4.5 / 25, "#fef08a"], [9.5 / 25, "#fef08a"],
             [9.5 / 25, "#fed7aa"], [15.5 / 25, "#fed7aa"], [15.5 / 25, "#fca5a5"], [1, "#fca5a5"]]
    fig = go.Figure(go.Heatmap(z=z, x=[1, 2, 3, 4, 5], y=[5, 4, 3, 2, 1], colorscale=scale, zmin=0, zmax=25,
                               showscale=False, xgap=4, ygap=4,
                               hovertemplate="P=%{y} · G=%{x} · criticité %{z}<extra></extra>"))
    for p in range(1, 6):
        for gv in range(1, 6):
            here = [r["id"] for r in risks if r["probability"] == p and r["gravity"] == gv]
            fig.add_annotation(x=gv + .38, y=p - .36, text=str(p * gv), showarrow=False,
                               font=dict(size=9, color="#64748b"))
            if here:
                fig.add_annotation(x=gv, y=p, text="<b>" + "<br>".join(here) + "</b>", showarrow=False,
                                   font=dict(size=13, color=PINK["950"]), bgcolor="rgba(255,255,255,.85)",
                                   bordercolor=PINK["300"], borderpad=3)
    fig.update_layout(height=height, margin=dict(l=10, r=10, t=10, b=10), paper_bgcolor="rgba(0,0,0,0)",
                      plot_bgcolor="rgba(0,0,0,0)", font=dict(color="#4a0f2e"))
    fig.update_xaxes(title="Gravité", tickvals=[1, 2, 3, 4, 5], showgrid=False, zeroline=False)
    fig.update_yaxes(title="Probabilité", tickvals=[1, 2, 3, 4, 5], showgrid=False, zeroline=False)
    return fig


def risk_choice():
    st.subheader("Pourquoi ces risques ? Choisissez un risque")
    st.caption("Chaque risque est déduit d'un dysfonctionnement du cas ; chaque note P et G est justifiée "
               "par un fait du cas ou une hypothèse signalée.")
    rid = st.radio("Risque", [r["id"] for r in risks], horizontal=True, label_visibility="collapsed")
    r = risks_by_id[rid]
    c1, c2, c3 = st.columns(3)
    with c1:
        basis = "Fait du cas" if r["basis"] == "Constat" else r["basis"]
        st.markdown(f"### {r['id']} · {r['title']}")
        st.markdown(f"{r['category']} &nbsp; {badge(r['level'], r['score'])} &nbsp; <b>{basis}</b>",
                    unsafe_allow_html=True)
        st.markdown(f"<p style='font-size:1.1rem;margin-top:10px'>P = <b>{r['probability']}</b> · "
                    f"G = <b>{r['gravity']}</b> · Criticité = <b>{r['score']}</b></p>", unsafe_allow_html=True)
        st.caption(g(CAT_TERM.get(r["category"], "risque")))
    blocks = [("D'où vient ce risque (causes)", r["causes"]), ("Pourquoi ces notes P et G", r["justification"]),
              ("Ce qui peut arriver", r["event"]), ("Conséquences", r["consequences"]),
              ("Réponse prévue", r["recommendation"])]
    for i, (t, txt) in enumerate(blocks):
        with [c2, c3][i % 2]:
            st.markdown(f"<div class='block'><b class='t'>{t}</b><p>{txt}</p></div>", unsafe_allow_html=True)


# --------------------------------------------------------------------------- pages
def page_dashboard():
    st.title("Dashboard exécutif")
    st.caption("Vue consolidée de l'exposition aux risques, du dispositif de contrôle interne "
               "et de l'avancement des actions correctives.")

    # 1. Ce qu'il faut retenir
    st.markdown("<div class='hero'>❝ Ce qu'il faut retenir : la croissance reste possible si l'octroi de crédit "
                "est encadré par des règles explicites (charte d'appétence, rôles séparés, contrôles vérifiables).</div>",
                unsafe_allow_html=True)
    top3 = sorted(risks, key=lambda r: (-r["score"], r["id"]))[:3]
    weak = sorted(components, key=lambda c: (c["maturity"], c["id"]))[0]
    vigil = [r["id"] for r in risks if sum(r["id"] in ids(c["risk_ids"]) for c in controls) <= 1]
    prio = {"P1": 0, "P2": 1, "P3": 2}
    action = sorted([a for a in actions if a["status"] != "Terminé"],
                    key=lambda a: (prio.get(a["priority"], 9), a["id"]))[0]
    c1, c2, c3 = st.columns(3)
    with c1:
        items = "".join(f"<li style='margin-bottom:6px'><b>{r['id']} · {r['title']}</b><br>{badge(r['level'], r['score'])}</li>"
                        for r in top3)
        st.markdown(f"<div class='card'><h4>🎯 Les 3 risques prioritaires</h4><ol>{items}</ol></div>",
                    unsafe_allow_html=True)
    with c2:
        st.markdown(f"<div class='card'><h4>🛡️ Principale faiblesse de contrôle</h4>"
                    f"<b>COSO : {weak['name']}</b> <span class='note'>(maturité {weak['maturity']}/5)</span>"
                    f"<p>{first_sentence(weak['gaps'] or weak['findings'])}</p>"
                    f"<p>Point de vigilance : {', '.join(vigil)} ne reposent que sur un seul contrôle (ou aucun).</p></div>",
                    unsafe_allow_html=True)
    with c3:
        st.markdown(f"<div class='card'><h4>🚩 Action recommandée à la direction</h4>"
                    f"<b>{action['id']} · {action['title']}</b>"
                    f"<p>Priorité {action['priority']} · {action['owner']} · {action['due']}</p>"
                    f"<p class='note'>Livrable : {action['deliverable']}</p></div>", unsafe_allow_html=True)

    st.write("")
    # 2. KPI essentiels
    kpis = [
        ("Risques critiques", f"{K['critical']}/{K['total']}", f"{K['high']} élevés · score moyen {K['avg']:.1f}/25", g("criticite")),
        ("Risques couverts", f"{K['covered']}/{K['total']}", "Rattachés à au moins un contrôle conçu",
         "Un risque est couvert dès qu'un contrôle lui est rattaché dans le dispositif proposé."),
        ("Contrôles opérationnels", f"{K['operational']}/{K['n_controls']}", "Mis en œuvre et testés (statuts de démo)", g("controle")),
        ("Maturité COSO", f"{K['maturity']:.1f}/5", f"{K['deficient']}/17 principes déficients", g("coso")),
    ]
    for col, (lab, val, hint, tip) in zip(st.columns(4), kpis):
        col.markdown(f"<div class='card' title=\"{tip}\"><div style='font-size:.85rem;color:#64748b'>{lab} "
                     f"<span style='cursor:help'>ⓘ</span></div><div style='font-size:2rem;font-weight:700;color:{PINK['900']}'>{val}</div>"
                     f"<div class='note'>{hint}</div></div>", unsafe_allow_html=True)
    st.markdown("<p class='note'>ℹ️ « Risques couverts » et « contrôles opérationnels » ne mesurent pas la même "
                "chose : un risque est couvert dès qu'un contrôle lui est rattaché dans le dispositif proposé, alors "
                "qu'un contrôle n'est opérationnel qu'une fois mis en œuvre et testé. Statuts, historique, anomalies "
                "et avancements sont des données fictives de démonstration ; les risques, les cotes et les contrôles "
                "viennent du rapport.</p>", unsafe_allow_html=True)

    # 3. Priorités + cartographie
    c1, c2 = st.columns([3, 2])
    with c1:
        st.subheader("Priorités : top 5 des risques")
        top5 = sorted(risks, key=lambda r: (-r["score"], r["id"]))[:5]
        st.dataframe(pd.DataFrame([{"Risque": f"{r['id']} · {r['title']}", "Catégorie": r["category"],
                                    "P": r["probability"], "G": r["gravity"], "Criticité": r["score"],
                                    "Niveau": r["level"], "Responsable": r["owner"]} for r in top5]),
                     hide_index=True, use_container_width=True)
    with c2:
        st.subheader("Cartographie synthétique")
        st.plotly_chart(heatmap(330), use_container_width=True)

    # 4. Pourquoi ces risques ?
    st.divider()
    risk_choice()

    # 5. Détails (démo)
    st.divider()
    st.subheader("Détails et suivi")
    st.markdown(f"{demo('Données de démonstration (fictives)')} historique des cotations, statuts des contrôles, "
                "anomalies et avancement du plan d'action.", unsafe_allow_html=True)
    c1, c2, c3 = st.columns(3)
    with c1:
        df = pd.DataFrame([{"Catégorie": r["category"]} for r in risks]).value_counts().reset_index(name="n")
        fig = px.pie(df, names="Catégorie", values="n", hole=.55, color="Catégorie", color_discrete_map=CAT_HEX,
                     title="Risques par catégorie")
        st.plotly_chart(fig, use_container_width=True)
    with c2:
        df = pd.DataFrame({"Niveau": LEVELS, "n": [sum(r["level"] == l for r in risks) for l in LEVELS]})
        fig = px.bar(df, x="Niveau", y="n", color="Niveau", color_discrete_map=LEVEL_HEX, text="n",
                     title="Risques par niveau de criticité")
        fig.update_layout(showlegend=False)
        st.plotly_chart(fig, use_container_width=True)
    with c3:
        rows = []
        for i, m in enumerate(DATA["history_months"]):
            sc = [p * gv for p, gv in (DATA["history"][rid][i] for rid in DATA["history"])]
            rows += [{"Mois": m, "Série": "Score moyen", "v": round(sum(sc) / len(sc), 1)},
                     {"Mois": m, "Série": "Score maximal", "v": max(sc)}]
        fig = px.line(pd.DataFrame(rows), x="Mois", y="v", color="Série", markers=True,
                      title="Évolution des risques (démo)",
                      color_discrete_sequence=[PINK["600"], "#2563eb"])
        fig.update_yaxes(range=[0, 25], title=None)
        st.plotly_chart(fig, use_container_width=True)

    c1, c2 = st.columns(2)
    with c1:
        st.markdown("**Indicateurs de contrôle interne** " + demo(), unsafe_allow_html=True)
        for label, v in [("Couverture des risques par au moins un contrôle", K["covered"] / K["total"]),
                         ("Contrôles opérationnels ou efficaces", K["operational"] / K["n_controls"]),
                         ("Taux de clôture des anomalies", K["closed_anom"] / len(anomalies)),
                         ("Avancement du plan d'action", K["progress"] / 100),
                         ("Principes COSO non déficients", (17 - K["deficient"]) / 17)]:
            st.progress(v, text=f"{label} : {round(v * 100)} %")
        st.caption(f"Anomalies ouvertes : {K['open_anom']} sur {len(anomalies)}")
    with c2:
        st.markdown("**Actions correctives en attente** " + demo(), unsafe_allow_html=True)
        for a in sorted([a for a in actions if a["status"] != "Terminé"], key=lambda a: (a["priority"], a["id"]))[:6]:
            st.progress(a["progress"] / 100, text=f"{a['priority']} · {a['id']} · {a['title']} — {a['owner']} ({a['progress']} %)")


def page_registre():
    st.title("Registre des risques")
    st.caption("Criticité = Probabilité × Gravité (1 à 25). Seuils : 1–4 Faible · 5–9 Modéré · 10–15 Élevé · 16–25 Critique.")
    cats = st.multiselect("Catégorie", list(CAT_HEX), default=list(CAT_HEX))
    df = pd.DataFrame([{"ID": r["id"], "Risque": r["title"], "Catégorie": r["category"], "P": r["probability"],
                        "G": r["gravity"], "Criticité": r["score"], "Niveau": r["level"], "Base": r["basis"],
                        "Contrôles": r["control_ids"], "Principes COSO": r["coso_principles"],
                        "Responsable": r["owner"]} for r in risks if r["category"] in cats])
    st.dataframe(df.sort_values("Criticité", ascending=False), hide_index=True, use_container_width=True)
    st.download_button("⬇️ Exporter en CSV", df.to_csv(index=False).encode("utf-8-sig"), "registre_risques.csv")
    st.divider()
    for r in sorted(risks, key=lambda r: -r["score"]):
        if r["category"] not in cats:
            continue
        with st.expander(f"{r['id']} · {r['title']}  —  {r['level']} ({r['score']})"):
            st.markdown(f"**Événement :** {r['event']}\n\n**Causes :** {r['causes']}\n\n"
                        f"**Conséquences :** {r['consequences']}\n\n**Justification P/G :** {r['justification']}\n\n"
                        f"**Traitement ({r['level']}) :** {TREATMENT[r['level']]}\n\n**Réponse prévue :** {r['recommendation']}")


def page_carto():
    st.title("Cartographie des risques")
    st.caption(g("cartographie"))
    c1, c2 = st.columns([3, 2])
    with c1:
        st.plotly_chart(heatmap(520), use_container_width=True)
    with c2:
        for l in reversed(LEVELS):
            here = [r for r in risks if r["level"] == l]
            if here:
                st.markdown(badge(l) + f" <span class='note'>{TREATMENT[l]}</span>", unsafe_allow_html=True)
                for r in here:
                    st.markdown(f"- **{r['id']}** {r['title']} (P{r['probability']} × G{r['gravity']})")
    st.divider()
    risk_choice()


def page_coso():
    st.title("Diagnostic COSO")
    st.caption(g("coso"))
    c1, c2 = st.columns(2)
    with c1:
        names = [c["name"].replace(" et ", "<br>et ").replace(" de ", "<br>de ").replace(" des ", "<br>des ") for c in components]
        vals = [c["maturity"] for c in components]
        fig = go.Figure(go.Scatterpolar(r=vals + vals[:1], theta=names + names[:1], fill="toself",
                                        line_color=PINK["600"], fillcolor="rgba(222,107,157,.35)"))
        fig.update_layout(polar=dict(radialaxis=dict(range=[0, 5])), title="Maturité par composante (sur 5)",
                          paper_bgcolor="rgba(0,0,0,0)", margin=dict(l=110, r=110, t=60, b=40))
        st.plotly_chart(fig, use_container_width=True)
    with c2:
        comp_name = {c["id"]: c["name"] for c in components}
        df = pd.DataFrame([{"Composante": comp_name[p["component_id"]], "Appréciation": p["assessment"]} for p in principles])
        df = df.value_counts().reset_index(name="Principes")
        fig = px.bar(df, y="Composante", x="Principes", color="Appréciation", orientation="h",
                     title="17 principes par appréciation",
                     color_discrete_map={"Déficient": "#dc2626", "Partiel": "#f97316", "Non évalué": "#cbd5e1"})
        st.plotly_chart(fig, use_container_width=True)
    for c in components:
        with st.expander(f"{c['id']}. {c['name']} ({c['principles']}) — maturité {c['maturity']}/5"):
            st.markdown(f"**Question :** {c['question']}\n\n**Constats :** {c['findings']}\n\n**Lacunes :** {c['gaps']}\n\n"
                        f"**Risques liés :** {c['risk_ids']}\n\n**Recommandations :** {c['recommendations']}\n\n"
                        f"**Responsable :** {c['owner']}")
            st.dataframe(pd.DataFrame([{"Principe": p["id"], "Intitulé": p["title"], "Nature": p["nature"],
                                        "Appréciation": p["assessment"], "Diagnostic": p["diagnostic"]}
                                       for p in principles if p["component_id"] == c["id"]]),
                         hide_index=True, use_container_width=True)


def page_controles():
    st.title("Contrôle interne")
    st.caption(g("controle_interne"))
    st.markdown(demo("Statuts de démonstration"), unsafe_allow_html=True)
    c1, c2 = st.columns(2)
    with c1:
        df = pd.DataFrame([{"Nature": c["nature"]} for c in controls]).value_counts().reset_index(name="n")
        st.plotly_chart(px.pie(df, names="Nature", values="n", hole=.5, title="Contrôles par nature",
                               color_discrete_sequence=[PINK["700"], PINK["500"], PINK["300"]]), use_container_width=True)
    with c2:
        df = pd.DataFrame([{"Risque": r["id"], "Contrôles": sum(r["id"] in ids(c["risk_ids"]) for c in controls)} for r in risks])
        fig = px.bar(df, x="Risque", y="Contrôles", text="Contrôles", title="Couverture : contrôles par risque",
                     color_discrete_sequence=[PINK["600"]])
        st.plotly_chart(fig, use_container_width=True)
    for c in controls:
        with st.expander(f"{c['id']} · {c['name']} — {c['nature']} · statut : {c['status']}"):
            st.markdown("\n\n".join(f"**{lab} :** {c[key]}" for lab, key in [
                ("Objectif", "objective"), ("Risques couverts", "risk_ids"), ("Procédure", "procedure"),
                ("Responsable", "owner"), ("Supervision", "supervision"), ("Fréquence", "frequency"),
                ("Preuve", "evidence"), ("Indicateur", "indicator"), ("Traitement des anomalies", "anomaly_treatment")]))


def page_suivi():
    st.title("Suivi & anomalies")
    st.markdown(demo("Avancements et anomalies fictifs"), unsafe_allow_html=True)
    st.subheader("Plan d'action")
    st.caption(g("plan_action"))
    st.dataframe(pd.DataFrame([{"ID": a["id"], "Priorité": a["priority"], "Action": a["title"], "Responsable": a["owner"],
                                "Échéance": a["due"], "Livrable": a["deliverable"], "Risques": a["risk_ids"],
                                "Statut": a["status"], "Avancement": a["progress"]} for a in actions]),
                 hide_index=True, use_container_width=True,
                 column_config={"Avancement": st.column_config.ProgressColumn(min_value=0, max_value=100, format="%d %%")})
    st.subheader("Registre des anomalies")
    st.caption(g("anomalie"))
    st.dataframe(pd.DataFrame([{"ID": a["id"], "Détectée le": a["detected_on"], "Dossier": a["dossier_ref"],
                                "Nature": a["nature"], "Gravité": a["severity"], "Risque": a["risk_id"],
                                "Contrôle": a["control_id"], "Échéance": a["due_on"], "Statut": a["status"],
                                "Résolution": a["resolution"]} for a in anomalies]),
                 hide_index=True, use_container_width=True)


def page_glossaire():
    st.title("Glossaire")
    st.caption("Une définition d'une phrase pour chaque terme financier utilisé.")
    for e in sorted(GLOSS.values(), key=lambda e: e["term"]):
        st.markdown(f"**{e['term']}** — {e['def']}")


{"Dashboard exécutif": page_dashboard, "Registre des risques": page_registre, "Cartographie": page_carto,
 "Diagnostic COSO": page_coso, "Contrôle interne": page_controles, "Suivi & anomalies": page_suivi,
 "Glossaire": page_glossaire}[page]()

st.markdown("<hr><p class='note' style='text-align:center'>Crédit Horizon Risk Intelligence · Projet EMSI – "
            "Contrôle interne & gestion des risques financiers · Aide à la décision : aucune décision d'octroi automatique</p>",
            unsafe_allow_html=True)

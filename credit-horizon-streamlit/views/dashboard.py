import re

import streamlit as st

from core import charts, repo, ui
from core.glossary import CATEGORY_TERM, define

ui.header("📊", "Dashboard exécutif", "Vue consolidée de l'exposition aux risques, du dispositif de contrôle interne et de l'avancement des actions correctives.")
s = repo.snapshot()
k = repo.kpis(s)
r = s["risks"]
c = s["controls"]


def first_sentence(t: str) -> str:
    x = re.split(r"(?<=[.;])\s", str(t or ""))[0]
    return re.sub(r"\s*;\s*$", ".", x)


# 1. Message principal ---------------------------------------------------------------
st.markdown('<div class="ch-hero">❝ Ce qu\'il faut retenir : la croissance reste possible si l\'octroi de crédit est encadré '
            'par des règles explicites (charte d\'appétence, rôles séparés, contrôles vérifiables).</div>', unsafe_allow_html=True)
top3 = r.sort_values(["score", "id"], ascending=[False, True]).head(3)
weak = s["components"].sort_values(["maturity", "id"]).iloc[0] if not s["components"].empty else None
vigil = [rid for rid in r.id if sum(rid in repo.split_ids(x) for x in c.risk_ids) <= 1] if not c.empty else list(r.id)
a = s["actions"]
pend = a[a.status != "Terminé"].sort_values(["priority", "id"]) if not a.empty else a

e1, e2, e3 = st.columns(3)
items = "".join(f"<li><b>{x.id} · {x.title}</b><br>{ui.level_pill(x.level, x.score)}</li>" for x in top3.itertuples())
e1.markdown(f'<div class="ch-card ch-sum"><h4>🎯 Les 3 risques prioritaires</h4><ol>{items}</ol></div>', unsafe_allow_html=True)
if weak is not None:
    e2.markdown(f'<div class="ch-card ch-sum"><h4>🛡️ Principale faiblesse de contrôle</h4>'
                f'<b>COSO : {weak["name"]}</b> <span class="ch-sub">(maturité {int(weak["maturity"])}/5)</span>'
                f'<p>{first_sentence(weak["gaps"] or weak["findings"])}</p>'
                f'<p>Point de vigilance : {", ".join(vigil)} ne reposent que sur un seul contrôle (ou aucun).</p></div>', unsafe_allow_html=True)
if len(pend):
    x = pend.iloc[0]
    e3.markdown(f'<div class="ch-card ch-sum"><h4>🚩 Action recommandée à la direction</h4><b>{x["id"]} · {x["title"]}</b>'
                f'<p>Priorité {x["priority"]} · {x["owner"]} · {x["due"]}</p>'
                f'<p class="ch-sub">Livrable : {x["deliverable"]}</p></div>', unsafe_allow_html=True)
e3.page_link("views/suivi.py", label="Voir le plan d'action", icon="➡️")

# 2. KPI essentiels -------------------------------------------------------------------
ui.kpis([
    ("Risques critiques", f"{k['critical']}/{k['total']}", f"{k['high']} élevés · score moyen {k['avg_score']:.1f} / 25", "red"),
    ("Risques couverts", f"{k['covered_risks']}/{k['total']}", "Rattachés à au moins un contrôle conçu", "green"),
    ("Contrôles opérationnels", f"{k['operational_controls']}/{k['total_controls']}", "Mis en œuvre et testés (statuts de démonstration)", "amber"),
    ("Maturité COSO", f"{k['avg_maturity']:.1f}/5", f"{k['deficient_principles']}/17 principes déficients", "brand"),
])
st.caption("ℹ️ « Risques couverts » et « contrôles opérationnels » ne mesurent pas la même chose : un risque est couvert dès qu'un "
           "contrôle lui est rattaché dans le dispositif proposé, alors qu'un contrôle n'est opérationnel qu'une fois mis en œuvre et "
           "testé. Statuts, historique, anomalies et avancements sont des données fictives de démonstration ; les risques, les cotes "
           "et les contrôles viennent du rapport.")

# 3. Priorités + cartographie ---------------------------------------------------------
t1, t2 = st.columns([3, 2])
with t1.container(border=True):
    st.markdown("**Priorités : top 5 des risques**", help=define("criticite"))
    top = r.sort_values(["score", "id"], ascending=[False, True]).head(5)
    st.dataframe(top[["id", "title", "category", "probability", "gravity", "score", "level", "owner"]].rename(columns={
        "id": "ID", "title": "Risque", "category": "Catégorie", "probability": "P", "gravity": "G", "score": "P × G", "level": "Criticité", "owner": "Responsable"}),
        hide_index=True, use_container_width=True,
        column_config={"P × G": st.column_config.ProgressColumn("P × G", min_value=0, max_value=25, format="%d")})
with t2.container(border=True):
    st.markdown("**Cartographie synthétique**", help=define("cartographie"))
    st.plotly_chart(charts.heatmap(r, compact=True), use_container_width=True, config={"displayModeBar": False})

# 4. Pourquoi ces risques ? -----------------------------------------------------------
with st.container(border=True):
    st.markdown("### Pourquoi ces risques ? Choisissez un risque")
    st.caption("Chaque risque est déduit d'un dysfonctionnement du cas ; chaque note P et G est justifiée par un fait du cas ou une hypothèse signalée.")
    rid = st.radio("Risque", list(r.id), horizontal=True, label_visibility="collapsed")
    x = r[r.id == rid].iloc[0]
    c1, c2, c3 = st.columns(3)
    basis = "Fait du cas" if x["basis"] == "Constat" else x["basis"]
    c1.markdown(f'<div class="ch-why-title">{x["id"]} · {x["title"]}</div>'
                f'<p>{x["category"]} &nbsp; {ui.level_pill(x["level"], int(x["score"]))} &nbsp; <b>{basis}</b></p>'
                f'<p class="ch-why-p">P = <b>{x["probability"]}</b> · G = <b>{x["gravity"]}</b> · Criticité = <b>{x["score"]}</b></p>',
                unsafe_allow_html=True)
    c1.caption(define(CATEGORY_TERM.get(x["category"], "risque")))
    c1.caption(f'{define("probabilite")}  \n{define("gravite")}')
    blocks = [("D'où vient ce risque (causes)", x["causes"]), ("Pourquoi ces notes P et G", x["justification"]),
              ("Ce qui peut arriver", x["event"]), ("Conséquences", x["consequences"]), ("Réponse prévue", x["recommendation"])]
    for i, (title, txt) in enumerate(blocks):
        [c2, c3][i % 2].markdown(f'<div class="ch-why"><b>{title}</b><p>{txt or "–"}</p></div>', unsafe_allow_html=True)

# 5. Détails et suivi (démo) ----------------------------------------------------------
st.markdown("#### Détails et suivi")
st.markdown('<div class="ch-demo">🧪 <b>Données de démonstration (fictives)</b> : historique des cotations, statuts des contrôles, '
            'anomalies et avancement du plan d\'action.</div>', unsafe_allow_html=True)
g1, g2, g3 = st.columns(3)
with g1.container(border=True):
    st.markdown("**Répartition des risques par catégorie**")
    st.plotly_chart(charts.donut_categories(r), use_container_width=True, config={"displayModeBar": False})
with g2.container(border=True):
    st.markdown("**Répartition par niveau de criticité**")
    st.caption("1–4 Faible · 5–9 Modéré · 10–15 Élevé · 16–25 Critique")
    st.plotly_chart(charts.bar_levels(r), use_container_width=True, config={"displayModeBar": False})
with g3.container(border=True):
    st.markdown("**Évolution des risques (démo)**")
    st.caption("Dernière cotation P × G connue en fin de mois")
    st.plotly_chart(charts.evolution(s["history"], list(r.id)), use_container_width=True, config={"displayModeBar": False})

b1, b2 = st.columns(2)
with b1.container(border=True):
    st.markdown("**Indicateurs de contrôle interne (démo)**", help=define("controle_interne"))
    an = s["anomalies"]
    closure = round(k["closed_anomalies"] / len(an) * 100) if len(an) else 0
    for label, v in [("Couverture des risques par au moins un contrôle", round(k["covered_risks"] / max(1, k["total"]) * 100)),
                     ("Contrôles opérationnels ou efficaces", round(k["operational_controls"] / max(1, k["total_controls"]) * 100)),
                     ("Taux de clôture des anomalies", closure), ("Avancement du plan d'action", k["action_progress"]),
                     ("Principes COSO non déficients", round((17 - k["deficient_principles"]) / 17 * 100))]:
        st.progress(v / 100, text=f"{label} — **{v} %**")
    st.caption(f"Anomalies ouvertes : {k['open_anomalies']} dont {k['overdue_anomalies']} en retard · "
               f"Dossiers TPE suspendus (règle de blocage C01) : {k['dossiers_blocked']}/{k['dossiers']}")
with b2.container(border=True):
    st.markdown("**Actions correctives en attente (démo)**", help=define("plan_action"))
    st.dataframe(pend[["priority", "id", "title", "owner", "due", "progress"]].rename(columns={
        "priority": "Prio.", "id": "ID", "title": "Action", "owner": "Responsable", "due": "Échéance", "progress": "Avancement"}),
        hide_index=True, use_container_width=True, column_config={"Avancement": st.column_config.ProgressColumn("Avancement", min_value=0, max_value=100, format="%d %%")})

st.page_link("views/assistant.py", label="Demander à Risk Advisor une analyse de la situation", icon="✨")

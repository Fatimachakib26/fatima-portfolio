"""Crédit Horizon – nouvelle interface ouverte dans Streamlit, avec enregistrement des saisies sur le serveur.

Lancement : python3 -m streamlit run plateforme_html.py   (puis http://localhost:8510)
La version rose d'origine (connexion par rôles) : python3 -m streamlit run app.py

La page affichée est ../credit_horizon_site.html (reconstruite par credit-horizon-site/build.mjs).
Les calculs, règles métier (C01…), modes simplifié/expert, thème et arabe tournent dans la page.
Chaque saisie (dossiers, risques, contrôles, anomalies, actions, brouillon, préférences, quiz)
est envoyée à Streamlit, qui l'écrit dans data/plateforme_donnees.json. Au lancement suivant,
même depuis un autre navigateur, la plateforme repart de ces données.
"""
import json
import os
import tempfile
import time
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

ICI = Path(__file__).resolve().parent
SITE = ICI.parent / "credit_horizon_site.html"
DONNEES = ICI / "data" / "plateforme_donnees.json"
COMPOSANT = ICI / ".composant_plateforme"

st.set_page_config(page_title="Crédit Horizon", page_icon="🛡️", layout="wide", initial_sidebar_state="collapsed")
st.markdown(
    """<style>
    header[data-testid="stHeader"], [data-testid="stToolbar"], footer, [data-testid="stSidebarCollapsedControl"] { display: none !important; }
    .block-container, [data-testid="stMainBlockContainer"] { padding: 0 !important; max-width: 100% !important; }
    [data-testid="stAppViewContainer"] { background: #f8fafc; }
    iframe { display: block; border: 0; }
    </style>""",
    unsafe_allow_html=True,
)

if not SITE.exists():
    st.error(f"Fichier introuvable : {SITE}. Reconstruisez-le avec `node build.mjs` dans credit-horizon-site.")
    st.stop()

# Pont entre la page et Streamlit (protocole des composants Streamlit, sans bibliothèque externe).
# 1. La page attend les données enregistrées sur le serveur et les place dans son stockage local.
# 2. Elle démarre ensuite l'application.
# 3. Chaque écriture « credit-horizon-* » est renvoyée à Streamlit (regroupée toutes les 0,4 s).
PONT = """<script>
(function () {
  var PREFIX = "credit-horizon", started = false, timer = null, rev = 0;
  function send(type, extra) { var m = { isStreamlitMessage: true, type: type }; for (var k in extra) m[k] = extra[k]; window.parent.postMessage(m, "*"); }
  function snapshot() { var o = {}; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(PREFIX) === 0) o[k] = localStorage.getItem(k); } return o; }
  function push() { timer = null; send("streamlit:setComponentValue", { value: { rev: Date.now() + "-" + (++rev), data: snapshot() }, dataType: "json" }); }
  function schedule() { if (started && !timer) timer = setTimeout(push, 400); }
  var set = Storage.prototype.setItem, del = Storage.prototype.removeItem;
  Storage.prototype.setItem = function (k, v) { set.call(this, k, v); if (String(k).indexOf(PREFIX) === 0) schedule(); };
  Storage.prototype.removeItem = function (k) { del.call(this, k); if (String(k).indexOf(PREFIX) === 0) schedule(); };
  window.addEventListener("message", function (e) {
    var d = e.data; if (!d || d.type !== "streamlit:render" || started) return;
    var a = d.args || {}, saved = a.donnees;
    if (saved && typeof saved === "object") {
      Object.keys(snapshot()).forEach(function (k) { if (!(k in saved)) del.call(localStorage, k); });
      Object.keys(saved).forEach(function (k) { set.call(localStorage, k, saved[k]); });
    }
    send("streamlit:setFrameHeight", { height: a.hauteur || 900 });
    var s = document.createElement("script"); s.textContent = document.getElementById("app-js").textContent; document.body.appendChild(s);
    started = true;
    if (!saved) schedule();
  });
  send("streamlit:componentReady", { apiVersion: 1 });
})();
</script>"""


def preparer_composant() -> Path:
    """Copie la page dans un dossier de composant, l'application ne démarrant qu'après le chargement des données."""
    html = SITE.read_text(encoding="utf-8")
    debut = html.rindex("<script>")
    fin = html.rindex("</script>")
    js = html[debut + len("<script>"):fin]
    page = html[:debut] + '<script type="text/plain" id="app-js">' + js + "</script>" + PONT + html[fin + len("</script>"):]
    COMPOSANT.mkdir(exist_ok=True)
    cible = COMPOSANT / "index.html"
    if not cible.exists() or cible.read_text(encoding="utf-8") != page:
        cible.write_text(page, encoding="utf-8")
    return COMPOSANT


def lire_donnees():
    try:
        return json.loads(DONNEES.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError):
        return None


def ecrire_donnees(data: dict) -> None:
    """Écriture atomique : un fichier temporaire remplace l'ancien, jamais de fichier à moitié écrit."""
    DONNEES.parent.mkdir(exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=DONNEES.parent, prefix=".plateforme-", suffix=".json")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False)
    os.replace(tmp, DONNEES)


plateforme = components.declare_component("credit_horizon_plateforme", path=str(preparer_composant()))

hauteur = st.query_params.get("h", "900")
hauteur = int(hauteur) if str(hauteur).isdigit() else 900

# Les données du serveur ne sont envoyées qu'au premier affichage de la séance.
premier = "ch_charge" not in st.session_state
st.session_state["ch_charge"] = True
retour = plateforme(donnees=lire_donnees() if premier else None, hauteur=hauteur, key="plateforme", default=None)

if isinstance(retour, dict) and retour.get("rev") and retour["rev"] != st.session_state.get("ch_rev"):
    st.session_state["ch_rev"] = retour["rev"]
    data = retour.get("data") or {}
    if isinstance(data, dict) and all(isinstance(k, str) and k.startswith("credit-horizon") and isinstance(v, str) for k, v in data.items()):
        ecrire_donnees(data)
        st.session_state["ch_sauve"] = time.strftime("%H:%M:%S")

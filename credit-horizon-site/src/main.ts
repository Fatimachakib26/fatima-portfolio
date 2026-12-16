import { state, save, audit, nextId, splitIds, snapshot, resetBaseline, replaceState, setPersist, maturity, SEED, type Row } from "./store";
import { identity, connectStore, queueSave, saveRoles, saveFile, capability, searchPeople, profiles, sharedStore, type Identity } from "./platform";
import { computeKpis } from "./logic/kpis";
import { levelFromScore, LEVEL_TREATMENT, PROBABILITY_SCALE, GRAVITY_SCALE, type Level } from "./logic/scoring";
import { analyzeDossier, CHECKLIST, PRODUCTS, GUARANTEE_TYPES, isRequired } from "./logic/dossier-analysis";
import { offlineAnswer } from "./logic/offline-advisor";
import { buildContext, ADVISOR_RULES } from "./logic/ai-context";
import { md } from "./markdown";
import { evaluate, riskParams, SECTORS, BASE_PD, BASE_LGD, NO_STRESS, ANALYST_ROLE, termBand, type Segment, type Stress } from "./logic/credit";
import { CONCEPTS, COURSES, MEMO, QUIZ, EXERCISES, TYPOLOGY, CHAIN, THREE_LINES, FUNCTIONS, type Concept } from "./logic/course";
import marts from "../../data-pipeline/data/marts/sba_marts.json";
import { icon as lucide } from "./icons";
import { t as tr, setLang, type Lang } from "./i18n";

/* ================================================================ rôles et droits */
const ROLES: Record<string, string> = {
  admin: "Administrateur", direction: "Direction générale", risques: "Analyste risque crédit",
  commercial: "Chargé d'affaires", controle: "Contrôle interne", lecteur: "Lecture seule",
};
const PERMS: Record<string, string[]> = {
  "risks.write": ["admin", "risques"],
  "controls.write": ["admin", "controle"],
  "coso.write": ["admin", "controle"],
  "actions.write": ["admin", "direction", "risques", "controle"],
  "recos.write": ["admin", "risques", "controle"],
  "anom.create": ["admin", "direction", "risques", "commercial", "controle"],
  "anom.write": ["admin", "direction", "risques", "controle"],
  "dossiers.write": ["admin", "risques", "commercial"],
  "team.manage": ["admin"],
  "audit.view": ["admin", "direction", "controle"],
};
const PERM_LABELS: Record<string, string> = {
  "risks.write": "Modifier le registre des risques", "controls.write": "Gérer les fiches de contrôle", "coso.write": "Apprécier les principes COSO",
  "actions.write": "Piloter le plan d'action", "recos.write": "Gérer les recommandations", "anom.create": "Déclarer une anomalie",
  "anom.write": "Traiter et clôturer une anomalie", "dossiers.write": "Saisir et analyser les dossiers TPE", "team.manage": "Gérer l'équipe et les rôles",
  "audit.view": "Consulter le journal d'audit",
};

const session: { me: Identity | null; role: string; members: Record<string, string>; ready: boolean; storeError: string } = {
  me: null, role: "lecteur", members: {}, ready: false, storeError: "",
};
const can = (p: string) => PERMS[p]?.includes(session.role) ?? false;
const who = () => `${session.me?.name ?? "—"} (${ROLES[session.role]})`;
function resolveRole() {
  const me = session.me!;
  session.role = me.mode === "local" || me.isOwner ? "admin" : session.members[me.id] || "lecteur";
}

/* ================================================================ utilitaires */
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const nf = new Intl.NumberFormat("fr-FR");
const n0 = (v: number) => nf.format(Math.round(v));
const pct = (v: number | null | undefined, d = 1) => (v == null || isNaN(v) ? "–" : `${(v * 100).toFixed(d).replace(".", ",")} %`);
const usd = (v: number) => (v >= 1e9 ? `${(v / 1e9).toFixed(1).replace(".", ",")} Md$` : v >= 1e6 ? `${(v / 1e6).toFixed(1).replace(".", ",")} M$` : v >= 1e3 ? `${n0(v / 1e3)} k$` : `${n0(v)} $`);
const mmad = (v: number) => `${(v / 1e6).toFixed(v >= 1e7 ? 1 : 2).replace(".", ",")} M MAD`;
const mad = (v: unknown) => (v === "" || v == null || isNaN(Number(v)) ? "–" : `${n0(Number(v))} MAD`);
const today = () => new Date().toISOString().slice(0, 10);
const fdate = (s: string) => (s ? new Date(s).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "–");

const LVL: Record<Level, string> = { Faible: "low", Modéré: "mid", Élevé: "high", Critique: "crit" };
const level = (l: Level, s?: number) => `<span class="lvl ${LVL[l]}"><i></i>${l}${s !== undefined ? `<b>${s}</b>` : ""}</span>`;
const STATUS_TONE: Record<string, string> = {
  Terminé: "ok", Clôturée: "ok", Efficace: "ok", Opérationnel: "ok", "Mise en œuvre": "ok", Satisfaisant: "ok",
  "En cours": "info", "En déploiement": "info", Partiel: "warn",
  Ouverte: "bad", Bloqué: "bad", Déficient: "bad", Abandonnée: "mute",
  "À faire": "mute", "À lancer": "mute", Proposé: "mute", "Non évalué": "mute",
};
const status = (s: string) => `<span class="st ${STATUS_TONE[s] ?? (s.startsWith("Incomplet") ? "bad" : s.startsWith("Complet") ? "ok" : "mute")}">${esc(s)}</span>`;
const ids = (v: unknown) => splitIds(v).map((x) => `<span class="ref">${esc(x)}</span>`).join("");

const ALIAS: Record<string, string> = {
  overview: "dashboard", synthese: "target", presentation: "present", portfolio: "chart", learn: "learn", risks: "risk", credit: "wallet", dossiers: "folder", controls: "shield", actions: "list",
  framework: "scale", advisor: "sparkles", admin: "users", down: "download", settings: "settings", activity: "history",
};
const icon = (k: string, cls = "") => lucide(ALIAS[k] ?? k, cls);

let toastT: any;
function toast(msg: string, bad = false) {
  const el = document.getElementById("toast")!;
  el.textContent = msg;
  el.className = "toast show" + (bad ? " bad" : "");
  clearTimeout(toastT);
  toastT = setTimeout(() => (el.className = "toast"), 3400);
}
function download(name: string, content: string, type = "text/csv;charset=utf-8") {
  Promise.resolve()
    .then(() => saveFile(name, content, type))
    .then(() => toast(`${name} prêt.`))
    .catch((e: any) => toast(e?.code === "dismissed" || e?.code === "not_granted" ? "Téléchargement annulé." : "Le téléchargement n'a pas pu démarrer.", true));
}
function csv(rows: Row[], cols: [string, string][]) {
  const e = (v: unknown) => {
    const s = String(v ?? "").replace(/\r?\n/g, " ");
    return /[";]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [cols.map((c) => e(c[1])).join(";"), ...rows.map((r) => cols.map((c) => e(r[c[0]])).join(";"))].join("\r\n");
}
function record(action: string, entity: string, id: string, details = "") {
  audit(who(), action, entity, id, details);
  save();
}

/* ================================================================ état d'interface */
const ui: any = { tour: null, step: 1, errors: {}, closed: {}, restored: 0, quiz: { filter: "all", i: 0, show: false }, resid: false, stress: { ...NO_STRESS }, sel: null, view: "table", filter: "", cat: "", dossier: null, draft: null, tab: {}, chat: [] as Row[], busy: false, ai: false, names: {} };
const tab = (page: string, def: string) => ui.tab[page] ?? def;

/* ---------------------------------------------------------------- préférences (cet appareil) */
type Prefs = { theme: "system" | "light" | "dark"; mode: "simple" | "expert"; lang: Lang; collapsed: boolean };
const PKEY = "credit-horizon-prefs";
const prefs: Prefs = (() => {
  const d: Prefs = { theme: "system", mode: "simple", lang: "fr", collapsed: false };
  try { return { ...d, ...JSON.parse(localStorage.getItem(PKEY) || "{}") }; } catch { return d; }
})();
function applyPrefs() {
  const root = document.documentElement;
  const dark = prefs.theme === "dark" || (prefs.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.dataset.theme = dark ? "dark" : "light";
  root.lang = prefs.lang;
  root.dir = prefs.lang === "ar" ? "rtl" : "ltr";
  setLang(prefs.lang);
  document.body.classList.toggle("side-collapsed", prefs.collapsed);
  document.body.classList.toggle("expert", prefs.mode === "expert");
}
function setPref<K extends keyof Prefs>(k: K, v: Prefs[K]) {
  prefs[k] = v;
  try { localStorage.setItem(PKEY, JSON.stringify(prefs)); } catch { /* préférence conservée pour cette séance seulement */ }
  applyPrefs();
}
const expert = () => prefs.mode === "expert";

/* ---------------------------------------------------------------- glossaire et infobulles */
const GLOSSARY: Record<string, [string, string]> = {
  pd: ["PD", "Probabilité de défaut : la chance qu'un emprunteur ne rembourse pas, sur 12 mois ou sur la durée du prêt."],
  lgd: ["LGD", "Perte en cas de défaut : la part du montant prêté qui est perdue si l'emprunteur ne rembourse pas, après garanties."],
  ead: ["EAD", "Exposition au défaut : le montant encore dû au moment où l'emprunteur fait défaut."],
  el: ["Perte attendue", "EL = PD × LGD × EAD. C'est le coût « normal » du risque, couvert par les provisions."],
  ifrs9: ["IFRS 9", "Norme comptable qui impose de provisionner les pertes attendues, en trois stades selon la dégradation du risque."],
  pg: ["P × G", "Criticité d'un risque : probabilité (1 à 5) multipliée par gravité (1 à 5). 1–4 faible, 5–9 modéré, 10–15 élevé, 16–25 critique."],
  coso: ["COSO 2013", "Référentiel de contrôle interne : 5 composantes et 17 principes pour donner une assurance raisonnable."],
  hhi: ["HHI", "Indice de Herfindahl : mesure la concentration du portefeuille. Plus il est élevé, plus le risque dépend de peu de secteurs."],
  stress: ["Stress test", "Simulation d'un scénario défavorable (récession, crise d'un secteur) pour mesurer l'effet sur les pertes et les provisions."],
  residuel: ["Risque résiduel", "Le risque qui subsiste une fois les contrôles en place."],
  raci: ["RACI", "Qui Réalise, qui Approuve (responsabilité finale), qui est Consulté, qui est Informé, pour chaque activité."],
  c01: ["Règle C01", "Contrôle de complétude : un dossier incomplet ou incohérent ne peut pas être présenté pour avis."],
};
/** Terme technique expliqué : infobulle au survol et au focus clavier. */
const term = (k: string, label?: string) => {
  const [l, d] = GLOSSARY[k];
  return `<span class="term" tabindex="0" role="note" aria-label="${esc(`${label ?? l} : ${d}`)}">${label ?? l}<span class="tip" aria-hidden="true">${esc(d)}</span></span>`;
};
/** Origine des données : réelles (SBA, États-Unis, USD) ou simulées (portefeuille marocain fictif, MAD). */
const srcTag = (k: "real" | "sim") => k === "real"
  ? `<span class="src real">${icon("check")}Données réelles · SBA, États-Unis (USD)</span>`
  : `<span class="src sim">${icon("flask")}Simulation · portefeuille marocain fictif (MAD)</span>`;
const demo = (r?: Row) => (r?.is_demo ? `<span class="demo-tag" title="Donnée de démonstration">${tr("Démo")}</span>` : "");

/* ================================================================ briques d'interface */
const head = (title: string, lead: string, actions = "", eyebrow = "") =>
  `<header class="ph"><div class="ph-t"><div class="ph-i">${icon(route() === "risks" && ui.view === "matrix" ? "grid" : route() === "credit" && tab("credit", "mesure") === "stress" ? "flask" : route())}</div><div>${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ""}<h1>${title}</h1><p class="lead">${lead}</p></div></div>${actions ? `<div class="ph-a">${actions}</div>` : ""}</header>`;
const panel = (title: string, body: string, opts: { aside?: string; cls?: string; sub?: string } = {}) =>
  `<section class="panel ${opts.cls ?? ""}">${title || opts.aside ? `<div class="panel-h"><div>${title ? `<h2>${title}</h2>` : ""}${opts.sub ? `<p>${opts.sub}</p>` : ""}</div>${opts.aside ?? ""}</div>` : ""}${body}</section>`;
const metric = (label: string, value: string, note = "", tone = "") => `<div class="metric ${tone}"><span>${label}</span><strong>${value}</strong>${note ? `<small>${note}</small>` : ""}</div>`;
const table = (head: string[], rows: unknown[][], opts: { cls?: string; empty?: string; num?: number[] } = {}) =>
  rows.length
    ? `<div class="tw"><table class="${opts.cls ?? ""}"><thead><tr>${head.map((h, i) => `<th class="${opts.num?.includes(i) ? "n" : ""}">${h}</th>`).join("")}</tr></thead><tbody>${rows
        .map((r) => `<tr>${r.map((c, i) => `<td class="${opts.num?.includes(i) ? "n" : ""}">${c}</td>`).join("")}</tr>`)
        .join("")}</tbody></table></div>`
    : `<div class="empty">${opts.empty ?? "Aucun élément."}</div>`;
const btn = (label: string, act: string, extra = "", kind = "") => `<button class="btn ${kind}" data-act="${act}" ${extra}>${label}</button>`;
const tabs = (page: string, items: [string, string, number?][], cur: string) =>
  `<nav class="tabs" role="tablist">${items.map(([k, l, n]) => `<button role="tab" aria-selected="${k === cur}" class="${k === cur ? "on" : ""}" data-act="tab" data-page="${page}" data-id="${k}">${l}${n != null ? `<span>${n}</span>` : ""}</button>`).join("")}</nav>`;
const note = (t: string, kind = "") => `<div class="note ${kind}">${t}</div>`;
const meter = (v: number, max = 1, tone = "") => `<span class="meter ${tone}"><i style="width:${Math.max(0, Math.min(100, (v / max) * 100))}%"></i></span>`;
const readonly = (t: string) => note(`${icon("lock")} ${t}`, "lock");
const gate = (what: string) => `<div class="gate">${icon("gauge")}<div><b>${what}</b><p class="small">Ces calculs détaillés s'affichent en mode expert. Vous pouvez y passer à tout moment et revenir au mode simplifié depuis la barre du haut.</p></div><button class="btn ghost" data-act="expert-on">${icon("gauge")}<span>Afficher le mode expert</span></button></div>`;

/* ---------------------------------------------------------------- graphiques */
const CAT_COLORS: Record<string, string> = { Crédit: "#2a78d6", Liquidité: "#ea6a35", Opérationnel: "#1fae74" };
const LVL_COLORS: Record<string, string> = { Faible: "#16a34a", Modéré: "#eab308", Élevé: "#f97316", Critique: "#dc2626" };
function donut(data: { label: string; value: number; color: string }[], unit = "risques") {
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  let a0 = -Math.PI / 2;
  const R = 70, r = 44, cx = 90, cy = 90;
  const p = (rad: number, a: number) => `${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a)).toFixed(2)}`;
  const arcs = data.map((d) => {
    const a1 = a0 + (d.value / total) * Math.PI * 2, large = a1 - a0 > Math.PI ? 1 : 0, mid = (a0 + a1) / 2;
    const out = `<path d="M${p(R, a0)} A${R},${R} 0 ${large} 1 ${p(R, a1 - 0.0001)} L${p(r, a1 - 0.0001)} A${r},${r} 0 ${large} 0 ${p(r, a0)} Z" fill="${d.color}" class="seg-arc"><title>${esc(d.label)} : ${d.value}</title></path>
      <text x="${(cx + 57 * Math.cos(mid)).toFixed(1)}" y="${(cy + 57 * Math.sin(mid) + 4).toFixed(1)}" text-anchor="middle" class="svg-in">${d.value}</text>`;
    a0 = a1;
    return out;
  });
  return `<div class="chart-row"><svg viewBox="0 0 180 180" class="donut" role="img" aria-label="${esc(data.map((d) => `${d.label} ${d.value}`).join(", "))}">${arcs.join("")}<text x="90" y="90" text-anchor="middle" class="svg-big">${total}</text><text x="90" y="107" text-anchor="middle" class="svg-s">${unit}</text></svg>
    <ul class="legend">${data.map((d) => `<li><i style="background:${d.color}"></i>${esc(d.label)} <b>${d.value}</b></li>`).join("")}</ul></div>`;
}
function bars(data: { label: string; value: number; color: string }[]) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const W = 300, H = 170, bw = 46, gap = (W - data.length * bw) / (data.length + 1);
  return `<svg viewBox="0 0 ${W} ${H + 24}" class="chart" role="img" aria-label="${esc(data.map((d) => `${d.label} ${d.value}`).join(", "))}">
    ${[0, 0.5, 1].map((t) => `<line x1="0" x2="${W}" y1="${H - t * (H - 20)}" y2="${H - t * (H - 20)}" class="gl"/>`).join("")}
    ${data.map((d, i) => {
      const h = (d.value / max) * (H - 20), x = gap + i * (bw + gap);
      return `<rect x="${x}" y="${H - h}" width="${bw}" height="${Math.max(h, 0)}" rx="4" fill="${d.color}"><title>${d.label} : ${d.value}</title></rect>
        <text x="${x + bw / 2}" y="${H - h - 6}" text-anchor="middle" class="svg-v">${d.value}</text><text x="${x + bw / 2}" y="${H + 17}" text-anchor="middle" class="svg-s">${d.label}</text>`;
    }).join("")}</svg>`;
}
function lines(points: { label: string; avg: number; max: number }[]) {
  const W = 320, H = 160, L = 26, n = points.length;
  const X = (i: number) => L + (n <= 1 ? 0 : (i * (W - L - 10)) / (n - 1));
  const Y = (v: number) => H - (v / 25) * (H - 10);
  const path = (k: "avg" | "max") => points.map((q, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(q[k]).toFixed(1)}`).join(" ");
  return `<svg viewBox="0 0 ${W} ${H + 40}" class="chart" role="img" aria-label="Évolution des scores de risque">
    ${[0, 5, 10, 15, 20, 25].map((v) => `<line x1="${L}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="${L - 5}" y="${Y(v) + 4}" text-anchor="end" class="svg-s">${v}</text>`).join("")}
    <path d="${path("max")}" fill="none" stroke="#2a78d6" stroke-width="2"/><path d="${path("avg")}" fill="none" stroke="#0f9f6e" stroke-width="2"/>
    ${points.map((q, i) => `<circle cx="${X(i)}" cy="${Y(q.max)}" r="4" fill="#2a78d6"><title>${q.label} – maximum ${q.max}</title></circle><circle cx="${X(i)}" cy="${Y(q.avg)}" r="4" fill="#0f9f6e"><title>${q.label} – moyenne ${q.avg}</title></circle>
      <text x="${X(i)}" y="${H + 16}" text-anchor="middle" class="svg-s">${q.label}</text>`).join("")}
    <g transform="translate(${L + 40},${H + 34})"><rect width="14" height="3" y="-4" fill="#2a78d6"/><text x="18" class="svg-s">Score maximal</text><rect x="120" width="14" height="3" y="-4" fill="#0f9f6e"/><text x="138" class="svg-s">Score moyen</text></g></svg>`;
}
const kpi = (l: string, v: string, h: string, t = "", read = "", ic = "") => `<div class="kpi ${t}"><div class="kpi-h">${ic ? icon(ic) : ""}<span>${l}</span></div><b>${v}</b><small>${h}</small>${read ? `<p class="read">${read}</p>` : ""}</div>`;
const ind = (l: string, v: number) => `<div class="ind"><div><span>${l}</span><b>${v} %</b></div><div class="bar"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></div></div>`;

function columns(data: { label: string; value: number; note?: string; muted?: boolean }[], fmt: (v: number) => string, max?: number) {
  const m = max ?? Math.max(...data.map((d) => d.value), 0.0001);
  return `<div class="cols" role="img" aria-label="${esc(data.map((d) => `${d.label} ${fmt(d.value)}`).join(", "))}">${data
    .map((d) => `<div class="col ${d.muted ? "muted" : ""}" title="${esc(d.label)} : ${fmt(d.value)}${d.note ? " – " + esc(d.note) : ""}"><span class="v">${fmt(d.value)}</span><span class="bar"><i style="height:${(d.value / m) * 100}%"></i></span><span class="l">${esc(d.label)}</span></div>`)
    .join("")}</div>`;
}
function matrix(risks: Row[], compact = false) {
  let h = `<div class="mx ${compact ? "compact" : ""}"><div class="mx-yl">Probabilité</div><div class="mx-g">`;
  for (let p = 5; p >= 1; p--) {
    h += `<div class="mx-ax">${p}${compact ? "" : `<small>${PROBABILITY_SCALE[p - 1].label}</small>`}</div>`;
    for (let g = 1; g <= 5; g++) {
      const s = p * g, l = levelFromScore(s);
      const here = risks.filter((r) => +r.probability === p && +r.gravity === g);
      h += `<div class="mx-c ${LVL[l]}" title="P${p} × G${g} = ${s} (${l})"><em>${s}</em>${here.map((r) => `<button class="mx-r ${ui.sel === r.id ? "on" : ""}" data-act="sel" data-id="${r.id}" title="${esc(r.title)}">${r.id}</button>`).join("")}</div>`;
    }
  }
  h += `<div></div>${[1, 2, 3, 4, 5].map((g) => `<div class="mx-ax x">${g}${compact ? "" : `<small>${GRAVITY_SCALE[g - 1].label}</small>`}</div>`).join("")}</div></div><div class="mx-xl">Gravité</div>`;
  return h;
}

/* ================================================================ modales */
type Field = { k: string; l: string; t?: "text" | "textarea" | "select" | "number" | "date" | "range"; o?: string[]; req?: boolean; full?: boolean; min?: number; max?: number; hint?: string };
let onSubmit: ((v: Row) => string | void) | null = null;
function modal(title: string, fields: Field[], values: Row, submit: (v: Row) => string | void) {
  onSubmit = submit;
  const f = fields.map((x) => {
    const v = values[x.k] ?? (x.t === "range" ? x.min ?? 0 : "");
    const id = `f_${x.k}`;
    let input = "";
    if (x.t === "textarea") input = `<textarea id="${id}" name="${x.k}" ${x.req ? "required" : ""}>${esc(v)}</textarea>`;
    else if (x.t === "select") input = `<select id="${id}" name="${x.k}">${x.o!.map((o) => `<option ${o === String(v) ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
    else if (x.t === "range") input = `<div class="range"><input id="${id}" type="range" name="${x.k}" min="${x.min}" max="${x.max}" value="${v}" oninput="this.nextElementSibling.value=this.value"><output>${v}</output></div>`;
    else input = `<input id="${id}" name="${x.k}" type="${x.t || "text"}" value="${esc(v)}" ${x.req ? "required" : ""}>`;
    return `<div class="fld ${x.full || x.t === "textarea" ? "full" : ""}"><label for="${id}">${x.l}${x.req ? " <i>*</i>" : ""}</label>${input}${x.hint ? `<small>${esc(x.hint)}</small>` : ""}</div>`;
  }).join("");
  document.getElementById("modal")!.innerHTML = `<div class="scrim" data-act="close"></div><div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><div class="dlg-h"><h3 id="dlg-t">${esc(title)}</h3><button class="icon-btn" data-act="close" aria-label="Fermer">${icon("close")}</button></div>
    <form id="mform" class="form">${f}<p class="err full" id="merr" role="alert"></p><div class="full dlg-a"><button type="button" class="btn ghost" data-act="close">Annuler</button><button class="btn primary">Enregistrer</button></div></form></div>`;
  document.getElementById("modal")!.className = "open";
  (document.querySelector("#mform input, #mform textarea, #mform select") as HTMLElement | null)?.focus();
}
function confirmBox(text: string, yes: () => void, label = "Supprimer") {
  document.getElementById("modal")!.innerHTML = `<div class="scrim" data-act="close"></div><div class="dlg small" role="alertdialog" aria-modal="true"><div class="dlg-h"><h3>Confirmer</h3></div><p>${esc(text)}</p>
    <div class="dlg-a"><button class="btn ghost" data-act="close">Annuler</button><button class="btn danger" id="yes">${label}</button></div></div>`;
  document.getElementById("modal")!.className = "open";
  document.getElementById("yes")!.onclick = () => {
    close();
    yes();
  };
}
function close() {
  document.getElementById("modal")!.className = "";
  document.getElementById("modal")!.innerHTML = "";
  onSubmit = null;
}

/* ================================================================ portefeuille de référence (SBA) */
const M: any = marts;
const O = M.overview;
const T = M.tables;
const LOANS = M.files.loans;
const MIN_SAMPLE = 100; // en dessous, un taux de défaut n'est pas interprétable
const AGE_FR: Record<string, string> = {
  "Existing, 5 or more years": "Existante, 5 ans et plus", "Existing or more than 2 years old": "Existante, plus de 2 ans",
  "New, Less than 1 Year old": "Nouvelle, moins d'1 an", "New Business or 2 years or less": "Nouvelle, 2 ans ou moins",
  "Less than 2 years old but at least 1": "1 à 2 ans", "Less than 3 years old but at least 2": "2 à 3 ans", "Less than 4 years old but at least 3": "3 à 4 ans", "Less than 5 years old but at least 4": "4 à 5 ans",
  "Change of Ownership": "Reprise d'entreprise", "Startup, Loan Funds will Open Business": "Création (le prêt finance l'ouverture)", Unanswered: "Non renseigné",
};

/* ================================================================ pages */
function overviewDetails() {
  const s = snapshot(), k = computeKpis(s as any), r = s.risks;
  const cats = Object.keys(CAT_COLORS).map((c) => ({ label: c, value: r.filter((x) => x.category === c).length, color: CAT_COLORS[c] })).filter((d) => d.value);
  const lv = (["Faible", "Modéré", "Élevé", "Critique"] as Level[]).map((l) => ({ label: l, value: r.filter((x) => x.level === l).length, color: LVL_COLORS[l] }));
  const months = Array.from(new Set(s.history.map((h) => String(h.recorded_at).slice(0, 7)))).sort();
  const MO = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  const evo = months.map((m) => {
    const last: Record<string, number> = {};
    s.history.filter((h) => String(h.recorded_at).slice(0, 7) <= m).forEach((h) => (last[h.risk_id] = h.score));
    const v = Object.entries(last).filter(([id]) => r.some((x) => x.id === id)).map(([, x]) => x);
    return { label: MO[Number(m.slice(5)) - 1], avg: v.length ? +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : 0, max: v.length ? Math.max(...v) : 0 };
  });
  const top = [...r].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, 5);
  const pend = s.actions.filter((a) => a.status !== "Terminé").slice(0, 6);
  const closure = s.anomalies.length ? Math.round((k.closedAnomalies / s.anomalies.length) * 100) : 0;
  const e = evaluate(state.portfolio as Segment[]);
  const sev = evaluate(state.portfolio as Segment[], { pdMult: 2, lgdAdd: 0.1, sector: "", sectorMult: 1, singleDefault: 0 });
  const segMax = Math.max(...e.rows.map((x) => x.provision), 1);
  return `<div class="kpis">
      ${kpi("Risques recensés", `${k.total}`, `Score moyen ${k.avgScore.toFixed(1).replace(".", ",")} / 25`)}
      ${kpi("Risques critiques", `${k.critical}`, `${k.high} risques élevés`, "red")}
      ${kpi("Contrôles opérationnels", `${k.operationalControls}/${k.totalControls}`, `${k.coveredRisks}/${k.total} risques couverts`, "green")}
      ${kpi("Actions en attente", `${k.pendingActions}`, `Avancement moyen ${k.actionProgress} %`, "amber")}
      ${kpi("Anomalies ouvertes", `${k.openAnomalies}`, `${k.overdueAnomalies} en retard`, k.overdueAnomalies ? "red" : "")}
      ${kpi("Maturité COSO", `${k.avgMaturity.toFixed(1).replace(".", ",")}/5`, `${k.deficientPrinciples}/17 principes déficients`, "amber")}
      ${kpi("Pertes attendues 12 mois", `${mmad(e.el12).replace(" M MAD", "")}<em> M MAD</em>`, `provisions IFRS 9 ${mmad(e.provision)}`, "blue")}
    </div>
    <div class="g3">
      ${panel("Répartition par catégorie", donut(cats))}
      ${panel("Répartition par niveau de criticité", `<p class="small top0">1–4 Faible · 5–9 Modéré · 10–15 Élevé · 16–25 Critique</p>${bars(lv)}`)}
      ${panel("Évolution des risques", `<p class="small top0">Dernière cotation P × G connue en fin de mois</p>${lines(evo)}`)}
    </div>
    <div class="g2w">
      ${panel("Top 5 des risques prioritaires", table(["#", "Risque", "Catégorie", "P", "G", "Criticité", "Responsable"], top.map((x, i) => [
        `<b class="mute-t">${i + 1}</b>`, `<a href="#risks" data-act="sel" data-id="${x.id}" class="lk"><b>${x.id}</b> · ${esc(x.title)}</a>`, `<span class="dot" style="background:${CAT_COLORS[x.category] ?? "#94a3b8"}"></span>${esc(x.category)}`, x.probability, x.gravity, `<span class="pill ${LVL[x.level as Level]}">${x.level} · ${x.score}</span>`, `<small>${esc(x.owner)}</small>`])) +
        `<a class="lnk" href="#risks">Registre complet →</a>`)}
      ${panel("Cartographie synthétique", matrix(r, true) + `<div class="legend inline">${Object.entries(LVL_COLORS).map(([l, c]) => `<span><i style="background:${c}"></i>${l}</span>`).join("")}</div><button class="lnk" data-act="view" data-id="matrix">Ouvrir →</button>`)}
    </div>
    <div class="g2w">
      ${panel("Risque de crédit · provisions IFRS 9 par secteur", `<div class="hbars">${[...e.rows].sort((a, b) => b.provision - a.provision).map((x) => `<div class="hb"><span title="${esc(x.sector)}">${esc(x.sector)}</span><div class="bar"><i style="width:${(x.provision / segMax) * 100}%"></i></div><b>${mmad(x.provision)}</b></div>`).join("")}</div>
        <p class="small">Portefeuille fictif de ${mmad(e.ead)} · couverture ${pct(e.coverage, 2)} · en récession sévère (PD × 2, LGD + 10 pts) : <b>${mmad(sev.provision)}</b>.</p>
        <button class="lnk" data-act="menu-go" data-go="goto:credit:stress">Stress test →</button>`)}
      ${panel("Repère de marché", `<p class="small top0">Taux de défaut par année d'octroi · prêts SBA 7(a) aux petites entreprises</p>
        ${columns(T.by_cohort.map((c: Row) => ({ label: `${String(c.cohort_fy).slice(2)}`, value: c.default_rate, muted: c.cohort_fy >= 2018 })), (v) => pct(v, 1))}
        <p class="small">PD annuelle de référence <b>${pct(BASE_PD, 2)}</b> · LGD <b>${pct(BASE_LGD, 0)}</b> · défaut médian ${O.median_months_to_default.toFixed(0)} mois après l'octroi.</p><a class="lnk" href="#portfolio">Analyse →</a>`)}
    </div>
    <div class="g2">
      ${panel("Indicateurs de contrôle interne", ind("Couverture des risques par au moins un contrôle", Math.round((k.coveredRisks / Math.max(1, k.total)) * 100)) +
        ind("Contrôles opérationnels ou efficaces", Math.round((k.operationalControls / Math.max(1, k.totalControls)) * 100)) + ind("Taux de clôture des anomalies", closure) +
        ind("Avancement du plan d'action", k.actionProgress) + ind("Principes COSO non déficients", Math.round(((17 - k.deficientPrinciples) / 17) * 100)) +
        `<p class="small">Dossiers TPE suspendus (règle de blocage C01) : ${k.dossiersBlocked}/${k.dossiers}</p>`)}
      ${panel("Actions correctives en attente", `<ul class="alist">${pend.map((a) => `<li><span class="prio ${String(a.priority).toLowerCase()}">${esc(a.priority)}</span><div><b>${a.id}</b> · ${esc(a.title)}<small>${esc(a.owner)} · ${esc(a.due)}</small></div><div class="mini"><div class="bar"><i style="width:${a.progress}%"></i></div><small>${a.progress} %</small></div></li>`).join("")}</ul><a class="lnk" href="#actions">Plan d'action →</a>`)}
    </div>`;
}

function pOverview() {
  const s = snapshot(), k = computeKpis(s as any), r = s.risks;
  const e = evaluate(state.portfolio as Segment[]);
  const name = session.me?.mode === "local" ? "" : (session.me?.name ?? "").split(/\s+/)[0];
  const hour = new Date().getHours();
  const hello = prefs.lang === "ar" ? tr("Bonjour") : hour < 18 ? "Bonjour" : "Bonsoir";
  const lv = (["Faible", "Modéré", "Élevé", "Critique"] as Level[]).map((l) => ({ label: l, value: r.filter((x) => x.level === l).length, color: LVL_COLORS[l] }));
  const blocked = state.dossiers.filter((d) => d.analysis?.blocking);
  const late = state.anomalies.filter((a) => a.status !== "Clôturée" && a.due_on && a.due_on < today());
  const stuck = state.actions.filter((a) => a.status === "Bloqué");
  const crit = r.filter((x) => x.level === "Critique");
  const todo = [
    ...blocked.map((d) => ({ ic: "folder", tone: "bad", title: `Dossier ${d.id} · ${esc(d.company?.name)}`, why: `Présentation suspendue : ${esc((d.analysis?.completeness?.missingDocs?.length ? `${d.analysis.completeness.missingDocs.length} pièce(s) manquante(s)` : "incohérence à lever"))}.`, act: `data-act="dos-open" data-id="${d.id}"`, cta: "Compléter", d })),
    ...late.map((a) => ({ ic: "clock", tone: "bad", title: `Anomalie ${a.id} en retard`, why: `${esc(String(a.nature).slice(0, 90))}${String(a.nature).length > 90 ? "…" : ""} · échéance ${fdate(a.due_on)}.`, act: `data-act="menu-go" data-go="goto:actions:anoms"`, cta: "Traiter", d: a })),
    ...stuck.map((a) => ({ ic: "alert", tone: "warn", title: `Action ${a.id} bloquée`, why: `${esc(a.title)} · ${esc(a.owner)}.`, act: `data-act="menu-go" data-go="goto:actions:plan"`, cta: "Débloquer", d: a })),
  ];
  const covered = Math.round((k.coveredRisks / Math.max(1, k.total)) * 100);
  const lead = crit.length
    ? `${crit.length} risque${crit.length > 1 ? "s" : ""} critique${crit.length > 1 ? "s" : ""} (${crit.map((x) => x.id).join(", ")}) et ${todo.length} point${todo.length > 1 ? "s" : ""} à traiter aujourd'hui.`
    : `Aucun risque critique. ${todo.length} point${todo.length > 1 ? "s" : ""} à traiter aujourd'hui.`;
  const quick: [string, string, string, string][] = [
    ["filePlus", "Analyser un crédit", "Saisie guidée en 6 étapes", `data-act="dos-new"`],
    ["grid", "Voir la cartographie", "Où se situent les 8 risques", `href="#risks/matrix"`],
    ["flask", "Lancer une simulation", "Effet d'une récession sur les pertes", `href="#credit/stress"`],
    ["sparkles", "Poser une question", "L'assistant analyse les données", `href="#advisor"`],
    ...(can("anom.create") ? [["alert", "Déclarer une anomalie", "Le jour de sa détection (C04)", `data-act="anom-new"`] as [string, string, string, string]] : []),
    ["download", "Exporter les données", "CSV et sauvegarde complète", `href="#admin/data"`],
  ];
  return `<section class="hero"><div><p class="eyebrow">${new Date().toLocaleDateString(prefs.lang === "ar" ? "ar-MA" : "fr-FR", { weekday: "long", day: "numeric", month: "long" })}${name ? ` · ${hello}, ${esc(name)}` : ""}</p>
      <h1>${tr("Tableau de bord stratégique des risques")}</h1><p class="lead">${lead}</p></div>
      <div class="hero-a"><button class="btn primary lg" data-act="dos-new">${icon("filePlus")}<span>${tr("Analyser un crédit")}</span></button></div></section>
    <div class="kpis four">
      ${kpi("Risques critiques", `${k.critical}<em>/${k.total}</em>`, `${k.high} élevés · score moyen ${k.avgScore.toFixed(1).replace(".", ",")}/25`, k.critical ? "red" : "green",
        k.critical ? `À traiter en priorité : ils dépassent l'appétence au risque (16 et plus sur 25).` : "Aucun risque au-delà de l'appétence.", "risk")}
      ${kpi("Dossiers à compléter", `${blocked.length}<em>/${state.dossiers.length}</em>`, "suspendus par la règle C01", blocked.length ? "amber" : "green",
        blocked.length ? "Ils ne peuvent pas être présentés pour avis tant qu'une pièce manque." : "Tous les dossiers peuvent être transmis pour avis.", "folder")}
      ${kpi("Risques couverts", `${covered}<em> %</em>`, `${k.coveredRisks}/${k.total} rattachés à un contrôle`, covered === 100 ? "green" : "amber",
        `Mais seulement ${k.operationalControls} contrôle${k.operationalControls > 1 ? "s" : ""} sur ${k.totalControls} fonctionne${k.operationalControls > 1 ? "nt" : ""} déjà.`, "shield")}
      ${kpi("Perte attendue à 12 mois", `${mmad(e.el12).replace(" M MAD", "")}<em> M MAD</em>`, `soit ${pct(e.el12 / (e.ead || 1), 2)} de l'encours (démo)`, "blue",
        `Sur 1 000 MAD prêtés, environ ${Math.round((e.el12 / (e.ead || 1)) * 1000)} MAD risquent d'être perdus en un an.`, "wallet")}
    </div>
    <div class="g2w">
      ${panel(`${icon("alert")} ${tr("À traiter")}`, todo.length ? `<ul class="todo-list">${todo.slice(0, 6).map((x) => `<li class="${x.tone}"><span class="ti">${icon(x.ic)}</span><div><b>${x.title}</b> ${demo(x.d)}<small>${x.why}</small></div><button class="btn ghost sm" ${x.act}>${x.cta}${icon("arrowR", "flip")}</button></li>`).join("")}</ul>${todo.length > 6 ? `<p class="small">${todo.length - 6} autre(s) point(s) dans le suivi.</p>` : ""}`
        : `<div class="empty">${icon("ok")} ${tr("Aucun dossier ne nécessite d'intervention.")}</div>`, { sub: "Dossiers suspendus, anomalies en retard et actions bloquées." })}
      ${panel("Niveau des risques", `${bars(lv)}<p class="small">Chaque barre compte les risques du registre par niveau de ${term("pg", "criticité P × G")}. Cliquez sur la cartographie pour le détail.</p><a class="lnk" href="#risks/matrix">Ouvrir la cartographie ${icon("arrowR", "flip")}</a>`)}
    </div>
    ${panel(tr("Actions rapides"), `<div class="quick">${quick.map(([ic, l, d, a]) => `${a.startsWith("href") ? `<a class="qa" ${a}>` : `<button class="qa" ${a}>`}<span class="qi">${icon(ic)}</span><span><b>${l}</b><small>${d}</small></span>${a.startsWith("href") ? "</a>" : "</button>"}`).join("")}</div>`)}
    <details class="more" ${expert() ? "open" : ""}><summary>${icon("chevDown")}<span>${tr("Afficher les indicateurs détaillés")}</span><small>7 indicateurs, graphiques, provisions ${term("ifrs9")}, repère de marché, contrôle interne</small></summary>${overviewDetails()}</details>`;
}

function pActivity() {
  const mine = can("audit.view") ? state.audit : state.audit.filter((a) => a.who === who());
  const today0 = today();
  const groups: Record<string, Row[]> = {};
  mine.slice(0, 120).forEach((a) => { const d = String(a.at).slice(0, 10); (groups[d] ??= []).push(a); });
  const ICON_OF: Record<string, string> = { Création: "plus", Modification: "edit", Suppression: "trash", Question: "sparkles", Import: "upload", Appréciation: "check", Réinitialisation: "reset" };
  return head(tr("Activités récentes"), can("audit.view") ? "Toutes les opérations enregistrées dans la plateforme, les plus récentes d'abord." : "Vos opérations récentes. Le journal complet est réservé à la direction et au contrôle interne.") +
    (mine.length ? Object.entries(groups).map(([d, list]) => panel(d === today0 ? "Aujourd'hui" : fdate(d), `<ol class="timeline">${list.map((a) => `<li><span class="ti">${icon(ICON_OF[a.action] ?? "activity")}</span><div><b>${esc(a.action)}</b> · ${esc(a.entity)} ${a.id ? `<span class="ref">${esc(a.id)}</span>` : ""}<small>${new Date(a.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} · ${esc(a.who)}${a.details ? ` · ${esc(a.details)}` : ""}</small></div></li>`).join("")}</ol>`)).join("")
      : panel("", `<div class="empty">${icon("history")}<p><b>Aucune activité pour l'instant.</b> Chaque création, modification ou suppression apparaîtra ici.</p><button class="btn primary" data-act="dos-new">${icon("filePlus")}${tr("Analyser un crédit")}</button></div>`));
}

function pSettings() {
  const opt = (k: keyof Prefs, v: string, label: string, ic: string, desc: string) =>
    `<button class="choice ${prefs[k] === v ? "on" : ""}" data-act="pref" data-k="${k}" data-v="${v}" aria-pressed="${prefs[k] === v}">${icon(ic)}<span><b>${label}</b><small>${desc}</small></span>${prefs[k] === v ? icon("check", "chk-ic") : ""}</button>`;
  return head(tr("Paramètres"), "Préférences d'affichage, enregistrées sur cet appareil.") +
    panel(tr("Niveau d'utilisation"), `<div class="choices">${opt("mode", "simple", tr("Mode simplifié"), "eye", "Explications accessibles, résultats visuels, parcours guidé.")}${opt("mode", "expert", tr("Mode expert"), "gauge", "PD, LGD, EAD, provisions IFRS 9, COSO, indicateurs avancés.")}</div>`) +
    panel(tr("Thème"), `<div class="choices three">${opt("theme", "system", tr("Thème du système"), "monitor", "Suit le réglage de l'appareil.")}${opt("theme", "light", tr("Thème clair"), "sun", "Fond clair.")}${opt("theme", "dark", tr("Thème sombre"), "moon", "Fond sombre, moins de lumière.")}</div>`) +
    panel(tr("Langue"), `<div class="choices">${opt("lang", "fr", "Français", "lang", "Interface et contenu en français.")}${opt("lang", "ar", "العربية", "lang", "واجهة بالعربية، من اليمين إلى اليسار. المحتوى الأكاديمي بالفرنسية.")}</div>`) +
    panel("Données de cet appareil", `<p class="small">Vos saisies sont enregistrées dans ce navigateur${sharedStore() ? " et synchronisées avec l'équipe" : ""}. Exports, sauvegardes et restauration : <a href="#admin/data">Administration</a>.</p>`);
}

function pPortfolio() {
  const sec = T.by_sector as Row[];
  const totalUsd = sec.reduce((a, r) => a + r.approved_usd, 0);
  const big = sec.filter((x) => x.resolved > 1000);
  const age = [...(T.by_business_age as Row[])].sort((a, b) => b.loans - a.loans);
  const newBiz = age.filter((a) => /^New|Startup/i.test(a.business_age));
  const existing = age.find((a) => /5 or more/i.test(a.business_age));
  const newRate = newBiz.reduce((a, r) => a + r.defaults, 0) / Math.max(1, newBiz.reduce((a, r) => a + r.resolved, 0));
  const coll = T.by_collateral as Row[];
  const cy = coll.find((c) => c.collateral === true), cn = coll.find((c) => c.collateral === false);
  const lo = big.reduce((a, b) => (a.default_rate < b.default_rate ? a : b)), hi = big.reduce((a, b) => (a.default_rate > b.default_rate ? a : b));
  const t = tab("portfolio", "analyse");
  const body = t === "analyse"
    ? `<div class="metrics">
        ${metric("Prêts décaissés", n0(O.loans_funded), `${O.cohorts} · ${O.lenders} prêteurs`)}
        ${metric("Taux de défaut", pct(O.default_rate, 2), `${n0(O.defaults)} pertes sur ${n0(O.loans_resolved)} prêts dénoués`, "bad")}
        ${metric("Taux de perte", pct(O.loss_rate, 2), `${usd(O.chargeoff_usd)} passés en perte`)}
        ${metric("Prêt médian", usd(O.median_loan_usd), `durée médiane ${Math.round(O.median_term_months / 12)} ans`)}
        ${metric("Délai médian avant perte", `${O.median_months_to_default.toFixed(0)} mois`, `${pct(O.share_defaults_within_24m, 0)} des pertes avant 24 mois`)}
      </div>
      ${panel("Ce que ces données apprennent à Crédit Horizon", `<ul class="insights">
        <li><div>${ids("R03, C07")}</div><p><b>Le secteur pèse sur le risque.</b> Parmi les secteurs de plus de 1 000 prêts dénoués, le défaut va de ${pct(lo.default_rate)} (${esc(lo.sector.toLowerCase())}) à ${pct(hi.default_rate)} (${esc(hi.sector.toLowerCase())}). Le suivi de la concentration doit comparer chaque secteur du portefeuille à ces repères.</p></li>
        <li><div>${ids("R04, C05")}</div><p><b>Les pertes arrivent tard.</b> La moitié survient plus de ${O.median_months_to_default.toFixed(0)} mois après l'octroi : la surveillance des retards doit couvrir toute la vie du prêt, pas seulement la première année.</p></li>
        <li><div>${ids("R01, R02")}</div><p><b>L'ancienneté compte.</b> Entreprises nouvelles ou en création : ${pct(newRate)} de défaut, contre ${pct(existing?.default_rate)} pour celles de 5 ans et plus. La grille commune d'analyse doit l'intégrer.</p></li>
        <li><div>${ids("Charte")}</div><p><b>La garantie réelle réduit le défaut</b> : ${pct(cn?.default_rate)} sans garantie, ${pct(cy?.default_rate)} avec. Argument pour le niveau « autorisation renforcée » de la charte.</p></li>
      </ul><p class="small">Repère externe : prêts américains du programme SBA 7(a). Ces chiffres ne décrivent pas le portefeuille de Crédit Horizon.</p>`)}
      ${expert() ? "" : gate("Tableaux par cohorte, secteur, montant, durée, garantie et ancienneté")}${!expert() ? "" : `<div class="grid g-1-1">
        ${panel("Défaut par année d'octroi", columns(T.by_cohort.map((c: Row) => ({ label: `FY${String(c.cohort_fy).slice(2)}`, value: c.default_rate, note: `${n0(c.resolved)} prêts dénoués`, muted: c.cohort_fy >= 2018 })), (v) => pct(v, 1)) +
          `<p class="small">Cohortes 2018 et 2019 en clair : encore des prêts en cours, leur taux peut évoluer.</p>`)}
        ${panel("Délai entre octroi et perte", columns(T.time_to_default.map((b: Row) => ({ label: b.bucket.replace(" mois", ""), value: b.share })), (v) => pct(v, 0)) + `<p class="small">Répartition des ${n0(O.defaults)} prêts passés en perte, en mois.</p>`)}
      </div>
      ${panel("Secteurs d'activité", table(["Secteur", "Prêts", "Part de l'encours", "Taux de défaut", "Taux de perte"], sec.slice(0, 14).map((r) => [esc(r.sector), n0(r.loans), `<div class="mcell">${meter(r.approved_usd / totalUsd, 0.2)}<span>${pct(r.approved_usd / totalUsd)}</span></div>`, `<div class="mcell">${meter(r.default_rate ?? 0, 0.16, "bad")}<span>${pct(r.default_rate)}</span></div>`, pct(r.loss_rate)]), { num: [1, 4] }),
        { sub: `Les trois premiers secteurs représentent ${pct(O.top3_sector_share, 0)} de l'encours (indice de Herfindahl ${O.hhi_sector.toFixed(3).replace(".", ",")}).` })}
      <div class="grid g-1-1-1">
        ${panel("Montant du prêt", table(["Tranche", "Prêts", "Défaut"], T.by_size.map((r: Row) => [esc(r.size_band), n0(r.loans), pct(r.default_rate)]), { num: [1, 2] }))}
        ${panel("Durée", table(["Durée", "Prêts", "Défaut"], T.by_term.map((r: Row) => [esc(r.term_band), n0(r.loans), pct(r.default_rate)]), { num: [1, 2] }))}
        ${panel("Garantie et taux", table(["Caractéristique", "Prêts", "Défaut"], [
          ...coll.map((r: Row) => [r.collateral ? "Avec garantie réelle" : "Sans garantie réelle", n0(r.loans), pct(r.default_rate)]),
          ...(T.by_rate_type as Row[]).map((r) => [r.rate_type === "F" ? "Taux fixe" : "Taux variable", n0(r.loans), pct(r.default_rate)]),
        ], { num: [1, 2] }))}
      </div>
      ${panel("Ancienneté de l'entreprise", table(["Ancienneté déclarée", "Prêts", "Dénoués", "Taux de défaut"], age.map((r) => [esc(AGE_FR[r.business_age] ?? r.business_age), n0(r.loans), n0(r.resolved), r.resolved < MIN_SAMPLE ? `<span class="mute-t" title="Moins de ${MIN_SAMPLE} prêts dénoués : taux non significatif">n.s.</span>` : pct(r.default_rate)]), { num: [1, 2, 3] }), { sub: `Taux non significatif (n.s.) en dessous de ${MIN_SAMPLE} prêts dénoués.` })}`}`
    : `<div class="grid g-1-1 top">${panel("Source", `<dl class="kv">
          <dt>Éditeur</dt><dd>${esc(M.source.publisher)}</dd>
          <dt>Jeu de données</dt><dd>${esc(M.source.dataset)}<br><small>Identifiant ${esc(M.source.dataset_identifier)}</small></dd>
          <dt>Page officielle</dt><dd><a href="${M.source.landing_page}" target="_blank" rel="noopener">data.sba.gov ${icon("ext")}</a></dd>
          <dt>Fichier analysé</dt><dd><a href="${LOANS.url}" target="_blank" rel="noopener">${esc(LOANS.name)}</a></dd>
          <dt>Situation au</dt><dd>${fdate(O.as_of)} · ${esc(M.source.update_frequency.toLowerCase())}</dd>
          <dt>Licence</dt><dd>${esc(M.source.license)}</dd>
          <dt>Volume brut</dt><dd>${n0(LOANS.rows)} lignes × ${LOANS.columns} colonnes · ${(LOANS.bytes / 1e6).toFixed(1).replace(".", ",")} Mo</dd>
          <dt>Empreinte SHA-256</dt><dd><code class="hash">${LOANS.sha256}</code></dd>
          <dt>Téléchargé le</dt><dd>${fdate(LOANS.downloaded_at)}</dd>
        </dl><p class="small">Vérification : téléchargez le fichier depuis la page officielle et calculez son empreinte (<code>sha256sum</code> sous Linux et macOS, <code>Get-FileHash</code> sous Windows). Une empreinte identique prouve qu'il s'agit exactement du fichier analysé. L'éditeur publie une version par trimestre : un fichier plus récent aura une autre empreinte.</p>`)}
        ${panel("Méthode", `<ol class="steps">
          <li><b>Acquisition</b><span>Téléchargement depuis le portail officiel, contrôle de la taille annoncée, calcul de l'empreinte, manifeste.</span></li>
          <li><b>Profilage</b><span>Chaque colonne lue en texte, sans conversion : vides, valeurs distinctes, formats, écarts avec le dictionnaire officiel.</span></li>
          <li><b>Validation et nettoyage</b><span>Neuf règles numérotées et comptées ; toute ligne écartée est conservée avec la règle qui l'a écartée.</span></li>
          <li><b>Minimisation</b><span>Nom, adresse et code postal des emprunteurs supprimés : inutiles à l'analyse du risque.</span></li>
          <li><b>Tables d'analyse</b><span>Agrégats par cohorte, secteur, montant, durée, ancienneté et garantie, avec des définitions uniques.</span></li>
          <li><b>Contrôle croisé</b><span>Taux de défaut recalculé indépendamment depuis le fichier brut ; totaux de chaque table rapprochés.</span></li>
        </ol>`)}</div>
      ${panel("Réconciliation", `<div class="recon"><div><strong>${n0(LOANS.rows)}</strong><span>lignes brutes</span></div><b>=</b><div><strong>${n0(LOANS.rows - 1146)}</strong><span>lignes retenues</span></div><b>+</b><div><strong>1 146</strong><span>lignes rejetées</span></div></div>
        <div class="grid g-1-1">${table(["Règle", "Motif du rejet", "Lignes"], [["R02", "Doublon exact d'une ligne précédente", "1 136"], ["R07", "Prêt passé en perte sans date de passage en perte", "10"]], { num: [2] })}
        ${table(["Population", "Prêts", "Traitement"], [["Dénoués : remboursés ou passés en perte", n0(O.loans_resolved), "base des taux"], ["En cours, issue non publiée (EXEMPT)", n0(O.loans_active_undisclosed), "exclus : issue inconnue"], ["Non décaissés : annulés ou engagés", n0(LOANS.rows - 1146 - O.loans_funded), "exclus : aucun risque porté"]], { num: [1] })}</div>`)}`;
  return head(tr("Repères de marché"), `${srcTag("real")} Données publiques et vérifiables de défaut sur les prêts aux petites entreprises, utilisées comme repère externe pour coter les risques du registre.`,
    `<button class="btn ghost" data-act="exp-marts">${icon("down")} Données (CSV)</button>`, `Source officielle · U.S. Small Business Administration · situation au ${fdate(O.as_of)}`) +
    tabs("portfolio", [["analyse", "Analyse"], ["source", "Source et méthode"]], t) + body;
}

/* ---------------------------------------------------------------- risques */
const RISK_FIELDS: Field[] = [
  { k: "title", l: "Intitulé", req: true, full: true },
  { k: "category", l: "Catégorie", t: "select", o: ["Crédit", "Liquidité", "Opérationnel", "Conformité", "Stratégique"] },
  { k: "basis", l: "Fondement", t: "select", o: ["Constat", "Hypothèse"] },
  { k: "event", l: "Événement redouté", t: "textarea", req: true },
  { k: "causes", l: "Causes", t: "textarea" },
  { k: "consequences", l: "Conséquences", t: "textarea" },
  { k: "probability", l: "Probabilité", t: "range", min: 1, max: 5, hint: PROBABILITY_SCALE.map((p) => `${p.v} ${p.label}`).join(" · ") },
  { k: "gravity", l: "Gravité", t: "range", min: 1, max: 5, hint: GRAVITY_SCALE.map((p) => `${p.v} ${p.label}`).join(" · ") },
  { k: "justification", l: "Justification de la cotation", t: "textarea" },
  { k: "owner", l: "Responsable", req: true },
  { k: "control_ids", l: "Contrôles associés", hint: "Identifiants séparés par des virgules, ex. C01, C04" },
  { k: "coso_principles", l: "Principes COSO", hint: "Ex. P10, P12" },
  { k: "recommendation", l: "Recommandation", t: "textarea" },
  { k: "treatment", l: "Stratégie de traitement", t: "select", o: ["Réduire", "Éviter", "Transférer", "Accepter", "Réduire et transférer (garanties)", "Réduire et transférer (diversifier les ressources)"] },
  { k: "res_probability", l: "Probabilité résiduelle visée", t: "range", min: 1, max: 5, hint: "Après mise en service des contrôles" },
  { k: "res_gravity", l: "Gravité résiduelle visée", t: "range", min: 1, max: 5 },
];
const resid = (x: Row) => (x.res_probability && x.res_gravity ? Number(x.res_probability) * Number(x.res_gravity) : null);

function pRisks() {
  const all = snapshot().risks.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const w = can("risks.write");
  const sel = all.find((x) => x.id === ui.sel);
  const cats = Array.from(new Set(all.map((r) => r.category)));
  const rows = all
    .filter((x) => !ui.cat || x.category === ui.cat)
    .map((x) => `<tr class="row ${sel?.id === x.id ? "on" : ""}" data-act="sel" data-id="${x.id}" tabindex="0" data-text="${esc([x.id, x.title, x.event, x.causes, x.consequences, x.owner, x.level].join(" ").toLowerCase())}">
      <td><span class="ref">${x.id}</span></td><td><b>${esc(x.title)}</b><small>${esc(x.category)} · ${esc(x.owner)}</small></td>
      <td class="n">${x.probability}</td><td class="n">${x.gravity}</td><td>${level(x.level, x.score)}</td><td>${resid(x) ? level(levelFromScore(resid(x)!), resid(x)!) : "–"}</td><td class="ids">${ids(x.control_ids)}</td></tr>`).join("");
  const view = ui.view === "matrix" ? panel("", `<div class="toolbar"><div class="seg sm" role="group" aria-label="Niveau de risque"><button class="${ui.resid ? "" : "on"}" data-act="resid" data-id="0">Risque inhérent</button><button class="${ui.resid ? "on" : ""}" data-act="resid" data-id="1">Risque résiduel visé</button></div><span class="count">${ui.resid ? "Après mise en service des contrôles (hypothèse)" : "Avant tout dispositif de maîtrise"}</span></div>` +
      matrix(ui.resid ? all.map((x) => ({ ...x, probability: x.res_probability ?? x.probability, gravity: x.res_gravity ?? x.gravity })) : all)) : panel("", `<div class="toolbar"><input id="q" type="search" placeholder="Rechercher un risque, une cause, un responsable" value="${esc(ui.filter)}" aria-label="Rechercher">
      <select id="cat" aria-label="Catégorie"><option value="">Toutes catégories</option>${cats.map((c) => `<option ${c === ui.cat ? "selected" : ""}>${esc(c)}</option>`).join("")}</select><span class="count" id="qn"></span></div>
      <div class="tw"><table id="rt" class="hover"><thead><tr><th></th><th>Risque</th><th class="n">P</th><th class="n">G</th><th>Inhérent</th><th>Résiduel visé</th><th>Contrôles</th></tr></thead><tbody>${rows}</tbody></table></div>`);
  return head(ui.view === "matrix" ? tr("Cartographie") : tr("Registre"), ui.view === "matrix" ? `Chaque risque est placé selon sa probabilité (verticale) et sa gravité (horizontale). Plus il est en haut à droite, plus il est grave. Cliquez sur un risque pour ouvrir sa fiche.` : `Les risques identifiés, cotés par ${term("pg")}. Criticité : 1–4 faible, 5–9 modéré, 10–15 élevé, 16–25 critique.`,
    `
     <button class="btn ghost" data-act="exp-risks">${icon("down")} CSV</button>${w ? btn(`${icon("plus")} Nouveau risque`, "risk-new", "", "primary") : ""}`) +
    (w ? "" : readonly("Lecture seule : le registre est tenu par la fonction risques.")) +
    `<div class="grid ${sel ? "g-7-5 top" : ""}">${view}${sel ? riskDetail(sel, w) : ""}</div>`;
}

function riskDetail(x: Row, w: boolean) {
  const hist = state.history.filter((h) => h.risk_id === x.id);
  const ctrls = state.controls.filter((c) => splitIds(c.risk_ids).includes(x.id));
  const acts = state.actions.filter((a) => splitIds(a.risk_ids).includes(x.id));
  const rec = state.recommendations.find((r) => r.risk_id === x.id);
  return `<aside class="panel detail" aria-label="Fiche ${x.id}"><div class="panel-h"><div><p class="eyebrow">${x.id} · ${esc(x.category)} · ${esc(x.basis)}</p><h2>${esc(x.title)}</h2></div><button class="icon-btn" data-act="sel" data-id="" aria-label="Fermer la fiche">${icon("close")}</button></div>
    <div class="score-line">${level(x.level, x.score)}<span>P ${x.probability} · ${PROBABILITY_SCALE[x.probability - 1].label}</span><span>G ${x.gravity} · ${GRAVITY_SCALE[x.gravity - 1].label}</span></div>
    <p class="treat">${LEVEL_TREATMENT[x.level as Level]}</p>
    <dl class="kv stack"><dt>Événement redouté</dt><dd>${esc(x.event)}</dd><dt>Causes</dt><dd>${esc(x.causes) || "–"}</dd><dt>Conséquences</dt><dd>${esc(x.consequences) || "–"}</dd>
      <dt>Justification</dt><dd>${esc(x.justification) || "–"}</dd><dt>Responsable</dt><dd>${esc(x.owner)}</dd>
      <dt>Traitement</dt><dd>${esc(x.treatment) || "–"}</dd>
      <dt>Risque résiduel visé</dt><dd>${resid(x) ? `${level(levelFromScore(resid(x)!), resid(x)!)} <small>P ${x.res_probability} × G ${x.res_gravity}, une fois les contrôles en service (hypothèse)</small>` : "–"}</dd>
      <dt>Contrôles</dt><dd>${ctrls.map((c) => `<div class="li"><span class="ref">${c.id}</span> ${esc(c.name)} ${status(c.status)}</div>`).join("") || "Aucun contrôle associé"}</dd>
      <dt>Recommandation</dt><dd>${esc(rec?.action ?? x.recommendation) || "–"}</dd>
      <dt>Actions</dt><dd>${acts.map((a) => `<div class="li"><span class="ref">${a.id}</span> ${esc(a.title)} ${status(a.status)}</div>`).join("") || "–"}</dd>
      <dt>Historique</dt><dd>${hist.map((h) => `${fdate(h.recorded_at)} · ${h.score}`).join(" → ")}</dd></dl>
    <div class="dlg-a">${w ? `${btn("Supprimer", "risk-del", `data-id="${x.id}"`, "ghost danger-t")}${btn("Modifier", "risk-edit", `data-id="${x.id}"`, "ghost")}` : ""}${btn(`${icon("advisor")} Analyser`, "ask", `data-q="Analyse le risque ${x.id} : explique sa cotation, son rattachement COSO, les repères du portefeuille de référence et propose une recommandation complète."`, "primary")}</div></aside>`;
}

/* ---------------------------------------------------------------- risque de crédit */
const SEG_FIELDS: Field[] = [
  { k: "sector", l: "Secteur", t: "select", o: SECTORS, full: true },
  { k: "ead", l: "Encours exposé au défaut – EAD (MAD)", t: "number", req: true },
  { k: "term", l: "Durée moyenne (mois)", t: "number", req: true },
  { k: "collateral", l: "Part garantie par une sûreté réelle (%)", t: "range", min: 0, max: 100 },
  { k: "stage2", l: "Encours en stade 2 – risque dégradé (%)", t: "range", min: 0, max: 50 },
  { k: "stage3", l: "Encours en stade 3 – en défaut (%)", t: "range", min: 0, max: 30 },
];
const pctp = (v: number) => pct(v, 2);

function stressResult() {
  const b = evaluate(state.portfolio as Segment[]);
  const st = evaluate(state.portfolio as Segment[], ui.stress as Stress);
  const d = st.provision - b.provision;
  return `<div class="metrics four">${metric("Provisions de base", mmad(b.provision), `couverture ${pctp(b.coverage)} de l'encours`)}${metric("Provisions sous stress", mmad(st.provision), `couverture ${pctp(st.coverage)}`, "bad")}${metric("Dotation supplémentaire", mmad(d), `${d >= 0 ? "+" : ""}${pct(d / (b.provision || 1), 0)} par rapport à la base`, d > 0 ? "warn" : "")}${metric("Pertes attendues 12 mois", mmad(st.el12), `base ${mmad(b.el12)}`)}</div>` +
    table(["Secteur", "Encours", "PD 12 mois base → stress", "LGD base → stress", "Provision base", "Provision stress", "Écart"], st.rows.map((r, i) => {
      const r0 = b.rows[i];
      return [esc(r.sector), mmad(r.ead), `${pctp(r0.pd)} → <b>${pctp(r.pd)}</b>`, `${pct(r0.lgd, 0)} → <b>${pct(r.lgd, 0)}</b>`, mmad(r0.provision), mmad(r.provision), `<b class="${r.provision > r0.provision ? "bad-t" : ""}">${mmad(r.provision - r0.provision)}</b>`];
    }).concat(st.singleLoss ? [[`<b>Défaut d'une contrepartie</b>`, mmad(ui.stress.singleDefault), "100 %", pct(Math.min(1, BASE_LGD + ui.stress.lgdAdd), 0), "–", mmad(st.singleLoss), `<b class="bad-t">${mmad(st.singleLoss)}</b>`]] : []), { num: [1, 4, 5, 6] });
}

function pCredit() {
  const t = tab("credit", "mesure");
  const w = can("risks.write");
  const r = evaluate(state.portfolio as Segment[]);
  const wpd = r.rows.reduce((a, x) => a + x.pd * x.ead, 0) / (r.ead || 1);
  const wlgd = r.rows.reduce((a, x) => a + x.lgd * x.ead, 0) / (r.ead || 1);
  let body = "";
  if ((t === "params" || t === "role") && !expert()) {
    body = gate(t === "params" ? "Paramètres PD et LGD calibrés sur le portefeuille de référence" : "Fiche de rôle de l'analyste risque crédit");
  } else if (t === "mesure" && !expert()) {
    const segMax = Math.max(...r.rows.map((x) => x.provision), 1);
    body = `<div class="kpis three">${kpi("Montant prêté", mmad(r.ead), `${state.portfolio.length} secteurs d'activité`, "", "C'est l'encours : ce que les clients doivent encore rembourser.", "wallet")}
        ${kpi("Perte attendue sur un an", mmad(r.el12), `${pct(r.el12 / (r.ead || 1), 2)} du montant prêté`, "amber", `Sur 1 000 MAD prêtés, environ ${Math.round((r.el12 / (r.ead || 1)) * 1000)} MAD risquent de ne pas être remboursés.`, "alert")}
        ${kpi("Provisions à constituer", mmad(r.provision), `couverture ${pctp(r.coverage)}`, "blue", "Réserve comptable mise de côté pour absorber ces pertes (" + term("ifrs9") + ").", "shield")}</div>` +
      panel("Où se concentre le risque ?", `<div class="hbars">${[...r.rows].sort((a, b) => b.provision - a.provision).map((x) => `<div class="hb"><span title="${esc(x.sector)}">${esc(x.sector)}</span><div class="bar"><i style="width:${(x.provision / segMax) * 100}%"></i></div><b>${mmad(x.provision)}</b></div>`).join("")}</div>
        <p class="small">Provisions par secteur : plus la barre est longue, plus le secteur pèse sur les pertes. Les trois premiers secteurs représentent ${pct(r.top3, 0)} de l'encours. Portefeuille fictif de démonstration.</p>
        <div class="dlg-a left"><a class="btn primary" href="#credit/stress">${icon("flask")}<span>Simuler une crise</span></a></div>`) + gate("Tableau détaillé par segment : PD, LGD, EAD, stades IFRS 9 et concentration (HHI)");
  } else if (t === "mesure") {
    body = (w ? "" : readonly("Lecture seule : le portefeuille est tenu par l'analyste risque crédit.")) +
      `<div class="metrics">${metric("Encours exposé (EAD)", mmad(r.ead), `${state.portfolio.length} segments sectoriels`)}${metric("PD 12 mois pondérée", pctp(wpd), `référence SBA ${pctp(BASE_PD)}`)}${metric("LGD pondérée", pct(wlgd, 1), `référence SBA ${pct(BASE_LGD, 1)}`)}${metric("Pertes attendues 12 mois", mmad(r.el12), `EL = PD × LGD × EAD`)}${metric("Provisions IFRS 9", mmad(r.provision), `couverture ${pctp(r.coverage)} de l'encours`, "warn")}</div>` +
      panel("Pertes attendues et provisions par segment", table(["Secteur", "Encours (EAD)", "Garanti", "Durée", "PD 12 mois", "LGD", "Pertes attendues 12 mois", "Stade 2", "Stade 3", "Provision IFRS 9", ""], r.rows.map((x) => [
        esc(x.sector), mmad(x.ead), `${x.collateral} %`, `${x.term} mois`, pctp(x.pd), pct(x.lgd, 0), mmad(x.el12), `${x.stage2} %`, `${x.stage3} %`, `<b>${mmad(x.provision)}</b>`,
        w ? `${btn("Modifier", "seg-edit", `data-id="${x.id}"`, "ghost sm")}` : ""]).concat([[`<b>Total</b>`, `<b>${mmad(r.ead)}</b>`, "", "", `<b>${pctp(wpd)}</b>`, `<b>${pct(wlgd, 0)}</b>`, `<b>${mmad(r.el12)}</b>`, "", "", `<b>${mmad(r.provision)}</b>`, ""]]), { num: [1, 2, 3, 4, 5, 6, 7, 8, 9] }),
        { aside: w ? `${btn(`${icon("plus")} Segment`, "seg-new", "", "ghost")}` : "", sub: "Stade 1 : pertes attendues à 12 mois · stade 2 : pertes sur la durée de vie · stade 3 : LGD × encours en défaut (IFRS 9)." }) +
      `<div class="grid g-1-1">${panel("Concentration du portefeuille", `<dl class="kv compact"><dt>Part des 3 premiers secteurs</dt><dd>${pct(r.top3, 0)}</dd><dt>Indice de Herfindahl (HHI)</dt><dd>${r.hhi.toFixed(3).replace(".", ",")}</dd><dt>Repère SBA : 3 premiers secteurs</dt><dd>${pct(O.top3_sector_share, 0)}</dd></dl>
        <p class="small">Plus le HHI est élevé, plus le portefeuille dépend de peu de secteurs. Suivi par le contrôle C07, lien avec le risque R03.</p>`)}
      ${panel("Méthode", `<ol class="steps"><li><b>PD à 12 mois</b><span>PD de référence SBA (${pctp(BASE_PD)}, taux d'incidence : défauts ÷ années d'exposition) × facteurs relatifs du secteur, de la garantie et de la durée.</span></li>
        <li><b>LGD</b><span>Perte rapportée au montant initial des prêts en défaut (${pct(BASE_LGD, 0)} en moyenne), ajustée du secteur et de la garantie.</span></li>
        <li><b>EAD</b><span>Encours saisi par segment, en MAD.</span></li><li><b>Provisions</b><span>Modèle en trois stades d'IFRS 9 appliqué aux parts saisies en stade 2 et 3.</span></li></ol>
        <p class="small">Repères externes calibrés sur des données américaines : à remplacer par l'historique de Crédit Horizon dès qu'il existe. Portefeuille de 500 M MAD fictif, à titre de démonstration.</p>`)}</div>`;
  } else if (t === "stress") {
    const s = ui.stress as Stress;
    const rng = (k: string, label: string, min: number, max: number, step: number, v: number, fmt: string) =>
      `<div class="fld"><label for="st_${k}">${label} : <output id="o_${k}">${fmt}</output></label><input id="st_${k}" type="range" data-st="${k}" min="${min}" max="${max}" step="${step}" value="${v}"></div>`;
    body = panel("Scénario", `<div class="form f3">
        ${rng("pdMult", "Multiplicateur de PD du portefeuille", 1, 3, 0.1, s.pdMult, `× ${s.pdMult.toFixed(1).replace(".", ",")}`)}
        ${rng("lgdAdd", "Hausse de la LGD", 0, 0.3, 0.01, s.lgdAdd, `+ ${Math.round(s.lgdAdd * 100)} pts`)}
        <div class="fld"><label for="st_sector">Secteur en crise</label><select id="st_sector" data-st="sector"><option value="">Aucun</option>${(state.portfolio as Segment[]).map((x) => `<option ${x.sector === s.sector ? "selected" : ""}>${esc(x.sector)}</option>`).join("")}</select></div>
        ${rng("sectorMult", "Multiplicateur de PD du secteur en crise", 1, 5, 0.5, s.sectorMult, `× ${s.sectorMult.toFixed(1).replace(".", ",")}`)}
        <div class="fld"><label for="st_single">Défaut d'une grande contrepartie (MAD)</label><input id="st_single" type="number" data-st="singleDefault" min="0" step="500000" value="${s.singleDefault || ""}" placeholder="0"></div>
      </div><div class="dlg-a left">${[["Récession modérée", "1.5|0.05||1|0"], ["Récession sévère", "2|0.1||1|0"], ["Crise du BTP", "1|0|Construction|2.5|0"], ["Défaut d'un client de 5 M MAD", "1|0||1|5000000"], ["Aucun choc", "1|0||1|0"]].map(([l, v]) => btn(l, "stress-preset", `data-v="${v}"`, "ghost sm")).join("")}</div>`,
      { sub: "Mesurer l'impact d'un défaut ou d'une dégradation sur le portefeuille et ajuster les provisions." }) +
      panel("Impact sur les provisions", `<div id="stress-res">${stressResult()}</div>`) +
      note(`<div><b>Lien avec le cours.</b> Les provisions de base couvrent la <b>perte attendue</b> (EL = PD × LGD × EAD). La dotation supplémentaire d'un scénario sévère mesure l'<b>augmentation des provisions sous stress</b>. Une récession est un <b>risque systématique</b> (non diversifiable) ; le défaut d'un seul client est un <b>risque spécifique</b>.</div>`, "ok");
  } else if (t === "params") {
    const rows = (tbl: string, keyLabel: (r: Row) => string) => (T[tbl] as Row[]).filter((x) => x.resolved >= 100).map((x) => [esc(keyLabel(x)), n0(x.loans), pct(x.default_rate, 2), `<b>${pctp(x.pd_annual)}</b>`, pct(x.lgd, 1)]);
    body = `<div class="grid g-1-1">${panel("Par secteur", table(["Secteur", "Prêts", "PD vie du prêt", "PD 12 mois", "LGD"], rows("by_sector", (x) => x.sector), { num: [1, 2, 3, 4] }), { sub: "Secteurs d'au moins 100 prêts dénoués." })}
      <div>${panel("Par garantie", table(["Garantie réelle", "Prêts", "PD vie", "PD 12 mois", "LGD"], rows("by_collateral", (x) => (x.collateral ? "Oui" : "Non")), { num: [1, 2, 3, 4] }))}
      ${panel("Par durée", table(["Durée", "Prêts", "PD vie", "PD 12 mois", "LGD"], rows("by_term", (x) => x.term_band), { num: [1, 2, 3, 4] }))}
      ${panel("Par montant (USD)", table(["Montant", "Prêts", "PD vie", "PD 12 mois", "LGD"], rows("by_size", (x) => x.size_band), { num: [1, 2, 3, 4] }))}</div></div>` +
      panel("Définitions", `<dl class="kv"><dt>PD 12 mois</dt><dd>1 − e<sup>−λ</sup>, où λ = nombre de défauts ÷ années d'exposition au risque de tous les prêts décaissés (taux d'incidence actuariel). Total : ${n0(O.defaults)} défauts pour ${n0(O.exposure_years)} années d'exposition.</dd>
        <dt>PD vie du prêt</dt><dd>Prêts passés en perte ÷ prêts dénoués.</dd><dt>LGD</dt><dd>Montant passé en perte ÷ montant initial des prêts passés en perte. L'encours au moment du défaut n'étant pas publié, cette LGD est une approximation.</dd>
        <dt>Source</dt><dd>${esc(M.source.publisher)}, ${esc(LOANS.name)}, situation au ${fdate(O.as_of)} (voir Portefeuille de référence).</dd></dl>`);
  } else {
    const where: Record<string, string> = {
      "Mission principale": "Registre des risques et module Risque de crédit", Orientation: "Charte d'appétence et plan d'action", Approche: "Dossiers TPE (individuel) et mesure du portefeuille (global)",
      "Analyse financière": "Ratios du dossier TPE", Garanties: "Dossier TPE et facteur garantie de la PD", "Probabilité de défaut (PD)": "Paramètres PD calibrés sur 545 751 prêts",
      "Suivi des impayés": "Registre des anomalies et contrôle C05", "Analyse du portefeuille": "Concentration (HHI) et secteurs", "Provisions et pertes attendues": "Pertes attendues et provisions IFRS 9",
      Reporting: "Vue d'ensemble et exports", "Compétences clés": "PD, LGD, EAD, stades IFRS 9 dans ce module", "Exemple concret": "Stress test sur le portefeuille de 500 M MAD",
    };
    body = panel("Fiche de rôle : analyste risque crédit", table(["Critère", "Analyste risque crédit", "Dans Crédit Horizon"], ANALYST_ROLE.map(([k, v]) => [`<b>${esc(k)}</b>`, esc(v), `<small>${esc(where[k] ?? "")}</small>`]))) +
      note(`<div><b>En résumé.</b> L'analyste risque crédit se demande « Quel est le risque ? », et comment le maîtriser. Il éclaire la décision par un avis indépendant ; il ne la prend pas : l'autorisation relève de l'instance délégataire (contrôle C02, matrice RACI).</div>`, "ok");
  }
  return head(t === "stress" ? tr("Simulations") : tr("Portefeuille"), srcTag("sim") + " " + (t === "stress" ? `Que se passe-t-il si l'économie se dégrade ? Faites varier le scénario : l'effet sur les pertes et les provisions s'affiche aussitôt (${term("stress")}).` : `Mesure du risque de non-remboursement : ${term("pd")}, ${term("lgd")}, ${term("ead")}, ${term("el", "pertes attendues")} et provisions ${term("ifrs9")}.`) + " Les PD et LGD sont calibrées sur les données réelles SBA.",
    `<button class="btn ghost" data-act="exp-el">${icon("down")} CSV</button>`) +
    tabs("credit", [["mesure", "Pertes attendues"], ["stress", "Stress test"], ["params", "Paramètres PD · LGD"], ["role", "Analyste risque crédit"]], t) + body;
}

/* ---------------------------------------------------------------- dossiers */
const EMPTY_D = () => ({
  company: { name: "", legal_form: "SARL", rc_number: "", ice: "", creation_date: "", sector: "", activity: "", city: "", manager_name: "", employees: "", name_on_documents: "" },
  request: { product: PRODUCTS[0], amount: "", duration_months: "", purpose: "" },
  financials: { fiscal_year: "", revenue_n: "", revenue_n1: "", revenue_bank: "", net_result: "", equity: "", existing_debt: "", existing_monthly_installments: "" },
  documents: Object.fromEntries(CHECKLIST.map((c) => [c.key, ""])),
  guarantees: { type: "Aucune", value: "", description: "" },
  observations: "",
});

const DKEY = "credit-horizon-dossier-brouillon";
const STEPS: [string, string, string][] = [
  ["Entreprise", "building", "Qui demande le financement ?"],
  ["Financement", "wallet", "Quel montant, pour quoi faire ?"],
  ["Finances", "chart", "Les chiffres de l'entreprise"],
  ["Pièces", "clip", "Les justificatifs reçus"],
  ["Garanties", "shield", "Sûretés et observations"],
  ["Vérification", "clipboard", "Relire et enregistrer"],
];
const EXAMPLE = () => ({
  company: { name: "Atelier Nour (exemple fictif)", legal_form: "SARL", rc_number: "RC-EXEMPLE-1", ice: "000000000000000", creation_date: "2019-03-01", sector: "Menuiserie aluminium", risk_sector: "Construction", activity: "Fabrication et pose de menuiseries", city: "Tanger", manager_name: "Dirigeant (exemple)", employees: "9", name_on_documents: "Atelier Nour (exemple fictif)" },
  request: { product: "Crédit d'équipement", amount: "350000", duration_months: "48", purpose: "Achat d'une machine de découpe" },
  financials: { fiscal_year: "2025", revenue_n: "2400000", revenue_n1: "2100000", revenue_bank: "2300000", net_result: "160000", equity: "620000", existing_debt: "300000", existing_monthly_installments: "9000" },
  documents: Object.fromEntries(CHECKLIST.map((c) => [c.key, c.stage === "avant_avis" ? (c.key === "doc_guarantee" ? "non" : "oui") : ""])),
  guarantees: { type: "Nantissement de matériel", value: "300000", description: "Machine financée (exemple)" },
  observations: "Exemple fictif prérempli pour découvrir l'outil : à remplacer par une vraie demande.",
});
function saveDraft() {
  if (!ui.draft || !can("dossiers.write")) return;
  try { localStorage.setItem(DKEY, JSON.stringify({ id: ui.dossier, step: ui.step, draft: ui.draft, at: Date.now() })); } catch { /* brouillon non conservé */ }
  const el = document.getElementById("autosave");
  if (el) el.innerHTML = `${icon("ok")} ${tr("Brouillon enregistré sur cet appareil")} · ${new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
}
function loadDraft(): Row | null {
  try { return JSON.parse(localStorage.getItem(DKEY) || "null"); } catch { return null; }
}
const dropDraft = () => { try { localStorage.removeItem(DKEY); } catch { /* rien à effacer */ } };
function startDossier() {
  const saved = loadDraft();
  ui.dossier = null;
  ui.errors = {};
  if (saved && !saved.id && saved.draft) {
    ui.draft = saved.draft; ui.step = saved.step || 1; ui.restored = saved.at;
  } else {
    ui.draft = EMPTY_D(); ui.step = 1; ui.restored = 0;
  }
}
/** Erreurs bloquantes d'une étape, par champ : message précis et constructif. */
function stepErrors(step: number): Record<string, string> {
  const d = ui.draft, e: Record<string, string> = {};
  const num = (v: unknown) => (String(v ?? "").trim() === "" ? null : Number(v));
  if (step === 1 && !String(d.company.name).trim()) e["company.name"] = "Indiquez la raison sociale, telle qu'elle figure au registre de commerce.";
  if (step === 2) {
    const a = num(d.request.amount), m = num(d.request.duration_months);
    if (a == null) e["request.amount"] = "Indiquez le montant demandé, en MAD (par exemple 250 000).";
    else if (!(a > 0)) e["request.amount"] = "Le montant doit être supérieur à 0 MAD.";
    if (m == null) e["request.duration_months"] = "Indiquez la durée du crédit, en mois (par exemple 48 pour 4 ans).";
    else if (!(m >= 1 && m <= 360)) e["request.duration_months"] = "La durée doit être comprise entre 1 et 360 mois.";
  }
  if (step === 3) for (const k of ["revenue_n", "revenue_n1", "revenue_bank", "existing_debt", "existing_monthly_installments"]) {
    const v = num(d.financials[k]);
    if (v != null && v < 0) e[`financials.${k}`] = "Ce montant ne peut pas être négatif.";
  }
  return e;
}

function pDossiers() {
  const w = can("dossiers.write");
  if (ui.draft) return dossierEditor(w);
  const saved = w ? loadDraft() : null;
  return head(tr("Dossiers clients"), "Contrôle de complétude (C01), incohérences et points de vigilance avant l'avis de la fonction risques. L'outil n'émet aucune décision d'octroi.",
    w ? btn(`${icon("filePlus")}<span>${tr("Analyser un crédit")}</span>`, "dos-new", "", "primary") : "") +
    (w ? "" : readonly("Lecture seule : la saisie des dossiers est réservée aux chargés d'affaires et à la fonction risques.")) +
    (saved?.draft && !saved.id ? note(`${icon("save")} <div><b>Un brouillon est en cours</b> : ${esc(saved.draft.company?.name || "dossier sans nom")}, étape ${saved.step}/6, enregistré le ${new Date(saved.at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}.</div>${btn("Reprendre", "dos-new", "", "ghost sm")}`, "info") : "") +
    panel("", table(["Référence", "Entreprise", "Financement", "Complétude", "Analyse", "Saisi par"], state.dossiers.map((d) => [
      `<button class="link" data-act="dos-open" data-id="${d.id}">${d.id}</button> ${demo(d)}`, `${esc(d.company?.name)}<small>${esc(d.company?.sector)}</small>`,
      `${mad(d.request?.amount)}<small>${esc(d.request?.product)} · ${esc(d.request?.duration_months)} mois</small>`, `<div class="mcell">${meter(d.analysis?.completeness?.rate ?? 0, 100, (d.analysis?.completeness?.rate ?? 0) === 100 ? "ok" : "")}<span>${d.analysis?.completeness?.rate ?? 0} %</span></div>`,
      status(d.status), `<small>${esc(d.created_by)}<br>${fdate(d.created_at)}</small>`]), { empty: w ? `<p><b>Aucun dossier.</b> Lancez une analyse : la saisie est guidée en six étapes et le résultat se met à jour pendant la saisie.</p>${btn(`${icon("filePlus")}<span>${tr("Analyser un crédit")}</span>`, "dos-new", "", "primary")}` : "Aucun dossier saisi." }));
}

function dossierEditor(w: boolean) {
  const d = ui.draft, step = ui.step || 1, err: Record<string, string> = ui.errors || {};
  const fid = (part: string, k: string) => `d_${part}_${k}`;
  const msg = (part: string, k: string, hint = "") => err[`${part}.${k}`] ? `<small class="ferr" id="${fid(part, k)}_e">${icon("warn")}${esc(err[`${part}.${k}`])}</small>` : hint ? `<small id="${fid(part, k)}_h">${hint}</small>` : "";
  const T_ = (part: string, k: string, label: string, type = "text", hint = "", req = false, ph = "") => {
    const bad = !!err[`${part}.${k}`];
    return `<div class="fld ${bad ? "invalid" : ""}"><label for="${fid(part, k)}">${label}${req ? ` <i aria-hidden="true">*</i>` : ""}</label><input id="${fid(part, k)}" data-d="${part}.${k}" type="${type}" ${type === "number" ? 'inputmode="decimal" min="0"' : ""} value="${esc(d[part][k])}" ${ph ? `placeholder="${esc(ph)}"` : ""} ${req ? 'aria-required="true"' : ""} ${bad ? `aria-invalid="true" aria-describedby="${fid(part, k)}_e"` : hint ? `aria-describedby="${fid(part, k)}_h"` : ""} ${w ? "" : "disabled"}>${msg(part, k, hint)}</div>`;
  };
  const S_ = (part: string, k: string, label: string, opts: readonly string[], hint = "") =>
    `<div class="fld"><label for="${fid(part, k)}">${label}</label><select id="${fid(part, k)}" data-d="${part}.${k}" ${w ? "" : "disabled"}>${opts.map((o) => `<option value="${esc(o)}" ${o === d[part][k] ? "selected" : ""}>${esc(o || "– Choisir –")}</option>`).join("")}</select>${hint ? `<small>${hint}</small>` : ""}</div>`;
  const docs = CHECKLIST.map((c) => {
    const req = c.stage === "avant_avis" && isRequired(c.key, d);
    return `<div class="chk"><div>${esc(c.label)}<small>${c.stage === "avant_decision" ? "Exigé avant la décision" : req ? "Obligatoire avant l'avis" : "Non requis pour ce dossier"}</small></div><div class="seg sm" role="group" aria-label="${esc(c.label)}">${[["oui", "Reçue"], ["non", "Manquante"], ["na", "Sans objet"]]
      .map(([v, l]) => `<button type="button" class="${d.documents[c.key] === v ? "on " + v : ""}" aria-pressed="${d.documents[c.key] === v}" data-act="doc" data-k="${c.key}" data-v="${v}" ${w ? "" : "disabled"}>${l}</button>`).join("")}</div></div>`;
  }).join("");
  const a = analyzeDossier(d);
  const body = [
    `<div class="form f3">${T_("company", "name", "Raison sociale", "text", "", true, "Ex. Atelier Nour SARL")}${S_("company", "legal_form", "Forme juridique", ["SARL", "SARLAU", "SA", "SNC", "Entreprise individuelle", "Auto-entrepreneur", "Coopérative"])}${T_("company", "creation_date", "Date de création", "date", "Sert à mesurer l'ancienneté : une entreprise jeune est plus risquée.")}
      ${T_("company", "rc_number", "Registre de commerce", "text", "", false, "Ex. RC 12345")}${T_("company", "ice", "ICE", "text", "Identifiant commun de l'entreprise, 15 chiffres.")}${T_("company", "city", "Ville", "text", "", false, "Ex. Tanger")}${T_("company", "manager_name", "Dirigeant")}${T_("company", "employees", "Effectif", "number")}${T_("company", "name_on_documents", "Raison sociale sur les pièces", "text", "Pour vérifier que les pièces concernent bien la même entreprise.")}</div>`,
    `<div class="form f3">${T_("request", "amount", "Montant demandé (MAD)", "number", "", true, "Ex. 250000")}${T_("request", "duration_months", "Durée (mois)", "number", "", true, "Ex. 48")}${S_("request", "product", "Produit", PRODUCTS)}
      ${T_("company", "sector", "Secteur d'activité", "text", "", false, "Ex. Menuiserie")}${S_("company", "risk_sector", "Secteur de référence pour le risque", ["", ...SECTORS], "Permet d'estimer la probabilité de défaut à partir des repères de marché.")}${T_("company", "activity", "Activité")}${T_("request", "purpose", "Objet du financement", "text", "", false, "Ex. achat d'une machine")}</div>`,
    `<p class="small top0">Montants en MAD, tirés des états financiers et des relevés bancaires. Laissez vide ce que vous n'avez pas encore.</p><div class="form f4">${T_("financials", "fiscal_year", "Exercice", "text", "", false, "Ex. 2025")}${T_("financials", "revenue_n", "Chiffre d'affaires N", "number")}${T_("financials", "revenue_n1", "Chiffre d'affaires N-1", "number")}
      ${T_("financials", "revenue_bank", "CA selon relevés bancaires", "number", "Un écart important avec le CA déclaré est signalé.")}${T_("financials", "net_result", "Résultat net", "number")}${T_("financials", "equity", "Fonds propres", "number")}
      ${T_("financials", "existing_debt", "Dettes financières", "number")}${T_("financials", "existing_monthly_installments", "Mensualités en cours", "number")}</div>`,
    `<p class="small top0">Grille du contrôle ${term("c01", "C01")} : indiquez pour chaque pièce si elle a été reçue.</p>${docs}`,
    `<div class="form f3">${S_("guarantees", "type", "Nature de la garantie", GUARANTEE_TYPES)}${T_("guarantees", "value", "Valeur estimée (MAD)", "number")}${T_("guarantees", "description", "Description")}</div>
      <div class="fld full"><label for="d_obs">Observations de l'analyste</label><textarea id="d_obs" data-d="observations" ${w ? "" : "disabled"} placeholder="Éléments vérifiés, points à confirmer, appréciation motivée">${esc(d.observations)}</textarea></div>`,
    `<dl class="recap">${[["Entreprise", `${esc(d.company.name) || "<i>non renseignée</i>"} · ${esc(d.company.legal_form)} · ${esc(d.company.city) || "ville ?"}`, 1],
      ["Financement", `${mad(d.request.amount)} · ${esc(d.request.duration_months) || "?"} mois · ${esc(d.request.product)}`, 2],
      ["Finances", d.financials.revenue_n ? `CA ${mad(d.financials.revenue_n)} · fonds propres ${mad(d.financials.equity)}` : "<i>non renseignées</i>", 3],
      ["Pièces", `${a.completeness.present}/${a.completeness.required} pièces requises reçues`, 4],
      ["Garanties", `${esc(d.guarantees.type)}${d.guarantees.value ? ` · ${mad(d.guarantees.value)}` : ""}`, 5]].map(([k, v, st]) => `<div><dt>${k}</dt><dd>${v}</dd><button class="btn ghost sm" data-act="step" data-id="${st}">${icon("edit")}Modifier</button></div>`).join("")}</dl>
      ${note(a.blocking ? `${icon("warn")} <div><b>Vous pouvez enregistrer ce dossier</b>, mais il sera marqué « présentation suspendue » tant que les points signalés ne sont pas levés.</div>` : `${icon("ok")} <div><b>Le dossier est complet.</b> Enregistrez-le pour le transmettre à la fonction risques.</div>`, a.blocking ? "warn" : "ok")}`,
  ][step - 1];
  const errs = Object.values(err);
  const pct0 = Math.round(((step - 1) / (STEPS.length - 1)) * 100);
  return head(ui.dossier ? `Dossier ${ui.dossier}` : tr("Nouveau dossier"), ui.dossier ? "Consultez ou modifiez la demande : l'analyse se recalcule à chaque modification." : "Saisie guidée en six étapes. L'analyse, à droite, se met à jour pendant que vous remplissez.",
    `${btn(`${icon("arrowL", "flip")}<span>${tr("Retour à la liste")}</span>`, "dos-close", "", "ghost")}${w && !ui.dossier ? btn(`${icon("wand")}<span>${tr("Remplir avec un exemple")}</span>`, "dos-example", "", "ghost") : ""}`) +
    (ui.restored ? note(`${icon("save")} <div>Brouillon repris là où vous l'aviez laissé (${new Date(ui.restored).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}).</div>${btn("Repartir de zéro", "dos-discard", "", "ghost sm")}`, "info") : "") +
    `<div class="wizard"><div class="prog" role="progressbar" aria-label="Progression de la saisie" aria-valuemin="1" aria-valuemax="6" aria-valuenow="${step}" aria-valuetext="${tr("Étape")} ${step} ${tr("sur")} 6 : ${tr(STEPS[step - 1][0])}"><i style="width:${pct0}%"></i></div>
      <ol class="stepper">${STEPS.map(([l, ic], i) => `<li class="${i + 1 === step ? "on" : i + 1 < step ? "done" : ""}"><button data-act="step" data-id="${i + 1}" ${i + 1 === step ? 'aria-current="step"' : ""}><span class="sn">${i + 1 < step ? icon("check") : icon(ic)}</span><span class="sl">${tr(l)}</span></button></li>`).join("")}</ol></div>
    <div class="grid g-7-5 top"><div class="form-col">
      <section class="panel step-panel"><div class="panel-h"><div><p class="eyebrow">${tr("Étape")} ${step} ${tr("sur")} 6</p><h2>${STEPS[step - 1][2]}</h2></div></div>
        ${errs.length ? `<div class="note bad" role="alert" id="step-err">${icon("warn")}<div><b>${errs.length === 1 ? "Un point à corriger" : `${errs.length} points à corriger`} avant de continuer :</b><ul>${errs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div>` : ""}
        ${body}
        <div class="wiz-a">${step > 1 ? btn(`${icon("arrowL", "flip")}<span>${tr("Précédent")}</span>`, "step", `data-id="${step - 1}"`, "ghost") : "<span></span>"}
          <span class="autosave" id="autosave" aria-live="polite">${w ? `${icon("save")} Enregistrement automatique du brouillon` : ""}</span>
          ${step < 6 ? btn(`<span>${tr("Suivant")}</span>${icon("arrowR", "flip")}`, "step-next", "", "primary") : w ? btn(`${icon("save")}<span>${ui.dossier ? "Enregistrer les modifications" : "Enregistrer le dossier"}</span>`, "dos-save", "", "primary") : ""}</div>
      </section></div><div class="sticky" id="analysis">${analysisPanel()}</div></div>`;
}

function dossierRisk() {
  const d = ui.draft;
  const amount = Number(d.request.amount), months = Number(d.request.duration_months), sector = d.company.risk_sector;
  if (!sector || !(amount > 0) || !(months > 0)) return `<h3>Mesure du risque</h3><p class="small">Renseignez le secteur de référence, le montant et la durée pour estimer PD, LGD et pertes attendues.</p>`;
  const g = d.guarantees.type && d.guarantees.type !== "Aucune" ? Math.min(1, (Number(d.guarantees.value) || 0) / amount || 1) : 0;
  const p = riskParams({ sector, months, collateralShare: g });
  return `<h3>Mesure du risque <span>repères SBA, indicatifs</span></h3><dl class="kv compact"><dt>PD à 12 mois</dt><dd>${pct(p.pd, 2)}</dd><dt>PD sur ${months} mois</dt><dd>${pct(p.pdLife, 1)}</dd><dt>LGD</dt><dd>${pct(p.lgd, 0)}</dd>
    <dt>Perte attendue à 12 mois</dt><dd>${mad(amount * p.pd * p.lgd)}</dd><dt>Perte attendue sur la durée</dt><dd>${mad(amount * p.pdLife * p.lgd)}</dd></dl>
    <p class="small">${p.factors.map((f) => `${esc(f.label)} : ${f.value < 0.5 ? pct(f.value, 2) : "× " + f.value.toFixed(2).replace(".", ",")}`).join(" · ")}. Durée ${termBand(months)}.</p>`;
}

function analysisPanel() {
  const a = analyzeDossier(ui.draft);
  const items = (title: string, list: Row[]) =>
    list.length ? `<h3>${title} <span>${list.length}</span></h3><ul class="find">${list.map((i) => `<li class="${i.severity}">${esc(i.message)}${i.risk ? ` <span class="ref">${i.risk}</span>` : ""}</li>`).join("")}</ul>` : "";
  return `<section class="panel analysis"><div class="panel-h"><div><p class="eyebrow">Aide à l'analyse · aucune décision d'octroi</p><h2>${a.blocking ? "Présentation suspendue" : "Transmissible pour avis"}</h2></div><span class="big-ic ${a.blocking ? "bad" : "ok"}">${icon(a.blocking ? "bad" : "ok")}</span></div>
    <div class="verdict ${a.blocking ? "bad" : "ok"}">${a.blocking ? "Le dossier ne peut pas être présenté en l'état : pièce manquante ou incohérence significative (règle de blocage C01)." : "Les pièces requises sont présentes et aucune incohérence significative n'est relevée : le dossier peut être transmis à la fonction risques."}</div>
    <div class="comp"><span>Complétude</span>${meter(a.completeness.rate, 100, a.completeness.rate === 100 ? "ok" : "")}<b>${a.completeness.present}/${a.completeness.required}</b></div>
    ${items("Pièces manquantes", a.completeness.missingDocs.map((m) => ({ message: m, severity: "alerte" })))}${items("Incohérences", a.inconsistencies)}${items("Points de vigilance", a.vigilance)}${items("Informations à compléter", a.missingInfo)}
    <h3>Synthèse</h3><p class="small">${esc(a.synthesis)}</p>
    <details class="xp" ${expert() ? "open" : ""}><summary>${icon("gauge")}Détails pour expert <small>ratios, ${term("pd")}, ${term("lgd")}, ${term("el")}</small></summary>
    ${a.ratios.length ? `<h3>Ratios <span>seuils indicatifs</span></h3><dl class="kv compact">${a.ratios.map((r) => `<dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd>`).join("")}</dl>` : `<p class="small">Renseignez les données financières pour calculer les ratios.</p>`}
    ${dossierRisk()}</details>
    <div class="dlg-a">${ui.dossier && can("dossiers.write") ? btn("Supprimer", "dos-del", "", "ghost danger-t") : ""}${ui.dossier && can("anom.create") && a.blocking ? btn("Inscrire l'anomalie", "dos-anom", "", "ghost") : ""}${ui.dossier ? btn(`${icon("advisor")} Synthèse`, "ask", `data-q="Analyse le dossier ${ui.dossier} : complétude, incohérences, vigilance, risques du registre concernés et diligences avant l'avis de la fonction risques."`, "ghost") : ""}</div></section>`;
}

/* ---------------------------------------------------------------- contrôle interne */
const CTRL_FIELDS: Field[] = [
  { k: "name", l: "Intitulé", req: true, full: true },
  { k: "nature", l: "Type", t: "select", o: ["Préventif", "Détectif", "Correctif", "Détectif et correctif"] },
  { k: "status", l: "Statut", t: "select", o: ["Proposé", "En déploiement", "Opérationnel", "Efficace", "Déficient"] },
  { k: "objective", l: "Objectif", t: "textarea", req: true },
  { k: "risk_ids", l: "Risques couverts", hint: "Ex. R01, R08" },
  { k: "owner", l: "Responsable", req: true },
  { k: "procedure", l: "Procédure", t: "textarea" },
  { k: "supervision", l: "Supervision" },
  { k: "frequency", l: "Fréquence", req: true },
  { k: "evidence", l: "Preuve attendue", t: "textarea" },
  { k: "indicator", l: "Indicateur de performance", t: "textarea" },
  { k: "anomaly_treatment", l: "Traitement des anomalies", t: "textarea" },
  { k: "last_review", l: "Dernière revue", t: "date" },
];
function pControls() {
  const t = tab("controls", "fiches");
  const r = snapshot().risks;
  let body = "";
  if (t === "fiches") {
    const w = can("controls.write");
    const cover = table(["Risque", ...state.controls.map((c) => c.id), "Couverture"], r.map((x) => {
      const n = state.controls.filter((c) => splitIds(c.risk_ids).includes(x.id)).length;
      return [`<span class="ref">${x.id}</span> ${esc(x.title.length > 46 ? x.title.slice(0, 46) + "…" : x.title)}`, ...state.controls.map((c) => (splitIds(c.risk_ids).includes(x.id) ? `<span class="dot-on" title="${c.id} couvre ${x.id}">●</span>` : "")),
        n === 0 ? `<span class="st bad">Non couvert</span>` : n === 1 ? `<span class="st warn">1 contrôle</span>` : `<span class="st ok">${n} contrôles</span>`];
    }), { cls: "center" });
    body = (w ? "" : readonly("Lecture seule : les fiches sont tenues par le contrôle interne.")) +
      panel("Couverture des risques", cover, { sub: "Un risque couvert par un seul contrôle est un point de dépendance." }) +
      panel("Fiches de contrôle", state.controls.map((c) => `<details class="sheet"><summary><span class="ref">${c.id}</span><b>${esc(c.name)}</b><span class="tag">${esc(c.nature)}</span>${status(c.status)}</summary>
        <dl class="kv two">${[["Objectif", c.objective], ["Risques couverts", c.risk_ids], ["Procédure", c.procedure], ["Responsable", c.owner], ["Supervision", c.supervision], ["Fréquence", c.frequency], ["Preuve attendue", c.evidence], ["Indicateur", c.indicator], ["Traitement des anomalies", c.anomaly_treatment], ["Dernière revue", c.last_review ? fdate(c.last_review) : "Pas encore revu"]].map(([k, v]) => `<dt>${k}</dt><dd>${esc(v) || "–"}</dd>`).join("")}</dl>
        ${w ? `<div class="dlg-a">${btn("Supprimer", "ctrl-del", `data-id="${c.id}"`, "ghost danger-t")}${btn("Modifier", "ctrl-edit", `data-id="${c.id}"`, "ghost")}</div>` : ""}</details>`).join(""),
        { aside: w ? btn(`${icon("plus")} Nouvelle fiche`, "ctrl-new", "", "ghost") : "" });
  } else {
    const w = can("coso.write");
    body = (w ? "" : readonly("Lecture seule : les principes sont appréciés par le contrôle interne.")) +
      `<div class="coso-row">${state.components.map((c) => {
        const m = maturity(c.id);
        return `<div class="coso"><p class="eyebrow">${esc(c.principles)}</p><h3>${esc(c.name)}</h3><div class="comp">${meter(m ?? 0, 5, m != null && m < 2 ? "bad" : "")}<b>${m == null ? "–" : `${String(m).replace(".", ",")}/5`}</b></div></div>`;
      }).join("")}</div>` +
      `<p class="small">Maturité calculée à partir des principes appréciés (déficient 1 ; partiel 2,5 ; satisfaisant 4,5). Les principes non évalués ne comptent pas. Une composante sous 2/5 est insuffisante.</p>` +
      (!expert() ? gate("Les 17 principes du référentiel " + term("coso") + ", leur diagnostic et leur appréciation") : "") +
      (!expert() ? "" : state.components.map((c) => panel(`${c.id}. ${esc(c.name)}`, table(["Principe", "Intitulé", "Nature", "Diagnostic", "Risques", "Appréciation"], state.principles.filter((p) => p.component_id === c.id).map((p) => [
        `<span class="ref">${p.id}</span>`, esc(p.title), `<small>${esc(p.nature)}</small>`, `<small>${esc(p.diagnostic)}</small>`, ids(p.risk_ids),
        w ? `<select data-ch="assess" data-id="${p.id}" aria-label="Appréciation ${p.id}">${["Non évalué", "Déficient", "Partiel", "Satisfaisant"].map((a) => `<option ${a === p.assessment ? "selected" : ""}>${a}</option>`).join("")}</select>` : status(p.assessment)])),
        { sub: `Lacunes : ${esc(c.gaps)} — Recommandation : ${esc(c.recommendations)}` })).join(""));
  }
  return head(tr("Contrôles"), `Contrôles organisationnels et diagnostic ${term("coso")} : 5 composantes, 17 principes.`, `<button class="btn ghost" data-act="${t === "fiches" ? "exp-controls" : "exp-coso"}">${icon("down")} CSV</button>`) +
    tabs("controls", [["fiches", "Contrôles", state.controls.length], ["coso", "COSO 2013", 17]], t) + body;
}

/* ---------------------------------------------------------------- plan d'action */
const ACT_FIELDS: Field[] = [
  { k: "title", l: "Action", req: true, full: true }, { k: "priority", l: "Priorité", t: "select", o: ["P1", "P2", "P3"] },
  { k: "status", l: "Statut", t: "select", o: ["À faire", "En cours", "Terminé", "Bloqué"] }, { k: "owner", l: "Responsable", req: true }, { k: "due", l: "Échéance" },
  { k: "deliverable", l: "Livrable ou preuve", full: true }, { k: "risk_ids", l: "Risques traités" }, { k: "control_ids", l: "Contrôles concernés" },
  { k: "progress", l: "Avancement (%)", t: "range", min: 0, max: 100 },
];
const REC_FIELDS: Field[] = [
  { k: "risk_id", l: "Risque", req: true, hint: "Ex. R03" }, { k: "status", l: "Statut", t: "select", o: ["À lancer", "En cours", "Mise en œuvre", "Abandonnée"] },
  { k: "coso_gap", l: "Lacune COSO", t: "textarea", req: true }, { k: "action", l: "Action corrective", t: "textarea", req: true },
  { k: "owner", l: "Responsable", req: true }, { k: "basis", l: "Fondement", t: "select", o: ["Constat", "Hypothèse"] }, { k: "indicator", l: "Indicateur de suivi", t: "textarea", req: true },
];
const ANOM_FIELDS: Field[] = [
  { k: "detected_on", l: "Détectée le", t: "date", req: true }, { k: "dossier_ref", l: "Dossier ou référence" }, { k: "nature", l: "Nature de l'anomalie", t: "textarea", req: true },
  { k: "severity", l: "Gravité", t: "select", o: ["Mineure", "Significative", "Majeure", "Critique"] }, { k: "status", l: "Statut", t: "select", o: ["Ouverte", "En cours", "Clôturée"] },
  { k: "risk_id", l: "Risque lié", hint: "Ex. R01" }, { k: "control_id", l: "Contrôle lié", hint: "Ex. C04" }, { k: "owner", l: "Responsable du traitement", req: true },
  { k: "due_on", l: "Échéance de régularisation", t: "date" }, { k: "escalation", l: "Niveau d'escalade (charte, art. 11)", t: "range", min: 1, max: 3 }, { k: "resolution", l: "Résolution et preuve de clôture", t: "textarea" },
];
function pActions() {
  const s = snapshot();
  const t = tab("actions", "plan");
  let body = "";
  if (t === "plan") {
    const w = can("actions.write");
    body = (w ? "" : readonly("Lecture seule : le plan d'action est piloté par la direction, les risques et le contrôle interne.")) +
      panel("", table(["Priorité", "Action", "Responsable", "Échéance", "Risques", "Statut", "Avancement", ""], s.actions.map((a) => [
        `<span class="prio p${a.priority.slice(1)}">${a.priority}</span>`, `<span class="ref">${a.id}</span> ${esc(a.title)}<small>${esc(a.deliverable)}</small>`, `<small>${esc(a.owner)}</small>`, `<small>${esc(a.due)}</small>`,
        `<span class="ids">${ids(a.risk_ids)}</span>`, status(a.status), `<div class="mcell">${meter(a.progress, 100, a.progress === 100 ? "ok" : "")}<span>${a.progress} %</span></div>`, w ? btn("Mettre à jour", "act-edit", `data-id="${a.id}"`, "ghost sm") : ""])),
        { aside: w ? btn(`${icon("plus")} Action`, "act-new", "", "ghost") : "" });
  } else if (t === "recos") {
    const w = can("recos.write");
    body = `<div class="chains">${s.recommendations.map((r) => `<article class="chain"><header><span class="ref">${r.id}</span>${status(r.status)}<span class="tag">${esc(r.basis)}</span>${w ? btn("Modifier", "rec-edit", `data-id="${r.id}"`, "ghost sm") : ""}</header>
      <ol>${[["Risque", `<span class="ref">${esc(r.risk_id)}</span> ${esc(state.risks.find((x) => x.id === r.risk_id)?.title ?? "")}`], ["Lacune COSO", esc(r.coso_gap)], ["Action corrective", esc(r.action)], ["Responsable", esc(r.owner)], ["Indicateur de suivi", esc(r.indicator)]].map(([k, v]) => `<li><span>${k}</span><p>${v}</p></li>`).join("")}</ol></article>`).join("")}</div>` +
      (w ? `<div class="dlg-a left">${btn(`${icon("plus")} Recommandation`, "rec-new", "", "ghost")}</div>` : "");
  } else {
    const open = s.anomalies.filter((a) => a.status !== "Clôturée");
    const late = open.filter((a) => a.due_on && a.due_on < today());
    body = `<div class="metrics four">${metric("Ouvertes", String(open.length))}${metric("En retard", String(late.length), "", late.length ? "bad" : "")}${metric("Niveau 3", String(open.filter((a) => +a.escalation === 3).length), "remontée à la direction générale")}${metric("Clôturées", String(s.anomalies.length - open.length))}</div>` +
      panel("", table(["Référence", "Détectée", "Nature", "Gravité", "Liens", "Responsable", "Échéance", "Esc.", "Statut", ""], s.anomalies.map((a) => {
        const isLate = a.status !== "Clôturée" && a.due_on && a.due_on < today();
        return [`<span class="ref">${a.id}</span><small>${esc(a.dossier_ref)}</small>`, `<small>${fdate(a.detected_on)}</small>`, `${esc(a.nature)}${a.resolution ? `<small class="ok-t">${esc(a.resolution)}</small>` : ""}<small>Déclarée par ${esc(a.declared_by)}</small>`,
          esc(a.severity), `<span class="ids">${ids(a.risk_id)}${ids(a.control_id)}</span>`, `<small>${esc(a.owner)}</small>`, `<small class="${isLate ? "bad-t" : ""}">${a.due_on ? fdate(a.due_on) : "–"}${isLate ? " · retard" : ""}</small>`, `N${a.escalation}`, status(a.status),
          can("anom.write") ? btn("Traiter", "anom-edit", `data-id="${a.id}"`, "ghost sm") : ""];
      }), { empty: `<p><b>Aucune anomalie enregistrée.</b> Toute anomalie ou dérogation doit être inscrite le jour de sa détection (charte, article 11).</p>${can("anom.create") ? btn(`${icon("plus")} Déclarer une anomalie`, "anom-new", "", "primary") : ""}` }),
      { aside: can("anom.create") && s.anomalies.length ? btn(`${icon("plus")} Déclarer`, "anom-new", "", "ghost") : "" });
  }
  return head(t === "anoms" ? tr("Anomalies") : tr("Recommandations"), t === "anoms" ? "Registre unique des anomalies et dérogations (contrôle C04), avec leur escalade." : "Actions correctives priorisées, chaînes de recommandations et registre unique des anomalies et dérogations (C04).",
    `<button class="btn ghost" data-act="${t === "plan" ? "exp-actions" : t === "recos" ? "exp-recos" : "exp-anoms"}">${icon("down")} CSV</button>`) +
    tabs("actions", [["plan", "Actions", s.actions.length], ["recos", "Recommandations", s.recommendations.length], ["anoms", "Anomalies", s.anomalies.filter((a) => a.status !== "Clôturée").length]], t) + body;
}

/* ---------------------------------------------------------------- référentiel */
function pFramework() {
  const t = tab("framework", "charte");
  let body = "";
  if (t === "charte") {
    const r = snapshot().risks;
    const zone = (l: Level) => (l === "Critique" ? "inacceptable" : l === "Élevé" ? "renforcee" : "acceptable");
    body = `<div class="grid g-1-1-1">${SEED.appetite_levels.map((l: Row) => `<section class="panel zone ${l.key}"><h2>${esc(l.title)}</h2><p class="small">${esc(l.description)}</p>
      <ul>${l.examples.map((e: string) => `<li>${esc(e)}</li>`).join("")}</ul><p class="small zr"><b>Risques du registre</b> ${r.filter((x) => zone(x.level) === l.key).map((x) => `<span class="ref">${x.id}</span>`).join("") || "aucun"}</p></section>`).join("")}</div>
      <p class="small">Positionnement : faible et modéré → accepté sous contrôle ; élevé → autorisation renforcée ; critique → hors appétence en l'état.</p>
      <div class="grid g-1-1">${panel("Principes (article 3)", `<ol class="plain">${SEED.charter_principles.map((p: string) => `<li>${esc(p)}</li>`).join("")}</ol>`)}
      ${panel("Escalade (article 11)", SEED.escalation.map((e: Row) => `<div class="esc"><span class="n${e.level}">N${e.level}</span><div><b>${esc(e.title.replace(/^Niveau \d – /, ""))}</b><p class="small">${esc(e.text)}</p></div></div>`).join(""))}</div>` +
      panel("Appétence par catégorie", table(["Catégorie", "Appétence", "Limites et situations inacceptables"], SEED.appetite_by_category.map((c: Row) => [`<b>${esc(c.category)}</b>`, esc(c.appetite), esc(c.limits)])));
  } else if (t === "typo") {
    body = panel("Typologie du cours appliquée à Crédit Horizon", table(["Risque (cours)", "Définition", "Exposition de Crédit Horizon", "Niveau", "Dans le projet"], TYPOLOGY.map((x) => [`<b>${esc(x.type)}</b>`, `<small>${esc(x.course)}</small>`, esc(x.exposure), `<span class="st ${x.level === "Directe" ? "bad" : x.level === "Indirecte" ? "warn" : "mute"}">${x.level}</span>`, `<small>${esc(x.where)}</small>`])), { sub: "Gestion des risques, chapitre 2 : marché, crédit, liquidité, opérationnel." }) +
      panel("Interdépendance : l'effet domino chez Crédit Horizon", `<ol class="domino">${CHAIN.map((c) => `<li><span class="ref">${c.id}</span>${esc(c.text)}</li>`).join("")}</ol>
        <p class="small">Comme dans le cours (taux → marché → crédit → liquidité), un risque en entraîne un autre : un risque opérationnel et de crédit à l'octroi finit en risque de liquidité. D'où l'intérêt de traiter R01 et R02 tôt.</p>`) +
      `<div class="grid g-1-1">${panel("Risque spécifique", `<p>Propre à un emprunteur : la perte d'un gros client, un incendie, le départ du dirigeant d'une TPE.</p><p class="small">Réduit par la <b>diversification</b> du portefeuille (contrôle C07). Exemple chiffré : défaut d'un client de 5 M MAD dans le stress test.</p>`)}
        ${panel("Risque systématique", `<p>Touche tout le portefeuille en même temps : récession, hausse générale des taux, crise sectorielle.</p><p class="small">Non diversifiable : on le mesure par le <b>stress test</b> (récession sévère : provisions de 21,25 à 37,81 M MAD).</p>`)}</div>`;
  } else if (t === "lignes") {
    body = panel("Le modèle des Trois Lignes appliqué à Crédit Horizon", table(["Ligne", "Rôle (IIA)", "Acteurs de Crédit Horizon", "Contrôles et outils"], THREE_LINES.map((l) => [`<b>${esc(l.line)}</b>`, esc(l.role), esc(l.ch), `<small>${esc(l.controls)}</small>`])), { sub: "1re ligne : fait · 2e ligne : surveille · 3e ligne : assure en toute indépendance." }) +
      panel("Quatre fonctions à ne pas confondre", table(["Fonction", "Finalité", "Question principale", "Exemple chez Crédit Horizon"], FUNCTIONS.map((f) => [`<b>${esc(f.name)}</b>`, esc(f.goal), `<small>${esc(f.question)}</small>`, esc(f.ch)])), { sub: "Contrôle interne, chapitre 1 : faire fonctionner le contrôle n'est pas l'évaluer." }) +
      panel("Séparation des fonctions (AEEC)", `<div class="aeec">${[["Autorisation", "Instance délégataire : direction générale ou comité de crédit (C02)"], ["Exécution", "Chargé d'affaires : constitue le dossier, puis décaissement par la finance"], ["Enregistrement", "Fonction finance : comptabilise le crédit et les échéances"], ["Contrôle", "Fonction risques (avis indépendant, C01) et contrôle interne / audit (C03)"]].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join("")}</div>`, { sub: "Aucune personne ne doit tenir les quatre maillons d'une même opération : c'est ce que vérifie la matrice RACI." });
  } else {
    const actors = SEED.raci_actors, acts = SEED.raci_activities;
    const blocks = ["Constitution", "Analyse / contrôle", "Autorisation"];
    const ra = (c: string) => ["R", "A", "A/R"].includes(c);
    const conflicts = actors.filter((x: Row) => blocks.every((b) => acts.some((a: Row) => a.block === b && ra(a.roles[x.key]))));
    const singleA = acts.every((a: Row) => Object.values(a.roles).filter((c: any) => c === "A" || c === "A/R").length === 1);
    body = note(conflicts.length || !singleA ? "Conflit de séparation des tâches détecté dans la matrice." : `${icon("check")} Séparation des tâches vérifiée : une seule responsabilité finale par activité, et aucun acteur ne cumule constitution, analyse et autorisation.`, conflicts.length || !singleA ? "bad" : "ok") +
      panel("Matrice RACI", `<div class="tw"><table class="raci"><thead><tr><th>Activité</th>${actors.map((a: Row) => `<th>${esc(a.label)}</th>`).join("")}</tr></thead><tbody>${acts.map((a: Row) => `<tr><td>${a.n}. ${esc(a.activity)}<small>${esc(a.block)}</small></td>${actors.map((x: Row) => `<td><span class="rc r${String(a.roles[x.key]).replace("/", "").replace("–", "n")}">${a.roles[x.key]}</span></td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
        { sub: "R réalise · A valide, responsabilité finale · C consulté · I informé" }) +
      panel("Délégations d'autorisation", table(["Décision", "Réalise", "Valide", "Est informé"], SEED.delegations.map((d: Row) => [`<b>${esc(d.decision)}</b>`, `<small>${esc(d.realise)}</small>`, `<small>${esc(d.valide)}</small>`, `<small>${esc(d.informe)}</small>`])));
  }
  return head(tr("Gouvernance"), "Charte d'appétence au risque, matrice RACI, délégations, modèle des Trois Lignes et typologie des risques du cours.", "") +
    tabs("framework", [["charte", "Charte d'appétence"], ["raci", "Gouvernance RACI"], ["lignes", "Trois Lignes"], ["typo", "Typologie des risques"]], t) + body;
}

/* ---------------------------------------------------------------- carte mentale et schémas */
const ARROW = (id: string, color = "currentColor") => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${color}"/></marker></defs>`;
const svgText = (x: number, y: number, t: string, o: { a?: string; w?: number; s?: number; c?: string } = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${o.a ?? "middle"}" font-size="${o.s ?? 12}" font-weight="${o.w ?? 400}" fill="${o.c ?? "currentColor"}">${esc(t)}</text>`;
const box = (x: number, y: number, w: number, h: number, color: string, lines: string[], o: { bold0?: boolean; r?: number; op?: number } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 10}" style="fill:var(--surface)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 10}" fill="${color}" fill-opacity="${o.op ?? 0.14}" stroke="${color}" stroke-width="1.5"/>` +
  lines.map((l, i) => svgText(x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * 15 + 4, l, { w: i === 0 && o.bold0 !== false ? 700 : 400, s: i === 0 ? 12.5 : 11.5 })).join("");

function mindMap() {
  const e = evaluate(state.portfolio as Segment[]);
  const sev = evaluate(state.portfolio as Segment[], { pdMult: 2, lgdAdd: 0.1, sector: "", sectorMult: 1, singleDefault: 0 });
  const k = computeKpis(snapshot() as any);
  const B: { t: string; c: string; href: string; side: -1 | 1; y: number; leaves: string[] }[] = [
    { t: "1. Le problème", c: "#dc2626", href: "#learn", side: -1, y: 90, leaves: ["Dossiers incomplets", "Décisions hétérogènes", "Anomalies mal suivies", "Croissance contre prudence"] },
    { t: "2. Les risques", c: "#ea580c", href: "#risks", side: -1, y: 280, leaves: ["Crédit : R01 à R04", "Liquidité : R05, R06", "Opérationnel : R07, R08", "Critiques : R03 (20), R07 (16)"] },
    { t: "3. La mesure", c: "#2a78d6", href: "#credit", side: -1, y: 470, leaves: ["Criticité = P × G", "EL = PD × LGD × EAD", `EL 12 mois : ${mmad(e.el12)}`, `Stress : ${mmad(sev.provision)}`] },
    { t: "4. Les contrôles", c: "#0f9f6e", href: "#controls", side: 1, y: 90, leaves: ["Préventifs : C01, C02, C03", "Détectifs : C04 à C08", "COSO : 5 composantes", `17 principes, ${k.deficientPrinciples} déficients`] },
    { t: "5. Les acteurs", c: "#7c3aed", href: "#framework", side: 1, y: 280, leaves: ["1re ligne : commercial", "2e ligne : analyste risque", "3e ligne : audit interne", "RACI et délégations"] },
    { t: "6. Le pilotage", c: "#0891b2", href: "#actions", side: 1, y: 470, leaves: ["Anomalies (C04)", "Plan d'action A01 à A10", "Indicateurs de suivi", "Dashboard exécutif"] },
  ];
  const cx = 500, cy = 280;
  const out = B.map((b) => {
    const bx = cx + b.side * 225, x0 = bx - 82;
    const sx = cx + b.side * 92;
    const curve = `<path d="M${sx},${cy} C${sx + b.side * 60},${cy} ${x0 + (b.side < 0 ? 164 : 0) - b.side * 60},${b.y} ${x0 + (b.side < 0 ? 164 : 0)},${b.y}" fill="none" stroke="${b.c}" stroke-width="2.5"/>`;
    const lx = b.side > 0 ? bx + 98 : bx - 98;
    const leaves = b.leaves.map((l, i) => {
      const ly = b.y - 36 + i * 24;
      return `<line x1="${b.side > 0 ? bx + 82 : bx - 82}" y1="${b.y}" x2="${lx}" y2="${ly - 4}" stroke="${b.c}" stroke-opacity=".55"/>` + svgText(lx + b.side * 6, ly, l, { a: b.side > 0 ? "start" : "end", s: 12 });
    }).join("");
    return curve + `<a href="${b.href}">${box(x0, b.y - 20, 164, 40, b.c, [b.t], { op: 0.18 })}</a>` + leaves;
  }).join("");
  return `<figure class="fig"><svg viewBox="0 0 1000 560" role="img" aria-label="Carte mentale du projet Crédit Horizon : problème, risques, mesure, contrôles, acteurs, pilotage">
    ${out}<a href="#overview">${box(cx - 92, cy - 30, 184, 60, "#0a4d38", ["Crédit Horizon", "croître sans perdre la prudence"], { op: 0.9, r: 30 }).replace(/fill="currentColor"/g, 'fill="#ffffff"')}</a></svg>
    <figcaption>La carte mentale du projet : à gauche, ce qui menace (le problème, les risques et leur mesure) ; à droite, la réponse (contrôles, acteurs, pilotage). Cliquez sur une branche pour ouvrir la page correspondante.</figcaption></figure>`;
}

function bowTie() {
  const red = "#dc2626", green = "#0f9f6e", blue = "#2a78d6", grey = "#64748b";
  const causes = ["Objectifs de volume", "Critères hétérogènes (R02)", "Dossiers incomplets (R01)"];
  const prev = ["C01 complétude", "C02 double validation", "C03 séparation"];
  const det = ["C05 suivi des retards", "C06 revue du portefeuille", "C07 concentration"];
  const cons = ["Pertes sur créances", "Hausse des provisions", "Tension de trésorerie (R05)"];
  const ys = [60, 140, 220];
  return `<figure class="fig"><svg viewBox="0 0 1000 300" role="img" aria-label="Nœud papillon du risque R03 : les contrôles préventifs agissent sur les causes avant l'événement, les contrôles détectifs et correctifs sur les conséquences après">
    ${ARROW("bt", grey)}
    ${svgText(250, 22, "AVANT l'événement : contrôles préventifs", { w: 700, s: 12, c: green })}${svgText(750, 22, "APRÈS : contrôles détectifs et correctifs", { w: 700, s: 12, c: blue })}
    ${ys.map((y, i) => `<line x1="190" y1="${y}" x2="418" y2="140" stroke="${grey}" stroke-width="1.6" marker-end="url(#bt)"/><line x1="582" y1="140" x2="808" y2="${y}" stroke="${grey}" stroke-width="1.6" marker-end="url(#bt)"/>`).join("")}
    ${causes.map((t, i) => box(10, ys[i] - 22, 180, 44, grey, [t], { bold0: false })).join("")}
    ${prev.map((t, i) => box(225, ys[i] + (140 - ys[i]) * 0.482 - 15, 150, 30, green, [t], { op: 0.22 })).join("")}
    <circle cx="500" cy="140" r="80" fill="${red}" fill-opacity=".14" stroke="${red}" stroke-width="2"/>
    ${svgText(500, 120, "ÉVÉNEMENT", { w: 700, s: 11, c: red })}${svgText(500, 140, "R03 Dégradation", { w: 700, s: 13 })}${svgText(500, 157, "du portefeuille", { w: 700, s: 13 })}${svgText(500, 177, "P 4 × G 5 = 20", { s: 11.5 })}
    ${det.map((t, i) => box(625, 140 + (ys[i] - 140) * 0.553 - 15, 164, 30, blue, [t], { op: 0.22 })).join("")}
    ${cons.map((t, i) => box(810, ys[i] - 22, 180, 44, grey, [t], { bold0: false })).join("")}
    ${svgText(100, 285, "CAUSES", { w: 700, s: 11, c: grey })}${svgText(900, 285, "CONSÉQUENCES", { w: 700, s: 11, c: grey })}</svg>
    <figcaption>Le « nœud papillon » de R03, le risque central. Cause → événement → conséquence (cours de gestion des risques, ch. 1) : les contrôles préventifs (C01 à C03) coupent les causes avant que le portefeuille se dégrade ; les contrôles détectifs et correctifs (C05 à C07) limitent les conséquences ensuite (cours de contrôle interne, ch. 1).</figcaption></figure>`;
}

function dossierFlow() {
  const steps: [string, string, string, string][] = [
    ["Constitution", "chargé d'affaires", "1re ligne", "#7c3aed"],
    ["C01 Complétude", "fonction risques", "2e ligne", "#0f9f6e"],
    ["Avis de risque", "PD, LGD, EL", "2e ligne", "#0f9f6e"],
    ["C02 Décision", "instance délégataire", "gouvernance", "#0a4d38"],
    ["Décaissement", "fonction finance", "1re ligne", "#7c3aed"],
    ["Suivi", "C05 retards", "C04 anomalies", "#0891b2"],
  ];
  const labels = ["dossier", "complet", "avis motivé", "autorisé", "échéances"];
  const W = 140, G = 26, Y = 70, H = 76;
  const x = (i: number) => 10 + i * (W + G);
  return `<figure class="fig"><svg viewBox="0 0 1000 230" role="img" aria-label="Parcours d'un dossier TPE : constitution, contrôle de complétude, avis de risque, décision, décaissement, suivi ; un dossier incomplet est renvoyé">
    ${ARROW("df")}${ARROW("dfr", "#dc2626")}
    ${steps.map(([a, b, c, col], i) => box(x(i), Y, W, H, col, [a, b, c]) + (i < steps.length - 1 ? `<line x1="${x(i) + W}" y1="${Y + H / 2}" x2="${x(i + 1) - 2}" y2="${Y + H / 2}" stroke="currentColor" stroke-width="1.6" marker-end="url(#df)"/>${svgText(x(i) + W + G / 2, Y - 8, labels[i], { s: 11 })}` : "")).join("")}
    <path d="M${x(1) + W / 2},${Y + H} V${Y + H + 44} H${x(0) + W / 2} V${Y + H + 4}" fill="none" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="5 4" marker-end="url(#dfr)"/>
    ${svgText((x(0) + x(1) + W) / 2, Y + H + 62, "incomplet : retour avec motif, décision bloquée (R01)", { s: 11.5, c: "#dc2626", w: 600 })}
    <path d="M${x(5) + W / 2},${Y} V${Y - 34} H${x(2) + W / 2} V${Y - 4}" fill="none" stroke="#0891b2" stroke-width="1.5" stroke-dasharray="5 4" marker-end="url(#df)"/>
    ${svgText((x(2) + x(5)) / 2 + W / 2, Y - 40, "retards et anomalies : réévaluer le risque (R04, C06)", { s: 11.5, c: "#0891b2", w: 600 })}</svg>
    <figcaption>Le parcours d'un dossier TPE. Aucun acteur ne tient toute la chaîne : le commercial constitue, la fonction risques vérifie et donne un avis, l'instance délégataire décide (séparation des fonctions, C03). La plateforme ne prend jamais la décision.</figcaption></figure>`;
}

function elDiagram() {
  const e = evaluate(state.portfolio as Segment[]);
  const sev = evaluate(state.portfolio as Segment[], { pdMult: 2, lgdAdd: 0.1, sector: "", sectorMult: 1, singleDefault: 0 });
  const wpd = e.rows.reduce((a, x) => a + x.pd * x.ead, 0) / (e.ead || 1), wlgd = e.rows.reduce((a, x) => a + x.lgd * x.ead, 0) / (e.ead || 1);
  const blue = "#2a78d6", amber = "#d97706", red = "#dc2626";
  return `<figure class="fig"><svg viewBox="0 0 1000 250" role="img" aria-label="De la PD aux provisions : PD fois LGD fois EAD donne la perte attendue couverte par les provisions ; un choc crée une perte inattendue couverte par les fonds propres">
    ${ARROW("el")}
    ${box(10, 34, 150, 68, blue, ["PD", "probabilité de défaut", pct(wpd, 2)])}${svgText(178, 74, "×", { s: 20, w: 700 })}
    ${box(196, 34, 150, 68, blue, ["LGD", "perte en cas de défaut", pct(wlgd, 0)])}${svgText(364, 74, "×", { s: 20, w: 700 })}
    ${box(382, 34, 150, 68, blue, ["EAD", "exposition au défaut", mmad(e.ead)])}
    <line x1="532" y1="68" x2="590" y2="68" stroke="currentColor" stroke-width="1.6" marker-end="url(#el)"/>${svgText(561, 60, "=", { s: 14, w: 700 })}
    ${box(594, 40, 170, 56, amber, ["Perte attendue", `${mmad(e.el12)} à 12 mois`])}
    <line x1="764" y1="68" x2="818" y2="68" stroke="currentColor" stroke-width="1.6" marker-end="url(#el)"/>${svgText(791, 60, "couverte", { s: 10.5 })}
    ${box(822, 40, 168, 56, amber, ["Provisions IFRS 9", mmad(e.provision)])}
    ${svgText(906, 118, "stade 1 : EL 12 mois", { s: 11 })}${svgText(906, 133, "stade 2 : EL sur la vie", { s: 11 })}${svgText(906, 148, "stade 3 : LGD × encours", { s: 11 })}
    ${box(196, 170, 336, 56, red, ["Choc systématique (récession sévère)", "PD × 2, LGD + 10 points"])}
    <line x1="532" y1="198" x2="590" y2="198" stroke="currentColor" stroke-width="1.6" marker-end="url(#el)"/>
    ${box(594, 170, 170, 56, red, ["Hausse des provisions sous stress", `+${mmad(sev.provision - e.provision)}`])}
    <line x1="764" y1="198" x2="818" y2="198" stroke="currentColor" stroke-width="1.6" marker-end="url(#el)"/>${svgText(791, 190, "couverte", { s: 10.5 })}
    ${box(822, 170, 168, 56, red, ["Fonds propres", "capacité d'absorption"])}
    ${svgText(100, 205, "Stress test", { w: 700, s: 12, c: red })}</svg>
    <figcaption>La mesure du risque de crédit. La perte attendue (EL = PD × LGD × EAD) est un coût normal du métier, couvert par les provisions ; la perte inattendue, révélée par le stress test, doit être absorbée par les fonds propres (cours de gestion des risques, ch. 1, section 8). Portefeuille fictif.</figcaption></figure>`;
}

function controlLoop() {
  const st: [string, string, string][] = [
    ["Objectifs", "croissance prudente", "#0a4d38"], ["Risques", "R01 à R08, P × G", "#ea580c"], ["Contrôles", "C01 à C08", "#0f9f6e"],
    ["Acteurs", "RACI, Trois Lignes", "#7c3aed"], ["Surveillance", "anomalies, indicateurs", "#0891b2"], ["Amélioration", "recommandations, plan", "#2a78d6"],
  ];
  const cx = 500, cy = 170, R = 128;
  const pos = st.map((_, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / st.length; return [cx + R * 1.9 * Math.cos(a), cy + R * Math.sin(a)]; });
  return `<figure class="fig"><svg viewBox="0 0 1000 340" role="img" aria-label="La boucle du contrôle interne : objectifs, risques, contrôles, acteurs, surveillance, amélioration, puis retour aux risques">
    ${ARROW("cl")}
    ${pos.map(([x, y], i) => { const [x2, y2] = pos[(i + 1) % pos.length]; const dx = x2 - x, dy = y2 - y, L = Math.hypot(dx, dy); const k1 = 82 / L, k2 = (L - 84) / L;
      return `<line x1="${(x + dx * k1).toFixed(1)}" y1="${(y + dy * k1 * 0.5).toFixed(1)}" x2="${(x + dx * k2).toFixed(1)}" y2="${(y + dy * (1 - (1 - k2) * 0.5)).toFixed(1)}" stroke="currentColor" stroke-width="1.6" marker-end="url(#cl)"/>`; }).join("")}
    ${st.map(([a, b, c], i) => box(pos[i][0] - 80, pos[i][1] - 24, 160, 48, c, [a, b])).join("")}
    ${svgText(cx, cy - 4, "Assurance", { w: 700, s: 14 })}${svgText(cx, cy + 14, "raisonnable", { w: 700, s: 14 })}</svg>
    <figcaption>La logique des deux chapitres de contrôle interne, appliquée au projet. C'est une boucle, pas une liste : l'amélioration renvoie à une nouvelle évaluation des risques. Le résultat n'est jamais une garantie, seulement une assurance raisonnable.</figcaption></figure>`;
}

/* ---------------------------------------------------------------- cours et révision */
const goLink = (link?: string) => {
  if (!link) return "";
  const [pg, tb] = link.split(":");
  return tb ? `<button class="lnk" data-act="menu-go" data-go="goto:${pg}:${tb}">Voir dans la plateforme →</button>` : `<a class="lnk" href="#${pg}">Voir dans la plateforme →</a>`;
};
const conceptCard = (c: Concept) => `<article class="cc"><header><span class="tag">${COURSES[c.course]} · ch. ${c.chap}</span><h3>${esc(c.title)}</h3></header>
  <p>${esc(c.def)}</p><div class="key"><b>À retenir</b>${esc(c.key)}</div><div class="proj"><b>Dans Crédit Horizon</b>${esc(c.project)}</div>${goLink(c.link)}</article>`;
const QKEY = "credit-horizon-quiz";
function quizKnown(): Record<string, boolean> {
  try { return JSON.parse(localStorage.getItem(QKEY) || "{}"); } catch { return {}; }
}
function quizSave(k: Record<string, boolean>) {
  try { localStorage.setItem(QKEY, JSON.stringify(k)); } catch { /* stockage indisponible : la séance continue sans mémoire */ }
}
function quizList() {
  const f = ui.quiz.filter as string;
  return QUIZ.map((q, i) => ({ ...q, i })).filter((q) => f === "all" || q.course === f);
}
function pLearn() {
  const t = tab("learn", "projet");
  let body = "";
  if (t === "projet") {
    const s = snapshot(), k = computeKpis(s as any), e = evaluate(state.portfolio as Segment[]);
    const sev = evaluate(state.portfolio as Segment[], { pdMult: 2, lgdAdd: 0.1, sector: "", sectorMult: 1, singleDefault: 0 });
    const prev = state.controls.filter((c) => /Préventif/.test(c.nature)).length;
    const flow: [string, string, string][] = [
      ["Objectifs", "Croître en volume tout en restant prudent", "framework"],
      ["Risques", "8 risques identifiés, cotés P × G (R01 à R08)", "risks"],
      ["Mesure", "PD, LGD, EAD → pertes attendues et provisions", "credit"],
      ["Contrôles", "8 contrôles (C01 à C08) : préventifs et détectifs", "controls"],
      ["Acteurs", "RACI et Trois Lignes : qui fait, qui surveille, qui assure", "framework"],
      ["Surveillance", "Anomalies, indicateurs, dashboard", "actions"],
      ["Amélioration", "Recommandations et plan d'action", "actions"],
    ];
    body = `<div class="story">
        <p><b>1. Le problème.</b> Crédit Horizon finance des TPE et veut croître vite. Ses dossiers sont parfois incomplets, ses décisions hétérogènes et ses anomalies mal suivies : la croissance menace la prudence.</p>
        <p><b>2. La question.</b> Comment concilier croissance et prudence grâce à la gestion des risques et au contrôle interne ?</p>
        <p><b>3. La méthode.</b> Le cours de gestion des risques sert à identifier, coter et mesurer les risques ; le cours de contrôle interne sert à concevoir les contrôles (COSO) et à répartir les responsabilités (RACI, Trois Lignes).</p>
        <p><b>4. La réponse.</b> Une charte d'appétence, 8 contrôles, des recommandations chiffrées et un suivi continu, réunis dans cette plateforme.</p></div>` +
      panel("Le fil rouge du projet", `<ol class="flow">${flow.map(([a, b, l]) => `<li><a href="#${l}"><b>${a}</b><span>${b}</span></a></li>`).join("")}</ol>`, { sub: "C'est la logique du cours de contrôle interne : Objectifs → Risques → Contrôles → Acteurs → Surveillance → Amélioration." }) +
      panel("Les chiffres à retenir", `<div class="kpis">
        ${kpi("Risques", `${k.total}`, `${k.critical} critiques : R03 (20) et R07 (16)`, "red")}
        ${kpi("Contrôles", `${state.controls.length}`, `${prev} préventifs, les autres détectifs`, "green")}
        ${kpi("Principes COSO", "17", `${k.deficientPrinciples} déficients · maturité ${k.avgMaturity.toFixed(1).replace(".", ",")}/5`, "amber")}
        ${kpi("Pertes attendues", mmad(e.el12), "EL = PD × LGD × EAD, à 12 mois", "blue")}
        ${kpi("Provisions IFRS 9", mmad(e.provision), `${mmad(sev.provision)} en récession sévère`)}
      </div>`) +
      panel("Les deux cours dans le projet", table(["Notion du cours", "À retenir", "Où la retrouver"], CONCEPTS.filter((c) => ["processus", "criticite", "el", "interdep", "residuel", "traitement", "ci-objectifs", "ci-5", "ci-activites", "ci-3lignes"].includes(c.id)).map((c) => [`<b>${esc(c.title)}</b><small>${COURSES[c.course]}, ch. ${c.chap}</small>`, esc(c.key), goLink(c.link)])));
  } else if (t === "gr" || t === "ci") {
    const course = t === "gr" ? "GR" : "CI";
    body = ([1, 2] as const).map((ch) => `<h2 class="sec">${COURSES[course]} · chapitre ${ch}</h2><div class="cards">${CONCEPTS.filter((c) => c.course === course && c.chap === ch).map(conceptCard).join("")}</div>`).join("");
  } else if (t === "schemas") {
    body = panel("Carte mentale du projet", mindMap(), { sub: "Toute l'histoire du projet sur une seule image : à mémoriser en premier." }) +
      panel("Schéma 1 · Où agissent les contrôles ?", bowTie()) +
      panel("Schéma 2 · Le parcours d'un dossier TPE", dossierFlow()) +
      panel("Schéma 3 · De la probabilité de défaut aux provisions", elDiagram()) +
      panel("Schéma 4 · La boucle du contrôle interne", controlLoop());
  } else if (t === "memo") {
    body = panel("Moyens mnémotechniques et formules", `<div class="memo">${MEMO.map((m) => `<div><span>${esc(m.label)}</span><b>${esc(m.mnemo)}</b><small>${esc(m.detail)}</small></div>`).join("")}</div>`, { sub: "À relire la veille de l'examen : une ligne par notion." });
  } else if (t === "quiz") {
    const list = quizList(), known = quizKnown();
    const i = Math.min(ui.quiz.i, list.length - 1), q = list[i];
    const ok = list.filter((x) => known[x.i]).length;
    body = `<div class="quiz-top"><div class="seg">${[["all", "Tout"], ["GR", "Gestion des risques"], ["CI", "Contrôle interne"]].map(([k, l]) => `<button class="${ui.quiz.filter === k ? "on" : ""}" data-act="quiz-filter" data-id="${k}">${l}</button>`).join("")}</div>
      <span class="count">${ok} / ${list.length} maîtrisées</span><div class="bar qb"><i style="width:${(ok / list.length) * 100}%"></i></div>${btn("Recommencer", "quiz-reset", "", "ghost sm")}</div>
      <section class="flash ${known[q.i] ? "known" : ""}"><p class="eyebrow">Question ${i + 1} / ${list.length} · ${COURSES[q.course]}, chapitre ${q.chap}</p><h2>${esc(q.q)}</h2>
        ${ui.quiz.show ? `<div class="ans">${esc(q.a)}</div><div class="dlg-a left">${btn("À revoir", "quiz-ko", "", "ghost")}${btn("Je savais", "quiz-ok", "", "primary")}</div>` : `<div class="dlg-a left">${btn("Voir la réponse", "quiz-show", "", "primary")}</div>`}
      </section>
      <div class="dlg-a">${btn("← Précédente", "quiz-prev", i === 0 ? "disabled" : "", "ghost")}${btn("Suivante →", "quiz-next", i >= list.length - 1 ? "disabled" : "", "ghost")}</div>
      <p class="small">Les 30 questions d'auto-évaluation des deux polycopiés. Répondez à voix haute avant de retourner la carte : c'est ce qui fait retenir. Votre progression reste sur cet appareil.</p>`;
  } else {
    body = (["GR", "CI"] as const).map((c) => `<h2 class="sec">${COURSES[c]}</h2>` + EXERCISES.filter((x) => x.course === c).map((x) => `<details class="exo"><summary><b>${esc(x.title)}</b><span class="tag">ch. ${x.chap}</span></summary><p class="small">${esc(x.statement)}</p><ul>${x.solution.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></details>`).join("")).join("");
  }
  return head(tab("learn", "projet") === "quiz" ? tr("Quiz") : tr("Cours"), "Les notions des deux cours (gestion des risques et contrôle interne), leur application dans Crédit Horizon, des moyens mnémotechniques, un quiz et les exercices corrigés.", "") +
    tabs("learn", [["projet", "Le projet en une page"], ["schemas", "Carte mentale et schémas"], ["gr", "Gestion des risques", CONCEPTS.filter((c) => c.course === "GR").length], ["ci", "Contrôle interne", CONCEPTS.filter((c) => c.course === "CI").length], ["memo", "Mémo"], ["quiz", "Quiz", QUIZ.length], ["exos", "Exercices corrigés", EXERCISES.length]], t) + body;
}

/* ---------------------------------------------------------------- assistant */
const PROMPTS = [
  ["Où en est le dispositif ?", "Fais une synthèse exécutive : risques prioritaires, état des contrôles, plan d'action, anomalies, et les trois décisions à prendre."],
  ["Risques à traiter en premier", "Quels risques traiter en premier et pourquoi, compte tenu de la chaîne causale entre les risques et des repères du portefeuille de référence ?"],
  ["Recommandations", "Propose des recommandations pour les risques critiques et élevés au format RISQUE → LACUNE COSO → ACTION CORRECTIVE → RESPONSABLE → INDICATEUR DE SUIVI."],
  ["Contrôles à mettre en service", "Quels risques sont insuffisamment couverts et quels contrôles faut-il mettre en service en priorité ?"],
  ["Lire les données de défaut", "Que nous apprennent les données de défaut du portefeuille de référence pour la cotation de R03, R04 et R01 ?"],
  ["Réviser le cours", "Interroge-moi sur 5 notions des cours de gestion des risques et de contrôle interne appliquées à Crédit Horizon : pose une question à la fois, attends ma réponse, puis corrige-moi."],
  ["Préparer le comité des risques", "Prépare l'ordre du jour et les points de décision d'un comité des risques à partir des données de la plateforme."],
];
function pAdvisor() {
  return head(tr("Assistant"), "Assistant d'analyse fondé sur les données de la plateforme et du portefeuille de référence. Il ne prend aucune décision d'octroi.",
    ui.chat.length ? btn("Nouvelle conversation", "chat-reset", "", "ghost") : "") +
    `<div class="advisor"><div class="chat" id="chat" aria-live="polite">${ui.chat.length ? ui.chat.map((m: Row) => `<div class="msg ${m.role}">${m.role === "user" ? esc(m.content) : `<div class="md">${md(m.content)}</div>`}</div>`).join("") :
      `<div class="starter"><p class="small">${ui.ai ? "Connecté au modèle Claude via claude.ai." : "Moteur d'analyse intégré. Ouverte depuis claude.ai, la plateforme utilise le modèle Claude."}</p><div class="prompts">${PROMPTS.map(([l, q]) => `<button data-act="ask" data-q="${esc(q)}"><b>${l}</b><span>${esc(q)}</span></button>`).join("")}</div></div>`}</div>
    <form id="askf" class="ask"><label class="sr" for="askq">Votre question</label><textarea id="askq" rows="1" placeholder="Posez une question sur un risque, un contrôle, un dossier…"></textarea><button class="btn primary" ${ui.busy ? "disabled" : ""}>Envoyer</button></form></div>`;
}

/* ---------------------------------------------------------------- administration */
function pAdmin() {
  const t = tab("admin", can("team.manage") ? "team" : "data");
  let body = "";
  if (t === "team") {
    const me = session.me!;
    const entries = Object.entries(session.members);
    body = me.mode === "local"
      ? note("Copie locale : la gestion d'équipe est disponible quand la plateforme est ouverte depuis claude.ai. Chaque personne y est identifiée par son compte claude.ai ; la plateforme ne gère aucun mot de passe.")
      : panel("Membres et rôles", `<p class="small">L'accès se règle dans le menu <b>Partager</b> de claude.ai. Ici, vous attribuez à chaque membre un rôle métier ; une personne sans rôle consulte en lecture seule.</p>
        ${table(["Membre", "Rôle", ""], [[`<b>${esc(me.name)}</b><small>Propriétaire</small>`, "Administrateur", ""], ...entries.map(([id, role]) => [`<span data-name="${esc(id)}">${esc(ui.names[id] ?? "…")}</span>`,
          `<select data-ch="role" data-id="${esc(id)}" aria-label="Rôle">${Object.entries(ROLES).map(([k, l]) => `<option value="${k}" ${k === role ? "selected" : ""}>${l}</option>`).join("")}</select>`, btn("Retirer", "member-del", `data-id="${esc(id)}"`, "ghost sm")])])}
        <div class="toolbar"><input id="people" type="search" placeholder="Ajouter un membre : rechercher un nom" aria-label="Rechercher une personne"></div><div id="people-res"></div>`) +
      panel("Droits par rôle", table(["Droit", ...Object.values(ROLES)], Object.entries(PERMS).map(([p, roles]) => [PERM_LABELS[p], ...Object.keys(ROLES).map((r) => (roles.includes(r) ? `<span class="dot-on">●</span>` : `<span class="mute-t">–</span>`))]), { cls: "center" }));
  } else if (t === "audit") {
    body = panel("", table(["Date", "Auteur", "Opération", "Objet", "Détail"], state.audit.slice(0, 200).map((a) => [`<small>${new Date(a.at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</small>`, `<small>${esc(a.who)}</small>`, esc(a.action), `${esc(a.entity)} ${a.id ? `<span class="ref">${esc(a.id)}</span>` : ""}`, `<small>${esc(a.details)}</small>`]), { empty: "Aucune opération enregistrée." }));
  } else {
    body = panel("Exports", `<div class="exports">${[["exp-risks", "Registre des risques", "CSV"], ["exp-controls", "Fiches de contrôle", "CSV"], ["exp-coso", "Diagnostic COSO", "CSV"], ["exp-actions", "Plan d'action", "CSV"], ["exp-recos", "Recommandations", "CSV"], ["exp-anoms", "Anomalies", "CSV"], ["exp-marts", "Portefeuille de référence", "CSV"], ["exp-json", "Sauvegarde complète", "JSON"]]
      .map(([a, l, f]) => `<button class="exp" data-act="${a}"><b>${l}</b><span>${f}</span></button>`).join("")}</div>`) +
      (can("team.manage") ? panel("Restauration", `<p class="small">Importer une sauvegarde remplace toutes les données de l'équipe. Restaurer recharge les données de démonstration et efface les saisies.</p><div class="dlg-a left"><label class="btn ghost file">Importer une sauvegarde<input type="file" id="imp" accept="application/json" hidden></label>${btn("Restaurer les données de démonstration", "reset", "", "ghost danger-t")}</div>`) : "");
  }
  const items: [string, string][] = [];
  if (can("team.manage")) items.push(["team", "Équipe et rôles"]);
  if (can("audit.view")) items.push(["audit", "Journal d'audit"]);
  items.push(["data", "Exports et sauvegardes"]);
  return head(tr("Administration"), "Équipe et rôles, journal d'audit, exports et sauvegardes.", "") + tabs("admin", items, t) + body;
}

/* ================================================================ rendu */
/* ================================================================ synthèse de direction */
const mmad2 = (v: number) => `${(v / 1e6).toFixed(2).replace(".", ",")} M MAD`;
const SEVERE: Stress = { pdMult: 2, lgdAdd: 0.1, sector: "", sectorMult: 1, singleDefault: 0 };
function pSynthese() {
  const s = snapshot(), k = computeKpis(s as any);
  const top = [...s.risks].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, 3);
  const topIds = new Set(top.map((r) => r.id));
  const weak = s.controls.filter((c) => c.status !== "Opérationnel" && splitIds(c.risk_ids).some((id) => topIds.has(id)));
  const open = s.anomalies.filter((a) => a.status !== "Clôturée");
  const late = open.filter((a) => a.due_on && a.due_on < today());
  const plan = s.actions.filter((a) => a.status !== "Terminé");
  const recos = s.recommendations.filter((r) => topIds.has(r.risk_id));
  const b = evaluate(state.portfolio as Segment[]), st = evaluate(state.portfolio as Segment[], SEVERE);
  const up = st.provision - b.provision, upPct = up / (b.provision || 1);
  const withRes = s.risks.filter((r) => resid(r));
  const avgCut = withRes.reduce((t, r) => t + (r.score - resid(r)!) / r.score, 0) / Math.max(1, withRes.length);
  const crit = s.risks.filter((r) => r.level === "Critique");
  return head(tr("Synthèse de direction"), "Ce que la direction de Crédit Horizon doit décider, en une page. Tous les chiffres sont calculés à partir des données de la plateforme.",
      `<a class="btn ghost" href="#risks/matrix">${icon("grid")}<span>Cartographie</span></a><button class="btn ghost" data-act="print">${icon("download")}<span>Imprimer</span></button>`) +
    `<section class="exec"><p class="eyebrow">En 30 secondes</p><ol>
      <li><b>${crit.length} risque${crit.length > 1 ? "s" : ""} critique${crit.length > 1 ? "s" : ""}</b> (${crit.map((r) => r.id).join(", ") || "aucun"}) dépasse${crit.length > 1 ? "nt" : ""} l'appétence au risque. Les trois priorités : ${top.map((r) => `${esc(r.title)} (${r.id}, ${r.score}/25)`).join(" ; ")}.</li>
      <li><b>${k.operationalControls} contrôle${k.operationalControls > 1 ? "s" : ""} sur ${k.totalControls}</b> fonctionne${k.operationalControls > 1 ? "nt" : ""} déjà : ${weak.length} contrôle${weak.length > 1 ? "s" : ""} couvrant ces priorités ${weak.length > 1 ? "sont" : "est"} à mettre en service.</li>
      <li><b>${open.length} anomalie${open.length > 1 ? "s" : ""} ouverte${open.length > 1 ? "s" : ""}</b>, dont ${late.length} en retard, et ${plan.length} action${plan.length > 1 ? "s" : ""} du plan restent à mener.</li>
      <li>Une <b>récession sévère</b> ferait passer les provisions de ${mmad2(b.provision)} à ${mmad2(st.provision)} : <b>+${mmad2(up)} (+${pct(upPct, 2)})</b> <span class="small">(simulation, portefeuille fictif en MAD)</span>.</li>
      <li>Une fois les contrôles en service, le score des risques baisserait en moyenne de <b>${pct(avgCut, 0)}</b> <span class="small">(objectif visé, non encore atteint)</span>.</li></ol></section>` +
    `<div class="grid g-1-1">` +
      panel(`${icon("risk")} Les 3 risques prioritaires`, `<ol class="prio-list">${top.map((r) => `<li><div class="pl-h"><span class="ref">${r.id}</span><b>${esc(r.title)}</b>${level(r.level, r.score)}</div><p>${esc(r.recommendation)}</p><small>Responsable : ${esc(r.owner)} · contrôles ${esc(r.control_ids || "aucun")}</small></li>`).join("")}</ol>`) +
      `<div>` +
        panel(`${icon("shield")} Contrôles à renforcer`, weak.length ? table(["Contrôle", "Statut", "Responsable", "Risques"], weak.map((c) => [`<span class="ref">${c.id}</span> ${esc(c.name)}`, `<span class="tag ${c.status === "En déploiement" ? "warn" : "bad"}">${esc(c.status)}</span>`, esc(c.owner), esc(c.risk_ids)])) : `<div class="empty">${icon("ok")} Tous les contrôles des risques prioritaires sont opérationnels.</div>`, { sub: "Contrôles non encore opérationnels qui couvrent les trois risques prioritaires." }) +
        panel(`${icon("alert")} Anomalies nécessitant une intervention`, open.length ? table(["Anomalie", "Responsable", "Échéance", "Statut"], open.map((a) => [`<span class="ref">${a.id}</span> ${esc(String(a.nature).slice(0, 70))}${String(a.nature).length > 70 ? "…" : ""}`, esc(a.owner), `${fdate(a.due_on)}${late.includes(a) ? ` <span class="tag bad">En retard</span>` : ""}`, esc(a.status)])) : `<div class="empty">${icon("ok")} Aucune anomalie ouverte.</div>`) +
      `</div></div>` +
    panel(`${icon("list")} Plan d'action : responsables et échéances`, table(["Priorité", "Action", "Responsable", "Échéance", "Avancement"], plan.map((a) => [`<span class="tag ${a.priority === "P1" ? "bad" : a.priority === "P2" ? "warn" : ""}">${esc(a.priority)}</span>`, `<span class="ref">${a.id}</span> ${esc(a.title)}`, esc(a.owner), esc(a.due), `${meter(Number(a.progress) || 0, 100)} ${Number(a.progress) || 0} %`])), { sub: `${plan.length} action(s) non terminée(s), de la plus prioritaire à la moins prioritaire.` }) +
    `<div class="grid g-1-1">` +
      panel(`${icon("target")} Avant / après contrôle`, `<div class="ba">${s.risks.map((r) => { const a = resid(r); return `<div class="ba-r"><span class="ba-l"><span class="ref">${r.id}</span> ${esc(r.title)}</span><span class="ba-bars"><i class="b ${LVL[r.level as Level]}" style="width:${(r.score / 25) * 100}%"><b>${r.score}</b></i>${a ? `<i class="a ${LVL[levelFromScore(a)]}" style="width:${(a / 25) * 100}%"><b>${a}</b></i>` : ""}</span><span class="ba-p">${a ? `−${Math.round(((r.score - a) / r.score) * 100)} %` : "–"}</span></div>`; }).join("")}</div>
        <div class="legend inline"><span><i class="lg-b"></i>Risque inhérent (avant contrôle)</span><span><i class="lg-a"></i>Risque résiduel visé (après contrôle)</span></div>
        <p class="small">Scores P × G sur 25. Les réductions sont des <b>objectifs</b> : elles supposent que les contrôles prévus soient en service.</p>`, { sub: "Score de chaque risque avant contrôle et score visé une fois les contrôles en place." }) +
      panel(`${icon("flask")} Scénario de crise : récession sévère`, `${srcTag("sim")}
        <table class="crisis"><tbody><tr><td>Provisions initiales</td><td class="n">${mmad2(b.provision)}</td></tr><tr><td>Provisions sous récession sévère</td><td class="n">${mmad2(st.provision)}</td></tr>
        <tr><td>Augmentation des provisions sous stress</td><td class="n bad-t"><b>+${mmad2(up)}</b></td></tr><tr><td>Variation</td><td class="n bad-t"><b>+${pct(upPct, 2)}</b></td></tr></tbody></table>
        <p class="small">Hypothèses : probabilités de défaut multipliées par 2 et pertes en cas de défaut augmentées de 10 points. PD et LGD de base calibrées sur les données réelles SBA.</p>
        <div class="dlg-a left"><button class="btn primary wrap" data-act="stress-go">${icon("flask")}<span>Ouvrir le simulateur avec ce scénario</span></button></div>`) +
    `</div>` +
    panel(`${icon("bulb")} Recommandations stratégiques`, `<ol class="reco-list">${recos.map((r) => `<li><div><span class="ref">${r.id}</span> <span class="ref">${r.risk_id}</span> <b>${esc(r.action)}</b><small>Responsable : ${esc(r.owner)} · indicateur : ${esc(r.indicator)}</small></div><span class="tag">${esc(r.status)}</span></li>`).join("")}</ol>`, { sub: "Recommandations liées aux trois risques prioritaires." });
}

/* ================================================================ présentation du projet */
function pPresentation() {
  return head(tr("Présentation du projet"), "Projet académique · École Marocaine des Sciences de l'Ingénieur (EMSI), Tanger.",
      `<button class="btn primary" data-act="tour-start">${icon("play")}<span>${tr("Mode soutenance")}</span></button>`) +
    `<section class="id-card"><div class="id-logo" aria-label="EMSI">EMSI</div><div>
      <p class="eyebrow">EMSI Tanger · Génie Financier – Actuariat &amp; Finance · 5<sup>e</sup> année</p>
      <h2>Crédit Horizon · Risk Intelligence</h2>
      <p>Plateforme de gestion des risques financiers et de contrôle interne d'un organisme de financement des TPE.</p>
      <dl class="id-dl"><div><dt>Réalisé par</dt><dd>Fatima Zahrae CHAKIB<br>Inass MOUICHOU</dd></div><div><dt>Encadré par</dt><dd>Mme Zineb ELMENZHI</dd></div></dl></div></section>` +
    `<div class="grid g-1-1">` +
      panel("Problématique", `<p>Comment un organisme de financement des TPE peut-il <b>accompagner sa croissance</b> sans perdre la <b>maîtrise de ses risques</b> : dossiers incomplets, décisions hétérogènes, anomalies mal suivies ?</p>`) +
      panel("Ce que fait la plateforme", `<ul class="plain-list"><li>${icon("filePlus")} Analyse guidée d'un dossier de crédit, avec blocage des dossiers incomplets (contrôle C01).</li><li>${icon("grid")} Registre et cartographie des 8 risques (probabilité × gravité).</li><li>${icon("flask")} Mesure des pertes attendues et stress test du portefeuille.</li><li>${icon("shield")} Contrôles, anomalies, plan d'action et diagnostic COSO 2013.</li><li>${icon("target")} Synthèse de direction : les décisions à prendre en une page.</li></ul>`) +
    `</div>` +
    panel("Origine des données", `<div class="grid g-1-1"><div>${srcTag("real")}<p class="small">Statistiques publiques de défaut sur les prêts aux petites entreprises de la U.S. Small Business Administration. Elles servent de repère externe pour calibrer les probabilités de défaut (PD) et les pertes en cas de défaut (LGD).</p></div>
      <div>${srcTag("sim")}<p class="small">Portefeuille de Crédit Horizon, dossiers, risques, contrôles et anomalies : cas académique fictif construit pour le projet. Les éléments concernés portent l'étiquette <span class="demo-tag">Démo</span>.</p></div></div>`);
}

/* ================================================================ mode soutenance */
const TOUR: [string, string, string][] = [
  ["Présentation du projet", "#presentation", "Présenter le groupe, l'encadrante et la problématique : croître sans perdre la maîtrise des risques."],
  ["Synthèse de direction", "#synthese", "Ce que le directeur gagne : les trois risques prioritaires, les contrôles à renforcer et les décisions à prendre, en 30 secondes."],
  ["Tableau de bord", "#overview", "Les 4 indicateurs clés et les dossiers qui demandent une intervention."],
  ["Cartographie des risques", "#risks/matrix", "Chaque risque placé selon probabilité × gravité. Cliquer sur un risque critique pour ouvrir sa fiche."],
  ["Analyser un crédit", "#dossiers/new", "Cliquer « Remplir avec un exemple », aller jusqu'à l'étape 6 : la règle C01 suspend un dossier incomplet."],
  ["Stress test", "#credit/stress", "Cliquer « Récession sévère » : l'augmentation des provisions sous stress s'affiche aussitôt."],
  ["Contrôles", "#controls/fiches", "Les 8 contrôles, leur responsable, leur fréquence et leur statut de mise en service."],
  ["Anomalies", "#actions/anoms", "Le suivi des anomalies : responsable, échéance, retard et escalade."],
  ["Conclusion", "#synthese", "Revenir aux recommandations stratégiques et à la comparaison avant / après contrôle."],
];
function tourBar() {
  if (ui.tour == null) return "";
  const i = ui.tour as number, [t, , txt] = TOUR[i];
  return `<aside class="tour" role="region" aria-label="${tr("Mode soutenance")}"><div class="tour-h">${icon("present")}<span>${tr("Mode soutenance")} · ${i + 1}/${TOUR.length}</span><button class="icon-btn" data-act="tour-end" aria-label="Quitter le mode soutenance">${icon("close")}</button></div>
    <b>${t}</b><p>${txt}</p><div class="tour-p" aria-hidden="true"><i style="width:${((i + 1) / TOUR.length) * 100}%"></i></div>
    <div class="tour-a">${i > 0 ? `<button class="btn ghost sm" data-act="tour-go" data-id="${i - 1}">${icon("arrowL", "flip")}Précédent</button>` : "<span></span>"}${i < TOUR.length - 1 ? `<button class="btn primary sm" data-act="tour-go" data-id="${i + 1}">Suivant${icon("arrowR", "flip")}</button>` : `<button class="btn primary sm" data-act="tour-end">Terminer</button>`}</div></aside>`;
}

void pLearn; // page Cours retirée de la plateforme (demande du 16/12) ; le code reste disponible
const PAGES: Record<string, () => string> = { overview: pOverview, synthese: pSynthese, presentation: pPresentation, activity: pActivity, portfolio: pPortfolio, risks: pRisks, credit: pCredit, dossiers: pDossiers, controls: pControls, actions: pActions, framework: pFramework, advisor: pAdvisor, admin: pAdmin, settings: pSettings };
const MARK = `<svg class="mark" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10"/><path d="M9 27c4-8.5 7.5-12.5 11-12.5S27 18.5 31 27" fill="none" stroke-width="2.8" stroke-linecap="round"/><path d="M8 31h24" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const route = () => { const p = location.hash.slice(1).split("/")[0]; return PAGES[p] ? p : "overview"; };

type NavItem = [label: string, href: string, ic: string];
const TREE: [string, string, NavItem[]][] = [
  ["Accueil", "home", [["Vue d'ensemble", "#overview", "dashboard"], ["Présentation du projet", "#presentation", "present"], ["Activités récentes", "#activity", "history"], ["Assistant", "#advisor", "sparkles"]]],
  ["Synthèse de direction", "target", [["Synthèse de direction", "#synthese", "target"]]],
  ["Analyser un crédit", "filePlus", [["Nouveau dossier", "#dossiers/new", "filePlus"]]],
  ["Dossiers", "folder", [["Dossiers clients", "#dossiers", "folder"]]],
  ["Risques", "risk", [["Cartographie", "#risks/matrix", "grid"], ["Registre", "#risks/table", "table"], ["Simulations", "#credit/stress", "flask"], ["Portefeuille", "#credit/mesure", "briefcase"], ["Repères de marché", "#portfolio", "chart"]]],
  ["Contrôle interne", "shield", [["Contrôles", "#controls/fiches", "clipboard"], ["Anomalies", "#actions/anoms", "alert"], ["Recommandations", "#actions/recos", "list"], ["Gouvernance", "#framework", "scale"]]],
];
const BOTTOM: NavItem[] = [["Paramètres", "#settings", "settings"], ["Administration", "#admin", "users"]];
const SHORTCUTS: NavItem[] = [TREE[0][2][0], TREE[1][2][0], TREE[2][2][0], TREE[3][2][0], TREE[4][2][0], TREE[4][2][2], TREE[5][2][0], TREE[5][2][1], TREE[0][2][3]];

function activeHref() {
  const cur = route();
  switch (cur) {
    case "dossiers": return ui.draft && !ui.dossier ? "#dossiers/new" : "#dossiers";
    case "credit": return tab("credit", "mesure") === "stress" ? "#credit/stress" : "#credit/mesure";
    case "risks": return ui.view === "matrix" ? "#risks/matrix" : "#risks/table";
    case "controls": return "#controls/fiches";
    case "actions": return tab("actions", "plan") === "anoms" ? "#actions/anoms" : "#actions/recos";
    case "learn": return tab("learn", "projet") === "quiz" ? "#learn/quiz" : "#learn/projet";
    default: return "#" + cur;
  }
}
/** Applique la sous-rubrique demandée par l'adresse (#page/sous-rubrique). */
function applySub() {
  const [p, sub] = location.hash.slice(1).split("/");
  if (!sub) return;
  if (p === "risks") ui.view = sub === "matrix" ? "matrix" : "table";
  else if (p === "dossiers" && sub === "new") startDossier();
  else if (PAGES[p]) ui.tab[p] = sub;
}

function render() {
  const app = document.getElementById("app")!;
  if (!session.ready) {
    app.innerHTML = `<div class="boot" role="status">${MARK}<span class="spinner" aria-hidden="true"></span><p>Démarrage de Crédit Horizon…</p></div>`;
    return;
  }
  const cur = route(), act = activeHref();
  const badge: Record<string, number> = {
    "#actions/anoms": state.anomalies.filter((a) => a.status !== "Clôturée" && a.due_on && a.due_on < today()).length,
    "#dossiers": state.dossiers.filter((d) => d.analysis?.blocking).length,
  };
  const group = TREE.find(([, , items]) => items.some((i) => i[1] === act));
  const item = [...TREE.flatMap((g) => g[2]), ...BOTTOM].find((i) => i[1] === act);
  const syncTxt = session.me?.mode === "local" ? tr("Copie locale") : sharedStore() ? tr("Synchronisé avec l'équipe") : tr("Hors ligne");
  const initials = esc((session.me?.name || "?").split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase());
  const link = ([l, h, ic]: NavItem) => `<a href="${h}" class="${h === act ? "on" : ""}" ${h === act ? 'aria-current="page"' : ""} title="${esc(tr(l))}">${icon(ic)}<span>${tr(l)}</span>${badge[h] ? `<em aria-label="${badge[h]} à traiter">${badge[h]}</em>` : ""}</a>`;
  app.innerHTML = `<a class="skip" href="#content" data-act="skip">Aller au contenu</a><div class="shell">
    <aside class="side" id="side" aria-label="Navigation principale">
      <div class="logo">${MARK}<div class="logo-t"><b>Crédit Horizon</b><small>Risk Intelligence</small></div></div>
      <nav class="nav">${TREE.map(([g, gi, items]) => { const on = items.some((i) => i[1] === act), n = items.reduce((t, i) => t + (badge[i[1]] || 0), 0);
        return `<a href="${items[0][1]}" class="${on ? "on" : ""}" ${on ? 'aria-current="page"' : ""} title="${esc(tr(g))}">${icon(gi)}<span>${tr(g)}</span>${n ? `<em aria-label="${n} à traiter">${n}</em>` : ""}</a>`; }).join("")}</nav>
      <nav class="nav bottom" aria-label="Paramètres">${BOTTOM.map(link).join("")}
        <button class="collapse" data-act="collapse" aria-label="${tr(prefs.collapsed ? "Déployer le menu" : "Réduire le menu")}" title="${tr(prefs.collapsed ? "Déployer le menu" : "Réduire le menu")}">${icon(prefs.collapsed ? "expand" : "collapse", "flip")}<span>${tr("Réduire le menu")}</span></button></nav>
    </aside>
    <div class="main">
      <header class="top">
        <button class="icon-btn burger" data-act="menu" aria-label="${tr("Ouvrir la navigation")}">${icon("menu")}</button>
        <div class="crumb">${group ? `<span>${tr(group[0])}</span>${icon("right", "flip")}` : ""}<b>${tr(item?.[0] ?? "Vue d'ensemble")}</b></div>
        <div class="gsearch" role="search"><label class="sr" for="gsearch">${tr("Rechercher")}</label>${icon("search")}<input id="gsearch" type="search" autocomplete="off" placeholder="${tr("Rechercher un risque, un dossier, une page…")}" aria-controls="gres" aria-expanded="false"><kbd>/</kbd><div id="gres" class="gres" role="listbox" hidden></div></div>
        <div class="seg mode" role="group" aria-label="${tr("Niveau d'utilisation")}"><button class="${expert() ? "" : "on"}" data-act="pref" data-k="mode" data-v="simple" aria-pressed="${!expert()}">${tr("Mode simplifié").replace("Mode ", "")}</button><button class="${expert() ? "on" : ""}" data-act="pref" data-k="mode" data-v="expert" aria-pressed="${expert()}">${tr("Mode expert").replace("Mode ", "")}</button></div>
        <button class="icon-btn" data-act="theme" aria-label="${tr(document.documentElement.dataset.theme === "dark" ? "Thème clair" : "Thème sombre")}" title="${tr(document.documentElement.dataset.theme === "dark" ? "Thème clair" : "Thème sombre")}">${icon(document.documentElement.dataset.theme === "dark" ? "sun" : "moon")}</button>
        <button class="btn ghost sm tour-btn ${ui.tour != null ? "on" : ""}" data-act="${ui.tour != null ? "tour-end" : "tour-start"}" aria-pressed="${ui.tour != null}" title="${tr("Mode soutenance")}">${icon("present")}<span>${tr("Mode soutenance")}</span></button>
        <button class="icon-btn" data-act="help" aria-label="${tr("Aide")}" title="${tr("Aide")}">${icon("help")}</button>
        <details class="mnu prof"><summary aria-label="${tr("Profil")}"><span class="av">${initials}</span></summary><div class="mnu-p">
          <div class="who"><span class="av">${initials}</span><div><b>${esc(session.me?.name)}</b><small>${ROLES[session.role]}</small></div></div>
          <p class="sync ${sharedStore() ? "on" : ""}"><i></i>${syncTxt}</p>
          <a href="#settings" data-act="menu-close">${icon("settings")}${tr("Paramètres")}</a>
          <button data-act="pref" data-k="lang" data-v="${prefs.lang === "fr" ? "ar" : "fr"}">${icon("lang")}${prefs.lang === "fr" ? "العربية" : "Français"}</button>
          <button data-act="help-keys">${icon("keyboard")}${tr("Raccourcis clavier")}</button>
          <button data-act="help-about">${icon("info")}${tr("À propos")}</button></div></details>
      </header>
      <div class="demo-bar" role="note">${icon("flask")}<span><b>${tr("Environnement de démonstration")}</b> · cas académique fictif EMSI. Les éléments marqués <span class="demo-tag">${tr("Démo")}</span> sont des données de démonstration ; vos saisies n'en portent pas.${prefs.lang === "ar" ? ` · ${tr("Contenu académique en français")}` : ""}</span></div>
      <main id="content" tabindex="-1" class="page">${group && group[2].length > 1 ? `<nav class="subnav" aria-label="${esc(tr(group[0]))}">${group[2].map(([l, h, ic]) => `<a href="${h}" class="${h === act ? "on" : ""}" ${h === act ? 'aria-current="page"' : ""}>${icon(ic)}<span>${tr(l)}</span>${badge[h] ? `<em>${badge[h]}</em>` : ""}</a>`).join("")}</nav>` : ""}${session.storeError ? note(esc(session.storeError), "bad") : ""}${session.role === "lecteur" && session.me?.mode === "claude" ? note(`${icon("lock")} Lecture seule : l'administrateur peut vous attribuer un rôle.`, "lock") : ""}${PAGES[cur]()}</main>
      ${tourBar()}<footer class="foot">Crédit Horizon · Projet EMSI – F. Z. Chakib et I. Mouichou · Outil d'aide à la décision : aucune décision d'octroi automatique</footer>
    </div></div>`;
  if (cur === "risks") applyFilter();
  const c = document.getElementById("chat");
  if (c) c.scrollTop = c.scrollHeight;
  if (cur === "admin" && tab("admin", "team") === "team" && session.me?.mode === "claude") loadNames();
  enhanceTables();
}

/* ---------------------------------------------------------------- tableaux : tri et filtre */
function enhanceTables() {
  document.querySelectorAll<HTMLTableElement>("#content .tw table:not(.raci):not(.center)").forEach((tb) => {
    if (tb.dataset.ok) return;
    tb.dataset.ok = "1";
    const rows = tb.tBodies[0]?.rows.length ?? 0;
    if (rows < 2) return;
    tb.querySelectorAll<HTMLTableCellElement>("thead th").forEach((th, i) => {
      if (!th.textContent!.trim()) return;
      th.innerHTML = `<button class="th-sort" data-act="sort" data-col="${i}">${th.innerHTML}${icon("sort", "s-ic")}</button>`;
      th.setAttribute("aria-sort", "none");
    });
    if (rows >= 8 && !tb.closest(".panel")?.querySelector("#q")) {
      const f = document.createElement("div");
      f.className = "tfilter";
      f.innerHTML = `${icon("search")}<input type="search" data-tf aria-label="Filtrer ce tableau" placeholder="Filtrer ce tableau (${rows} lignes)">`;
      tb.parentElement!.before(f);
    }
  });
}
const cellVal = (td?: HTMLTableCellElement) => {
  const tx = (td?.innerText ?? "").trim();
  const n = tx.replace(/\s| | /g, "").replace(",", ".").match(/^-?\d+(\.\d+)?/);
  return n && /^[-\d\s  ,.%]+(M MAD|MAD|%|mois|k\$|M\$|Md\$|\$)?$/.test(tx) ? Number(n[0]) : tx.toLowerCase();
};
function sortTable(th: HTMLTableCellElement, col: number) {
  const tb = th.closest("table")!, body = tb.tBodies[0];
  const dir = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
  tb.querySelectorAll("thead th").forEach((x) => x.setAttribute("aria-sort", "none"));
  th.setAttribute("aria-sort", dir);
  const rows = [...body.rows];
  const total = rows.filter((r) => /^Total/.test(r.cells[0]?.innerText ?? ""));
  rows.filter((r) => !total.includes(r)).sort((a, b) => {
    const x = cellVal(a.cells[col]), y = cellVal(b.cells[col]);
    const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "fr", { numeric: true });
    return dir === "ascending" ? c : -c;
  }).concat(total).forEach((r) => body.appendChild(r));
}

/* ---------------------------------------------------------------- recherche globale */
type Hit = { group: string; label: string; sub: string; href?: string; act?: string };
function searchIndex(): Hit[] {
  const pages: Hit[] = [...TREE.flatMap(([g, , items]) => items.map(([l, h]) => ({ group: tr("Pages"), label: tr(l), sub: tr(g), href: h }))), ...BOTTOM.map(([l, h]) => ({ group: tr("Pages"), label: tr(l), sub: "", href: h }))];
  return [
    ...pages,
    ...snapshot().risks.map((r) => ({ group: "Risques", label: `${r.id} · ${r.title}`, sub: `${r.level} ${r.score} · ${r.category} · ${r.owner}`, act: `data-act="sel" data-id="${r.id}"` })),
    ...state.dossiers.map((d) => ({ group: "Dossiers", label: `${d.id} · ${d.company?.name ?? ""}`, sub: `${d.status} · ${d.company?.sector ?? ""}`, act: `data-act="dos-open" data-id="${d.id}" data-go-page="dossiers"` })),
    ...state.controls.map((c) => ({ group: "Contrôles", label: `${c.id} · ${c.name}`, sub: `${c.nature} · ${c.status}`, href: "#controls/fiches" })),
    ...state.actions.map((a) => ({ group: "Actions", label: `${a.id} · ${a.title}`, sub: `${a.priority} · ${a.status} · ${a.owner}`, href: "#actions/plan" })),
    ...state.anomalies.map((a) => ({ group: "Anomalies", label: `${a.id} · ${String(a.nature).slice(0, 70)}`, sub: `${a.status} · ${a.severity}`, href: "#actions/anoms" })),
    ...Object.values(GLOSSARY).map(([l, d]) => ({ group: tr("Glossaire"), label: l, sub: d, act: `data-act="help"` })),
  ];
}
const norm = (x: string) => x.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
function runSearch(q: string) {
  const box = document.getElementById("gres")!, inp = document.getElementById("gsearch")!;
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) { box.hidden = true; inp.setAttribute("aria-expanded", "false"); return; }
  const hits = searchIndex().filter((h) => { const t = norm(h.label + " " + h.sub); return words.every((w) => t.includes(w)); }).slice(0, 12);
  let g = "";
  box.innerHTML = hits.length ? hits.map((h, i) => { const head = h.group !== g ? `<p class="gh">${esc((g = h.group))}</p>` : "";
    return head + (h.href ? `<a role="option" id="hit${i}" href="${h.href}" class="hit" data-act="search-go">` : `<button role="option" id="hit${i}" class="hit" ${h.act} data-search="1">`) + `<b>${esc(h.label)}</b><small>${esc(h.sub)}</small>` + (h.href ? "</a>" : "</button>"); }).join("")
    : `<p class="none">${tr("Aucun résultat.")}</p>`;
  box.hidden = false;
  inp.setAttribute("aria-expanded", "true");
}
function closeSearch() {
  const box = document.getElementById("gres"), inp = document.getElementById("gsearch") as HTMLInputElement | null;
  if (box) box.hidden = true;
  if (inp) { inp.value = ""; inp.setAttribute("aria-expanded", "false"); }
}

function infoBox(title: string, html: string) {
  document.getElementById("modal")!.innerHTML = `<div class="scrim" data-act="close"></div><div class="dlg small" role="dialog" aria-modal="true"><div class="dlg-h"><h3>${title}</h3><button class="icon-btn" data-act="close" aria-label="Fermer">${icon("close")}</button></div>${html}<div class="dlg-a"><button class="btn primary" data-act="close">Fermer</button></div></div>`;
  document.getElementById("modal")!.className = "open";
}

async function loadNames() {
  const list = Object.keys(session.members).filter((id) => !ui.names[id]);
  if (!list.length) return;
  const p = await profiles(list);
  for (const id of list) ui.names[id] = (p as any)[id]?.name || "Membre";
  document.querySelectorAll<HTMLElement>("[data-name]").forEach((el) => (el.textContent = ui.names[el.dataset.name!] ?? "Membre"));
}

function applyFilter() {
  const q = ui.filter.toLowerCase().trim();
  let n = 0;
  document.querySelectorAll<HTMLTableRowElement>("#rt tbody tr").forEach((tr) => {
    const show = !q || (tr.dataset.text || "").includes(q);
    tr.hidden = !show;
    if (show) n++;
  });
  const c = document.getElementById("qn");
  if (c) c.textContent = `${n} risque${n > 1 ? "s" : ""}`;
}

/* ================================================================ assistant */
function sbaContext() {
  return `## Portefeuille de référence (données publiques vérifiées)
Source : ${M.source.publisher}, ${M.source.dataset}, situation au ${O.as_of}, fichier ${LOANS.name} (SHA-256 ${LOANS.sha256}). Prêts SBA 7(a) ${O.cohorts} aux petites entreprises américaines ; repère externe, pas le portefeuille de Crédit Horizon.
Prêts décaissés ${O.loans_funded}, dénoués ${O.loans_resolved}, défauts ${O.defaults}, taux de défaut ${(O.default_rate * 100).toFixed(2)} %, taux de perte ${(O.loss_rate * 100).toFixed(2)} %, délai médian avant perte ${O.median_months_to_default} mois, part des pertes avant 24 mois ${(O.share_defaults_within_24m * 100).toFixed(1)} %, part des 3 premiers secteurs ${(O.top3_sector_share * 100).toFixed(1)} %.
Par cohorte : ${T.by_cohort.map((c: Row) => `FY${c.cohort_fy} ${(c.default_rate * 100).toFixed(1)} %`).join(", ")}.
Par secteur : ${T.by_sector.slice(0, 12).map((r: Row) => `${r.sector} ${(r.default_rate * 100).toFixed(1)} %`).join(" ; ")}.
Par ancienneté : ${T.by_business_age.map((r: Row) => `${AGE_FR[r.business_age] ?? r.business_age} ${(r.default_rate * 100).toFixed(1)} %`).join(" ; ")}.
Garantie réelle : ${T.by_collateral.map((r: Row) => `${r.collateral ? "avec" : "sans"} ${(r.default_rate * 100).toFixed(1)} %`).join(", ")}.
PD annuelle de référence ${(BASE_PD * 100).toFixed(2)} % (taux d'incidence : défauts / années d'exposition), LGD de référence ${(BASE_LGD * 100).toFixed(1)} % (proxy rapporté au montant initial).

## Mesure du risque de crédit du portefeuille de Crédit Horizon (portefeuille FICTIF de démonstration, en MAD)
${(() => { const e = evaluate(state.portfolio as Segment[]); return `Encours ${Math.round(e.ead)} MAD, pertes attendues 12 mois ${Math.round(e.el12)} MAD, provisions IFRS 9 ${Math.round(e.provision)} MAD (couverture ${(e.coverage * 100).toFixed(2)} %), part des 3 premiers secteurs ${(e.top3 * 100).toFixed(0)} %, HHI ${e.hhi.toFixed(3)}.
Segments : ${e.rows.map((r) => `${r.sector} EAD ${Math.round(r.ead)} PD12 ${(r.pd * 100).toFixed(2)} % LGD ${(r.lgd * 100).toFixed(0)} % EL12 ${Math.round(r.el12)} stade2 ${r.stage2} % stade3 ${r.stage3} % provision ${Math.round(r.provision)}`).join(" ; ")}.`; })()}
Posture : l'analyste risque crédit répond à « Quel est le risque ? » et comment le maîtriser ; il ne décide pas de l'octroi.

## Notions des cours (Pr Z. ELMENZHI) à utiliser pour expliquer et réviser
${CONCEPTS.map((c) => `- ${c.title} (${COURSES[c.course]}, ch. ${c.chap}) : ${c.def} À retenir : ${c.key} Application : ${c.project}`).join("\n")}
Risque résiduel visé et traitement : ${state.risks.map((r) => `${r.id} ${r.treatment ?? "–"} résiduel P${r.res_probability ?? "?"}×G${r.res_gravity ?? "?"}`).join(" ; ")}.`;
}

async function ask(q: string) {
  if (ui.busy || !q.trim()) return;
  ui.busy = true;
  const snap: any = snapshot();
  const focus = ui.dossier && /dossier/i.test(q) ? ui.dossier : undefined;
  ui.chat.push({ role: "user", content: q }, { role: "assistant", content: "_Analyse en cours…_" });
  if (route() !== "advisor") location.hash = "advisor";
  else render();
  const last = ui.chat[ui.chat.length - 1];
  const paint = () => {
    const el = document.querySelector("#chat .msg.assistant:last-child .md");
    if (el) el.innerHTML = md(last.content);
    const c = document.getElementById("chat");
    if (c) c.scrollTop = c.scrollHeight;
  };
  const sample = await capability("sample");
  if (sample) {
    const conv = ui.chat.slice(0, -1).filter((m: Row) => !m.content.startsWith("_Analyse"));
    const first = conv.findIndex((m: Row) => m.role === "user");
    const pre = `${ADVISOR_RULES}\n\nUtilisateur : ${session.me!.name}, rôle ${ROLES[session.role]}.\n\n${buildContext(snap, focus)}\n\n${sbaContext()}\n\n---\nDemande :\n\n`;
    const input = conv.slice(first).slice(-12).map((m: Row, i: number) => ({ role: m.role, content: i === 0 ? pre + m.content : m.content }));
    try {
      const r = await sample(input, { cache: false, onText: ({ text }: { text: string }) => { last.content = text || "_Rédaction…_"; paint(); } });
      last.content = r.text + (r.truncated ? "\n\n> Réponse écourtée : posez une question plus ciblée." : "");
      ui.ai = true;
    } catch (e: any) {
      const why = e?.code === "not_granted" ? "l'accès à Claude n'a pas été autorisé" : e?.code === "rate_limited" ? "limite d'utilisation de Claude atteinte" : "Claude n'a pas répondu";
      last.content = `> Réponse du moteur d'analyse intégré (${why}).\n\n` + offlineAnswer(snap, q, focus);
    }
  } else {
    last.content = offlineAnswer(snap, q, focus);
  }
  ui.busy = false;
  audit(who(), "Question", "Risk Advisor", "", q.slice(0, 160));
  save();
  render();
}

/* ================================================================ CRUD */
function validate(fields: Field[], v: Row) {
  const miss = fields.filter((f) => f.req && !String(v[f.k] ?? "").trim()).map((f) => f.l);
  return miss.length ? `Champs obligatoires : ${miss.join(", ")}.` : "";
}
function crud(kind: string, rows: Row[], fields: Field[], label: string, prefix: string, pad: number, sep: string, row: Row | null, defaults: Row = {}) {
  modal(row ? `${label} ${row.id}` : `Nouveau : ${label.toLowerCase()}`, fields, row ? { ...row } : defaults, (v) => {
    const err = validate(fields, v);
    if (err) return err;
    for (const f of fields) if (f.t === "range" || f.t === "number") v[f.k] = Number(v[f.k]);
    if (row) {
      const before = { ...row };
      Object.assign(row, v, { updated_at: today() });
      if (kind === "risk" && (before.probability !== row.probability || before.gravity !== row.gravity))
        state.history.push({ risk_id: row.id, probability: row.probability, gravity: row.gravity, score: row.probability * row.gravity, recorded_at: today() });
      record("Modification", label, row.id);
      toast(`${label} ${row.id} mis à jour.`);
    } else {
      const id = nextId(rows, prefix, pad, sep);
      rows.push({ id, ...v, ...(kind === "anom" ? { declared_by: session.me!.name } : {}), created_at: today() });
      if (kind === "risk") {
        state.history.push({ risk_id: id, probability: v.probability, gravity: v.gravity, score: v.probability * v.gravity, recorded_at: today() });
        ui.sel = id;
      }
      record("Création", label, id);
      toast(`${label} ${id} créé.`);
    }
  });
}

/* ================================================================ événements */
document.addEventListener("click", (e) => {
  if (!(e.target as HTMLElement).closest("details.mnu")) document.querySelectorAll("details.mnu[open]").forEach((d) => d.removeAttribute("open"));
  if (!(e.target as HTMLElement).closest(".gsearch")) { const b = document.getElementById("gres"); if (b && !b.hidden) closeSearch(); }
  const el = (e.target as HTMLElement).closest<HTMLElement>("[data-act]");
  if (!el) {
    if (document.body.classList.contains("nav-open") && !(e.target as HTMLElement).closest("#side")) document.body.classList.remove("nav-open");
    return;
  }
  const act = el.dataset.act!, id = el.dataset.id ?? "";
  const find = (rows: Row[]) => rows.find((r) => String(r.id) === id) || null;
  switch (act) {
    case "menu": return void document.body.classList.toggle("nav-open");
    case "skip": e.preventDefault(); return void document.getElementById("content")?.focus();
    case "menu-close": document.querySelectorAll("details.mnu[open]").forEach((d) => d.removeAttribute("open")); return;
    case "search-go": return closeSearch();
    case "pref": setPref(el.dataset.k as keyof Prefs, el.dataset.v as any); document.querySelectorAll("details.mnu[open]").forEach((d) => d.removeAttribute("open")); toast(el.dataset.k === "mode" ? (el.dataset.v === "expert" ? "Mode expert : calculs détaillés affichés." : "Mode simplifié : l'essentiel, expliqué simplement.") : el.dataset.k === "lang" ? (el.dataset.v === "ar" ? "تم تغيير اللغة." : "Langue : français.") : "Thème mis à jour."); return render();
    case "theme": setPref("theme", document.documentElement.dataset.theme === "dark" ? "light" : "dark"); return render();
    case "collapse": setPref("collapsed", !prefs.collapsed); return render();
    case "group": ui.closed[id] = !ui.closed[id]; return render();
    case "sort": return sortTable(el.closest("th") as HTMLTableCellElement, Number(el.dataset.col));
    case "expert-on": setPref("mode", "expert"); toast("Mode expert : calculs détaillés affichés."); return render();
    case "help":
      return infoBox(tr("Comment utiliser Crédit Horizon"), `<ol class="guide"><li><b>Analyser un crédit.</b> Le bouton vert lance une saisie guidée en six étapes ; l'analyse se met à jour pendant que vous remplissez, et votre brouillon est conservé sur cet appareil.</li>
        <li><b>Suivre les risques.</b> La cartographie place chaque risque selon sa probabilité et sa gravité ; cliquez sur un risque pour ouvrir sa fiche.</li>
        <li><b>Traiter les anomalies.</b> La rubrique Contrôle interne regroupe les contrôles, les anomalies et les recommandations.</li>
        <li><b>Comprendre.</b> Les termes soulignés en pointillé s'expliquent au survol ou au clavier ; le mode expert affiche les calculs détaillés.</li></ol>
        <h4>${tr("Glossaire")}</h4><dl class="kv compact gl-list">${Object.values(GLOSSARY).map(([l, d]) => `<dt>${esc(l)}</dt><dd>${esc(d)}</dd>`).join("")}</dl>
        <p class="small"><kbd>/</kbd> ouvre la recherche · <button class="link" data-act="help-keys">tous les raccourcis</button></p>`);
    case "menu-go": {
      document.querySelectorAll("details.mnu[open]").forEach((d) => d.removeAttribute("open"));
      const go = el.dataset.go!;
      if (go.startsWith("#")) { location.hash = go.slice(1); return; }
      if (go.startsWith("view:")) { ui.view = go.slice(5); if (route() !== "risks") location.hash = "risks"; return render(); }
      if (go.startsWith("goto:")) { const [, pg, tb] = go.split(":"); ui.tab[pg] = tb; if (route() !== pg) location.hash = pg; return render(); }
      const fake = document.createElement("button");
      fake.dataset.act = go;
      document.body.appendChild(fake);
      fake.click();
      fake.remove();
      return;
    }
    case "help-keys":
      return infoBox(tr("Raccourcis clavier"), `<table class="keys"><tbody><tr><td><kbd>/</kbd> ou <kbd>Ctrl+K</kbd></td><td>${tr("Rechercher")}</td></tr>${SHORTCUTS.map(([l], i) => `<tr><td><kbd>Alt+${i + 1}</kbd></td><td>${tr(l)}</td></tr>`).join("")}<tr><td><kbd>Échap</kbd></td><td>Fermer une fenêtre ou un menu</td></tr><tr><td><kbd>Entrée</kbd></td><td>Ouvrir la fiche du risque sélectionné</td></tr></tbody></table>`);
    case "help-about":
      return infoBox("À propos", `<p><b>Crédit Horizon · Risk Intelligence</b><br>Gestion des risques financiers d'un organisme de financement des TPE : registre P × G, dossiers, contrôle interne COSO 2013, gouvernance, plan d'action et portefeuille de référence SBA.</p><p class="small">Projet EMSI Tanger · Génie financier, 5<sup>e</sup> année · Fatima Zahrae Chakib et Inass Mouichou. Outil d'aide à la décision, sans décision automatique d'octroi. Les anomalies, dossiers et avancements sont des données de démonstration.</p>`);
    case "close": return close();
    case "tab": ui.tab[el.dataset.page!] = id; return render();
    case "view": ui.view = id; if (location.hash !== `#risks/${id}`) { location.hash = `risks/${id}`; return; } return render();
    case "sel": ui.sel = id || null; if (el.dataset.search) closeSearch(); if (route() !== "risks" && id) { location.hash = "risks/table"; return; } return render();
    case "risk-new": return crud("risk", state.risks, RISK_FIELDS, "Risque", "R", 2, "", null, { category: "Crédit", basis: "Constat", probability: 3, gravity: 3 });
    case "risk-edit": return crud("risk", state.risks, RISK_FIELDS, "Risque", "R", 2, "", find(state.risks));
    case "risk-del":
      return confirmBox(`Supprimer le risque ${id} du registre ? Son historique de cotation sera aussi supprimé.`, () => {
        state.risks = state.risks.filter((r) => r.id !== id);
        state.history = state.history.filter((h) => h.risk_id !== id);
        ui.sel = null;
        record("Suppression", "Risque", id);
        toast(`Risque ${id} supprimé.`);
        render();
      });
    case "ctrl-new": return crud("ctrl", state.controls, CTRL_FIELDS, "Contrôle", "C", 2, "", null, { nature: "Préventif", status: "Proposé" });
    case "ctrl-edit": return crud("ctrl", state.controls, CTRL_FIELDS, "Contrôle", "C", 2, "", find(state.controls));
    case "ctrl-del":
      return confirmBox(`Supprimer la fiche ${id} ?`, () => {
        state.controls = state.controls.filter((r) => r.id !== id);
        record("Suppression", "Contrôle", id);
        render();
      });
    case "seg-new": return crud("seg", state.portfolio, SEG_FIELDS, "Segment", "S", 2, "", null, { sector: SECTORS[0], collateral: 50, term: 60, stage2: 5, stage3: 2 });
    case "seg-edit": return crud("seg", state.portfolio, SEG_FIELDS, "Segment", "S", 2, "", find(state.portfolio));
    case "quiz-filter": ui.quiz = { filter: id, i: 0, show: false }; return render();
    case "quiz-show": ui.quiz.show = true; return render();
    case "quiz-prev": ui.quiz.i = Math.max(0, ui.quiz.i - 1); ui.quiz.show = false; return render();
    case "quiz-next": ui.quiz.i = Math.min(quizList().length - 1, ui.quiz.i + 1); ui.quiz.show = false; return render();
    case "quiz-ok": case "quiz-ko": {
      const list = quizList(), k = quizKnown();
      k[list[Math.min(ui.quiz.i, list.length - 1)].i] = act === "quiz-ok";
      quizSave(k);
      ui.quiz.i = Math.min(list.length - 1, ui.quiz.i + 1); ui.quiz.show = false;
      return render();
    }
    case "quiz-reset": quizSave({}); ui.quiz.i = 0; ui.quiz.show = false; return render();
    case "resid": ui.resid = id === "1"; return render();
    case "tour-start": ui.tour = 0; if (location.hash !== TOUR[0][1]) { location.hash = TOUR[0][1]; return; } return render();
    case "tour-go": { ui.tour = Number(el.dataset.id); const h = TOUR[ui.tour][1]; if (location.hash !== h) { location.hash = h; return; } return render(); }
    case "tour-end": ui.tour = null; return render();
    case "print": return window.print();
    case "stress-go": ui.stress = { ...SEVERE }; location.hash = "#credit/stress"; return;
    case "stress-preset": {
      const [pdMult, lgdAdd, sector, sectorMult, single] = el.dataset.v!.split("|");
      ui.stress = { pdMult: +pdMult, lgdAdd: +lgdAdd, sector, sectorMult: +sectorMult, singleDefault: +single };
      return render();
    }
    case "exp-el": return download("pertes-attendues.csv", csv(evaluate(state.portfolio as Segment[]).rows as any, [["sector", "Secteur"], ["ead", "Encours MAD"], ["collateral", "% garanti"], ["term", "Durée (mois)"], ["pd", "PD 12 mois"], ["lgd", "LGD"], ["el12", "Pertes attendues 12 mois"], ["stage2", "% stade 2"], ["stage3", "% stade 3"], ["provision", "Provision IFRS 9"]]));
    case "act-new": return crud("act", state.actions, ACT_FIELDS, "Action", "A", 2, "", null, { priority: "P2", status: "À faire", progress: 0 });
    case "act-edit": return crud("act", state.actions, ACT_FIELDS, "Action", "A", 2, "", find(state.actions));
    case "rec-new": return crud("rec", state.recommendations, REC_FIELDS, "Recommandation", "REC", 2, "", null, { status: "À lancer", basis: "Constat" });
    case "rec-edit": return crud("rec", state.recommendations, REC_FIELDS, "Recommandation", "REC", 2, "", find(state.recommendations));
    case "anom-new": return crud("anom", state.anomalies, ANOM_FIELDS, "Anomalie", "AN", 3, "-", null, { detected_on: today(), severity: "Significative", status: "Ouverte", escalation: 1 });
    case "anom-edit": return crud("anom", state.anomalies, ANOM_FIELDS, "Anomalie", "AN", 3, "-", find(state.anomalies));
    case "dos-new": if (location.hash !== "#dossiers/new") { location.hash = "dossiers/new"; return; } startDossier(); return render();
    case "dos-example": {
      const go = () => { ui.draft = EXAMPLE(); ui.errors = {}; saveDraft(); toast("Exemple fictif chargé : modifiez-le librement."); render(); };
      return String(ui.draft?.company?.name ?? "").trim() ? confirmBox("Remplacer votre saisie par l'exemple fictif ? Ce que vous avez saisi sera perdu.", go, "Remplacer") : go();
    }
    case "dos-discard": return confirmBox("Effacer ce brouillon et repartir d'un dossier vide ?", () => { dropDraft(); startDossier(); render(); }, "Effacer");
    case "step": case "step-next": {
      const target = act === "step-next" ? (ui.step || 1) + 1 : Number(id);
      if (target > (ui.step || 1)) for (let k = ui.step || 1; k < target; k++) {
        const er = stepErrors(k);
        if (Object.keys(er).length) { ui.step = k; ui.errors = er; render(); return void (document.querySelector<HTMLElement>(".fld.invalid input")?.focus()); }
      }
      ui.step = Math.max(1, Math.min(6, target)); ui.errors = {};
      saveDraft(); render();
      document.querySelector(".wizard")?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      return void document.querySelector<HTMLElement>(".step-panel input, .step-panel select, .step-panel button")?.focus({ preventScroll: true });
    }
    case "dos-open": {
      const d = find(state.dossiers);
      if (!d) return;
      ui.dossier = d.id;
      ui.draft = JSON.parse(JSON.stringify({ company: d.company, request: d.request, financials: d.financials, documents: d.documents, guarantees: d.guarantees, observations: d.observations }));
      ui.step = 6; ui.errors = {}; ui.restored = 0;
      if (el.dataset.search) closeSearch();
      if (location.hash !== "#dossiers/view") { ui.keep = true; location.hash = "dossiers/view"; return; }
      return render();
    }
    case "dos-close": ui.draft = null; ui.dossier = null; ui.errors = {}; if (location.hash !== "#dossiers") { location.hash = "dossiers"; return; } return render();
    case "doc":
      ui.draft.documents[el.dataset.k!] = el.dataset.v;
      el.parentElement!.querySelectorAll("button").forEach((b) => (b.className = ""));
      el.className = "on " + el.dataset.v;
      el.parentElement!.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === el)));
      document.getElementById("analysis")!.innerHTML = analysisPanel();
      return saveDraft();
    case "dos-save": {
      for (const k of [1, 2, 3]) { const er = stepErrors(k); if (Object.keys(er).length) { ui.step = k; ui.errors = er; toast("Un champ obligatoire est à corriger avant l'enregistrement.", true); return render(); } }
      const a = analyzeDossier(ui.draft);
      if (ui.dossier) {
        Object.assign(state.dossiers.find((x) => x.id === ui.dossier)!, JSON.parse(JSON.stringify(ui.draft)), { analysis: a, status: a.status, updated_at: today() });
        record("Modification", "Dossier TPE", ui.dossier, a.status);
      } else {
        const y = new Date().getFullYear();
        ui.dossier = nextId(state.dossiers.filter((x) => x.id.startsWith(`TPE-${y}`)), `TPE-${y}`, 3, "-");
        state.dossiers.unshift({ id: ui.dossier, ...JSON.parse(JSON.stringify(ui.draft)), analysis: a, status: a.status, created_by: session.me!.name, created_at: today() });
        record("Création", "Dossier TPE", ui.dossier, a.status);
      }
      dropDraft(); ui.restored = 0;
      toast(`Dossier ${ui.dossier} enregistré.`);
      return render();
    }
    case "dos-del":
      return confirmBox(`Supprimer le dossier ${ui.dossier} ?`, () => {
        state.dossiers = state.dossiers.filter((x) => x.id !== ui.dossier);
        record("Suppression", "Dossier TPE", ui.dossier);
        ui.dossier = null;
        ui.draft = null;
        render();
      });
    case "dos-anom": {
      const a = analyzeDossier(ui.draft);
      const nid = nextId(state.anomalies, "AN", 3, "-");
      state.anomalies.push({ id: nid, detected_on: today(), dossier_ref: ui.dossier, nature: a.completeness.missingDocs.length ? `Dossier incomplet : ${a.completeness.missingDocs.join(" ; ")}` : `Incohérence : ${a.inconsistencies[0]?.message ?? "relevée à l'analyse"}`, severity: a.inconsistencies.some((i) => i.severity === "alerte") ? "Majeure" : "Significative", risk_id: "R01", control_id: "C01", owner: "Fonction risques", due_on: "", status: "Ouverte", escalation: 1, resolution: "", declared_by: session.me!.name, created_at: today() });
      record("Création", "Anomalie", nid, `Dossier ${ui.dossier}`);
      return toast(`Anomalie ${nid} inscrite au registre.`);
    }
    case "ask": return void ask(el.dataset.q!);
    case "chat-reset": ui.chat = []; return render();
    case "member-del": return confirmBox("Retirer ce membre ? Il perdra son rôle et consultera la plateforme en lecture seule.", () => {
      delete session.members[id];
      saveRoles({ ...session.members }).then(() => toast("Membre retiré.")).catch(() => toast("Modification des rôles impossible.", true));
      record("Retrait", "Membre", "");
      render();
    }, "Retirer");
    case "member-add": {
      session.members[id] = "lecteur";
      ui.names[id] = el.dataset.name;
      saveRoles({ ...session.members }).then(() => toast(`${el.dataset.name} ajouté en lecture seule : choisissez son rôle.`)).catch(() => toast("Modification des rôles impossible.", true));
      record("Ajout", "Membre", "");
      return render();
    }
    case "reset":
      return confirmBox("Restaurer les données de démonstration ? Toutes les saisies seront remplacées, pour toute l'équipe.", () => {
        resetBaseline();
        record("Réinitialisation", "Données", "*");
        toast("Données de démonstration restaurées.");
        render();
      }, "Restaurer");
    case "exp-risks": return download("registre-risques.csv", csv(snapshot().risks, [["id", "Identifiant"], ["title", "Risque"], ["category", "Catégorie"], ["event", "Événement"], ["causes", "Causes"], ["consequences", "Conséquences"], ["probability", "Probabilité"], ["gravity", "Gravité"], ["score", "Score"], ["level", "Criticité"], ["owner", "Responsable"], ["control_ids", "Contrôles"], ["coso_principles", "COSO"], ["recommendation", "Recommandation"]]));
    case "exp-controls": return download("controles.csv", csv(state.controls, [["id", "Id"], ["name", "Contrôle"], ["nature", "Type"], ["objective", "Objectif"], ["risk_ids", "Risques"], ["procedure", "Procédure"], ["owner", "Responsable"], ["frequency", "Fréquence"], ["evidence", "Preuve"], ["indicator", "Indicateur"], ["status", "Statut"], ["last_review", "Dernière revue"]]));
    case "exp-coso": return download("coso.csv", csv(state.principles, [["id", "Principe"], ["title", "Intitulé"], ["component_id", "Composante"], ["nature", "Nature"], ["assessment", "Appréciation"], ["diagnostic", "Diagnostic"], ["risk_ids", "Risques"]]));
    case "exp-actions": return download("plan-action.csv", csv(state.actions, [["id", "Id"], ["priority", "Priorité"], ["title", "Action"], ["owner", "Responsable"], ["due", "Échéance"], ["deliverable", "Livrable"], ["risk_ids", "Risques"], ["status", "Statut"], ["progress", "Avancement"]]));
    case "exp-recos": return download("recommandations.csv", csv(state.recommendations, [["id", "Id"], ["risk_id", "Risque"], ["coso_gap", "Lacune COSO"], ["action", "Action"], ["owner", "Responsable"], ["indicator", "Indicateur"], ["status", "Statut"]]));
    case "exp-anoms": return download("anomalies.csv", csv(state.anomalies, [["id", "Id"], ["detected_on", "Détectée le"], ["dossier_ref", "Dossier"], ["nature", "Nature"], ["severity", "Gravité"], ["risk_id", "Risque"], ["control_id", "Contrôle"], ["owner", "Responsable"], ["due_on", "Échéance"], ["status", "Statut"], ["escalation", "Escalade"]]));
    case "exp-marts": return download("portefeuille-reference-secteurs.csv", csv(T.by_sector, [["sector", "Secteur"], ["loans", "Prêts"], ["approved_usd", "Montant approuvé (USD)"], ["resolved", "Prêts dénoués"], ["defaults", "Défauts"], ["default_rate", "Taux de défaut"], ["chargeoff_usd", "Pertes (USD)"], ["loss_rate", "Taux de perte"]]));
    case "exp-json": return download("credit-horizon-sauvegarde.json", JSON.stringify(state, null, 1), "application/json");
  }
});

document.addEventListener("keydown", (e) => {
  const t = e.target as HTMLElement;
  if (e.key === "Escape") {
    if (document.getElementById("modal")!.className) close();
    document.querySelectorAll("details.mnu[open]").forEach((d) => d.removeAttribute("open"));
  }
  if (e.altKey && /^[1-9]$/.test(e.key) && SHORTCUTS[+e.key - 1]) {
    e.preventDefault();
    location.hash = SHORTCUTS[+e.key - 1][1].slice(1);
  }
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
  if ((e.key === "/" && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
    const g = document.getElementById("gsearch") as HTMLInputElement | null;
    if (g) { e.preventDefault(); g.focus(); }
  }
  if (t.id === "gsearch" || t.closest?.("#gres")) {
    const hits = [...document.querySelectorAll<HTMLElement>("#gres .hit")];
    const i = hits.indexOf(t);
    if (e.key === "ArrowDown") { e.preventDefault(); hits[Math.min(hits.length - 1, i + 1)]?.focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); (i <= 0 ? (document.getElementById("gsearch") as HTMLElement) : hits[i - 1]).focus(); }
    if (e.key === "Enter" && t.id === "gsearch" && hits[0]) { e.preventDefault(); hits[0].click(); }
    if (e.key === "Escape") { closeSearch(); (document.getElementById("gsearch") as HTMLElement)?.focus(); }
  }
  if (e.key === "Enter" && !e.shiftKey && t.id === "askq") {
    e.preventDefault();
    ask((t as HTMLTextAreaElement).value);
  }
  if ((e.key === "Enter" || e.key === " ") && t.matches("tr.row")) {
    e.preventDefault();
    t.click();
  }
});

document.addEventListener("submit", (e) => {
  const f = e.target as HTMLFormElement;
  e.preventDefault();
  if (f.id === "mform" && onSubmit) {
    const v: Row = Object.fromEntries(new FormData(f).entries());
    const err = onSubmit(v);
    if (err) {
      document.getElementById("merr")!.textContent = err;
      let first: HTMLElement | null = null;
      f.querySelectorAll<HTMLInputElement>("[required]").forEach((x) => { const bad = !x.value.trim(); x.toggleAttribute("aria-invalid", bad); x.closest(".fld")?.classList.toggle("invalid", bad); if (bad && !first) first = x; });
      return void (first as HTMLElement | null)?.focus();
    }
    close();
    render();
  } else if (f.id === "askf") {
    ask((document.getElementById("askq") as HTMLTextAreaElement).value);
  }
});

let peopleT: any;
document.addEventListener("input", (e) => {
  const t = e.target as HTMLInputElement;
  if (t.id === "q") {
    ui.filter = t.value;
    return applyFilter();
  }
  if (t.id === "gsearch") return runSearch(t.value);
  if (t.dataset.tf !== undefined) {
    const q = norm(t.value.trim());
    const tb = t.closest(".tfilter")!.nextElementSibling!.querySelector("tbody")!;
    [...tb.rows].forEach((r) => (r.hidden = !!q && !norm(r.innerText).includes(q)));
    return;
  }
  if (t.dataset.st) {
    const k = t.dataset.st;
    ui.stress[k] = k === "sector" ? t.value : Number(t.value) || 0;
    const o = document.getElementById(`o_${k}`);
    if (o) o.textContent = k === "lgdAdd" ? `+ ${Math.round(ui.stress.lgdAdd * 100)} pts` : `× ${Number(t.value).toFixed(1).replace(".", ",")}`;
    document.getElementById("stress-res")!.innerHTML = stressResult();
    return;
  }
  if (t.id === "people") {
    clearTimeout(peopleT);
    peopleT = setTimeout(async () => {
      const res = (await searchPeople(t.value)).filter((p) => p.id !== session.me?.id && !session.members[p.id]);
      document.getElementById("people-res")!.innerHTML = res.length ? `<ul class="people">${res.slice(0, 8).map((p) => `<li><span>${esc(p.name)}</span>${btn("Ajouter", "member-add", `data-id="${esc(p.id)}" data-name="${esc(p.name)}"`, "ghost sm")}</li>`).join("")}</ul>` : `<p class="small">Aucune personne trouvée. Partagez d'abord la plateforme depuis le menu Partager de claude.ai.</p>`;
    }, 250);
    return;
  }
  const path = t.dataset.d;
  if (path && ui.draft) {
    const [part, key] = path.split(".");
    if (key) ui.draft[part][key] = t.value;
    else ui.draft[part] = t.value;
    if (ui.errors?.[path] && !stepErrors(ui.step)[path]) {
      delete ui.errors[path];
      t.removeAttribute("aria-invalid");
      t.closest(".fld")?.classList.remove("invalid");
      t.parentElement?.querySelector(".ferr")?.remove();
    }
    document.getElementById("analysis")!.innerHTML = analysisPanel();
    saveDraft();
  }
});

document.addEventListener("change", (e) => {
  const t = e.target as HTMLSelectElement;
  if (t.id === "cat") {
    ui.cat = t.value;
    return render();
  }
  if (t.dataset.st === "sector") {
    ui.stress.sector = t.value;
    document.getElementById("stress-res")!.innerHTML = stressResult();
    return;
  }
  if (t.dataset.d && ui.draft) {
    const [part, key] = t.dataset.d.split(".");
    ui.draft[part][key] = t.value;
    saveDraft();
    return key === "type" || key === "product" ? render() : void (document.getElementById("analysis")!.innerHTML = analysisPanel());
  }
  if (t.dataset.ch === "assess") {
    const p = state.principles.find((x) => x.id === t.dataset.id)!;
    p.assessment = t.value;
    record("Appréciation", "Principe COSO", p.id, t.value);
    toast(`${p.id} : ${t.value}.`);
    return render();
  }
  if (t.dataset.ch === "role") {
    session.members[t.dataset.id!] = t.value;
    saveRoles({ ...session.members }).then(() => toast(`Rôle attribué : ${ROLES[t.value]}.`)).catch(() => toast("Modification des rôles impossible.", true));
    record("Rôle", "Membre", "", ROLES[t.value]);
    return;
  }
  if (t.id === "imp") {
    const file = (t as unknown as HTMLInputElement).files?.[0];
    file?.text().then((txt) => {
      if (replaceState(txt)) {
        record("Import", "Sauvegarde", file.name);
        toast("Sauvegarde importée.");
        render();
      } else toast("Ce fichier n'est pas une sauvegarde de la plateforme.", true);
    });
  }
});

document.addEventListener("toggle", (e) => {
  const d = e.target as HTMLDetailsElement;
  if (d.classList?.contains("mnu") && d.open) document.querySelectorAll("details.mnu[open]").forEach((x) => x !== d && x.removeAttribute("open"));
}, true);

window.addEventListener("hashchange", () => {
  document.body.classList.remove("nav-open");
  closeSearch();
  if (route() !== "dossiers" || (location.hash === "#dossiers" && !ui.keep)) {
    ui.draft = null;
    ui.dossier = null;
  }
  ui.keep = false;
  applySub();
  render();
  window.scrollTo(0, 0);
  document.getElementById("content")?.focus({ preventScroll: true });
});
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => { if (prefs.theme === "system") { applyPrefs(); render(); } });

/* ================================================================ démarrage */
(async function boot() {
  applyPrefs();
  render();
  session.me = await identity();
  resolveRole();
  setPersist((json) => queueSave(json, (msg) => {
    session.storeError = msg;
    render();
  }));
  if (session.me.mode === "claude") {
    await connectStore(
      (json) => {
        if (replaceState(json) && session.ready && !document.getElementById("modal")!.className && !ui.draft) render();
      },
      (members) => {
        session.members = members;
        resolveRole();
        if (session.ready) render();
      },
    );
    capability("sample").then((s) => (ui.ai = !!s));
  }
  session.ready = true;
  applySub();
  render();
})();

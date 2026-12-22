#!/usr/bin/env node
// Serveur sécurisé de la plateforme « Département financier DPA ».
// Aucune dépendance : Node.js 18 ou plus récent suffit.
//
//   node serveur.mjs init                      crée utilisateurs.json (mots de passe aléatoires affichés une fois)
//   node serveur.mjs motdepasse <login>        change le mot de passe d'un compte
//   node serveur.mjs ajouter <login> <role> "Nom affiché"
//   node serveur.mjs supprimer <login>
//   node serveur.mjs liste
//   node serveur.mjs [--page chemin/index.html] [--port 5173] [--hote 127.0.0.1]
//
// Sécurité :
// - mots de passe vérifiés sur le serveur (PBKDF2-SHA256, 200 000 itérations, sel par compte :
//   même format que tanger2-app/auth.py, donc un seul fichier de comptes pour les deux applications) ;
// - session par cookie HttpOnly + SameSite=Strict (+ Secure derrière HTTPS), expiration après 30 min
//   d'inactivité et 10 h au plus ;
// - verrouillage après 5 échecs (compte + adresse IP), blocage de l'adresse après 20 échecs en 15 min ;
// - la page n'est envoyée qu'après connexion, sans les mots de passe de démonstration ;
// - base de données partagée sur le serveur, droits d'écriture selon le rôle, journal serveur des
//   connexions et des écritures (donnees/journal-serveur.log).

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const ICI = path.dirname(fileURLToPath(import.meta.url));
const ITERATIONS = 200_000;
const ROLES = ["admin", "lecteur", "superviseur", "comptable", "stagiaire", "analyste", "controleur", "interne", "auditeur", "rh"];
const LECTURE_SEULE = new Set(["lecteur", "auditeur"]);
const INACTIVITE_MS = 30 * 60_000, DUREE_MAX_MS = 10 * 3600_000;
const ECHECS_MAX = 5, VERROU_MS = 60_000, ECHECS_IP_MAX = 20, FENETRE_IP_MS = 15 * 60_000;
const CORPS_MAX = 3 * 1024 * 1024, DOC_MAX = 2 * 1024 * 1024, DOCS_PAR_COLLECTION = 5000;

// ---------- options ----------
const args = process.argv.slice(2);
const opt = (nom, def) => { const i = args.indexOf("--" + nom); return i >= 0 && args[i + 1] ? args[i + 1] : process.env["DPA_" + nom.toUpperCase()] || def; };
const FICHIER_COMPTES = path.resolve(opt("comptes", path.join(ICI, "utilisateurs.json")));
const DOSSIER_DONNEES = path.resolve(opt("donnees", path.join(ICI, "donnees")));
const PAGE = path.resolve(opt("page", fs.existsSync(path.join(ICI, "plateforme", "index.html")) ? path.join(ICI, "plateforme", "index.html") : path.join(ICI, "..", "tanger2", "index.html")));
const PORT = +opt("port", 5173);
const HOTE = opt("hote", "127.0.0.1");

// ---------- comptes ----------
const hacher = (mdp, sel) => crypto.pbkdf2Sync(String(mdp), String(sel), ITERATIONS, 32, "sha256").toString("hex");
const lireComptes = () => { try { return JSON.parse(fs.readFileSync(FICHIER_COMPTES, "utf8")); } catch (e) { return null; } };
function ecrireComptes(c) {
  const tmp = FICHIER_COMPTES + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(c, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, FICHIER_COMPTES);
}
const motDePasseAleatoire = () => {
  const alpha = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const b = crypto.randomBytes(14); let s = "";
  for (const x of b) s += alpha[x % alpha.length];
  return s.slice(0, 4) + "-" + s.slice(4, 9) + "-" + s.slice(9, 14);
};
const nouveauCompte = (nom, role, mdp) => { const sel = "dpa-" + crypto.randomBytes(12).toString("hex"); return { name: nom, role, salt: sel, hash: hacher(mdp, sel), actif: true, cree: new Date().toISOString() }; };
const COMPTES_INITIAUX = [
  ["admin", "Administratrice", "admin"], ["jury", "Membre du jury", "lecteur"], ["encadrant", "Encadrant de stage", "superviseur"],
  ["comptable", "Comptable", "comptable"], ["stagiaire", "Stagiaire", "stagiaire"], ["analyste", "Analyste financier", "analyste"],
  ["controleur", "Contrôleur de gestion", "controleur"], ["interne", "Contrôle interne", "interne"], ["auditeur", "Auditeur interne", "auditeur"],
  ["rh", "Ressources humaines", "rh"],
];
const loginValide = (l) => /^[a-z0-9._-]{2,32}$/.test(l);

function demander(question, masque = false) {
  return new Promise((res) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (masque) { rl._writeToOutput = (s) => { if (s.includes(question)) rl.output.write(s); else rl.output.write("*"); }; }
    rl.question(question, (r) => { rl.close(); if (masque) process.stdout.write("\n"); res(r); });
  });
}
function controleMotDePasse(m) {
  if (m.length < 10) return "au moins 10 caractères";
  if (!/[a-z]/.test(m) || !/[A-Z]/.test(m) || !/[0-9]/.test(m)) return "au moins une minuscule, une majuscule et un chiffre";
  if (/tanger2026|jury2026|compta2026|encadrant2026|stagiaire2026|analyste2026/i.test(m)) return "pas un mot de passe de démonstration publié";
  return "";
}

async function commande(cmd) {
  const comptes = lireComptes();
  if (cmd === "init") {
    if (comptes) { console.log(`${FICHIER_COMPTES} existe déjà : rien n'est modifié.`); return; }
    const c = {}, lignes = [];
    for (const [login, nom, role] of COMPTES_INITIAUX) { const m = motDePasseAleatoire(); c[login] = nouveauCompte(nom, role, m); lignes.push(`  ${login.padEnd(11)} ${role.padEnd(12)} ${m}`); }
    ecrireComptes(c);
    console.log("Comptes créés. Notez ces mots de passe maintenant : ils ne seront plus affichés.\n");
    console.log("  identifiant rôle         mot de passe\n" + lignes.join("\n"));
    console.log(`\nFichier : ${FICHIER_COMPTES} (lisible par vous seule). Changez un mot de passe avec : node serveur.mjs motdepasse <identifiant>`);
    return;
  }
  if (!comptes) { console.log("Aucun fichier de comptes : lancez d'abord « node serveur.mjs init »."); process.exitCode = 1; return; }
  if (cmd === "liste") {
    for (const [l, u] of Object.entries(comptes)) console.log(`${l.padEnd(12)} ${String(u.role).padEnd(12)} ${u.actif === false ? "désactivé" : "actif    "} ${u.name}`);
    return;
  }
  if (cmd === "motdepasse" || cmd === "ajouter") {
    const login = String(args[1] || "").toLowerCase();
    if (!loginValide(login)) { console.log("Identifiant invalide (2 à 32 caractères : a-z, 0-9, point, tiret)."); process.exitCode = 1; return; }
    if (cmd === "motdepasse" && !comptes[login]) { console.log("Compte inconnu : " + login); process.exitCode = 1; return; }
    const role = cmd === "ajouter" ? String(args[2] || "") : comptes[login].role;
    if (cmd === "ajouter" && !ROLES.includes(role)) { console.log("Rôle inconnu. Rôles possibles : " + ROLES.join(", ")); process.exitCode = 1; return; }
    let m = process.env.DPA_MOTDEPASSE || "";
    if (!m) {
      m = await demander("Nouveau mot de passe : ", true);
      const m2 = await demander("Confirmez : ", true);
      if (m !== m2) { console.log("Les deux saisies diffèrent."); process.exitCode = 1; return; }
    }
    const pb = controleMotDePasse(m); if (pb) { console.log("Mot de passe refusé : " + pb + "."); process.exitCode = 1; return; }
    const nom = cmd === "ajouter" ? String(args[3] || login) : comptes[login].name;
    comptes[login] = Object.assign({}, comptes[login] || {}, nouveauCompte(nom, role, m));
    ecrireComptes(comptes); console.log(`Mot de passe enregistré pour ${login}. Redémarrez le serveur si les sessions ouvertes doivent être fermées.`);
    return;
  }
  if (cmd === "supprimer") {
    const login = String(args[1] || "").toLowerCase();
    if (!comptes[login]) { console.log("Compte inconnu : " + login); process.exitCode = 1; return; }
    delete comptes[login]; ecrireComptes(comptes); console.log("Compte supprimé : " + login);
    return;
  }
  console.log("Commande inconnue. Voir l'en-tête de serveur.mjs.");
  process.exitCode = 1;
}

// ---------- base de données ----------
fs.mkdirSync(DOSSIER_DONNEES, { recursive: true, mode: 0o700 });
const FICHIER_BASE = path.join(DOSSIER_DONNEES, "base.json");
const JOURNAL = path.join(DOSSIER_DONNEES, "journal-serveur.log");
let base = {}; const versions = {};
try { base = JSON.parse(fs.readFileSync(FICHIER_BASE, "utf8")) || {}; } catch (e) { base = {}; }
let minuterie = null;
function sauver() {
  clearTimeout(minuterie);
  minuterie = setTimeout(() => {
    const tmp = FICHIER_BASE + ".tmp";
    fs.writeFile(tmp, JSON.stringify(base), { mode: 0o600 }, (e) => { if (!e) fs.rename(tmp, FICHIER_BASE, () => {}); });
  }, 300);
}
const journaliser = (o) => fs.appendFile(JOURNAL, JSON.stringify(Object.assign({ at: new Date().toISOString() }, o)) + "\n", { mode: 0o600 }, () => {});
const NOM_COL = /^[a-z0-9_-]{1,40}$/, NOM_DOC = /^[A-Za-z0-9_.:@-]{1,160}$/;
function chemin(p) {
  const parts = String(p || "").split("/");
  if (parts.length !== 2 || !NOM_COL.test(parts[0]) || !NOM_DOC.test(parts[1])) return null;
  return parts;
}
const estObjet = (x) => x && typeof x === "object" && !Array.isArray(x);
function fusion(cible, ajout) {
  const out = Object.assign({}, cible);
  for (const [k, v] of Object.entries(ajout)) out[k] = estObjet(v) && estObjet(out[k]) ? fusion(out[k], v) : v;
  return out;
}
const comparer = (champ, sens) => (a, b) => {
  const x = a[1][champ], y = b[1][champ];
  const r = x === y ? 0 : x === undefined ? 1 : y === undefined ? -1 : x < y ? -1 : 1;
  return sens === "desc" ? -r : r;
};
class Refus extends Error { constructor(code, msg, statut = 403) { super(msg); this.code = code; this.statut = statut; } }

function autoriser(u, op, col, id) {
  if (op === "list" || op === "get") return;
  if (col === "audit" && op !== "add") throw new Refus("permission_denied", "La piste d'audit ne peut pas être modifiée.");
  if (!LECTURE_SEULE.has(u.role)) return;
  if (col === "audit" && op === "add") return;
  if (col === "annuaire" && (op === "set" || op === "update") && id === u.login) return;
  throw new Refus("permission_denied", "Ce rôle consulte sans modifier.");
}
function operationBase(u, corps) {
  const op = corps.op;
  let col, id;
  if (corps.path) { const c = chemin(corps.path); if (!c) throw new Refus("invalid_argument", "Chemin invalide.", 400); [col, id] = c; }
  else { col = corps.col; if (!NOM_COL.test(String(col || ""))) throw new Refus("invalid_argument", "Collection invalide.", 400); }
  autoriser(u, op, col, id);
  const C = base[col] || {};
  if (op === "list") {
    const v = versions[col] || 0;
    if (corps.since === v && corps.since !== undefined) return { ver: v, same: true };
    let rows = Object.entries(C);
    if (corps.order && /^[A-Za-z0-9_]{1,40}$/.test(corps.order)) rows.sort(comparer(corps.order, corps.dir));
    const n = Math.max(1, Math.min(2000, +corps.limit || 2000));
    return { ver: v, rows: rows.slice(0, n) };
  }
  if (op === "get") return { doc: C[id] === undefined ? null : C[id] };
  const doc = corps.doc;
  if (op !== "delete") {
    if (!estObjet(doc)) throw new Refus("invalid_argument", "Document invalide.", 400);
    if (Buffer.byteLength(JSON.stringify(doc)) > DOC_MAX) throw new Refus("too_large", "Document trop volumineux.", 413);
  }
  if (op === "add") {
    if (Object.keys(C).length >= DOCS_PAR_COLLECTION) throw new Refus("quota_exceeded", "Collection pleine.", 507);
    id = Date.now().toString(36) + crypto.randomBytes(6).toString("hex");
    C[id] = doc;
  } else if (op === "set") {
    if (C[id] === undefined && Object.keys(C).length >= DOCS_PAR_COLLECTION) throw new Refus("quota_exceeded", "Collection pleine.", 507);
    C[id] = doc;
  } else if (op === "update") {
    if (C[id] === undefined) throw new Refus("invalid_argument", "Document inexistant.", 404);
    C[id] = fusion(C[id], doc);
  } else if (op === "delete") {
    delete C[id];
  } else throw new Refus("invalid_argument", "Opération inconnue.", 400);
  base[col] = C; versions[col] = (versions[col] || 0) + 1; sauver();
  journaliser({ evt: "ecriture", qui: u.login, op, col, id });
  return { ok: true, id };
}

// ---------- sessions et limitation des essais ----------
const sessions = new Map();
const echecs = new Map(), echecsIp = new Map();
setInterval(() => {
  const t = Date.now();
  for (const [k, s] of sessions) if (t - s.vu > INACTIVITE_MS || t - s.cree > DUREE_MAX_MS) sessions.delete(k);
  for (const [k, e] of echecs) if (t > e.jusqua && t - e.dernier > FENETRE_IP_MS) echecs.delete(k);
  for (const [k, e] of echecsIp) if (t - e.debut > FENETRE_IP_MS) echecsIp.delete(k);
}, 60_000).unref();

function ipDe(req) {
  const local = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress);
  if (local) { const f = req.headers["cf-connecting-ip"] || String(req.headers["x-forwarded-for"] || "").split(",")[0].trim(); if (f) return f; }
  return req.socket.remoteAddress || "?";
}
const enHttps = (req) => req.headers["x-forwarded-proto"] === "https" || !!req.headers["cf-visitor"] && String(req.headers["cf-visitor"]).includes("https");
function lireCookie(req, nom) {
  for (const p of String(req.headers.cookie || "").split(";")) { const [k, ...v] = p.trim().split("="); if (k === nom) return v.join("="); }
  return "";
}
const NOM_COOKIE = "dpa_session";
function session(req) {
  const t = lireCookie(req, NOM_COOKIE); if (!t) return null;
  const s = sessions.get(t); if (!s) return null;
  const n = Date.now();
  if (n - s.vu > INACTIVITE_MS || n - s.cree > DUREE_MAX_MS) { sessions.delete(t); return null; }
  const comptes = lireComptes() || {}, u = comptes[s.login];
  if (!u || u.actif === false || u.hash !== s.empreinte) { sessions.delete(t); return null; }
  s.vu = n; return { jeton: t, login: s.login, name: u.name, role: u.role };
}
const cookie = (req, valeur, ageS) => `${NOM_COOKIE}=${valeur}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${ageS}${enHttps(req) ? "; Secure" : ""}`;
const FAUX_SEL = crypto.randomBytes(8).toString("hex"), FAUX_HASH = hacher("x", FAUX_SEL);

function connexion(req, res, corps) {
  const ip = ipDe(req), login = String(corps.login || "").trim().toLowerCase().slice(0, 40), mdp = String(corps.motdepasse || "").slice(0, 200);
  const n = Date.now(), cle = login + "|" + ip;
  const eIp = echecsIp.get(ip);
  if (eIp && eIp.n >= ECHECS_IP_MAX && n - eIp.debut < FENETRE_IP_MS) return json(res, 429, { erreur: "Trop de tentatives depuis cette adresse. Réessayez dans 15 minutes." });
  const e = echecs.get(cle);
  if (e && n < e.jusqua) return json(res, 429, { erreur: `Trop de tentatives. Réessayez dans ${Math.ceil((e.jusqua - n) / 1000)} s.` });
  const u = (lireComptes() || {})[login];
  const ok = u && u.actif !== false && crypto.timingSafeEqual(Buffer.from(hacher(mdp, u.salt), "hex"), Buffer.from(String(u.hash), "hex"));
  if (!u) crypto.timingSafeEqual(Buffer.from(hacher(mdp, FAUX_SEL), "hex"), Buffer.from(FAUX_HASH, "hex"));
  if (!ok) {
    const x = e || { n: 0, jusqua: 0, palier: 0 }; x.n++; x.dernier = n;
    if (x.n >= ECHECS_MAX) { x.palier++; x.jusqua = n + VERROU_MS * Math.pow(2, x.palier - 1); x.n = 0; }
    echecs.set(cle, x);
    const y = eIp && n - eIp.debut < FENETRE_IP_MS ? eIp : { n: 0, debut: n }; y.n++; echecsIp.set(ip, y);
    journaliser({ evt: "echec", login, ip });
    const reste = x.jusqua > n ? 0 : ECHECS_MAX - x.n;
    return json(res, 401, { erreur: reste ? `Identifiant ou mot de passe incorrect (${reste} essai(s) restant(s)).` : `Accès bloqué pendant ${Math.round((x.jusqua - n) / 1000)} secondes.` });
  }
  echecs.delete(cle);
  const jeton = crypto.randomBytes(32).toString("base64url");
  sessions.set(jeton, { login, cree: n, vu: n, ip, empreinte: u.hash });
  journaliser({ evt: "connexion", login, ip });
  res.setHeader("Set-Cookie", cookie(req, jeton, DUREE_MAX_MS / 1000));
  json(res, 200, { ok: true });
}

// ---------- HTTP ----------
const CSP = ["default-src 'self'", "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://unpkg.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' data: https://fonts.gstatic.com", "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob: https:", "connect-src 'self' https://cdn.jsdelivr.net", "worker-src 'self' blob:", "frame-src https:", "frame-ancestors 'none'",
  "base-uri 'none'", "form-action 'self'", "object-src 'none'"].join("; ");
function entetes(res, html) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("Permissions-Policy", "geolocation=(), microphone=(), camera=(), payment=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cache-Control", "no-store");
  if (html) res.setHeader("Content-Security-Policy", CSP);
}
function json(res, statut, obj) { entetes(res, false); res.writeHead(statut, { "Content-Type": "application/json; charset=utf-8" }); res.end(JSON.stringify(obj)); }
function rediriger(res, ou) { entetes(res, false); res.writeHead(302, { Location: ou }); res.end(); }
function lireCorps(req) {
  return new Promise((ok, ko) => {
    let n = 0; const b = [];
    req.on("data", (c) => { n += c.length; if (n > CORPS_MAX) { ko(new Refus("too_large", "Requête trop volumineuse.", 413)); req.destroy(); } else b.push(c); });
    req.on("end", () => { try { ok(JSON.parse(Buffer.concat(b).toString("utf8") || "{}")); } catch (e) { ko(new Refus("invalid_argument", "JSON invalide.", 400)); } });
    req.on("error", ko);
  });
}
// Protection CSRF : en-tête personnalisé obligatoire et origine identique à l'hôte.
function origineOk(req) {
  if (req.headers["x-dpa"] !== "1") return false;
  const o = req.headers.origin; if (!o) return true;
  try { const h = new URL(o).host; return h === req.headers.host || h === req.headers["x-forwarded-host"]; } catch (e) { return false; }
}

let pageCache = { mtime: 0, html: "" };
function pagePlateforme() {
  const st = fs.statSync(PAGE);
  if (st.mtimeMs !== pageCache.mtime) {
    let h = fs.readFileSync(PAGE, "utf8");
    // Retire les mots de passe de démonstration et l'encadré qui les affiche.
    h = h.replace(/\/\*<demo-auth>\*\/[\s\S]*?\/\*<\/demo-auth>\*\//g, "");
    h = h.replace(/<div class="demo">[\s\S]*?<\/div>/, "");
    h = h.replace(/(Tanger|Jury|Encadrant|Compta|Stagiaire|Analyste|Gestion|Interne|Audit|RH)2026!?/g, "••••");
    const drapeau = "<script>window.DPA_SERVEUR=true</script>";
    h = /<head[^>]*>/i.test(h) ? h.replace(/<head[^>]*>/i, (m) => m + drapeau) : drapeau + h;
    pageCache = { mtime: st.mtimeMs, html: h };
  }
  return pageCache.html;
}
const TYPES = { ".pdf": "application/pdf", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ".csv": "text/csv; charset=utf-8", ".glb": "model/gltf-binary", ".mp4": "video/mp4" };
function fichierStatique(req, res, url) {
  const racine = path.dirname(PAGE);
  let rel; try { rel = decodeURIComponent(url.pathname); } catch (e) { return json(res, 400, { erreur: "URL invalide" }); }
  const f = path.resolve(racine, "." + rel), ext = path.extname(f).toLowerCase();
  const interdit = [ICI, DOSSIER_DONNEES].some((d) => f === d || f.startsWith(d + path.sep)) || f === FICHIER_COMPTES
    || rel.split("/").some((p) => p.startsWith(".") || p === "node_modules");
  if (!f.startsWith(racine + path.sep) || !TYPES[ext] || interdit) return json(res, 404, { erreur: "Introuvable" });
  fs.stat(f, (e, st) => {
    if (e || !st.isFile()) return json(res, 404, { erreur: "Introuvable" });
    entetes(res, false); res.setHeader("Cache-Control", "private, max-age=300");
    res.writeHead(200, { "Content-Type": TYPES[ext], "Content-Length": st.size });
    fs.createReadStream(f).pipe(res);
  });
}

const PAGE_CONNEXION = fs.readFileSync(path.join(ICI, "connexion.html"), "utf8");

async function traiter(req, res) {
  const url = new URL(req.url, "http://x");
  const p = url.pathname;
  try {
    if (p === "/connexion" && req.method === "GET") {
      if (session(req)) return rediriger(res, "/");
      entetes(res, true); res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); return res.end(PAGE_CONNEXION);
    }
    if (p === "/api/connexion" && req.method === "POST") {
      if (!origineOk(req)) return json(res, 403, { erreur: "Requête refusée." });
      return connexion(req, res, await lireCorps(req));
    }
    if (p === "/sante") return json(res, 200, { ok: true });
    const s = session(req);
    if (p.startsWith("/api/")) {
      if (!s) { res.setHeader("X-DPA-Serveur", "1"); return json(res, 401, { erreur: "Session expirée : reconnectez-vous." }); }
      if (p === "/api/moi" && req.method === "GET") return json(res, 200, { login: s.login, name: s.name, role: s.role });
      if (req.method !== "POST" || !origineOk(req)) return json(res, 403, { erreur: "Requête refusée." });
      if (p === "/api/deconnexion") { sessions.delete(s.jeton); journaliser({ evt: "deconnexion", login: s.login }); res.setHeader("Set-Cookie", cookie(req, "", 0)); return json(res, 200, { ok: true }); }
      if (p === "/api/db") return json(res, 200, operationBase(s, await lireCorps(req)));
      if (p === "/api/profils") {
        const c = lireComptes() || {}, ids = (await lireCorps(req)).ids || [], out = {};
        for (const id of [].concat(ids).slice(0, 200)) if (c[id]) out[id] = { name: c[id].name };
        return json(res, 200, out);
      }
      return json(res, 404, { erreur: "Introuvable" });
    }
    if (req.method !== "GET" && req.method !== "HEAD") return json(res, 405, { erreur: "Méthode non autorisée" });
    if (!s) return rediriger(res, "/connexion");
    if (p === "/" || p === "/index.html") { entetes(res, true); res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); return res.end(pagePlateforme()); }
    return fichierStatique(req, res, url);
  } catch (e) {
    if (e instanceof Refus) return json(res, e.statut, { erreur: e.message, code: e.code });
    console.error(e); return json(res, 500, { erreur: "Erreur du serveur." });
  }
}

const cmd = args[0] && !args[0].startsWith("--") ? args[0] : "";
if (cmd) await commande(cmd);
else {
  if (!lireComptes()) { console.log("Aucun compte : lancez d'abord « node serveur.mjs init »."); process.exit(1); }
  if (!fs.existsSync(PAGE)) { console.log("Page introuvable : " + PAGE + " (option --page)."); process.exit(1); }
  const srv = http.createServer((req, res) => { traiter(req, res); });
  srv.headersTimeout = 20_000; srv.requestTimeout = 30_000;
  srv.listen(PORT, HOTE, () => console.log(`Plateforme DPA sécurisée : http://${HOTE === "0.0.0.0" ? "localhost" : HOTE}:${PORT}  (page : ${PAGE})`));
  const fin = () => { clearTimeout(minuterie); try { fs.writeFileSync(FICHIER_BASE, JSON.stringify(base), { mode: 0o600 }); } catch (e) {} process.exit(0); };
  process.on("SIGINT", fin); process.on("SIGTERM", fin);
}

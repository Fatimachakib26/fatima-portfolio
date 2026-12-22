// Lancer : node --test   (depuis tanger2-serveur)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SRV = path.join(ICI, "..", "serveur.mjs");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dpa-"));
const page = path.join(tmp, "site", "index.html");
const PORT = 5600 + Math.floor(Math.random() * 300), B = `http://127.0.0.1:${PORT}`;
const opts = ["--comptes", path.join(tmp, "comptes.json"), "--donnees", path.join(tmp, "d")];
let proc;
const H = { "Content-Type": "application/json", "X-DPA": "1" };
const post = (u, body, cookie = "", h = H) => fetch(B + u, { method: "POST", headers: Object.assign({}, h, cookie ? { Cookie: cookie } : {}), body: JSON.stringify(body), redirect: "manual" });
async function login(l, m) { const r = await post("/api/connexion", { login: l, motdepasse: m }); return [r.status, (r.headers.get("set-cookie") || "").split(";")[0]]; }

before(async () => {
  fs.mkdirSync(path.dirname(page));
  fs.writeFileSync(page, '<html><head></head><body><div class="demo">admin / Tanger2026!</div><script>/*<demo-auth>*/const x="tg2|Jury2026";/*</demo-auth>*/</script></body></html>');
  execFileSync("node", [SRV, "init", ...opts]);
  for (const [l, m] of [["admin", "Essai-Admin-2027"], ["jury", "Essai-Jury-2027"]]) execFileSync("node", [SRV, "motdepasse", l, ...opts], { env: Object.assign({}, process.env, { DPA_MOTDEPASSE: m }) });
  proc = spawn("node", [SRV, ...opts, "--page", page, "--port", String(PORT)], { stdio: "ignore" });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(B + "/sante")).ok) return; } catch (e) {} await new Promise((r) => setTimeout(r, 100)); }
  throw new Error("serveur non démarré");
});
after(() => { proc && proc.kill(); fs.rmSync(tmp, { recursive: true, force: true }); });

test("la page exige une session", async () => {
  const r = await fetch(B + "/", { redirect: "manual" });
  assert.equal(r.status, 302); assert.equal(r.headers.get("location"), "/connexion");
  assert.equal((await fetch(B + "/api/moi")).status, 401);
});
test("mot de passe faux refusé, puis verrouillage", async () => {
  for (let i = 0; i < 4; i++) assert.equal((await login("admin", "faux"))[0], 401);
  assert.equal((await login("admin", "faux"))[0], 401);
  assert.equal((await login("admin", "Essai-Admin-2027"))[0], 429);
});
test("connexion, page sans mots de passe de démonstration, CSRF, droits", async () => {
  const [s, c] = await login("jury", "Essai-Jury-2027"); assert.equal(s, 200); assert.match(c, /^dpa_session=/);
  const moi = await (await fetch(B + "/api/moi", { headers: { Cookie: c } })).json(); assert.equal(moi.role, "lecteur");
  const html = await (await fetch(B + "/", { headers: { Cookie: c } })).text();
  assert.ok(html.includes("window.DPA_SERVEUR=true")); assert.ok(!/Tanger2026|Jury2026/.test(html));
  assert.equal((await post("/api/db", { op: "list", col: "x" }, c, { "Content-Type": "application/json" })).status, 403);
  assert.equal((await post("/api/db", { op: "set", path: "comptes/a", doc: { solde: 1 } }, c)).status, 403);
  assert.equal((await post("/api/db", { op: "add", col: "audit", doc: { a: 1 } }, c)).status, 200);
  assert.equal((await fetch(B + "/../comptes.json", { headers: { Cookie: c } })).status, 404);
  assert.equal((await post("/api/deconnexion", {}, c)).status, 200);
  assert.equal((await fetch(B + "/api/moi", { headers: { Cookie: c } })).status, 401);
});

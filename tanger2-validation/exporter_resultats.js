// Extrait le moteur financier de la plateforme (../tanger2/index.html ou ../plateforme/index.html)
// et écrit resultats_plateforme.json (3 montages × 8 situations) : node exporter_resultats.js
const fs = require("fs"), path = require("path");
const page = ["../tanger2/index.html", "../plateforme/index.html"].map((p) => path.join(__dirname, p)).find((p) => fs.existsSync(p));
const html = fs.readFileSync(page, "utf8"), i = html.indexOf("const T2 = (() => {"), j = html.indexOf('if (typeof module !== "undefined") module.exports = T2;');
const T2 = new Function(html.slice(i, j) + "return T2;")(), out = {};
for (const k of "ABC") for (const c of Object.keys(T2.CASES)) {
  const r = T2.run(T2.SCENARIOS[k], T2.CASES[c], T2.MARKET()).kpi;
  out[k + "|" + c] = { besoin: r.need, van: r.npv, tri: r.tri, tri_fp: r.triEq, dscr_min: r.dscrMin, levier_max: r.levMax, treso_min: r.minCash, wacc: r.wacc };
}
fs.writeFileSync(path.join(__dirname, "resultats_plateforme.json"), JSON.stringify(out, null, 1));
console.log("resultats_plateforme.json écrit depuis " + path.basename(path.dirname(page)) + " (" + Object.keys(out).length + " combinaisons).");

// Builds dist/maison-farha-demo.html: one self-contained file (app + in-page server + SQLite WASM).
// Usage: npm run build:demo
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shim = (f) => path.join(root, 'demo/shims', f);

const result = await esbuild.build({
  entryPoints: [path.join(root, 'demo/entry.js')],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'browser',
  target: 'es2020',
  minify: true,
  legalComments: 'none',
  inject: [shim('buffer-global.js'), shim('process.js')],
  external: ['@anthropic-ai/sdk'],
  loader: { '.wasm': 'base64' },
  plugins: [
    {
      name: 'farha-demo',
      setup(b) {
        const map = { 'node:crypto': 'crypto.js', 'node:fs': 'fs.js', 'node:path': 'path.js', 'node:sqlite': 'sqlite.js' };
        b.onResolve({ filter: /^node:(crypto|fs|path|sqlite)$/ }, (a) => ({ path: shim(map[a.path]) }));
        b.onResolve({ filter: /^\/shared\// }, (a) => ({ path: path.join(root, a.path) }));
        b.onResolve({ filter: /^(fs|path|crypto)$/ }, () => ({ path: shim('fs.js') }));
      },
    },
  ],
});
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = fs.readFileSync(path.join(root, 'public/css/style.css'), 'utf8');
const favicon = fs.readFileSync(path.join(root, 'public/img/favicon.svg'), 'utf8');
let html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
html = html
  .replace(/<link rel="icon"[^>]*>/, `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(favicon)}">`)
  .replace(/<title>[^<]*<\/title>/, (t) => `${t}\n  <meta name="claude:search" content="Maison Farha, plateforme d'organisation d'événements à Tanger : configurateur d'événement en 9 étapes, simulateur de budget, personnalisation de gâteaux, sablés et cadeaux, demande de devis, assistant et tableau de bord d'administration. Démo autonome en français, arabe, darija et anglais.">`)
  .replace(/<link rel="stylesheet" href="\/css\/style.css">/, () => `<style>\n${css}\n</style>`)
  .replace(/<script type="module" src="\/js\/app.js"><\/script>/, '')
  .replace('</body>', () => `<div class="demo-ribbon" role="note">Démo — données gardées dans ce navigateur</div>\n<script type="module">\n${js}\n</script>\n</body>`);
const out = path.join(root, 'dist');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'maison-farha-demo.html'), html);
console.log(`dist/maison-farha-demo.html — ${(html.length / 1024).toFixed(0)} KB`);

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router, HttpError, sendJson, clientIp } from './lib/http.js';
import { currentUser, hashPassword, validatePassword } from './lib/auth.js';
import { openDb } from './db.js';
import { publicRoutes } from './routes/public.js';
import { projectRoutes } from './routes/projects.js';
import { accountRoutes } from './routes/account.js';
import { adminRoutes } from './routes/admin.js';
import { assistantRoutes } from './routes/assistant.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

const SECURITY_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "img-src 'self' data: blob: https:",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "script-src 'self'",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function ensureAdminFromEnv(db) {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;
  const exists = db.prepare('SELECT 1 FROM users WHERE email = ?').get(ADMIN_EMAIL.toLowerCase());
  if (exists) return;
  if (!validatePassword(ADMIN_PASSWORD)) {
    console.warn('[admin] ADMIN_PASSWORD must contain at least 10 characters — admin not created.');
    return;
  }
  db.prepare('INSERT INTO users (email, password_hash, name, role, created_at) VALUES (?, ?, ?, ?, ?)').run(
    ADMIN_EMAIL.toLowerCase(),
    hashPassword(ADMIN_PASSWORD),
    'Administration',
    'admin',
    Date.now()
  );
  console.log(`[admin] Administrator account created for ${ADMIN_EMAIL}`);
}

export function createApp({ dataDir = process.env.DATA_DIR || path.join(ROOT, 'data') } = {}) {
  const db = openDb(dataDir);
  ensureAdminFromEnv(db);
  const router = new Router();
  publicRoutes(router);
  projectRoutes(router);
  accountRoutes(router);
  adminRoutes(router, { dataDir });
  assistantRoutes(router);

  const staticRoots = [
    { prefix: '/shared/', dir: path.join(ROOT, 'shared') },
    { prefix: '/uploads/', dir: path.join(dataDir, 'uploads'), cache: 'public, max-age=604800' },
    { prefix: '/', dir: path.join(ROOT, 'public') },
  ];

  function serveFile(res, file, cache) {
    const ext = path.extname(file).toLowerCase();
    const type = MIME[ext];
    if (!type) return false;
    let stat;
    try {
      stat = fs.statSync(file);
    } catch {
      return false;
    }
    if (!stat.isFile()) return false;
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': stat.size,
      'Cache-Control': cache || 'no-cache',
    });
    fs.createReadStream(file).pipe(res);
    return true;
  }

  function serveStatic(req, res, pathname) {
    for (const root of staticRoots) {
      if (!pathname.startsWith(root.prefix)) continue;
      const rel = pathname.slice(root.prefix.length);
      const file = path.resolve(root.dir, '.' + path.sep + rel);
      if (!file.startsWith(root.dir + path.sep)) return false;
      if (serveFile(res, file, root.cache)) return true;
      if (root.prefix !== '/') return false;
    }
    return false;
  }

  const server = http.createServer(async (req, res) => {
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
    let url, pathname;
    try {
      url = new URL(req.url, 'http://localhost');
      pathname = decodeURIComponent(url.pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }

    if (pathname.startsWith('/api/')) {
      try {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          // CSRF protection: browsers cannot send this custom header cross-site without a CORS preflight,
          // and this server never answers preflights.
          if (req.headers['x-requested-with'] !== 'farha') throw new HttpError(403, 'csrf');
        }
        const match = router.match(req.method, pathname);
        if (!match) throw new HttpError(404, 'not_found');
        if (match.methodNotAllowed) throw new HttpError(405, 'method_not_allowed');
        const ctx = {
          req,
          res,
          db,
          params: match.params,
          query: url.searchParams,
          ip: clientIp(req),
          user: currentUser(db, req),
        };
        const out = await match.handler(ctx);
        sendJson(res, 200, out ?? { ok: true });
      } catch (err) {
        if (err instanceof HttpError) {
          sendJson(res, err.status, { error: err.code, details: err.details });
        } else {
          console.error('[error]', err);
          sendJson(res, 500, { error: 'server_error' });
        }
      }
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405).end();
      return;
    }
    if (serveStatic(req, res, pathname === '/' ? '/index.html' : pathname)) return;
    // SPA fallback: unknown paths without an extension render the app shell.
    if (!path.extname(pathname)) {
      serveFile(res, path.join(ROOT, 'public', 'index.html'));
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
  });

  return { server, db };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || '0.0.0.0';
  const { server } = createApp();
  server.listen(port, host, () => {
    console.log(`Maison Farha — http://localhost:${port}`);
  });
}

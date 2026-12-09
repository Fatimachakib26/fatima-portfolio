// The real Maison Farha server routes, running inside the page for the standalone demo.
// SQLite runs as WebAssembly (sql.js); the database is saved in this browser's localStorage.
import initSqlJs from 'sql.js/dist/sql-wasm.js';
import { Buffer } from 'buffer';
import { setSqlJs, current } from './shims/sqlite.js';
import { process } from './shims/process.js';
import { Router, HttpError } from '../server/lib/http.js';
import { currentUser, hashPassword } from '../server/lib/auth.js';
import { openDb } from '../server/db.js';
import { publicRoutes } from '../server/routes/public.js';
import { projectRoutes } from '../server/routes/projects.js';
import { accountRoutes } from '../server/routes/account.js';
import { adminRoutes } from '../server/routes/admin.js';
import { assistantRoutes } from '../server/routes/assistant.js';
import wasmBase64 from 'sql.js/dist/sql-wasm.wasm';

const DB_KEY = 'mf_demo_db_v1';
const COOKIE_KEY = 'mf_demo_cookies';

function loadSaved() {
  try {
    const s = localStorage.getItem(DB_KEY);
    return s ? new Uint8Array(Buffer.from(s, 'base64')) : null;
  } catch {
    return null;
  }
}
function persist() {
  try {
    localStorage.setItem(DB_KEY, Buffer.from(current.export()).toString('base64'));
  } catch {
    /* storage full or unavailable: the demo keeps working for this visit */
  }
}

const jar = (() => {
  let c = {};
  try {
    c = JSON.parse(localStorage.getItem(COOKIE_KEY) || '{}');
  } catch {
    /* none */
  }
  return {
    header: () => Object.entries(c).map(([k, v]) => `${k}=${v}`).join('; '),
    set(list) {
      for (const line of [].concat(list)) {
        const [pair, ...attrs] = line.split(';');
        const i = pair.indexOf('=');
        const k = pair.slice(0, i).trim();
        const v = pair.slice(i + 1).trim();
        if (attrs.some((a) => /max-age=0/i.test(a)) || !v) delete c[k];
        else c[k] = v;
      }
      try {
        localStorage.setItem(COOKIE_KEY, JSON.stringify(c));
      } catch {
        /* ignore */
      }
    },
  };
})();

export async function startDemoServer() {
  const SQL = await initSqlJs({ wasmBinary: Buffer.from(wasmBase64, 'base64') });
  const saved = loadSaved();
  setSqlJs(SQL, saved);
  const db = openDb('data');
  if (!db.prepare('SELECT 1 FROM users WHERE email = ?').get(process.env.ADMIN_EMAIL)) {
    db.prepare('INSERT INTO users (email, password_hash, name, role, created_at) VALUES (?, ?, ?, ?, ?)').run(
      process.env.ADMIN_EMAIL,
      hashPassword(process.env.ADMIN_PASSWORD),
      'Administration (démo)',
      'admin',
      Date.now()
    );
  }
  persist();

  const router = new Router();
  publicRoutes(router);
  projectRoutes(router);
  accountRoutes(router);
  adminRoutes(router, { dataDir: 'data' });
  assistantRoutes(router);

  return async function transport(method, url, body, headers) {
    const u = new URL(url, 'http://demo');
    const lower = Object.fromEntries(Object.entries(headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
    lower.cookie = jar.header();
    const chunks = body === undefined ? [] : [Buffer.from(typeof body === 'string' ? body : new Uint8Array(await body.arrayBuffer()))];
    const req = {
      method,
      headers: lower,
      socket: { remoteAddress: 'demo' },
      async *[Symbol.asyncIterator]() {
        yield* chunks;
      },
    };
    const out = {};
    const res = {
      getHeader: (k) => out[k.toLowerCase()],
      setHeader: (k, v) => {
        out[k.toLowerCase()] = v;
      },
    };
    let status = 200;
    let data;
    try {
      if (method !== 'GET' && lower['x-requested-with'] !== 'farha') throw new HttpError(403, 'csrf');
      if (u.pathname === '/api/admin/uploads') throw new HttpError(400, 'upload_demo');
      const match = router.match(method, u.pathname);
      if (!match) throw new HttpError(404, 'not_found');
      if (match.methodNotAllowed) throw new HttpError(405, 'method_not_allowed');
      const ctx = { req, res, db, params: match.params, query: u.searchParams, ip: 'demo', user: currentUser(db, req) };
      data = (await match.handler(ctx)) ?? { ok: true };
    } catch (err) {
      if (err instanceof HttpError) {
        status = err.status;
        data = { error: err.code, details: err.details };
      } else {
        console.error(err);
        status = 500;
        data = { error: 'server_error' };
      }
    }
    if (out['set-cookie']) jar.set(out['set-cookie']);
    if (method !== 'GET') persist();
    return { status, data: JSON.parse(JSON.stringify(data)) };
  };
}

export function resetDemo() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('mf_')) localStorage.removeItem(k);
  } catch {
    /* ignore */
  }
}

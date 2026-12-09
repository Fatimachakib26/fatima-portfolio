import { readJson, rateLimit, bad, notFound, forbidden } from '../lib/http.js';
import { str, email, phone, bool, oneOf } from '../lib/validate.js';
import { sha256, randomToken, requireUser } from '../lib/auth.js';
import { sanitizeProject, projectTitle } from '../lib/project.js';
import { loadCatalog, parse, tx } from '../db.js';
import { estimate } from '../../shared/pricing.js';

const LANG = (l) => (['fr', 'ar', 'dar', 'en'].includes(l) ? l : 'fr');

function projectToken(req) {
  const t = req.headers['x-project-token'];
  return typeof t === 'string' && t.length >= 20 && t.length <= 100 ? t : null;
}

export function loadProjectFor(ctx, id) {
  const p = ctx.db.prepare('SELECT * FROM projects WHERE id = ?').get(Number(id));
  if (!p) throw notFound();
  const token = projectToken(ctx.req);
  const owner = ctx.user && p.user_id === ctx.user.id;
  const tokenOk = token && sha256(token) === p.token_hash;
  if (!owner && !tokenOk) throw forbidden();
  return p;
}

export function publicProject(p) {
  return {
    id: p.id,
    title: p.title,
    data: parse(p.data, {}),
    estimate: parse(p.estimate, {}),
    owned: !!p.user_id,
    created_at: p.created_at,
    updated_at: p.updated_at,
  };
}

export function publicQuote(db, q) {
  const messages = db
    .prepare('SELECT id, author, body, created_at FROM quote_messages WHERE quote_id = ? AND internal = 0 ORDER BY id')
    .all(q.id);
  return {
    ref: q.ref,
    project_id: q.project_id,
    status: q.status,
    name: q.name,
    estimate: parse(q.estimate, {}),
    created_at: q.created_at,
    updated_at: q.updated_at,
    messages,
  };
}

function nextRef(db) {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'quote_counter'").get();
  const n = (Number(row?.value) || 0) + 1;
  db.prepare("INSERT INTO settings (key, value) VALUES ('quote_counter', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(String(n));
  return `MF-${new Date().getFullYear()}-${String(n).padStart(4, '0')}`;
}

export function projectRoutes(r) {
  r.post('/api/projects', async (ctx) => {
    rateLimit(`project-create:${ctx.ip}`, 60, 3600_000);
    const b = await readJson(ctx.req);
    const data = sanitizeProject(b.data || {});
    const lang = LANG(b.lang);
    const catalog = loadCatalog(ctx.db);
    const est = estimate(data, catalog);
    const token = randomToken();
    const now = Date.now();
    const res = ctx.db
      .prepare(
        'INSERT INTO projects (token_hash, user_id, title, data, estimate, lang, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(sha256(token), ctx.user?.id ?? null, projectTitle(data, catalog, lang), JSON.stringify(data), JSON.stringify(est), lang, now, now);
    const p = ctx.db.prepare('SELECT * FROM projects WHERE id = ?').get(res.lastInsertRowid);
    return { ...publicProject(p), token };
  });

  r.get('/api/projects/:id', (ctx) => publicProject(loadProjectFor(ctx, ctx.params.id)));

  r.put('/api/projects/:id', async (ctx) => {
    const p = loadProjectFor(ctx, ctx.params.id);
    const b = await readJson(ctx.req);
    const data = sanitizeProject(b.data || {});
    const lang = LANG(b.lang);
    const catalog = loadCatalog(ctx.db);
    const est = estimate(data, catalog);
    ctx.db
      .prepare('UPDATE projects SET data = ?, estimate = ?, title = ?, lang = ?, updated_at = ? WHERE id = ?')
      .run(JSON.stringify(data), JSON.stringify(est), projectTitle(data, catalog, lang), lang, Date.now(), p.id);
    return publicProject(ctx.db.prepare('SELECT * FROM projects WHERE id = ?').get(p.id));
  });

  // Attach an anonymous project (proved by its token) to the logged-in client.
  r.post('/api/projects/:id/claim', (ctx) => {
    const user = requireUser(ctx);
    const p = loadProjectFor(ctx, ctx.params.id);
    if (p.user_id && p.user_id !== user.id) throw forbidden();
    ctx.db.prepare('UPDATE projects SET user_id = ? WHERE id = ?').run(user.id, p.id);
    ctx.db.prepare('UPDATE quotes SET user_id = ? WHERE project_id = ? AND user_id IS NULL').run(user.id, p.id);
    return { ok: true };
  });

  r.delete('/api/projects/:id', (ctx) => {
    const p = loadProjectFor(ctx, ctx.params.id);
    const hasQuote = ctx.db.prepare('SELECT 1 FROM quotes WHERE project_id = ?').get(p.id);
    if (hasQuote) throw bad('project_has_quotes');
    ctx.db.prepare('DELETE FROM projects WHERE id = ?').run(p.id);
    return { ok: true };
  });

  r.post('/api/projects/:id/quote', async (ctx) => {
    rateLimit(`quote:${ctx.ip}`, 10, 3600_000);
    const p = loadProjectFor(ctx, ctx.params.id);
    const b = await readJson(ctx.req);
    const name = str(b.name, 'name', { required: true, max: 120 });
    const tel = phone(b.phone);
    const mail = email(b.email);
    if (!tel && !mail) throw bad('contact_required');
    const contactPref = oneOf(b.contactPref || 'whatsapp', 'contactPref', ['whatsapp', 'phone', 'email']);
    const message = str(b.message, 'message', { max: 3000 });
    if (!bool(b.consent)) throw bad('consent_required');
    const data = parse(p.data, {});
    if (!data.eventType && !data.eventOther) throw bad('project_incomplete', { field: 'eventType' });
    const catalog = loadCatalog(ctx.db);
    const est = estimate(data, catalog);
    // Snapshot with readable names so the admin view stays meaningful even if the catalogue changes later.
    const snapshot = {
      ...data,
      items: data.items.map((it) => {
        const svc = catalog.services.find((s) => s.id === it.serviceId);
        const opts = {};
        for (const o of svc?.options || []) {
          const v = it.options?.[o.id];
          if (v === undefined || v === '') continue;
          opts[o.label.fr] = o.type === 'choice' ? o.values.find((x) => x.id === Number(v))?.label?.fr ?? '' : String(v);
        }
        return { ...it, name: svc?.name?.fr || `#${it.serviceId}`, optionsReadable: opts };
      }),
    };
    const now = Date.now();
    const lang = LANG(b.lang);
    const ref = tx(ctx.db, () => {
      const ref = nextRef(ctx.db);
      ctx.db
        .prepare(
          `INSERT INTO quotes (ref, project_id, user_id, name, phone, email, contact_pref, message, snapshot, estimate, status, lang, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, ?)`
        )
        .run(ref, p.id, p.user_id ?? ctx.user?.id ?? null, name, tel, mail, contactPref, message, JSON.stringify(snapshot), JSON.stringify(est), lang, now, now);
      if (ctx.user && !p.user_id) ctx.db.prepare('UPDATE projects SET user_id = ? WHERE id = ?').run(ctx.user.id, p.id);
      return ref;
    });
    return { ok: true, ref, status: 'new', estimate: est };
  });

  r.get('/api/projects/:id/quotes', (ctx) => {
    const p = loadProjectFor(ctx, ctx.params.id);
    return ctx.db
      .prepare('SELECT * FROM quotes WHERE project_id = ? ORDER BY id DESC')
      .all(p.id)
      .map((q) => publicQuote(ctx.db, q));
  });

  r.post('/api/quotes/:ref/messages', async (ctx) => {
    rateLimit(`quote-msg:${ctx.ip}`, 30, 3600_000);
    const q = ctx.db.prepare('SELECT * FROM quotes WHERE ref = ?').get(ctx.params.ref);
    if (!q) throw notFound();
    loadProjectFor(ctx, q.project_id); // access check
    const b = await readJson(ctx.req);
    const body = str(b.body, 'body', { required: true, max: 3000 });
    ctx.db
      .prepare('INSERT INTO quote_messages (quote_id, author, author_id, body, internal, created_at) VALUES (?, ?, ?, ?, 0, ?)')
      .run(q.id, 'client', ctx.user?.id ?? null, body, Date.now());
    ctx.db.prepare('UPDATE quotes SET updated_at = ? WHERE id = ?').run(Date.now(), q.id);
    return publicQuote(ctx.db, ctx.db.prepare('SELECT * FROM quotes WHERE id = ?').get(q.id));
  });
}

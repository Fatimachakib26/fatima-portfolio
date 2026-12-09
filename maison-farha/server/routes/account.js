import { readJson, rateLimit, bad, HttpError, notFound } from '../lib/http.js';
import { str, email, phone } from '../lib/validate.js';
import {
  hashPassword,
  verifyPassword,
  validatePassword,
  createSession,
  destroySession,
  requireUser,
} from '../lib/auth.js';
import { publicProject, publicQuote } from './projects.js';

// A fixed hash used to keep login timing similar whether or not the e-mail exists.
const DUMMY_HASH = hashPassword('dummy-password-for-timing');

export function accountRoutes(r) {
  r.post('/api/auth/register', async (ctx) => {
    rateLimit(`register:${ctx.ip}`, 10, 3600_000);
    const b = await readJson(ctx.req);
    const mail = email(b.email, 'email', { required: true });
    if (!validatePassword(b.password)) throw bad('weak_password', { min: 10 });
    const name = str(b.name, 'name', { required: true, max: 120 });
    const tel = phone(b.phone);
    const lang = ['fr', 'ar', 'dar', 'en'].includes(b.lang) ? b.lang : 'fr';
    if (ctx.db.prepare('SELECT 1 FROM users WHERE email = ?').get(mail)) throw new HttpError(409, 'email_taken');
    const res = ctx.db
      .prepare('INSERT INTO users (email, password_hash, name, phone, role, lang, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(mail, hashPassword(b.password), name, tel, 'client', lang, Date.now());
    createSession(ctx.db, ctx.res, res.lastInsertRowid);
    return { user: { id: Number(res.lastInsertRowid), email: mail, name, phone: tel, role: 'client' } };
  });

  r.post('/api/auth/login', async (ctx) => {
    rateLimit(`login:${ctx.ip}`, 20, 15 * 60_000);
    const b = await readJson(ctx.req);
    const mail = email(b.email, 'email', { required: true });
    rateLimit(`login-mail:${mail}`, 10, 15 * 60_000);
    const pw = typeof b.password === 'string' ? b.password : '';
    const u = ctx.db.prepare('SELECT * FROM users WHERE email = ? AND active = 1').get(mail);
    const ok = verifyPassword(pw, u ? u.password_hash : DUMMY_HASH) && !!u;
    if (!ok) throw new HttpError(401, 'invalid_credentials');
    createSession(ctx.db, ctx.res, u.id);
    return { user: { id: u.id, email: u.email, name: u.name, phone: u.phone, role: u.role } };
  });

  r.post('/api/auth/logout', (ctx) => {
    destroySession(ctx.db, ctx.req, ctx.res);
    return { ok: true };
  });

  r.get('/api/me', (ctx) => ({ user: ctx.user }));

  r.put('/api/me', async (ctx) => {
    const user = requireUser(ctx);
    const b = await readJson(ctx.req);
    const name = str(b.name, 'name', { required: true, max: 120 });
    const tel = phone(b.phone);
    ctx.db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(name, tel, user.id);
    if (b.newPassword) {
      const u = ctx.db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id);
      if (!verifyPassword(String(b.currentPassword || ''), u.password_hash)) throw new HttpError(401, 'invalid_credentials');
      if (!validatePassword(b.newPassword)) throw bad('weak_password', { min: 10 });
      ctx.db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(b.newPassword), user.id);
    }
    return { user: { ...user, name, phone: tel } };
  });

  r.get('/api/me/projects', (ctx) => {
    const user = requireUser(ctx);
    return ctx.db
      .prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC')
      .all(user.id)
      .map(publicProject);
  });

  r.get('/api/me/quotes', (ctx) => {
    const user = requireUser(ctx);
    return ctx.db
      .prepare('SELECT * FROM quotes WHERE user_id = ? ORDER BY id DESC')
      .all(user.id)
      .map((q) => publicQuote(ctx.db, q));
  });

  r.get('/api/me/inspirations', (ctx) => {
    const user = requireUser(ctx);
    return ctx.db
      .prepare('SELECT inspiration_id FROM saved_inspirations WHERE user_id = ? ORDER BY created_at DESC')
      .all(user.id)
      .map((x) => x.inspiration_id);
  });

  r.put('/api/me/inspirations/:id', (ctx) => {
    const user = requireUser(ctx);
    const id = Number(ctx.params.id);
    if (!ctx.db.prepare('SELECT 1 FROM inspirations WHERE id = ? AND active = 1').get(id)) throw notFound();
    ctx.db
      .prepare('INSERT OR IGNORE INTO saved_inspirations (user_id, inspiration_id, created_at) VALUES (?, ?, ?)')
      .run(user.id, id, Date.now());
    return { ok: true };
  });

  r.delete('/api/me/inspirations/:id', (ctx) => {
    const user = requireUser(ctx);
    ctx.db.prepare('DELETE FROM saved_inspirations WHERE user_id = ? AND inspiration_id = ?').run(user.id, Number(ctx.params.id));
    return { ok: true };
  });
}

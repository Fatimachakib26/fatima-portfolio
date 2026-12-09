import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { readJson, readBody, bad, notFound, HttpError } from '../lib/http.js';
import { str, num, bool, oneOf } from '../lib/validate.js';
import { ENTITIES, SETTINGS_KEYS, checkRefs, buildRow, uniqueSlug } from '../lib/entities.js';
import { requireAdmin } from '../lib/auth.js';
import { loadCatalog, getSettings, parse, tx, QUOTE_STATUSES } from '../db.js';
import { publicProject } from './projects.js';
import { aiAvailable } from './assistant.js';

const IMAGE_TYPES = {
  'image/jpeg': { ext: 'jpg', magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  'image/png': { ext: 'png', magic: (b) => b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  'image/webp': { ext: 'webp', magic: (b) => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' },
};

export function adminRoutes(r, { dataDir }) {
  r.get('/api/admin/stats', (ctx) => {
    requireAdmin(ctx);
    const db = ctx.db;
    const byStatus = {};
    for (const s of QUOTE_STATUSES) byStatus[s] = 0;
    for (const row of db.prepare('SELECT status, COUNT(*) AS n FROM quotes GROUP BY status').all()) byStatus[row.status] = row.n;
    const s = getSettings(db);
    return {
      quotes: byStatus,
      projects: db.prepare('SELECT COUNT(*) AS n FROM projects').get().n,
      clients: db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'client'").get().n,
      newContacts: db.prepare("SELECT COUNT(*) AS n FROM contact_messages WHERE status = 'new'").get().n,
      servicesWithoutPrice: db.prepare('SELECT COUNT(*) AS n FROM services WHERE active = 1 AND price IS NULL').get().n,
      servicesActive: db.prepare('SELECT COUNT(*) AS n FROM services WHERE active = 1').get().n,
      whatsappConfigured: !!s.whatsapp_number,
      contactConfigured: !!(s.contact_email || s.contact_phone),
      aiKeyConfigured: aiAvailable(),
    };
  });

  r.get('/api/admin/catalog', (ctx) => {
    requireAdmin(ctx);
    return loadCatalog(ctx.db, { includeInactive: true });
  });

  // ---- Quotes ----
  r.get('/api/admin/quotes', (ctx) => {
    requireAdmin(ctx);
    const status = ctx.query.get('status');
    const q = (ctx.query.get('q') || '').trim();
    const where = [];
    const args = [];
    if (status && QUOTE_STATUSES.includes(status)) {
      where.push('q.status = ?');
      args.push(status);
    }
    if (q) {
      where.push('(q.ref LIKE ? OR q.name LIKE ? OR q.email LIKE ? OR q.phone LIKE ?)');
      args.push(...Array(4).fill(`%${q}%`));
    }
    return ctx.db
      .prepare(
        `SELECT q.id, q.ref, q.name, q.phone, q.email, q.status, q.created_at, q.updated_at, q.estimate, q.snapshot
         FROM quotes q ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY q.id DESC LIMIT 500`
      )
      .all(...args)
      .map((row) => {
        const snap = parse(row.snapshot, {});
        const est = parse(row.estimate, {});
        return {
          id: row.id,
          ref: row.ref,
          name: row.name,
          phone: row.phone,
          email: row.email,
          status: row.status,
          created_at: row.created_at,
          updated_at: row.updated_at,
          eventType: snap.eventType,
          date: snap.date,
          guests: snap.guests,
          budget: snap.budget,
          total: est.total,
          complete: est.complete,
        };
      });
  });

  r.get('/api/admin/quotes/:id', (ctx) => {
    requireAdmin(ctx);
    const q = ctx.db.prepare('SELECT * FROM quotes WHERE id = ?').get(Number(ctx.params.id));
    if (!q) throw notFound();
    const messages = ctx.db
      .prepare(
        `SELECT m.*, u.name AS author_name FROM quote_messages m LEFT JOIN users u ON u.id = m.author_id
         WHERE quote_id = ? ORDER BY m.id`
      )
      .all(q.id);
    const project = ctx.db.prepare('SELECT * FROM projects WHERE id = ?').get(q.project_id);
    const client = q.user_id ? ctx.db.prepare('SELECT id, email, name, phone FROM users WHERE id = ?').get(q.user_id) : null;
    return {
      ...q,
      snapshot: parse(q.snapshot, {}),
      estimate: parse(q.estimate, {}),
      messages,
      project: project ? publicProject(project) : null,
      client,
    };
  });

  r.patch('/api/admin/quotes/:id', async (ctx) => {
    requireAdmin(ctx);
    const b = await readJson(ctx.req);
    const status = oneOf(b.status, 'status', QUOTE_STATUSES);
    const res = ctx.db.prepare('UPDATE quotes SET status = ?, updated_at = ? WHERE id = ?').run(status, Date.now(), Number(ctx.params.id));
    if (!res.changes) throw notFound();
    return { ok: true, status };
  });

  r.post('/api/admin/quotes/:id/messages', async (ctx) => {
    const admin = requireAdmin(ctx);
    const q = ctx.db.prepare('SELECT id FROM quotes WHERE id = ?').get(Number(ctx.params.id));
    if (!q) throw notFound();
    const b = await readJson(ctx.req);
    const body = str(b.body, 'body', { required: true, max: 5000 });
    const internal = bool(b.internal) ? 1 : 0;
    ctx.db
      .prepare('INSERT INTO quote_messages (quote_id, author, author_id, body, internal, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(q.id, 'admin', admin.id, body, internal, Date.now());
    ctx.db.prepare('UPDATE quotes SET updated_at = ? WHERE id = ?').run(Date.now(), q.id);
    return { ok: true };
  });

  // ---- Projects & clients ----
  r.get('/api/admin/projects', (ctx) => {
    requireAdmin(ctx);
    return ctx.db
      .prepare(
        `SELECT p.id, p.title, p.created_at, p.updated_at, p.estimate, p.data, u.email AS user_email, u.name AS user_name,
           (SELECT COUNT(*) FROM quotes q WHERE q.project_id = p.id) AS quotes
         FROM projects p LEFT JOIN users u ON u.id = p.user_id ORDER BY p.updated_at DESC LIMIT 500`
      )
      .all()
      .map((p) => {
        const d = parse(p.data, {});
        const e = parse(p.estimate, {});
        return {
          id: p.id,
          title: p.title,
          created_at: p.created_at,
          updated_at: p.updated_at,
          user_email: p.user_email,
          user_name: p.user_name,
          quotes: p.quotes,
          eventType: d.eventType,
          guests: d.guests,
          items: (d.items || []).length,
          budget: d.budget,
          total: e.total,
          step: d.step,
        };
      });
  });

  r.get('/api/admin/projects/:id', (ctx) => {
    requireAdmin(ctx);
    const p = ctx.db.prepare('SELECT * FROM projects WHERE id = ?').get(Number(ctx.params.id));
    if (!p) throw notFound();
    const user = p.user_id ? ctx.db.prepare('SELECT id, email, name, phone FROM users WHERE id = ?').get(p.user_id) : null;
    const quotes = ctx.db.prepare('SELECT id, ref, status, created_at FROM quotes WHERE project_id = ? ORDER BY id DESC').all(p.id);
    return { ...publicProject(p), user, quotes };
  });

  r.get('/api/admin/clients', (ctx) => {
    requireAdmin(ctx);
    return ctx.db
      .prepare(
        `SELECT u.id, u.email, u.name, u.phone, u.created_at, u.active,
           (SELECT COUNT(*) FROM projects p WHERE p.user_id = u.id) AS projects,
           (SELECT COUNT(*) FROM quotes q WHERE q.user_id = u.id) AS quotes
         FROM users u WHERE u.role = 'client' ORDER BY u.id DESC LIMIT 1000`
      )
      .all();
  });

  // ---- Contact messages ----
  r.get('/api/admin/contacts', (ctx) => {
    requireAdmin(ctx);
    return ctx.db.prepare('SELECT * FROM contact_messages ORDER BY id DESC LIMIT 500').all();
  });

  r.patch('/api/admin/contacts/:id', async (ctx) => {
    requireAdmin(ctx);
    const b = await readJson(ctx.req);
    const status = oneOf(b.status, 'status', ['new', 'handled']);
    const res = ctx.db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(status, Number(ctx.params.id));
    if (!res.changes) throw notFound();
    return { ok: true };
  });

  // ---- Settings ----
  r.get('/api/admin/settings', (ctx) => {
    requireAdmin(ctx);
    const s = getSettings(ctx.db);
    const out = {};
    for (const k of Object.keys(SETTINGS_KEYS)) out[k] = s[k] ?? '';
    return out;
  });

  r.put('/api/admin/settings', async (ctx) => {
    requireAdmin(ctx);
    const b = await readJson(ctx.req);
    tx(ctx.db, () => {
      for (const [k, fn] of Object.entries(SETTINGS_KEYS)) {
        if (!(k in b)) continue;
        ctx.db
          .prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
          .run(k, fn(b[k]));
      }
    });
    return { ok: true };
  });

  // ---- Image uploads (raw body, validated by magic bytes) ----
  r.post('/api/admin/uploads', async (ctx) => {
    requireAdmin(ctx);
    const type = String(ctx.req.headers['content-type'] || '').split(';')[0].trim();
    const spec = IMAGE_TYPES[type];
    if (!spec) throw new HttpError(415, 'unsupported_image_type');
    const buf = await readBody(ctx.req, 6 * 1024 * 1024);
    if (buf.length < 16 || !spec.magic(buf)) throw bad('invalid_image');
    const name = `${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}.${spec.ext}`;
    fs.writeFileSync(path.join(dataDir, 'uploads', name), buf);
    return { url: `/uploads/${name}` };
  });

  // ---- Pack composition ----
  r.put('/api/admin/packs/:id/items', async (ctx) => {
    requireAdmin(ctx);
    const id = Number(ctx.params.id);
    if (!ctx.db.prepare('SELECT 1 FROM packs WHERE id = ?').get(id)) throw notFound();
    const b = await readJson(ctx.req);
    if (!Array.isArray(b.items) || b.items.length > 40) throw bad('invalid', { field: 'items' });
    const items = b.items.map((x, i) => ({
      service_id: num(x.service_id, `items[${i}].service_id`, { integer: true, required: true, min: 1 }),
      qty: num(x.qty, `items[${i}].qty`, { integer: true, min: 1, max: 100000 }) ?? 1,
    }));
    tx(ctx.db, () => {
      ctx.db.prepare('DELETE FROM pack_items WHERE pack_id = ?').run(id);
      for (const it of items) {
        if (!ctx.db.prepare('SELECT 1 FROM services WHERE id = ?').get(it.service_id)) throw bad('invalid', { field: 'service_id' });
        ctx.db.prepare('INSERT OR REPLACE INTO pack_items (pack_id, service_id, qty) VALUES (?, ?, ?)').run(id, it.service_id, it.qty);
      }
    });
    return { ok: true };
  });

  // ---- Generic catalogue CRUD ----
  const entityDef = (name) => {
    const def = ENTITIES[name];
    if (!def) throw notFound();
    return def;
  };

  r.get('/api/admin/:entity', (ctx) => {
    requireAdmin(ctx);
    const def = entityDef(ctx.params.entity);
    return ctx.db.prepare(`SELECT * FROM ${def.table} ORDER BY id`).all();
  });

  r.post('/api/admin/:entity', async (ctx) => {
    requireAdmin(ctx);
    const name = ctx.params.entity;
    const def = entityDef(name);
    const row = buildRow(def, await readJson(ctx.req), { partial: false });
    checkRefs(ctx.db, name, row);
    if ('slug' in def.fields && row.slug) {
      row.slug =
        name === 'styles'
          ? uniqueSlug(ctx.db, def.table, row.slug, 0, 'AND kind = ?', [row.kind])
          : uniqueSlug(ctx.db, def.table, row.slug, 0);
    }
    if (def.created) row.created_at = Date.now();
    const keys = Object.keys(row);
    const res = ctx.db
      .prepare(`INSERT INTO ${def.table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`)
      .run(...keys.map((k) => row[k]));
    return ctx.db.prepare(`SELECT * FROM ${def.table} WHERE id = ?`).get(res.lastInsertRowid);
  });

  r.put('/api/admin/:entity/:id', async (ctx) => {
    requireAdmin(ctx);
    const name = ctx.params.entity;
    const def = entityDef(name);
    const id = Number(ctx.params.id);
    const existing = ctx.db.prepare(`SELECT * FROM ${def.table} WHERE id = ?`).get(id);
    if (!existing) throw notFound();
    const row = buildRow(def, await readJson(ctx.req), { partial: true });
    checkRefs(ctx.db, name, row);
    if (row.slug) {
      row.slug =
        name === 'styles'
          ? uniqueSlug(ctx.db, def.table, row.slug, id, 'AND kind = ?', [row.kind ?? existing.kind])
          : uniqueSlug(ctx.db, def.table, row.slug, id);
    }
    const keys = Object.keys(row);
    if (keys.length) {
      ctx.db
        .prepare(`UPDATE ${def.table} SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`)
        .run(...keys.map((k) => row[k]), id);
    }
    return ctx.db.prepare(`SELECT * FROM ${def.table} WHERE id = ?`).get(id);
  });

  r.delete('/api/admin/:entity/:id', (ctx) => {
    requireAdmin(ctx);
    const name = ctx.params.entity;
    const def = entityDef(name);
    const id = Number(ctx.params.id);
    if (name === 'categories' && ctx.db.prepare('SELECT 1 FROM services WHERE category_id = ?').get(id)) {
      throw bad('category_not_empty');
    }
    const res = ctx.db.prepare(`DELETE FROM ${def.table} WHERE id = ?`).run(id);
    if (!res.changes) throw notFound();
    return { ok: true };
  });
}

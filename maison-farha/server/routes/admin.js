import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { readJson, readBody, bad, notFound, HttpError } from '../lib/http.js';
import { str, num, bool, oneOf, i18n, slug, slugify, stringList, imageUrl, hexColor, email, phone } from '../lib/validate.js';
import { requireAdmin } from '../lib/auth.js';
import { loadCatalog, getSettings, parse, tx, QUOTE_STATUSES } from '../db.js';
import { publicProject } from './projects.js';
import { aiAvailable } from './assistant.js';

const J = (v) => JSON.stringify(v);

// Field kinds → [validator, serializer]
const F = {
  i18nReq: (v, f) => J(i18n(v, f, { required: true })),
  i18n: (v, f) => J(i18n(v, f)),
  slug: (v, f) => slug(v, f),
  text: (v, f) => str(v, f, { max: 2000 }),
  textReq: (v, f) => str(v, f, { max: 300, required: true }),
  int: (v, f) => num(v, f, { integer: true, min: -1e6, max: 1e6 }) ?? 0,
  bool: (v) => (bool(v) ? 1 : 0),
  price: (v, f) => num(v, f, { min: 0, max: 10_000_000 }),
  delta: (v, f) => num(v, f, { min: -1_000_000, max: 1_000_000 }),
  image: (v, f) => imageUrl(v, f),
  slugList: (v, f) => J(stringList(v, f).map((x) => slug(x, f))),
  colors: (v, f) => J(stringList(v, f, { max: 8 }).map((c) => hexColor(c, f))),
  hex: (v, f) => hexColor(v, f),
  email: (v, f) => email(v, f),
  phone: (v, f) => phone(v, f),
};

const ENTITIES = {
  categories: {
    table: 'categories',
    fields: { slug: F.slug, name: F.i18nReq, description: F.i18n, icon: F.text, image: F.image, sort: F.int, active: F.bool },
    required: ['name'],
    autoSlug: 'name',
  },
  services: {
    table: 'services',
    fields: {
      category_id: (v, f) => num(v, f, { integer: true, required: true, min: 1 }),
      slug: F.slug,
      name: F.i18nReq,
      description: F.i18n,
      pricing_mode: (v, f) => oneOf(v, f, ['fixed', 'per_guest', 'per_unit']),
      price: F.price,
      unit: F.i18n,
      min_qty: (v, f) => num(v, f, { integer: true, min: 1, max: 100000 }) ?? 1,
      default_qty: (v, f) => num(v, f, { integer: true, min: 1, max: 100000 }) ?? 1,
      family: (v, f) => str(v, f, { max: 60 }),
      level: (v, f) => num(v, f, { integer: true, min: 1, max: 3 }) ?? 2,
      provider: (v, f) => oneOf(v, f, ['maison', 'partner']),
      partner_id: (v, f) => num(v, f, { integer: true, min: 1 }),
      preview: (v, f) => oneOf(v || '', f, ['', 'cake', 'cookie', 'gift']),
      image: F.image,
      sort: F.int,
      active: F.bool,
    },
    required: ['category_id', 'name'],
    autoSlug: 'name',
  },
  options: {
    table: 'service_options',
    fields: {
      service_id: (v, f) => num(v, f, { integer: true, required: true, min: 1 }),
      label: F.i18nReq,
      type: (v, f) => oneOf(v, f, ['choice', 'text', 'date']),
      role: (v, f) => str(v, f, { max: 30 }),
      affects_price: F.bool,
      required: F.bool,
      max_length: (v, f) => num(v, f, { integer: true, min: 1, max: 200 }) ?? 40,
      sort: F.int,
    },
    required: ['service_id', 'label'],
  },
  values: {
    table: 'option_values',
    fields: {
      option_id: (v, f) => num(v, f, { integer: true, required: true, min: 1 }),
      label: F.i18nReq,
      price_delta: F.delta,
      swatch: F.hex,
      token: (v, f) => str(v, f, { max: 30 }),
      sort: F.int,
      active: F.bool,
    },
    required: ['option_id', 'label'],
  },
  event_types: {
    table: 'event_types',
    fields: { slug: F.slug, name: F.i18nReq, description: F.i18n, icon: F.text, image: F.image, sort: F.int, active: F.bool },
    required: ['name'],
    autoSlug: 'name',
  },
  styles: {
    table: 'style_options',
    fields: {
      kind: (v, f) => oneOf(v, f, ['theme', 'palette', 'ambiance', 'decor']),
      slug: F.slug,
      name: F.i18nReq,
      colors: F.colors,
      sort: F.int,
      active: F.bool,
    },
    required: ['kind', 'name'],
    autoSlug: 'name',
  },
  inspirations: {
    table: 'inspirations',
    fields: {
      title: F.i18nReq,
      description: F.i18n,
      event_types: F.slugList,
      themes: F.slugList,
      palette: (v, f) => (v ? slug(v, f) : ''),
      image: F.image,
      sort: F.int,
      active: F.bool,
    },
    required: ['title'],
  },
  packs: {
    table: 'packs',
    fields: {
      name: F.i18nReq,
      description: F.i18n,
      event_types: F.slugList,
      price: F.price,
      image: F.image,
      sort: F.int,
      active: F.bool,
    },
    required: ['name'],
  },
  partners: {
    table: 'partners',
    fields: {
      name: F.textReq,
      specialty: (v, f) => str(v, f, { max: 200 }),
      phone: F.phone,
      email: F.email,
      notes: F.text,
      active: F.bool,
    },
    required: ['name'],
    created: true,
  },
  faqs: {
    table: 'faqs',
    fields: { question: F.i18nReq, answer: F.i18nReq, keywords: (v, f) => str(v, f, { max: 500 }), sort: F.int, active: F.bool },
    required: ['question', 'answer'],
  },
};

const SETTINGS_KEYS = {
  whatsapp_number: (v) => {
    const raw = str(v, 'whatsapp_number', { max: 25 });
    if (raw && !/^[+0-9 ().-]+$/.test(raw)) throw bad('invalid_phone', { field: 'whatsapp_number' });
    const s = raw.replace(/[^0-9]/g, '');
    if (s && (s.length < 8 || s.length > 15)) throw bad('invalid_phone', { field: 'whatsapp_number' });
    return s;
  },
  contact_email: (v) => email(v, 'contact_email'),
  contact_phone: (v) => phone(v, 'contact_phone'),
  instagram_url: (v) => {
    const s = str(v, 'instagram_url', { max: 200 });
    if (s && !/^https:\/\/[^\s"'<>]+$/.test(s)) throw bad('invalid_url', { field: 'instagram_url' });
    return s;
  },
  address: (v) => str(v, 'address', { max: 200 }),
  currency: (v) => oneOf(v || 'MAD', 'currency', ['MAD', 'EUR', 'USD']),
  assistant_ai_enabled: (v) => (bool(v) ? '1' : '0'),
};

function checkRefs(db, entity, row) {
  const exists = (t, id) => db.prepare(`SELECT 1 FROM ${t} WHERE id = ?`).get(id);
  if (entity === 'services') {
    if (row.category_id !== undefined && !exists('categories', row.category_id)) throw bad('invalid', { field: 'category_id' });
    if (row.partner_id && !exists('partners', row.partner_id)) throw bad('invalid', { field: 'partner_id' });
  }
  if (entity === 'options' && row.service_id !== undefined && !exists('services', row.service_id)) throw bad('invalid', { field: 'service_id' });
  if (entity === 'values' && row.option_id !== undefined && !exists('service_options', row.option_id)) throw bad('invalid', { field: 'option_id' });
}

function buildRow(def, body, { partial }) {
  const row = {};
  for (const [key, fn] of Object.entries(def.fields)) {
    if (!(key in body)) continue;
    row[key] = fn(body[key], key);
  }
  if (!partial) {
    for (const k of def.required || []) if (row[k] === undefined || row[k] === null) throw bad('required', { field: k });
    if (def.autoSlug && !row.slug) {
      const src = parse(row[def.autoSlug], {});
      row.slug = slugify(src.fr || '');
    }
  }
  return row;
}

function uniqueSlug(db, table, base, id, extraWhere = '', extraArgs = []) {
  let s = base;
  let i = 2;
  while (db.prepare(`SELECT 1 FROM ${table} WHERE slug = ? AND id != ? ${extraWhere}`).get(s, id ?? 0, ...extraArgs)) {
    s = `${base}-${i++}`;
  }
  return s;
}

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

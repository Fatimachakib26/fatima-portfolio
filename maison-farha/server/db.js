import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { seed } from './seed.js';

const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,            -- JSON {fr,ar,dar,en}
  description TEXT NOT NULL DEFAULT '{}',
  icon TEXT NOT NULL DEFAULT 'sparkle',
  image TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS partners (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  specialty TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '{}',
  pricing_mode TEXT NOT NULL DEFAULT 'fixed',   -- fixed | per_guest | per_unit
  price REAL,                                   -- NULL = "Prix à confirmer"
  unit TEXT NOT NULL DEFAULT '{}',              -- JSON label (pièce, table, boîte…)
  min_qty INTEGER NOT NULL DEFAULT 1,
  default_qty INTEGER NOT NULL DEFAULT 1,
  family TEXT NOT NULL DEFAULT '',              -- interchangeable services share a family
  level INTEGER NOT NULL DEFAULT 2,             -- 1 essentiel · 2 signature · 3 prestige
  provider TEXT NOT NULL DEFAULT 'maison',      -- maison | partner
  partner_id INTEGER REFERENCES partners(id) ON DELETE SET NULL,
  preview TEXT NOT NULL DEFAULT '',             -- cake | cookie | gift | '' (visual preview kind)
  image TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS service_options (
  id INTEGER PRIMARY KEY,
  service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'choice',          -- choice | text | date
  role TEXT NOT NULL DEFAULT '',                -- model | size | flavor | color | shape | name | message | date | gift | packaging | label | ribbon
  affects_price INTEGER NOT NULL DEFAULT 0,
  required INTEGER NOT NULL DEFAULT 0,
  max_length INTEGER NOT NULL DEFAULT 40,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS option_values (
  id INTEGER PRIMARY KEY,
  option_id INTEGER NOT NULL REFERENCES service_options(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  price_delta REAL,                             -- NULL = supplement not set
  swatch TEXT NOT NULL DEFAULT '',              -- colour for previews
  token TEXT NOT NULL DEFAULT '',               -- preview keyword (round, heart, tiers-2…)
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS event_types (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '{}',
  icon TEXT NOT NULL DEFAULT 'sparkle',
  image TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS style_options (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,                           -- theme | palette | ambiance | decor
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  colors TEXT NOT NULL DEFAULT '[]',            -- JSON array of hex colours
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  UNIQUE(kind, slug)
);

CREATE TABLE IF NOT EXISTS inspirations (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '{}',
  event_types TEXT NOT NULL DEFAULT '[]',       -- JSON slugs
  themes TEXT NOT NULL DEFAULT '[]',            -- JSON slugs
  palette TEXT NOT NULL DEFAULT '',             -- palette slug
  image TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS packs (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '{}',
  event_types TEXT NOT NULL DEFAULT '[]',
  price REAL,
  image TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS pack_items (
  pack_id INTEGER NOT NULL REFERENCES packs(id) ON DELETE CASCADE,
  service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  qty INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (pack_id, service_id)
);

CREATE TABLE IF NOT EXISTS faqs (
  id INTEGER PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  keywords TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'client',          -- client | admin
  lang TEXT NOT NULL DEFAULT 'fr',
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY,
  token_hash TEXT NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  title TEXT NOT NULL DEFAULT '',
  data TEXT NOT NULL DEFAULT '{}',
  estimate TEXT NOT NULL DEFAULT '{}',
  lang TEXT NOT NULL DEFAULT 'fr',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS quotes (
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  contact_pref TEXT NOT NULL DEFAULT 'whatsapp',
  message TEXT NOT NULL DEFAULT '',
  snapshot TEXT NOT NULL,                       -- project data at submission
  estimate TEXT NOT NULL,                       -- server-computed estimate at submission
  status TEXT NOT NULL DEFAULT 'new',
  lang TEXT NOT NULL DEFAULT 'fr',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS quote_messages (
  id INTEGER PRIMARY KEY,
  quote_id INTEGER NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
  author TEXT NOT NULL,                         -- admin | client
  author_id INTEGER,
  body TEXT NOT NULL,
  internal INTEGER NOT NULL DEFAULT 0,          -- 1 = internal note, never shown to the client
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_inspirations (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  inspiration_id INTEGER NOT NULL REFERENCES inspirations(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, inspiration_id)
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',           -- new | handled
  lang TEXT NOT NULL DEFAULT 'fr',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_services_cat ON services(category_id);
CREATE INDEX IF NOT EXISTS idx_options_service ON service_options(service_id);
CREATE INDEX IF NOT EXISTS idx_values_option ON option_values(option_id);
CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_quotes_project ON quotes(project_id);
CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
`;

export const QUOTE_STATUSES = ['new', 'reviewing', 'quote_sent', 'awaiting', 'confirmed', 'done', 'cancelled'];

export function openDb(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(path.join(dataDir, 'uploads'), { recursive: true });
  const db = new DatabaseSync(path.join(dataDir, 'farha.db'));
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(SCHEMA);
  const count = db.prepare('SELECT COUNT(*) AS n FROM categories').get().n;
  if (count === 0) {
    tx(db, () => seed(db));
  }
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  return db;
}

export function tx(db, fn) {
  db.exec('BEGIN');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export const parse = (s, fallback) => {
  try {
    return s ? JSON.parse(s) : fallback;
  } catch {
    return fallback;
  }
};

export function getSettings(db) {
  const out = {};
  for (const r of db.prepare('SELECT key, value FROM settings').all()) out[r.key] = r.value;
  return out;
}

// Full catalogue as consumed by the client and by shared/pricing.js
export function loadCatalog(db, { includeInactive = false } = {}) {
  const act = includeInactive ? '' : 'WHERE active = 1';
  const categories = db
    .prepare(`SELECT * FROM categories ${act} ORDER BY sort, id`)
    .all()
    .map((c) => ({ ...c, name: parse(c.name, {}), description: parse(c.description, {}), active: !!c.active }));
  const partners = includeInactive
    ? db.prepare('SELECT * FROM partners ORDER BY name').all()
    : [];
  const options = db.prepare('SELECT * FROM service_options ORDER BY sort, id').all();
  const values = db
    .prepare(`SELECT * FROM option_values ${act} ORDER BY sort, id`)
    .all();
  const valuesByOption = new Map();
  for (const v of values) {
    const arr = valuesByOption.get(v.option_id) || [];
    arr.push({
      id: v.id,
      label: parse(v.label, {}),
      price_delta: v.price_delta,
      swatch: v.swatch,
      token: v.token,
      sort: v.sort,
      active: !!v.active,
    });
    valuesByOption.set(v.option_id, arr);
  }
  const optionsByService = new Map();
  for (const o of options) {
    const arr = optionsByService.get(o.service_id) || [];
    arr.push({
      id: o.id,
      label: parse(o.label, {}),
      type: o.type,
      role: o.role,
      affects_price: !!o.affects_price,
      required: !!o.required,
      max_length: o.max_length,
      sort: o.sort,
      values: valuesByOption.get(o.id) || [],
    });
    optionsByService.set(o.service_id, arr);
  }
  const services = db
    .prepare(`SELECT * FROM services ${act} ORDER BY sort, id`)
    .all()
    .map((s) => ({
      id: s.id,
      category_id: s.category_id,
      slug: s.slug,
      name: parse(s.name, {}),
      description: parse(s.description, {}),
      pricing_mode: s.pricing_mode,
      price: s.price,
      unit: parse(s.unit, {}),
      min_qty: s.min_qty,
      default_qty: s.default_qty,
      family: s.family,
      level: s.level,
      provider: s.provider,
      partner_id: includeInactive ? s.partner_id : undefined,
      preview: s.preview,
      image: s.image,
      sort: s.sort,
      active: !!s.active,
      options: optionsByService.get(s.id) || [],
    }));
  const eventTypes = db
    .prepare(`SELECT * FROM event_types ${act} ORDER BY sort, id`)
    .all()
    .map((e) => ({ ...e, name: parse(e.name, {}), description: parse(e.description, {}), active: !!e.active }));
  const styles = db
    .prepare(`SELECT * FROM style_options ${act} ORDER BY kind, sort, id`)
    .all()
    .map((s) => ({ ...s, name: parse(s.name, {}), colors: parse(s.colors, []), active: !!s.active }));
  const inspirations = db
    .prepare(`SELECT * FROM inspirations ${act} ORDER BY sort, id`)
    .all()
    .map((i) => ({
      ...i,
      title: parse(i.title, {}),
      description: parse(i.description, {}),
      event_types: parse(i.event_types, []),
      themes: parse(i.themes, []),
      active: !!i.active,
    }));
  const packItems = db.prepare('SELECT * FROM pack_items').all();
  const packs = db
    .prepare(`SELECT * FROM packs ${act} ORDER BY sort, id`)
    .all()
    .map((p) => ({
      ...p,
      name: parse(p.name, {}),
      description: parse(p.description, {}),
      event_types: parse(p.event_types, []),
      active: !!p.active,
      items: packItems.filter((x) => x.pack_id === p.id).map((x) => ({ service_id: x.service_id, qty: x.qty })),
    }));
  const faqs = db
    .prepare(`SELECT * FROM faqs ${act} ORDER BY sort, id`)
    .all()
    .map((f) => ({ ...f, question: parse(f.question, {}), answer: parse(f.answer, {}), active: !!f.active }));
  return { categories, services, eventTypes, styles, inspirations, packs, faqs, partners };
}

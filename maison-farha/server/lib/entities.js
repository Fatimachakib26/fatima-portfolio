// Catalogue entities, settings and their validation (shared by the server and the in-browser demo).
import { bad } from './http.js';
import { str, num, bool, oneOf, i18n, slug, slugify, stringList, imageUrl, hexColor, email, phone } from './validate.js';
import { parse } from '../catalog.js';

export const J = (v) => JSON.stringify(v);

// Field kinds → [validator, serializer]
export const F = {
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

export const ENTITIES = {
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

export const SETTINGS_KEYS = {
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

export function checkRefs(db, entity, row) {
  const exists = (t, id) => db.prepare(`SELECT 1 FROM ${t} WHERE id = ?`).get(id);
  if (entity === 'services') {
    if (row.category_id !== undefined && !exists('categories', row.category_id)) throw bad('invalid', { field: 'category_id' });
    if (row.partner_id && !exists('partners', row.partner_id)) throw bad('invalid', { field: 'partner_id' });
  }
  if (entity === 'options' && row.service_id !== undefined && !exists('services', row.service_id)) throw bad('invalid', { field: 'service_id' });
  if (entity === 'values' && row.option_id !== undefined && !exists('service_options', row.option_id)) throw bad('invalid', { field: 'option_id' });
}

export function buildRow(def, body, { partial }) {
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

export function uniqueSlug(db, table, base, id, extraWhere = '', extraArgs = []) {
  let s = base;
  let i = 2;
  while (db.prepare(`SELECT 1 FROM ${table} WHERE slug = ? AND id != ? ${extraWhere}`).get(s, id ?? 0, ...extraArgs)) {
    s = `${base}-${i++}`;
  }
  return s;
}


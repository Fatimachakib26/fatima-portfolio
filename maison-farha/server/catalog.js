// Catalogue reads shared by the Node server and the in-browser demo (no Node-specific imports).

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

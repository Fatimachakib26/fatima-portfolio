// Maison Farha — estimation engine.
// The SAME module runs in the browser (live simulator) and on the server (authoritative estimate
// stored with each project and each quote request). It never invents a price: a missing tariff
// makes the line "to confirm" and is left out of the total.

export const PRICING_MODES = ['fixed', 'per_guest', 'per_unit'];

export function indexCatalog(catalog) {
  if (catalog && catalog._index) return catalog._index;
  const services = new Map();
  for (const s of catalog.services || []) services.set(Number(s.id), s);
  const idx = { services };
  if (catalog) Object.defineProperty(catalog, '_index', { value: idx, enumerable: false });
  return idx;
}

function multiplier(svc, item, guests) {
  if (svc.pricing_mode === 'per_guest') return guests > 0 ? guests : null;
  if (svc.pricing_mode === 'per_unit') return Math.max(Number(item.qty) || 0, svc.min_qty || 1);
  return 1;
}

export function lineFor(svc, item, guests) {
  const mult = multiplier(svc, item, guests);
  const line = {
    serviceId: svc.id,
    mode: svc.pricing_mode,
    qty: svc.pricing_mode === 'per_unit' ? mult : svc.pricing_mode === 'per_guest' ? guests || 0 : 1,
    unitPrice: svc.price,
    base: null,
    supplements: 0,
    pendingOptions: [],
    total: null,
    status: 'to_confirm', // priced | partial | to_confirm | needs_guests
  };
  if (mult === null) {
    line.status = 'needs_guests';
    return line;
  }
  if (svc.price === null || svc.price === undefined) return line;
  line.base = round(svc.price * mult);
  const chosen = item.options || {};
  for (const opt of svc.options || []) {
    if (opt.type !== 'choice') continue;
    const valueId = chosen[opt.id];
    if (valueId === undefined || valueId === null || valueId === '') continue;
    const val = opt.values.find((v) => Number(v.id) === Number(valueId));
    if (!val) continue;
    if (val.price_delta === null || val.price_delta === undefined) {
      if (opt.affects_price) line.pendingOptions.push(opt.id);
    } else {
      line.supplements += val.price_delta * mult;
    }
  }
  line.supplements = round(line.supplements);
  line.total = round(line.base + line.supplements);
  line.status = line.pendingOptions.length ? 'partial' : 'priced';
  return line;
}

export function estimate(project, catalog) {
  const { services } = indexCatalog(catalog);
  const guests = Math.max(0, Number(project?.guests) || 0);
  const lines = [];
  for (const item of project?.items || []) {
    const svc = services.get(Number(item.serviceId));
    if (!svc) {
      lines.push({ serviceId: item.serviceId, status: 'unavailable', total: null });
      continue;
    }
    lines.push(lineFor(svc, item, guests));
  }
  const priced = lines.filter((l) => l.total !== null);
  const total = round(priced.reduce((s, l) => s + l.total, 0));
  const pending = lines.filter((l) => l.status !== 'priced' && l.status !== 'unavailable').length;
  const budget = Number(project?.budget) > 0 ? Number(project.budget) : null;
  return {
    lines,
    total,
    complete: pending === 0 && lines.length > 0,
    pendingCount: pending,
    budget,
    overBudget: budget !== null && total > budget,
    remaining: budget !== null ? round(budget - total) : null,
  };
}

// Default option choices for a freshly added service (first value of required choices).
export function defaultOptions(svc) {
  const out = {};
  for (const opt of svc.options || []) {
    if (opt.type === 'choice' && opt.required && opt.values.length) out[opt.id] = opt.values[0].id;
  }
  return out;
}

export function newItem(svc) {
  return {
    serviceId: svc.id,
    qty: svc.pricing_mode === 'per_unit' ? Math.max(svc.default_qty || 1, svc.min_qty || 1) : 1,
    options: defaultOptions(svc),
  };
}

// Carry personalisation over when swapping to a sibling service (same role / same token).
export function transferItem(fromSvc, toSvc, item) {
  const next = newItem(toSvc);
  if (fromSvc.pricing_mode === toSvc.pricing_mode && toSvc.pricing_mode === 'per_unit') {
    next.qty = Math.max(item.qty || 1, toSvc.min_qty || 1);
  }
  const old = item.options || {};
  for (const opt of toSvc.options || []) {
    const src = (fromSvc.options || []).find((o) => o.role && o.role === opt.role && o.type === opt.type);
    if (!src || old[src.id] === undefined || old[src.id] === '') continue;
    if (opt.type === 'choice') {
      const srcVal = src.values.find((v) => Number(v.id) === Number(old[src.id]));
      const match = srcVal && opt.values.find((v) => v.token && v.token === srcVal.token);
      if (match) next.options[opt.id] = match.id;
    } else {
      next.options[opt.id] = old[src.id];
    }
  }
  return next;
}

function siblings(svc, services) {
  if (!svc.family) return [];
  return [...services.values()].filter(
    (s) => s.id !== svc.id && s.family === svc.family && s.category_id === svc.category_id && s.active !== false
  );
}

// Budget-friendly alternatives. Nothing is applied: each suggestion carries an `apply`
// descriptor that the UI executes only when the client clicks.
export function suggestions(project, catalog, { limit = 6 } = {}) {
  const est = estimate(project, catalog);
  if (!est.overBudget) return { estimate: est, items: [] };
  const { services } = indexCatalog(catalog);
  const guests = Math.max(0, Number(project.guests) || 0);
  const excess = est.total - est.budget;
  const out = [];
  (project.items || []).forEach((item, index) => {
    const svc = services.get(Number(item.serviceId));
    const current = est.lines[index];
    if (!svc || !current || current.total === null) return;

    // 1. Simpler sibling in the same family (e.g. natural → artificial flowers)
    for (const alt of siblings(svc, services)) {
      if (alt.level >= svc.level) continue;
      const altItem = transferItem(svc, alt, item);
      const altLine = lineFor(alt, altItem, guests);
      if (altLine.total === null || altLine.total >= current.total) continue;
      out.push({
        kind: 'swap',
        index,
        fromId: svc.id,
        toId: alt.id,
        saving: round(current.total - altLine.total),
        apply: { type: 'swap', index, item: altItem },
      });
    }

    // 2. Cheaper value for a price-affecting option (e.g. smaller cake size)
    for (const opt of svc.options || []) {
      if (opt.type !== 'choice' || !opt.affects_price) continue;
      const curVal = opt.values.find((v) => Number(v.id) === Number(item.options?.[opt.id]));
      if (!curVal || curVal.price_delta === null) continue;
      const cheaper = opt.values
        .filter((v) => v.price_delta !== null && v.price_delta < curVal.price_delta)
        .sort((a, b) => b.price_delta - a.price_delta)[0];
      if (!cheaper) continue;
      const mult = multiplier(svc, item, guests) || 1;
      out.push({
        kind: 'option',
        index,
        fromId: svc.id,
        optionId: opt.id,
        valueId: cheaper.id,
        saving: round((curVal.price_delta - cheaper.price_delta) * mult),
        apply: { type: 'option', index, optionId: opt.id, valueId: cheaper.id },
      });
    }

    // 3. Smaller quantity for per-unit services
    if (svc.pricing_mode === 'per_unit' && current.qty > (svc.min_qty || 1)) {
      const perUnit = current.total / current.qty;
      if (perUnit > 0) {
        const unitsToCut = Math.ceil(excess / perUnit);
        const qty = Math.max(svc.min_qty || 1, current.qty - unitsToCut);
        if (qty < current.qty) {
          out.push({
            kind: 'qty',
            index,
            fromId: svc.id,
            qty,
            saving: round(perUnit * (current.qty - qty)),
            apply: { type: 'qty', index, qty },
          });
        }
      }
    }
  });
  out.sort((a, b) => b.saving - a.saving);
  return { estimate: est, excess: round(excess), items: out.slice(0, limit) };
}

export function applySuggestion(project, apply) {
  const items = (project.items || []).map((x) => ({ ...x, options: { ...(x.options || {}) } }));
  const it = items[apply.index];
  if (!it) return project;
  if (apply.type === 'swap') items[apply.index] = apply.item;
  if (apply.type === 'option') it.options[apply.optionId] = apply.valueId;
  if (apply.type === 'qty') it.qty = apply.qty;
  return { ...project, items };
}

// Alternative versions of the whole selection: simplest and most elaborate sibling of every item.
export function variants(project, catalog) {
  const { services } = indexCatalog(catalog);
  const build = (pick) => {
    const items = (project.items || []).map((item) => {
      const svc = services.get(Number(item.serviceId));
      if (!svc) return item;
      const fam = [svc, ...siblings(svc, services)];
      const target = pick(fam);
      return target.id === svc.id ? item : transferItem(svc, target, item);
    });
    const p = { ...project, items };
    return { project: p, estimate: estimate(p, catalog) };
  };
  return {
    essential: build((fam) => fam.reduce((a, b) => (b.level < a.level ? b : a))),
    current: { project, estimate: estimate(project, catalog) },
    prestige: build((fam) => fam.reduce((a, b) => (b.level > a.level ? b : a))),
  };
}

export function packEstimate(pack, project, catalog) {
  if (pack.price !== null && pack.price !== undefined) {
    return { total: pack.price, complete: true, fixed: true };
  }
  const p = { ...project, items: pack.items.map((x) => ({ serviceId: x.service_id, qty: x.qty, options: {} })) };
  const est = estimate(p, catalog);
  return { total: est.total, complete: est.complete, fixed: false };
}

export function round(n) {
  return Math.round(n * 100) / 100;
}

export function formatMoney(amount, lang = 'fr', currency = 'MAD') {
  if (amount === null || amount === undefined) return '';
  const locale = { fr: 'fr-MA', ar: 'ar-MA', dar: 'ar-MA', en: 'en-GB' }[lang] || 'fr-MA';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: amount % 1 ? 2 : 0,
      numberingSystem: 'latn',
    }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}

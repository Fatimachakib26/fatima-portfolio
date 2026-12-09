import { bad } from './http.js';

const SLUG = /^[a-z0-9-]{1,60}$/;
const clip = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const slugOr = (v) => (typeof v === 'string' && SLUG.test(v) ? v : '');
const intIn = (v, min, max) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : null;
};

// Normalises the client's project document into a strict, bounded shape.
export function sanitizeProject(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw bad('invalid_project');
  const date = typeof input.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : '';
  const budgetN = Number(input.budget);
  const style = input.style && typeof input.style === 'object' ? input.style : {};
  const items = Array.isArray(input.items) ? input.items.slice(0, 60) : [];
  const seen = new Set();
  return {
    eventType: slugOr(input.eventType),
    eventOther: clip(input.eventOther, 80),
    date,
    flexibleDate: !!input.flexibleDate,
    city: clip(input.city, 80),
    venue: clip(input.venue, 120),
    guests: intIn(input.guests, 0, 5000) || 0,
    notes: clip(input.notes, 2000),
    budget: Number.isFinite(budgetN) && budgetN > 0 ? Math.min(Math.round(budgetN), 10_000_000) : null,
    style: {
      theme: slugOr(style.theme),
      palette: slugOr(style.palette),
      ambiance: slugOr(style.ambiance),
      decor: slugOr(style.decor),
      colorsNote: clip(style.colorsNote, 200),
      inspirations: Array.isArray(style.inspirations)
        ? [...new Set(style.inspirations.map((x) => intIn(x, 1, 1e9)).filter(Boolean))].slice(0, 30)
        : [],
    },
    items: items
      .map((it) => {
        if (!it || typeof it !== 'object') return null;
        const serviceId = intIn(it.serviceId, 1, 1e9);
        if (!serviceId || seen.has(serviceId)) return null;
        seen.add(serviceId);
        const options = {};
        if (it.options && typeof it.options === 'object') {
          for (const [k, v] of Object.entries(it.options).slice(0, 20)) {
            if (!/^\d{1,9}$/.test(k)) continue;
            if (typeof v === 'number' && Number.isInteger(v)) options[k] = v;
            else if (typeof v === 'string') options[k] = v.trim().slice(0, 100);
          }
        }
        return { serviceId, qty: intIn(it.qty, 0, 100_000) || 1, options };
      })
      .filter(Boolean),
    step: intIn(input.step, 1, 9) || 1,
  };
}

export function projectTitle(data, catalog, lang = 'fr') {
  const ev = catalog.eventTypes.find((e) => e.slug === data.eventType);
  const name = ev ? ev.name[lang] || ev.name.fr : data.eventOther || 'Événement';
  return data.date ? `${name} — ${data.date}` : name;
}

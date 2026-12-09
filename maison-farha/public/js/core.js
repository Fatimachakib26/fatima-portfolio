// Core helpers shared by every page: safe HTML templating, API client, app state, project store.
import { estimate } from '/shared/pricing.js';

// ---------- Safe HTML ----------
class Raw {
  constructor(s) {
    this.s = s;
  }
  toString() {
    return this.s;
  }
}
export const raw = (s) => new Raw(String(s ?? ''));
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"'`]/g, (c) => ESC[c]);
function renderVal(v) {
  if (v === null || v === undefined || v === false) return '';
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(renderVal).join('');
  return esc(v);
}
export function html(strings, ...vals) {
  let out = '';
  strings.forEach((s, i) => {
    out += s;
    if (i < vals.length) out += renderVal(vals[i]);
  });
  return new Raw(out);
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------- State ----------
export const state = {
  lang: 'fr',
  config: { settings: {}, ai: false, user: null },
  catalog: null,
  user: null,
};

const listeners = new Map();
export function on(evt, fn) {
  if (!listeners.has(evt)) listeners.set(evt, new Set());
  listeners.get(evt).add(fn);
  return () => listeners.get(evt).delete(fn);
}
export function emit(evt, payload) {
  for (const fn of listeners.get(evt) || []) fn(payload);
}

// ---------- API ----------
export class ApiError extends Error {
  constructor(status, code, details) {
    super(code);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// In the standalone demo the "server" runs inside the page: requests go to this transport instead of fetch.
export const DEMO = !!globalThis.FARHA_DEMO;

export async function api(method, path, body, { headers = {}, raw: rawBody = false } = {}) {
  if (globalThis.FARHA_TRANSPORT) {
    const h = { ...headers };
    if (method !== 'GET') h['X-Requested-With'] = 'farha';
    if (body !== undefined && !rawBody) h['Content-Type'] = 'application/json';
    let r;
    try {
      r = await globalThis.FARHA_TRANSPORT(method, path, body === undefined ? undefined : rawBody ? body : JSON.stringify(body), h);
    } catch {
      throw new ApiError(0, 'network');
    }
    if (r.status >= 400) throw new ApiError(r.status, r.data?.error || 'server_error', r.data?.details);
    return r.data;
  }
  const opts = { method, headers: { ...headers }, credentials: 'same-origin' };
  if (method !== 'GET') opts.headers['X-Requested-With'] = 'farha';
  if (body !== undefined) {
    if (rawBody) {
      opts.body = body;
    } else {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
  }
  let res;
  try {
    res = await fetch(path, opts);
  } catch {
    throw new ApiError(0, 'network');
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty */
  }
  if (!res.ok) throw new ApiError(res.status, data?.error || 'server_error', data?.details);
  return data;
}

// ---------- Local storage (fault tolerant) ----------
export const storage = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, v) {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      /* private mode / quota */
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  },
};

// ---------- Project store ----------
export function emptyProject() {
  return {
    eventType: '',
    eventOther: '',
    date: '',
    flexibleDate: false,
    city: 'Tanger',
    venue: '',
    guests: 0,
    notes: '',
    budget: null,
    style: { theme: '', palette: '', ambiance: '', decor: '', colorsNote: '', inspirations: [] },
    items: [],
    step: 1,
  };
}

const CURRENT = 'mf_current';
const DEVICE_PROJECTS = 'mf_device_projects';

export const project = {
  id: null,
  token: null,
  data: emptyProject(),
  saving: false,
  savedAt: null,
  error: null,
  _timer: null,

  load() {
    const cur = storage.get(CURRENT, null);
    if (cur && cur.data) {
      this.id = cur.id || null;
      this.token = cur.token || null;
      this.data = { ...emptyProject(), ...cur.data, style: { ...emptyProject().style, ...(cur.data.style || {}) } };
    }
  },
  persistLocal() {
    storage.set(CURRENT, { id: this.id, token: this.token, data: this.data });
  },
  update(patch, { silent = false } = {}) {
    this.data = { ...this.data, ...patch };
    this.persistLocal();
    if (!silent) emit('project', this.data);
    this.scheduleSave();
  },
  updateStyle(patch) {
    this.update({ style: { ...this.data.style, ...patch } });
  },
  scheduleSave(delay = 900) {
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.save(), delay);
  },
  async save() {
    clearTimeout(this._timer);
    this.saving = true;
    emit('save-state');
    try {
      if (this.id) {
        await api('PUT', `/api/projects/${this.id}`, { data: this.data, lang: state.lang }, { headers: this.headers() });
      } else {
        const p = await api('POST', '/api/projects', { data: this.data, lang: state.lang });
        this.id = p.id;
        this.token = p.token;
        rememberDeviceProject(p.id, p.token);
      }
      this.persistLocal();
      this.savedAt = Date.now();
      this.error = null;
    } catch (e) {
      if (e.status === 403 || e.status === 404) {
        // Project no longer reachable (deleted or other account): start a fresh server copy.
        this.id = null;
        this.token = null;
        this.persistLocal();
      }
      this.error = e;
    } finally {
      this.saving = false;
      emit('save-state');
    }
  },
  headers() {
    return this.token ? { 'X-Project-Token': this.token } : {};
  },
  reset() {
    this.id = null;
    this.token = null;
    this.data = emptyProject();
    this.persistLocal();
    emit('project', this.data);
  },
  adopt(p, token = null) {
    this.id = p.id;
    this.token = token;
    this.data = { ...emptyProject(), ...p.data };
    this.persistLocal();
    emit('project', this.data);
  },
  estimate() {
    return state.catalog ? estimate(this.data, state.catalog) : null;
  },
};

export function rememberDeviceProject(id, token) {
  const list = storage.get(DEVICE_PROJECTS, []).filter((x) => x.id !== id);
  list.unshift({ id, token, at: Date.now() });
  storage.set(DEVICE_PROJECTS, list.slice(0, 20));
}
export const deviceProjects = () => storage.get(DEVICE_PROJECTS, []);
export function tokenFor(id) {
  return deviceProjects().find((x) => x.id === id)?.token || (project.id === id ? project.token : null);
}

// ---------- Favourites (inspirations) ----------
export const favs = {
  list() {
    return storage.get('mf_favs', []);
  },
  has(id) {
    return this.list().includes(id);
  },
  async toggle(id) {
    const list = this.list();
    const on = !list.includes(id);
    storage.set('mf_favs', on ? [id, ...list] : list.filter((x) => x !== id));
    if (state.user) {
      try {
        await api(on ? 'PUT' : 'DELETE', `/api/me/inspirations/${id}`);
      } catch {
        /* kept locally */
      }
    }
    emit('favs');
    return on;
  },
  async sync() {
    if (!state.user) return;
    try {
      const remote = await api('GET', '/api/me/inspirations');
      const local = this.list();
      for (const id of local) if (!remote.includes(id)) await api('PUT', `/api/me/inspirations/${id}`).catch(() => {});
      storage.set('mf_favs', [...new Set([...remote, ...local])]);
      emit('favs');
    } catch {
      /* offline */
    }
  },
};

// ---------- Misc ----------
export function debounce(fn, ms) {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
}

// Demo mode keeps the current path in memory and shows only its first segment as #name in the address bar.
let virtualUrl = null;
export function currentUrl() {
  if (!DEMO) return { pathname: location.pathname, search: location.search };
  if (!virtualUrl) {
    const h = location.hash.slice(1);
    virtualUrl = new URL('/' + (/^[a-z-]+$/.test(h) ? h : ''), 'http://demo');
  }
  return { pathname: virtualUrl.pathname, search: virtualUrl.search };
}

export function replaceUrl(path) {
  if (DEMO) {
    virtualUrl = new URL(path, 'http://demo');
    return;
  }
  history.replaceState({}, '', path);
}

export function navigate(path) {
  if (DEMO) {
    virtualUrl = new URL(path, 'http://demo');
    try {
      history.replaceState(null, '', '#' + (virtualUrl.pathname.slice(1).split('/')[0] || 'accueil'));
    } catch {
      /* sandboxed frame */
    }
  } else if (location.pathname + location.search !== path) history.pushState({}, '', path);
  emit('navigate', path);
}

export function formatDate(ts, lang) {
  const locale = { fr: 'fr-FR', ar: 'ar-MA', dar: 'ar-MA', en: 'en-GB' }[lang] || 'fr-FR';
  const d = typeof ts === 'string' ? new Date(ts + 'T12:00:00') : new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', numberingSystem: 'latn' });
}

export function formatDateTime(ts, lang) {
  const locale = { fr: 'fr-FR', ar: 'ar-MA', dar: 'ar-MA', en: 'en-GB' }[lang] || 'fr-FR';
  return new Date(ts).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short', numberingSystem: 'latn' });
}

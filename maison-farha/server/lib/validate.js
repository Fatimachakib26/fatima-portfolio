import { bad } from './http.js';

export const LANGS = ['fr', 'ar', 'dar', 'en'];

export function str(v, field, { max = 500, required = false, min = 0 } = {}) {
  if (v === undefined || v === null || v === '') {
    if (required) throw bad('required', { field });
    return '';
  }
  if (typeof v !== 'string' && typeof v !== 'number') throw bad('invalid', { field });
  const s = String(v).trim();
  if (required && !s) throw bad('required', { field });
  if (s.length > max) throw bad('too_long', { field, max });
  if (s.length < min) throw bad('too_short', { field, min });
  return s;
}

export function num(v, field, { min = -Infinity, max = Infinity, required = false, integer = false } = {}) {
  if (v === undefined || v === null || v === '') {
    if (required) throw bad('required', { field });
    return null;
  }
  const n = Number(v);
  if (!Number.isFinite(n)) throw bad('invalid', { field });
  if (integer && !Number.isInteger(n)) throw bad('invalid', { field });
  if (n < min || n > max) throw bad('out_of_range', { field, min, max });
  return n;
}

export function bool(v) {
  return v === true || v === 1 || v === '1' || v === 'true';
}

export function oneOf(v, field, allowed, { required = true } = {}) {
  if ((v === undefined || v === null || v === '') && !required) return null;
  if (!allowed.includes(v)) throw bad('invalid', { field, allowed });
  return v;
}

export function email(v, field = 'email', { required = false } = {}) {
  const s = str(v, field, { max: 200, required });
  if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) throw bad('invalid_email', { field });
  return s.toLowerCase();
}

export function phone(v, field = 'phone', { required = false } = {}) {
  const s = str(v, field, { max: 30, required });
  if (s && !/^\+?[0-9 ().-]{6,25}$/.test(s)) throw bad('invalid_phone', { field });
  return s;
}

// Multilingual text: { fr, ar, dar, en } — French is the reference language.
export function i18n(v, field, { required = false, max = 2000 } = {}) {
  if (v === undefined || v === null) v = {};
  if (typeof v === 'string') v = { fr: v };
  if (typeof v !== 'object' || Array.isArray(v)) throw bad('invalid', { field });
  const out = {};
  for (const l of LANGS) {
    const s = str(v[l], `${field}.${l}`, { max });
    if (s) out[l] = s;
  }
  if (required && !out.fr) throw bad('required', { field: `${field}.fr` });
  return out;
}

export function slug(v, field = 'slug') {
  const s = str(v, field, { max: 80, required: true }).toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)) throw bad('invalid_slug', { field });
  return s;
}

export function slugify(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70) || 'element';
}

export function stringList(v, field, { max = 50, itemMax = 80 } = {}) {
  if (v === undefined || v === null || v === '') return [];
  if (!Array.isArray(v)) throw bad('invalid', { field });
  if (v.length > max) throw bad('too_many', { field });
  return v.map((x, i) => str(x, `${field}[${i}]`, { max: itemMax })).filter(Boolean);
}

export function imageUrl(v, field = 'image') {
  const s = str(v, field, { max: 300 });
  if (s && !/^\/uploads\/[a-zA-Z0-9._-]+$/.test(s) && !/^https:\/\/[^\s"'<>]+$/.test(s)) {
    throw bad('invalid_image', { field });
  }
  return s;
}

export function hexColor(v, field) {
  const s = str(v, field, { max: 9 });
  if (s && !/^#[0-9a-fA-F]{3,8}$/.test(s)) throw bad('invalid_color', { field });
  return s;
}

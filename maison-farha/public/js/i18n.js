import fr from './locales/fr.js';
import en from './locales/en.js';
import ar from './locales/ar.js';
import dar from './locales/dar.js';
import { state, storage, emit } from './core.js';
import { formatMoney } from '/shared/pricing.js';

const DICTS = { fr, en, ar, dar };
export const LANGS = [
  { code: 'fr', label: 'Français', short: 'FR', dir: 'ltr', htmlLang: 'fr' },
  { code: 'ar', label: 'العربية', short: 'ع', dir: 'rtl', htmlLang: 'ar' },
  { code: 'dar', label: 'الدارجة', short: 'دارجة', dir: 'rtl', htmlLang: 'ar-MA' },
  { code: 'en', label: 'English', short: 'EN', dir: 'ltr', htmlLang: 'en' },
];

export function t(key, vars) {
  const s = DICTS[state.lang]?.[key] ?? DICTS.fr[key];
  if (s === undefined) return key;
  const v = { currency: state.config?.settings?.currency || 'MAD', ...(vars || {}) };
  return s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
}

// Picks the current language from a multilingual content object, falling back to French.
export function L(obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[state.lang] || obj.fr || obj.en || '';
}

export const isRtl = () => LANGS.find((l) => l.code === state.lang)?.dir === 'rtl';

export function initLang() {
  const saved = storage.get('mf_lang', null);
  const fromUrl = new URLSearchParams(location.search).get('lang');
  let lang = fromUrl || saved;
  if (!DICTS[lang]) {
    const nav = (navigator.language || 'fr').toLowerCase();
    lang = nav.startsWith('ar') ? 'ar' : nav.startsWith('en') ? 'en' : 'fr';
  }
  applyLang(lang, { silent: true });
}

export function applyLang(lang, { silent = false } = {}) {
  if (!DICTS[lang]) return;
  state.lang = lang;
  storage.set('mf_lang', lang);
  const meta = LANGS.find((l) => l.code === lang);
  document.documentElement.lang = meta.htmlLang;
  document.documentElement.dir = meta.dir;
  if (!silent) emit('lang', lang);
}

export const money = (n) => formatMoney(n, state.lang, state.config.settings.currency || 'MAD');

export function priceLabel(svc) {
  if (svc.price === null || svc.price === undefined) return t('price.toConfirm');
  const unit = L(svc.unit);
  if (svc.pricing_mode === 'per_guest') return t('price.perGuest', { price: money(svc.price) });
  if (svc.pricing_mode === 'per_unit') return t('price.perUnit', { price: money(svc.price), unit: unit || t('price.unit') });
  return t('price.fixed', { price: money(svc.price) });
}

export function errorMessage(err) {
  const code = err?.code || 'server_error';
  const key = `error.${code}`;
  const msg = t(key);
  return msg === key ? t('error.generic') : msg;
}

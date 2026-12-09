// Icons, provisional visuals and live product previews (pure SVG, no external assets).
import { raw, esc } from './core.js';
import { t } from './i18n.js';

const P = {
  flower: '<circle cx="12" cy="10" r="2.2"/><path d="M12 7.8c0-2.4 1.2-3.8 2.6-3.8s2.2 1.6 1.4 3.2M14.2 10c2.4 0 3.8 1.2 3.8 2.6s-1.6 2.2-3.2 1.4M12 12.2c0 2.4-1.2 3.8-2.6 3.8S7.2 14.4 8 12.8M9.8 10C7.4 10 6 8.8 6 7.4S7.6 5.2 9.2 6M12 12.5V21M12 17c1.6-1.6 3.4-2 5-1.6"/>',
  tray: '<path d="M3 17h18M5 17a7 7 0 0 1 14 0M12 8V6M10.5 6h3M4 20h16"/>',
  cake: '<path d="M4 21h16M5 21v-6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6M5 17c1.2 1 2.3 1 3.5 0s2.3-1 3.5 0 2.3 1 3.5 0 2.3-1 3.5 0M8 13V9M12 13V9M16 13V9M8 6.5c0-.8.6-1.5 0-2.5M12 6.5c0-.8.6-1.5 0-2.5M16 6.5c0-.8.6-1.5 0-2.5"/>',
  gift: '<rect x="4" y="9" width="16" height="12" rx="1.5"/><path d="M3 9h18v-3H3zM12 6v15M12 6c-1.5-3-5-3-5-1s3 1 5 1M12 6c1.5-3 5-3 5-1s-3 1-5 1"/>',
  brush: '<path d="M14 4l6 6-8.5 8.5a3 3 0 0 1-2 .9H6v-3.5a3 3 0 0 1 .9-2zM12 6l6 6M6 19.5 4 21"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4M8 13h2M12 13h2M8 16.5h2"/>',
  baby: '<circle cx="12" cy="9" r="4.5"/><path d="M10.5 8.5h.01M13.5 8.5h.01M10.8 11c.7.5 1.7.5 2.4 0M12 4.5c0-1 .8-1.5 1.5-1M6 21c.8-3.5 3.2-5.5 6-5.5s5.2 2 6 5.5"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"/>',
  ring: '<circle cx="12" cy="15" r="5.5"/><path d="M9.5 9.8 8 6l2-2.5h4L16 6l-1.5 3.8M10 3.5 12 6l2-2.5"/>',
  moon: '<path d="M19 15.5A8 8 0 0 1 8.5 5a8 8 0 1 0 10.5 10.5z"/><path d="M16 4.5v3M14.5 6h3"/>',
  henna: '<path d="M8 21v-8.5a1.5 1.5 0 0 1 3 0V11a1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0v4.5a4.5 4.5 0 0 1-4.5 4.5H8zM8 15l-1.6-1.8a1.6 1.6 0 0 0-2.4 2.1L8 21"/><circle cx="12.5" cy="16.5" r="1.2"/><path d="M11 5a1.5 1.5 0 1 1 3 0c0 1.5-1.5 2.5-1.5 2.5S11 6.5 11 5z"/>',
  cup: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3.5c0 1 1 1.5 0 2.5M12 3.5c0 1 1 1.5 0 2.5M3 21h15"/>',
  glass: '<path d="M7 3h10l-1 7a4 4 0 0 1-8 0zM12 14v6M8.5 21h7M7.6 7h8.8"/>',
  home: '<path d="M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-5h4v5"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7zM5.5 16l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z"/>',
  whatsapp: '<path d="M4 20l1.2-3.6A8 8 0 1 1 8 19z"/><path d="M9 8.5c0 3.5 2.5 6.5 6.2 6.9l1-1.4-2-1-1 .8c-1-.4-2-1.3-2.4-2.4l.8-1-1-2-1.4 1z"/>',
  chat: '<path d="M4 5.5h16v10H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c1-4 4-6 7.5-6s6.5 2 7.5 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8.5 8.5"/>',
  send: '<path d="M4 12 20 4l-6 16-2.5-6.5z"/><path d="M11.5 13.5 20 4"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.4-1.3-1.6-1.3-2.8 0-1 .8-1.5 1.8-1.5H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>',
  wallet: '<path d="M4 7.5V18a2 2 0 0 0 2 2h13v-4M4 7.5A2.5 2.5 0 0 1 6.5 5H17v2.5H6.5M4 7.5h15v4"/><path d="M15 11.5h6v4.5h-6a2.2 2.2 0 0 1 0-4.5z"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  logout: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.7-3.4 3.3-5.5 6.5-5.5s5.8 2.1 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.9.8 3.1 2.6 3.5 5.2"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>',
};

export function icon(name, { size = 20, cls = '' } = {}) {
  const d = P[name] || P.sparkle;
  return raw(
    `<svg class="ic ${esc(cls)}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
  );
}

export function logoMark(size = 34) {
  return raw(`<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="22.5" fill="none" stroke="currentColor" stroke-width="1"/>
    <circle cx="24" cy="24" r="19" fill="none" stroke="currentColor" stroke-width=".6" stroke-dasharray="1 2.4"/>
    <text x="24" y="31" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="22" font-style="italic" fill="currentColor">F</text>
  </svg>`);
}

const DEFAULT_COLORS = ['#EBCFC8', '#F6EEDF', '#C9A961'];

// Elegant provisional visual used until a real photo is uploaded by the admin.
export function placeholder({ colors = DEFAULT_COLORS, iconName = 'sparkle', label = true, seed = 0, ratio = '4/3' } = {}) {
  const c = colors.length >= 2 ? colors : DEFAULT_COLORS;
  const [a, b, d = c[0]] = c;
  const rot = (seed * 47) % 360;
  return raw(`<div class="ph" style="aspect-ratio:${esc(ratio)};background:
      radial-gradient(circle at ${20 + ((seed * 13) % 60)}% 30%, ${esc(b)} 0, transparent 55%),
      radial-gradient(circle at 80% ${60 + ((seed * 7) % 30)}%, ${esc(d)}55 0, transparent 50%),
      linear-gradient(${rot}deg, ${esc(a)}, ${esc(b)})">
      <svg class="ph-arch" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M20 100V45a30 30 0 0 1 60 0v55" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".7"/></svg>
      <span class="ph-icon">${icon(iconName, { size: 34 })}</span>
      ${label ? `<span class="ph-label">${esc(t('common.provisionalVisual'))}</span>` : ''}
    </div>`);
}

export function mediaOr(image, opts) {
  if (image) {
    return raw(`<div class="media" style="aspect-ratio:${esc(opts?.ratio || '4/3')}"><img src="${esc(image)}" alt="" loading="lazy"></div>`);
  }
  return placeholder(opts);
}

// ---- Live product previews (predefined models, no free-form editor) ----
const darken = (hex, amt = 0.12) => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * (1 - amt))));
  return `#${[f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
const txt = (s, max) => esc(String(s || '').slice(0, max));

export function cakePreview({ tiers = 1, color = '#F6EEDF', name = '', message = '' } = {}) {
  const tiersN = Math.min(3, Math.max(1, tiers));
  const widths = [150, 116, 84];
  let y = 176;
  let layers = '';
  for (let i = 0; i < tiersN; i++) {
    const w = widths[i];
    const h = 44;
    y -= h;
    const x = 110 - w / 2;
    layers += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${esc(color)}" stroke="${darken(color, 0.18)}" stroke-width="1"/>
      <path d="M${x} ${y + 10} q ${w / 8} 10 ${w / 4} 0 t ${w / 4} 0 t ${w / 4} 0 t ${w / 4} 0" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="3"/>
      <circle cx="${x + 8}" cy="${y + h - 6}" r="1.6" fill="#C9A961"/><circle cx="${x + w - 8}" cy="${y + h - 6}" r="1.6" fill="#C9A961"/>`;
  }
  const topY = y;
  return raw(`<svg class="preview-svg" viewBox="0 0 220 230" role="img" aria-label="${esc(t('custom.previewAlt'))}">
    <ellipse cx="110" cy="196" rx="96" ry="10" fill="#000" opacity=".06"/>
    <rect x="26" y="176" width="168" height="10" rx="5" fill="#E9DCC3"/>
    <path d="M70 186 L110 214 L150 186" fill="none" stroke="#D8C7A6" stroke-width="2"/>
    ${layers}
    <g transform="translate(110 ${topY - 8})"><path d="M-8 0 q 8 -14 16 0 q -8 6 -16 0z" fill="#E4B7AE"/><path d="M0 -2 v -14" stroke="#9FAF94" stroke-width="1.5"/></g>
    ${name ? `<text x="110" y="${Math.min(170, topY + 28)}" text-anchor="middle" class="pv-name">${txt(name, 16)}</text>` : ''}
    ${message ? `<text x="110" y="224" text-anchor="middle" class="pv-msg">${txt(message, 34)}</text>` : ''}
  </svg>`);
}

const SHAPES = {
  round: '<circle cx="80" cy="80" r="58"/>',
  heart: '<path d="M80 136s-58-34-58-76a30 30 0 0 1 58-12 30 30 0 0 1 58 12c0 42-58 76-58 76z"/>',
  star: '<path d="M80 18l17 38 41 4-31 27 9 41-36-21-36 21 9-41-31-27 41-4z"/>',
  cloud: '<path d="M44 124a28 28 0 0 1-4-56 36 36 0 0 1 68-12 26 26 0 0 1 16 50 22 22 0 0 1-12 18z"/>',
};

export function cookiePreview({ shape = 'round', color = '#EBCFC8', name = '', date = '' } = {}) {
  const s = SHAPES[shape] || SHAPES.round;
  return raw(`<svg class="preview-svg" viewBox="0 0 160 160" role="img" aria-label="${esc(t('custom.previewAlt'))}">
    <g fill="#E2C49A" transform="translate(3 4)">${s}</g>
    <g fill="${esc(color)}" stroke="${darken(color, 0.2)}" stroke-width="1.5">${s}</g>
    <g fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="2" stroke-dasharray="2 5" transform="translate(80 80) scale(.86) translate(-80 -80)">${s}</g>
    ${name ? `<text x="80" y="${date ? 80 : 88}" text-anchor="middle" class="pv-name">${txt(name, 12)}</text>` : ''}
    ${date ? `<text x="80" y="104" text-anchor="middle" class="pv-msg">${txt(date, 14)}</text>` : ''}
  </svg>`);
}

export function giftPreview({ packaging = 'box', color = '#F6EEDF', ribbon = '#C9A961', label = '', gift = '' } = {}) {
  let body;
  if (packaging === 'pouch') {
    body = `<path d="M50 70 q30 -14 60 0 l8 72 q-38 10 -76 0z" fill="${esc(color)}" fill-opacity=".85" stroke="${darken(color, 0.2)}"/>
      <path d="M48 74 q32 10 64 0" fill="none" stroke="${esc(ribbon)}" stroke-width="5"/>`;
  } else {
    const clear = packaging === 'clear';
    body = `<rect x="40" y="70" width="80" height="70" rx="4" fill="${clear ? '#ffffff' : esc(color)}" fill-opacity="${clear ? '.35' : '1'}" stroke="${darken(color, 0.25)}"/>
      ${clear ? `<circle cx="66" cy="112" r="9" fill="${esc(color)}"/><circle cx="90" cy="118" r="9" fill="${esc(color)}"/><circle cx="78" cy="100" r="9" fill="${esc(color)}"/>` : ''}
      <rect x="36" y="60" width="88" height="16" rx="3" fill="${clear ? '#ffffff' : darken(color, 0.06)}" fill-opacity="${clear ? '.5' : '1'}" stroke="${darken(color, 0.25)}"/>
      <rect x="75" y="60" width="10" height="80" fill="${esc(ribbon)}"/>`;
  }
  return raw(`<svg class="preview-svg" viewBox="0 0 160 170" role="img" aria-label="${esc(t('custom.previewAlt'))}">
    <ellipse cx="80" cy="150" rx="52" ry="7" fill="#000" opacity=".06"/>
    ${body}
    <path d="M80 62 c-14 -22 -34 -10 -14 0 M80 62 c14 -22 34 -10 14 0" fill="none" stroke="${esc(ribbon)}" stroke-width="4" stroke-linecap="round"/>
    <g transform="translate(100 88) rotate(-12)"><rect x="0" y="0" width="46" height="22" rx="3" fill="#FFFDF9" stroke="#D8C7A6"/><circle cx="5" cy="11" r="2" fill="#D8C7A6"/>
      <text x="26" y="15" text-anchor="middle" class="pv-tag">${txt(label || gift, 10)}</text></g>
  </svg>`);
}

// Builds the preview of a configured item from its option choices (roles / tokens).
export function itemPreview(svc, item) {
  if (!svc?.preview) return '';
  const by = {};
  for (const o of svc.options || []) {
    const v = item.options?.[o.id];
    if (v === undefined || v === '') continue;
    if (o.type === 'choice') {
      const val = o.values.find((x) => x.id === Number(v));
      if (val) by[o.role] = val;
    } else by[o.role] = v;
  }
  if (svc.preview === 'cake') {
    const tok = by.model?.token || 'tiers-1';
    return cakePreview({ tiers: Number(tok.split('-')[1]) || 1, color: by.color?.swatch || '#F6EEDF', name: by.name, message: by.message });
  }
  if (svc.preview === 'cookie') {
    return cookiePreview({ shape: by.shape?.token, color: by.color?.swatch || '#EBCFC8', name: by.name, date: by.date });
  }
  if (svc.preview === 'gift') {
    return giftPreview({
      packaging: by.packaging?.token,
      color: by.color?.swatch || '#F6EEDF',
      ribbon: by.ribbon?.swatch || '#C9A961',
      label: by.label,
    });
  }
  return '';
}

// Administration dashboard. Internal back-office: interface in French (content is edited in 4 languages).
import { html, raw, state, api, emit, formatDateTime, DEMO } from '../core.js';
import { money } from '../i18n.js';
import { icon, mediaOr } from '../visuals.js';
import { modal, closeModal, toast, formToObject, showFormError, statusChip, confirmDialog } from '../ui.js';
import { refreshSession } from '../app.js';

const STATUSES = [
  ['new', 'Nouvelle demande'],
  ['reviewing', 'En cours d’étude'],
  ['quote_sent', 'Devis envoyé'],
  ['awaiting', 'En attente de confirmation'],
  ['confirmed', 'Confirmé'],
  ['done', 'Terminé'],
  ['cancelled', 'Annulé'],
];
const LANG_LABELS = { fr: 'Français', ar: 'العربية', dar: 'الدارجة', en: 'English' };
const MODES = { fixed: 'Forfait', per_guest: 'Par invité', per_unit: 'Par unité' };
const fr = (o) => (o && (o.fr || o.en)) || '';
const parse = (s, f) => {
  if (typeof s !== 'string') return s ?? f;
  try {
    return JSON.parse(s);
  } catch {
    return f;
  }
};

let root;
let section = 'dashboard';
let cat = null; // admin catalogue (includes inactive)
let stats = null;
let filters = { status: '', q: '' };

async function loadCatalog() {
  cat = await api('GET', '/api/admin/catalog');
}
async function refreshPublicCatalog() {
  state.catalog = await api('GET', '/api/catalog');
}

// ---------- Generic form builder ----------
function i18nInputs(name, value = {}, { area = false, required = false } = {}) {
  return html`<div class="i18n-fields">${Object.entries(LANG_LABELS).map(([l, label]) => {
    const dir = l === 'ar' || l === 'dar' ? 'rtl' : 'ltr';
    const id = `f-${name}-${l}`;
    const v = value?.[l] || '';
    return html`<div class="field"><label for="${id}">${label}${required && l === 'fr' ? ' *' : ''}</label>
      ${area
        ? html`<textarea id="${id}" name="${name}.${l}" dir="${dir}" style="min-height:80px">${v}</textarea>`
        : html`<input id="${id}" name="${name}.${l}" dir="${dir}" value="${v}">`}</div>`;
  })}</div>`;
}

function imageInput(name, value) {
  return html`<div class="field"><span class="label">Image</span>
    <div class="img-field">
      <div class="preview" data-img-preview="${name}">${value ? raw(`<img src="${value.replace(/"/g, '')}" alt="">`) : mediaOr('', { ratio: '4/3', label: false })}</div>
      <input type="hidden" name="${name}" value="${value || ''}">
      <label class="btn btn-sm btn-outline">${icon('image', { size: 16 })} Téléverser<input type="file" accept="image/jpeg,image/png,image/webp" data-upload="${name}" hidden></label>
      ${value ? html`<button type="button" class="btn btn-sm btn-ghost" data-clear-img="${name}">Retirer</button>` : ''}
    </div><span class="hint">JPEG, PNG ou WebP, 6 Mo max. Sans image, un visuel provisoire est affiché.</span></div>`;
}

function field(spec, value) {
  const id = `f-${spec.key}`;
  const req = spec.required ? ' *' : '';
  switch (spec.type) {
    case 'i18n':
      return html`<fieldset class="fieldset"><legend>${spec.label}${req}</legend>${i18nInputs(spec.key, value, { required: spec.required })}</fieldset>`;
    case 'i18nArea':
      return html`<fieldset class="fieldset"><legend>${spec.label}${req}</legend>${i18nInputs(spec.key, value, { area: true, required: spec.required })}</fieldset>`;
    case 'select':
      return html`<div class="field"><label for="${id}">${spec.label}${req}</label><select id="${id}" name="${spec.key}">
        ${spec.options.map(([v, l]) => html`<option value="${v}" ${String(value ?? '') === String(v) ? raw('selected') : ''}>${l}</option>`)}</select>
        ${spec.hint ? html`<span class="hint">${spec.hint}</span>` : ''}</div>`;
    case 'bool':
      return html`<label class="check" style="margin-bottom:16px"><input type="checkbox" name="${spec.key}" ${value ? raw('checked') : ''}> ${spec.label}</label>`;
    case 'image':
      return imageInput(spec.key, value);
    case 'multi':
      return html`<fieldset class="fieldset"><legend>${spec.label}</legend><div style="display:flex;flex-wrap:wrap;gap:6px 16px;padding-bottom:12px">
        ${spec.options.map(([v, l]) => html`<label class="check"><input type="checkbox" data-multi="${spec.key}" value="${v}" ${(value || []).includes(v) ? raw('checked') : ''}> ${l}</label>`)}
      </div></fieldset>`;
    case 'textarea':
      return html`<div class="field"><label for="${id}">${spec.label}${req}</label><textarea id="${id}" name="${spec.key}">${value ?? ''}</textarea>${spec.hint ? html`<span class="hint">${spec.hint}</span>` : ''}</div>`;
    default:
      return html`<div class="field"><label for="${id}">${spec.label}${req}</label>
        <input id="${id}" name="${spec.key}" type="${spec.type || 'text'}" ${spec.step ? raw(`step="${spec.step}"`) : ''} value="${value ?? ''}" ${spec.placeholder ? raw(`placeholder="${spec.placeholder}"`) : ''}>
        ${spec.hint ? html`<span class="hint">${spec.hint}</span>` : ''}</div>`;
  }
}

function collect(form, specs) {
  const raw0 = formToObject(form);
  const out = {};
  for (const s of specs) {
    if (s.type === 'i18n' || s.type === 'i18nArea') {
      out[s.key] = {};
      for (const l of Object.keys(LANG_LABELS)) out[s.key][l] = raw0[`${s.key}.${l}`] || '';
    } else if (s.type === 'bool') out[s.key] = !!raw0[s.key];
    else if (s.type === 'multi') out[s.key] = [...form.querySelectorAll(`[data-multi="${s.key}"]:checked`)].map((x) => x.value);
    else if (s.type === 'number' || s.nullableNumber) out[s.key] = raw0[s.key] === '' ? null : Number(raw0[s.key]);
    else if (s.type === 'colors') out[s.key] = String(raw0[s.key] || '').split(/[\s,]+/).filter(Boolean);
    else out[s.key] = raw0[s.key];
  }
  return out;
}

function bindUploads(form) {
  form.addEventListener('change', async (e) => {
    const name = e.target.dataset?.upload;
    if (!name) return;
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) return toast('Image trop lourde (6 Mo max).', 'error');
    try {
      const { url } = await api('POST', '/api/admin/uploads', file, { raw: true, headers: { 'Content-Type': file.type } });
      form.querySelector(`input[type=hidden][name="${name}"]`).value = url;
      form.querySelector(`[data-img-preview="${name}"]`).innerHTML = `<img src="${url}" alt="">`;
      toast('Image téléversée.', 'success');
    } catch (err) {
      toast(err.code === 'unsupported_image_type' || err.code === 'invalid_image' ? 'Format d’image non accepté.' : 'Échec du téléversement.', 'error');
    }
  });
  form.addEventListener('click', (e) => {
    const n = e.target.closest('[data-clear-img]')?.dataset.clearImg;
    if (!n) return;
    form.querySelector(`input[type=hidden][name="${n}"]`).value = '';
    form.querySelector(`[data-img-preview="${n}"]`).innerHTML = String(mediaOr('', { ratio: '4/3', label: false }));
  });
}

function openEntityForm({ entity, title, specs, row = {}, after, extra = '' }) {
  const isNew = !row.id;
  const m = modal(
    html`<form id="entity-form" novalidate>${specs.map((s) => field(s, s.get ? s.get(row) : row[s.key]))}
      ${raw(String(extra))}
      <div class="actions" style="margin-top:10px">
        <button class="btn btn-primary" type="submit">${isNew ? 'Créer' : 'Enregistrer'}</button>
        <button class="btn btn-ghost" type="button" data-close>Annuler</button>
        ${!isNew && entity !== 'services' && entity !== 'categories' ? html`<button class="btn btn-danger" type="button" data-delete style="margin-inline-start:auto">${icon('trash', { size: 16 })} Supprimer</button>` : ''}
      </div></form>`,
    { title, wide: true }
  );
  const form = m.querySelector('#entity-form');
  bindUploads(form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = collect(form, specs);
    try {
      const saved = isNew ? await api('POST', `/api/admin/${entity}`, body) : await api('PUT', `/api/admin/${entity}/${row.id}`, body);
      await after?.(saved, form);
      closeModal();
      toast('Enregistré.', 'success');
      await afterChange();
    } catch (err) {
      const f = err.details?.field;
      if (f && f.includes('.')) err.details.field = f; // i18n names match input names (name.fr)
      showFormError(form, err);
    }
  });
  form.querySelector('[data-delete]')?.addEventListener('click', async () => {
    if (!(await confirmDialog('Supprimer définitivement cet élément ?', { ok: 'Supprimer', cancel: 'Annuler' }))) return;
    try {
      await api('DELETE', `/api/admin/${entity}/${row.id}`);
      closeModal();
      toast('Supprimé.', 'success');
      await afterChange();
    } catch (err) {
      showFormError(form, err);
    }
  });
  return m;
}

async function afterChange() {
  await Promise.all([loadCatalog(), refreshPublicCatalog()]);
  stats = await api('GET', '/api/admin/stats');
  renderSection();
}

// ---------- Entity specs ----------
const catOptions = () => cat.categories.map((c) => [c.id, fr(c.name)]);
const eventOptions = () => cat.eventTypes.map((e) => [e.slug, fr(e.name)]);
const styleOptions = (kind) => cat.styles.filter((s) => s.kind === kind).map((s) => [s.slug, fr(s.name)]);

const SPECS = {
  categories: () => [
    { key: 'name', label: 'Nom', type: 'i18n', required: true },
    { key: 'description', label: 'Description', type: 'i18nArea' },
    { key: 'icon', label: 'Pictogramme', type: 'select', options: ICONS },
    { key: 'image', type: 'image' },
    { key: 'sort', label: 'Ordre d’affichage', type: 'number' },
    { key: 'active', label: 'Active (visible sur le site)', type: 'bool' },
  ],
  services: () => [
    { key: 'category_id', label: 'Catégorie', type: 'select', options: catOptions(), required: true },
    { key: 'name', label: 'Nom', type: 'i18n', required: true },
    { key: 'description', label: 'Description', type: 'i18nArea' },
    { key: 'pricing_mode', label: 'Mode de tarification', type: 'select', options: Object.entries(MODES) },
    { key: 'price', label: 'Tarif (MAD) — laisser vide pour « Prix à confirmer »', type: 'number', step: '0.01', hint: 'Le prix s’applique par invité ou par unité selon le mode choisi.' },
    { key: 'unit', label: 'Unité (pour le mode « par unité »)', type: 'i18n' },
    { key: 'min_qty', label: 'Quantité minimale', type: 'number' },
    { key: 'default_qty', label: 'Quantité proposée par défaut', type: 'number' },
    { key: 'family', label: 'Famille (prestations interchangeables)', hint: 'Deux prestations de même famille peuvent se remplacer (ex. « fleurs » : naturelles / artificielles). Utilisé pour les suggestions budget.' },
    { key: 'level', label: 'Niveau', type: 'select', options: [[1, '1 — Essentiel'], [2, '2 — Signature'], [3, '3 — Prestige']] },
    { key: 'provider', label: 'Réalisée par', type: 'select', options: [['maison', 'Maison Farha'], ['partner', 'Un partenaire']] },
    { key: 'partner_id', label: 'Partenaire (interne, jamais affiché)', type: 'select', options: [['', '—'], ...cat.partners.map((p) => [p.id, p.name])] },
    { key: 'preview', label: 'Aperçu visuel de personnalisation', type: 'select', options: [['', 'Aucun'], ['cake', 'Gâteau'], ['cookie', 'Sablé'], ['gift', 'Cadeau invité']] },
    { key: 'image', type: 'image' },
    { key: 'sort', label: 'Ordre', type: 'number' },
    { key: 'active', label: 'Active (proposée aux clientes)', type: 'bool' },
  ],
  event_types: () => [
    { key: 'name', label: 'Nom', type: 'i18n', required: true },
    { key: 'description', label: 'Description', type: 'i18nArea' },
    { key: 'icon', label: 'Pictogramme', type: 'select', options: ICONS },
    { key: 'sort', label: 'Ordre', type: 'number' },
    { key: 'active', label: 'Actif', type: 'bool' },
  ],
  styles: () => [
    { key: 'kind', label: 'Type', type: 'select', options: [['theme', 'Thème'], ['palette', 'Palette de couleurs'], ['ambiance', 'Ambiance'], ['decor', 'Style de décoration']] },
    { key: 'name', label: 'Nom', type: 'i18n', required: true },
    { key: 'colors', label: 'Couleurs (palettes) — codes hex séparés par des virgules', type: 'colors', get: (r) => parse(r.colors, []).join(', '), placeholder: '#EBCFC8, #F6EEDF, #C9A961' },
    { key: 'sort', label: 'Ordre', type: 'number' },
    { key: 'active', label: 'Actif', type: 'bool' },
  ],
  inspirations: () => [
    { key: 'title', label: 'Titre', type: 'i18n', required: true },
    { key: 'description', label: 'Description', type: 'i18nArea' },
    { key: 'image', type: 'image' },
    { key: 'event_types', label: 'Événements', type: 'multi', options: eventOptions(), get: (r) => parse(r.event_types, []) },
    { key: 'themes', label: 'Thèmes', type: 'multi', options: styleOptions('theme'), get: (r) => parse(r.themes, []) },
    { key: 'palette', label: 'Palette', type: 'select', options: [['', '—'], ...styleOptions('palette')] },
    { key: 'sort', label: 'Ordre', type: 'number' },
    { key: 'active', label: 'Active', type: 'bool' },
  ],
  packs: () => [
    { key: 'name', label: 'Nom', type: 'i18n', required: true },
    { key: 'description', label: 'Description', type: 'i18nArea' },
    { key: 'price', label: 'Prix du pack (MAD) — vide = somme des prestations', type: 'number', step: '0.01' },
    { key: 'event_types', label: 'Proposé pour', type: 'multi', options: eventOptions(), get: (r) => parse(r.event_types, []) },
    { key: 'image', type: 'image' },
    { key: 'sort', label: 'Ordre', type: 'number' },
    { key: 'active', label: 'Actif', type: 'bool' },
  ],
  partners: () => [
    { key: 'name', label: 'Nom', required: true },
    { key: 'specialty', label: 'Spécialité' },
    { key: 'phone', label: 'Téléphone' },
    { key: 'email', label: 'E-mail', type: 'email' },
    { key: 'notes', label: 'Notes internes', type: 'textarea' },
    { key: 'active', label: 'Actif', type: 'bool' },
  ],
  faqs: () => [
    { key: 'question', label: 'Question', type: 'i18n', required: true },
    { key: 'answer', label: 'Réponse', type: 'i18nArea', required: true },
    { key: 'keywords', label: 'Mots-clés (aident l’assistant à trouver la réponse)', hint: 'Dans toutes les langues, séparés par des espaces.' },
    { key: 'sort', label: 'Ordre', type: 'number' },
    { key: 'active', label: 'Active', type: 'bool' },
  ],
};
const ICONS = ['flower', 'tray', 'cake', 'gift', 'brush', 'calendar', 'baby', 'heart', 'ring', 'moon', 'henna', 'cup', 'glass', 'home', 'sparkle'].map((i) => [i, i]);

// ---------- Sections ----------
const NAV = [
  ['dashboard', 'Tableau de bord', 'home'],
  ['quotes', 'Demandes de devis', 'send'],
  ['projects', 'Projets clients', 'list'],
  ['clients', 'Clientes', 'people'],
  ['contacts', 'Messages', 'chat'],
  ['services', 'Prestations & tarifs', 'wallet'],
  ['categories', 'Catégories', 'flower'],
  ['packs', 'Packs', 'gift'],
  ['inspirations', 'Inspirations', 'image'],
  ['event_types', 'Événements', 'calendar'],
  ['styles', 'Styles & couleurs', 'palette'],
  ['partners', 'Partenaires', 'people'],
  ['faqs', 'FAQ assistant', 'chat'],
  ['settings', 'Paramètres', 'edit'],
];

function warnings() {
  const w = [];
  if (!stats.whatsappConfigured) w.push('Le numéro WhatsApp n’est pas encore renseigné (Paramètres). Le bouton WhatsApp affiche un message d’attente.');
  if (!stats.contactConfigured) w.push('Aucun e-mail ni téléphone de contact public n’est renseigné (Paramètres).');
  if (stats.servicesWithoutPrice) w.push(`${stats.servicesWithoutPrice} prestation(s) active(s) sans tarif : elles s’affichent « Prix à confirmer » et ne sont pas incluses dans les estimations.`);
  return w.map((x) => html`<div class="warn-banner">${icon('info')} <span>${x}</span></div>`);
}

async function dashboard() {
  const quotes = (await api('GET', '/api/admin/quotes')).slice(0, 6);
  const q = stats.quotes;
  return html`<h1>Tableau de bord</h1>${warnings()}
    <div class="kpis">
      <div class="kpi"><div class="v">${q.new}</div><div class="l">Nouvelles demandes</div></div>
      <div class="kpi"><div class="v">${q.reviewing + q.quote_sent + q.awaiting}</div><div class="l">Demandes en cours</div></div>
      <div class="kpi"><div class="v">${q.confirmed}</div><div class="l">Confirmées</div></div>
      <div class="kpi"><div class="v">${stats.projects}</div><div class="l">Projets créés</div></div>
      <div class="kpi"><div class="v">${stats.clients}</div><div class="l">Comptes clientes</div></div>
      <div class="kpi"><div class="v">${stats.newContacts}</div><div class="l">Messages non traités</div></div>
    </div>
    <h2 style="font-size:1.5rem">Dernières demandes</h2>
    ${quotesTable(quotes)}`;
}

function quotesTable(list) {
  if (!list.length) return html`<div class="empty"><p>Aucune demande pour le moment.</p></div>`;
  const ev = (slug) => fr(cat.eventTypes.find((e) => e.slug === slug)?.name) || '—';
  return html`<div class="table-wrap"><table class="data"><thead><tr><th>Réf.</th><th>Cliente</th><th>Événement</th><th>Date</th><th>Invités</th><th>Estimation</th><th>Statut</th><th>Reçue</th></tr></thead>
    <tbody>${list.map(
      (r) => html`<tr class="clickable" data-quote="${r.id}" tabindex="0"><td><strong>${r.ref}</strong></td><td>${r.name}<br><span class="small muted">${r.phone || r.email}</span></td>
        <td>${ev(r.eventType)}</td><td>${r.date || '—'}</td><td>${r.guests || '—'}</td>
        <td>${r.total ? money(r.total) : '—'}${r.complete ? '' : html`<br><span class="small muted">+ à confirmer</span>`}</td>
        <td>${statusChip(r.status)}</td><td class="small">${formatDateTime(r.created_at, 'fr')}</td></tr>`
    )}</tbody></table></div>`;
}

async function quotesSection() {
  const qs = new URLSearchParams();
  if (filters.status) qs.set('status', filters.status);
  if (filters.q) qs.set('q', filters.q);
  const list = await api('GET', `/api/admin/quotes?${qs}`);
  return html`<h1>Demandes de devis</h1>
    <div class="admin-toolbar"><div class="left">
      <select data-filter="status" aria-label="Filtrer par statut"><option value="">Tous les statuts</option>
        ${STATUSES.map(([v, l]) => html`<option value="${v}" ${filters.status === v ? raw('selected') : ''}>${l} (${stats.quotes[v]})</option>`)}</select>
      <input type="search" data-filter="q" placeholder="Réf., nom, téléphone, e-mail" value="${filters.q}" aria-label="Rechercher">
    </div></div>
    ${quotesTable(list)}`;
}

function recapHtml(snap, est) {
  const ev = fr(cat.eventTypes.find((e) => e.slug === snap.eventType)?.name) || snap.eventOther || '—';
  const sty = (k) => fr(cat.styles.find((s) => s.kind === k && s.slug === snap.style?.[k])?.name) || '—';
  const insp = (snap.style?.inspirations || []).map((id) => fr(cat.inspirations.find((i) => i.id === id)?.title)).filter(Boolean);
  return html`<dl class="recap">
    <div class="recap-row"><dt>Événement</dt><dd>${ev}</dd><span></span></div>
    <div class="recap-row"><dt>Date</dt><dd>${snap.date || 'Non précisée'}${snap.flexibleDate ? ' (flexible)' : ''}</dd><span></span></div>
    <div class="recap-row"><dt>Lieu</dt><dd>${[snap.city, snap.venue].filter(Boolean).join(', ') || '—'}</dd><span></span></div>
    <div class="recap-row"><dt>Invités</dt><dd>${snap.guests || '—'}</dd><span></span></div>
    <div class="recap-row"><dt>Budget indiqué</dt><dd>${snap.budget ? money(snap.budget) : 'Non précisé'}</dd><span></span></div>
    <div class="recap-row"><dt>Style</dt><dd>Thème : ${sty('theme')} · Palette : ${sty('palette')} · Ambiance : ${sty('ambiance')} · Déco : ${sty('decor')}${snap.style?.colorsNote ? ` · Couleurs : ${snap.style.colorsNote}` : ''}${insp.length ? html`<br><span class="small muted">Inspirations : ${insp.join(', ')}</span>` : ''}</dd><span></span></div>
    <div class="recap-row"><dt>Prestations</dt><dd><ul style="margin:0;padding-inline-start:18px">${(snap.items || []).map((it, i) => {
      const line = est.lines?.[i] || {};
      const opts = Object.entries(it.optionsReadable || {}).map(([k, v]) => `${k} : ${v}`);
      return html`<li>${it.name}${line.mode === 'per_unit' ? ` × ${it.qty}` : ''} — ${line.total === null || line.total === undefined ? html`<em>à confirmer</em>` : money(line.total)}${line.status === 'partial' ? ' + option à chiffrer' : ''}
        ${opts.length ? html`<br><span class="small muted">${opts.join(' · ')}</span>` : ''}</li>`;
    })}</ul></dd><span></span></div>
    <div class="recap-row"><dt>Estimation</dt><dd><strong>${money(est.total || 0)}</strong>${est.pendingCount ? ` + ${est.pendingCount} élément(s) à chiffrer` : ''}</dd><span></span></div>
    ${snap.notes ? html`<div class="recap-row"><dt>Précisions</dt><dd style="white-space:pre-wrap">${snap.notes}</dd><span></span></div>` : ''}
  </dl>`;
}

async function openQuote(id) {
  const q = await api('GET', `/api/admin/quotes/${id}`);
  const phoneDigits = (q.phone || '').replace(/[^0-9]/g, '');
  const m = modal(
    html`<div class="admin-toolbar"><div>${statusChip(q.status)} <span class="small muted">Reçue le ${formatDateTime(q.created_at, 'fr')}</span></div>
        <label class="small">Statut :
          <select id="q-status">${STATUSES.map(([v, l]) => html`<option value="${v}" ${q.status === v ? raw('selected') : ''}>${l}</option>`)}</select></label></div>
      <div class="card" style="margin-bottom:16px"><div class="card-body">
        <h3 style="margin-bottom:4px">${q.name}</h3>
        <div class="small">${q.phone ? html`${icon('chat', { size: 14 })} <a href="tel:${q.phone.replace(/\s/g, '')}">${q.phone}</a> ` : ''}
          ${q.email ? html` · <a href="mailto:${q.email}">${q.email}</a>` : ''}
          ${phoneDigits ? html` · <a href="https://wa.me/${phoneDigits}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div>
        <div class="small muted">Contact préféré : ${{ whatsapp: 'WhatsApp', phone: 'Téléphone', email: 'E-mail' }[q.contact_pref]} · Langue : ${LANG_LABELS[q.lang] || q.lang}${q.client ? ` · Compte : ${q.client.email}` : ' · Sans compte'}</div>
        ${q.message ? html`<p style="margin-top:10px;white-space:pre-wrap">${q.message}</p>` : ''}
      </div></div>
      ${recapHtml(q.snapshot, q.estimate)}
      <h3>Échanges et notes</h3>
      <div class="thread">${q.messages.length
        ? q.messages.map(
            (msg) => html`<div class="msg ${msg.internal ? 'msg-internal' : `msg-${msg.author}`}">${msg.body}<small>${msg.internal ? 'Note interne' : msg.author === 'admin' ? 'Réponse visible par la cliente' : 'Message de la cliente'} · ${msg.author_name || ''} ${formatDateTime(msg.created_at, 'fr')}</small></div>`
          )
        : html`<p class="small muted">Aucun échange pour le moment.</p>`}</div>
      <form id="q-msg" novalidate>
        <div class="field"><label for="q-body">Ajouter</label><textarea id="q-body" name="body" required maxlength="5000"></textarea></div>
        <div class="actions"><label class="check"><input type="checkbox" name="internal" checked> Note interne (non visible par la cliente)</label>
          <button class="btn btn-primary btn-sm" type="submit">Ajouter</button></div>
      </form>`,
    { title: `Demande ${q.ref}`, wide: true }
  );
  m.querySelector('#q-status').addEventListener('change', async (e) => {
    await api('PATCH', `/api/admin/quotes/${id}`, { status: e.target.value });
    toast('Statut mis à jour.', 'success');
    stats = await api('GET', '/api/admin/stats');
    renderSection();
    openQuote(id);
  });
  m.querySelector('#q-msg').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('POST', `/api/admin/quotes/${id}/messages`, formToObject(e.target));
      openQuote(id);
    } catch (err) {
      showFormError(e.target, err);
    }
  });
}

async function projectsSection() {
  const list = await api('GET', '/api/admin/projects');
  const ev = (slug) => fr(cat.eventTypes.find((e) => e.slug === slug)?.name) || '—';
  return html`<h1>Projets clients</h1><p class="muted">Tous les projets créés avec le configurateur, y compris ceux sans demande de devis.</p>
    ${list.length
      ? html`<div class="table-wrap"><table class="data"><thead><tr><th>#</th><th>Événement</th><th>Cliente</th><th>Invités</th><th>Prestations</th><th>Estimation</th><th>Étape</th><th>Devis</th><th>Mis à jour</th></tr></thead><tbody>
        ${list.map((p) => html`<tr class="clickable" data-project="${p.id}" tabindex="0"><td>${p.id}</td><td>${ev(p.eventType)}</td><td>${p.user_email || html`<span class="muted">Anonyme</span>`}</td>
          <td>${p.guests || '—'}</td><td>${p.items}</td><td>${p.total ? money(p.total) : '—'}</td><td>${p.step}/9</td><td>${p.quotes}</td><td class="small">${formatDateTime(p.updated_at, 'fr')}</td></tr>`)}
      </tbody></table></div>`
      : html`<div class="empty"><p>Aucun projet.</p></div>`}`;
}

async function openProject(id) {
  const p = await api('GET', `/api/admin/projects/${id}`);
  const snap = {
    ...p.data,
    items: (p.data.items || []).map((it) => {
      const s = cat.services.find((x) => x.id === it.serviceId);
      const opts = {};
      for (const o of s?.options || []) {
        const v = it.options?.[o.id];
        if (v === undefined || v === '') continue;
        opts[fr(o.label)] = o.type === 'choice' ? fr(o.values.find((x) => x.id === Number(v))?.label) : v;
      }
      return { ...it, name: fr(s?.name) || `#${it.serviceId}`, optionsReadable: opts };
    }),
  };
  modal(
    html`<p class="small muted">Créé le ${formatDateTime(p.created_at, 'fr')} · ${p.user ? `Compte : ${p.user.name} (${p.user.email})` : 'Projet anonyme'}</p>
      ${recapHtml(snap, p.estimate)}
      ${p.quotes.length ? html`<p>Demandes : ${p.quotes.map((q) => html`<button class="link-btn" data-quote="${q.id}">${q.ref}</button> `)}</p>` : html`<p class="muted">Aucune demande de devis envoyée.</p>`}`,
    { title: `Projet #${p.id}`, wide: true }
  ).addEventListener('click', (e) => {
    const b = e.target.closest('[data-quote]');
    if (b) openQuote(Number(b.dataset.quote));
  });
}

async function clientsSection() {
  const list = await api('GET', '/api/admin/clients');
  return html`<h1>Clientes</h1>${list.length
    ? html`<div class="table-wrap"><table class="data"><thead><tr><th>Nom</th><th>E-mail</th><th>Téléphone</th><th>Projets</th><th>Demandes</th><th>Inscription</th></tr></thead><tbody>
      ${list.map((u) => html`<tr><td>${u.name}</td><td><a href="mailto:${u.email}">${u.email}</a></td><td>${u.phone || '—'}</td><td>${u.projects}</td><td>${u.quotes}</td><td class="small">${formatDateTime(u.created_at, 'fr')}</td></tr>`)}
    </tbody></table></div>`
    : html`<div class="empty"><p>Aucun compte client pour le moment.</p></div>`}`;
}

async function contactsSection() {
  const list = await api('GET', '/api/admin/contacts');
  return html`<h1>Messages du formulaire de contact</h1>${list.length
    ? list.map(
        (c) => html`<div class="list-card" style="display:block">
          <div class="admin-toolbar" style="margin-bottom:6px"><h3>${c.name}${c.subject ? ` — ${c.subject}` : ''}</h3>
            <span class="chip ${c.status === 'new' ? 'status-new' : 'status-done'}">${c.status === 'new' ? 'Nouveau' : 'Traité'}</span></div>
          <div class="small muted">${formatDateTime(c.created_at, 'fr')} · ${c.phone ? html`<a href="tel:${c.phone}">${c.phone}</a>` : ''} ${c.email ? html`<a href="mailto:${c.email}">${c.email}</a>` : ''} · ${LANG_LABELS[c.lang] || ''}</div>
          <p style="white-space:pre-wrap;margin:10px 0">${c.message}</p>
          <button class="btn btn-sm btn-outline" data-contact="${c.id}" data-status="${c.status === 'new' ? 'handled' : 'new'}">${c.status === 'new' ? 'Marquer comme traité' : 'Marquer comme nouveau'}</button>
        </div>`
      )
    : html`<div class="empty"><p>Aucun message.</p></div>`}`;
}

function servicesSection() {
  return html`<div class="admin-toolbar"><h1 style="margin:0">Prestations & tarifs</h1>
      <button class="btn btn-primary btn-sm" data-new="services">${icon('plus', { size: 16 })} Nouvelle prestation</button></div>
    <p class="muted">Renseignez ici les tarifs. Un tarif vide s’affiche « Prix à confirmer » et n’est jamais estimé. Cliquez sur une ligne pour modifier la prestation et ses options de personnalisation.</p>
    ${stats.servicesWithoutPrice ? html`<div class="warn-banner">${icon('info')} ${stats.servicesWithoutPrice} prestation(s) active(s) sans tarif.</div>` : ''}
    ${cat.categories.map((c) => {
      const svcs = cat.services.filter((s) => s.category_id === c.id);
      return html`<h2 style="font-size:1.35rem;margin-top:26px">${fr(c.name)} ${c.active ? '' : html`<span class="chip">Inactive</span>`}</h2>
        <div class="table-wrap"><table class="data"><thead><tr><th></th><th>Prestation</th><th>Mode</th><th>Tarif</th><th>Famille / niveau</th><th>Par</th><th>Options</th><th>Statut</th></tr></thead><tbody>
        ${svcs.map((s) => html`<tr class="clickable ${s.active ? '' : 'inactive'}" data-edit-service="${s.id}" tabindex="0">
          <td><div class="thumb">${mediaOr(s.image, { ratio: '4/3', label: false, iconName: c.icon })}</div></td>
          <td><strong>${fr(s.name)}</strong></td><td>${MODES[s.pricing_mode]}${s.pricing_mode === 'per_unit' ? ` (${fr(s.unit)}, min ${s.min_qty})` : ''}</td>
          <td>${s.price === null ? html`<span class="chip status-new">À renseigner</span>` : money(s.price)}</td>
          <td class="small">${s.family || '—'} · ${s.level}</td><td class="small">${s.provider === 'partner' ? 'Partenaire' : 'Maison Farha'}</td>
          <td>${s.options.length}</td><td>${s.active ? 'Active' : 'Désactivée'}</td></tr>`)}
        </tbody></table></div>`;
    })}`;
}

function optionsEditor(svc) {
  if (!svc.id) return '';
  return html`<h3 style="margin-top:10px">Options de personnalisation</h3>
    <p class="small muted">Modèles prédéfinis proposés à la cliente. Le supplément vide signifie « non chiffré » : si l’option influence le prix, la ligne sera marquée « à confirmer ».</p>
    <div id="opts">${svc.options.map(
      (o) => html`<div class="opt-admin" data-opt-id="${o.id}">
        <div class="admin-toolbar" style="margin-bottom:6px"><strong>${fr(o.label)}</strong>
          <span class="small muted">${{ choice: 'Choix', text: 'Texte libre', date: 'Date' }[o.type]}${o.affects_price ? ' · influence le prix' : ''}${o.required ? ' · obligatoire' : ''}</span>
          <span class="actions"><button type="button" class="btn btn-sm btn-ghost" data-edit-opt="${o.id}">Modifier</button>${o.type === 'choice' ? html`<button type="button" class="btn btn-sm btn-ghost" data-add-val="${o.id}">+ Valeur</button>` : ''}</span></div>
        ${o.values.map(
          (v) => html`<div class="row ${v.active ? '' : 'inactive'}">${v.swatch ? html`<span class="sw" style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${v.swatch}"></span>` : ''}
            <span style="min-width:140px">${fr(v.label)}</span>
            <label class="small">Supplément <input type="number" step="0.01" value="${v.price_delta ?? ''}" data-val-delta="${v.id}" placeholder="non chiffré"></label>
            <button type="button" class="btn btn-sm btn-ghost" data-edit-val="${v.id}" data-opt="${o.id}">Modifier</button></div>`
        )}
      </div>`
    )}</div>
    <button type="button" class="btn btn-sm btn-outline" data-add-opt="${svc.id}">${icon('plus', { size: 14 })} Ajouter une option</button>`;
}

function openService(row) {
  const svc = row.id ? cat.services.find((s) => s.id === row.id) : row;
  const m = openEntityForm({
    entity: 'services',
    title: row.id ? `Modifier : ${fr(svc.name)}` : 'Nouvelle prestation',
    specs: SPECS.services(),
    row: row.id ? { ...svc, partner_id: svc.partner_id ?? '' } : { pricing_mode: 'fixed', level: 2, provider: 'maison', min_qty: 1, default_qty: 1, active: true, ...row },
    extra: optionsEditor(svc),
  });
  m.addEventListener('change', async (e) => {
    const id = e.target.dataset.valDelta;
    if (!id) return;
    try {
      await api('PUT', `/api/admin/values/${id}`, { price_delta: e.target.value === '' ? null : Number(e.target.value) });
      toast('Supplément enregistré.', 'success');
      await loadCatalog();
      await refreshPublicCatalog();
    } catch (err) {
      toast('Valeur invalide.', 'error');
    }
  });
  m.addEventListener('click', (e) => {
    const b = (s) => e.target.closest(s);
    let x;
    if ((x = b('[data-add-opt]'))) return openOption({ service_id: svc.id, type: 'choice' }, svc);
    if ((x = b('[data-edit-opt]'))) return openOption(svc.options.find((o) => o.id === Number(x.dataset.editOpt)), svc);
    if ((x = b('[data-add-val]'))) return openValue({ option_id: Number(x.dataset.addVal), active: true }, svc);
    if ((x = b('[data-edit-val]'))) {
      const o = svc.options.find((op) => op.id === Number(x.dataset.opt));
      return openValue({ ...o.values.find((v) => v.id === Number(x.dataset.editVal)), option_id: o.id }, svc);
    }
  });
}

function openOption(o, svc) {
  openEntityForm({
    entity: 'options',
    title: o.id ? 'Modifier l’option' : 'Nouvelle option',
    row: o,
    specs: [
      { key: 'service_id', label: 'Prestation', type: 'select', options: [[svc.id, fr(svc.name)]] },
      { key: 'label', label: 'Libellé', type: 'i18n', required: true },
      { key: 'type', label: 'Type', type: 'select', options: [['choice', 'Choix parmi des modèles'], ['text', 'Texte libre (prénom, message…)'], ['date', 'Date']] },
      { key: 'role', label: 'Rôle dans l’aperçu', type: 'select', options: [['', 'Aucun'], ['model', 'Modèle (gâteau : étages)'], ['size', 'Taille'], ['flavor', 'Parfum'], ['color', 'Couleur'], ['shape', 'Forme'], ['name', 'Prénom'], ['message', 'Message'], ['date', 'Date'], ['gift', 'Type de cadeau'], ['packaging', 'Emballage'], ['ribbon', 'Ruban'], ['label', 'Étiquette']] },
      { key: 'affects_price', label: 'Cette option influence le prix', type: 'bool' },
      { key: 'required', label: 'Choix obligatoire', type: 'bool' },
      { key: 'max_length', label: 'Longueur max. (texte)', type: 'number' },
      { key: 'sort', label: 'Ordre', type: 'number' },
    ],
    after: () => setTimeout(() => openService({ id: svc.id }), 50),
  });
}

function openValue(v, svc) {
  openEntityForm({
    entity: 'values',
    title: v.id ? 'Modifier la valeur' : 'Nouvelle valeur',
    row: v,
    specs: [
      { key: 'option_id', label: 'Option', type: 'select', options: svc.options.map((o) => [o.id, fr(o.label)]) },
      { key: 'label', label: 'Libellé', type: 'i18n', required: true },
      { key: 'price_delta', label: 'Supplément (MAD) — vide = non chiffré', type: 'number', step: '0.01' },
      { key: 'swatch', label: 'Couleur d’aperçu (hex)', placeholder: '#EBCFC8' },
      { key: 'token', label: 'Code d’aperçu (ex. tiers-2, heart, box)', hint: 'Utilisé par l’aperçu visuel : tiers-1/2/3, round/heart/star/cloud, pouch/box/clear.' },
      { key: 'sort', label: 'Ordre', type: 'number' },
      { key: 'active', label: 'Active', type: 'bool' },
    ],
    after: () => setTimeout(() => openService({ id: svc.id }), 50),
  });
}

function simpleList(entity, title, rows, cols, { lead = '' } = {}) {
  return html`<div class="admin-toolbar"><h1 style="margin:0">${title}</h1>
      <button class="btn btn-primary btn-sm" data-new="${entity}">${icon('plus', { size: 16 })} Ajouter</button></div>
    ${lead ? html`<p class="muted">${lead}</p>` : ''}
    ${rows.length
      ? html`<div class="table-wrap"><table class="data"><thead><tr>${cols.map(([h]) => html`<th>${h}</th>`)}</tr></thead><tbody>
        ${rows.map((r) => html`<tr class="clickable ${r.active === false || r.active === 0 ? 'inactive' : ''}" data-edit="${entity}" data-id="${r.id}" tabindex="0">${cols.map(([, fn]) => html`<td>${fn(r)}</td>`)}</tr>`)}
      </tbody></table></div>`
      : html`<div class="empty"><p>Aucun élément.</p></div>`}`;
}

const yes = (r) => (r.active ? 'Actif' : 'Inactif');

async function settingsSection() {
  const s = await api('GET', '/api/admin/settings');
  return html`<h1>Paramètres</h1>
    <form id="settings-form" class="card" style="max-width:640px" novalidate><div class="card-body" style="padding:26px">
      <div class="field"><label for="s-wa">Numéro WhatsApp (format international, chiffres uniquement)</label><input id="s-wa" name="whatsapp_number" value="${s.whatsapp_number}" placeholder="2126XXXXXXXX">
        <span class="hint">Ex. 2126… sans « + » ni espaces. Laisser vide tant que le numéro n’est pas défini.</span></div>
      <div class="field"><label for="s-email">E-mail de contact public</label><input id="s-email" name="contact_email" type="email" value="${s.contact_email}"></div>
      <div class="field"><label for="s-phone">Téléphone public</label><input id="s-phone" name="contact_phone" value="${s.contact_phone}"></div>
      <div class="field"><label for="s-ig">Lien Instagram (https://…)</label><input id="s-ig" name="instagram_url" value="${s.instagram_url}"></div>
      <div class="field"><label for="s-addr">Adresse affichée</label><input id="s-addr" name="address" value="${s.address}"></div>
      <div class="field"><label for="s-cur">Devise</label><select id="s-cur" name="currency">${['MAD', 'EUR', 'USD'].map((c) => html`<option ${s.currency === c ? raw('selected') : ''}>${c}</option>`)}</select></div>
      <fieldset class="fieldset"><legend>Farha Assistant</legend>
        <label class="check" style="margin-bottom:10px"><input type="checkbox" name="assistant_ai_enabled" ${s.assistant_ai_enabled === '1' ? raw('checked') : ''}> Utiliser le mode IA pour les questions libres (si une clé est configurée sur le serveur)</label>
        <p class="hint">État de la clé IA côté serveur : <strong>${stats.aiKeyConfigured ? 'configurée' : 'non configurée — seul l’assistant guidé est actif'}</strong>. La clé se définit dans la variable d’environnement ANTHROPIC_API_KEY du serveur, jamais ici.</p>
      </fieldset>
      <button class="btn btn-primary" type="submit">Enregistrer</button>
    </div></form>`;
}

async function renderSection() {
  const nav = html`<nav class="admin-side" aria-label="Administration">${NAV.map(
    ([k, label, ic]) => html`<button data-section="${k}" aria-current="${section === k}">${icon(ic, { size: 18 })} ${label}
      ${k === 'quotes' && stats.quotes.new ? html`<span class="badge-count">${stats.quotes.new}</span>` : ''}
      ${k === 'contacts' && stats.newContacts ? html`<span class="badge-count">${stats.newContacts}</span>` : ''}</button>`
  )}
    <button data-logout>${icon('logout', { size: 18 })} Déconnexion</button></nav>`;
  let body;
  try {
    switch (section) {
      case 'dashboard': body = await dashboard(); break;
      case 'quotes': body = await quotesSection(); break;
      case 'projects': body = await projectsSection(); break;
      case 'clients': body = await clientsSection(); break;
      case 'contacts': body = await contactsSection(); break;
      case 'services': body = servicesSection(); break;
      case 'categories':
        body = simpleList('categories', 'Catégories', cat.categories, [['Nom', (r) => fr(r.name)], ['Prestations', (r) => cat.services.filter((s) => s.category_id === r.id).length], ['Ordre', (r) => r.sort], ['Statut', yes]], { lead: 'Une catégorie contenant des prestations ne peut pas être supprimée : désactivez-la.' });
        break;
      case 'packs':
        body = simpleList('packs', 'Packs', cat.packs, [['Nom', (r) => fr(r.name)], ['Prestations', (r) => r.items.map((i) => fr(cat.services.find((s) => s.id === i.service_id)?.name)).join(', ')], ['Prix', (r) => (r.price === null ? 'Somme des prestations' : money(r.price))], ['Statut', yes]], { lead: 'Les packs sont proposés à l’étape « Propositions » pour les événements choisis. Cliquez pour modifier et composer le pack.' });
        break;
      case 'inspirations':
        body = simpleList('inspirations', 'Inspirations', cat.inspirations, [['', (r) => html`<div class="thumb">${mediaOr(r.image, { ratio: '4/3', label: false, iconName: 'flower', colors: cat.styles.find((s) => s.slug === r.palette)?.colors })}</div>`], ['Titre', (r) => fr(r.title)], ['Événements', (r) => r.event_types.map((s) => fr(cat.eventTypes.find((e) => e.slug === s)?.name)).join(', ')], ['Photo', (r) => (r.image ? 'Oui' : html`<span class="chip">Visuel provisoire</span>`)], ['Statut', yes]]);
        break;
      case 'event_types':
        body = simpleList('event_types', 'Types d’événements', cat.eventTypes, [['Nom', (r) => fr(r.name)], ['Code', (r) => r.slug], ['Ordre', (r) => r.sort], ['Statut', yes]]);
        break;
      case 'styles':
        body = simpleList('styles', 'Styles & couleurs', cat.styles, [['Type', (r) => ({ theme: 'Thème', palette: 'Palette', ambiance: 'Ambiance', decor: 'Décoration' }[r.kind])], ['Nom', (r) => fr(r.name)], ['Couleurs', (r) => html`<span class="swatches">${r.colors.map((c) => html`<span style="background:${c}"></span>`)}</span>`], ['Statut', yes]]);
        break;
      case 'partners':
        body = simpleList('partners', 'Partenaires', cat.partners, [['Nom', (r) => r.name], ['Spécialité', (r) => r.specialty], ['Contact', (r) => [r.phone, r.email].filter(Boolean).join(' · ')], ['Prestations liées', (r) => cat.services.filter((s) => s.partner_id === r.id).map((s) => fr(s.name)).join(', ') || '—'], ['Statut', (r) => (r.active ? 'Actif' : 'Inactif')]], { lead: 'Informations internes, jamais affichées sur le site. Associez un partenaire à une prestation depuis « Prestations & tarifs ».' });
        break;
      case 'faqs':
        body = simpleList('faqs', 'FAQ de Farha Assistant', cat.faqs, [['Question', (r) => fr(r.question)], ['Statut', yes]], { lead: 'L’assistant guidé cherche ses réponses ici (questions fréquentes et mots-clés).' });
        break;
      case 'settings': body = await settingsSection(); break;
      default: body = '';
    }
  } catch (err) {
    body = html`<p class="form-error">Erreur de chargement (${err.code || 'inconnue'}).</p>`;
  }
  root.innerHTML = String(html`<div class="container admin-layout">${nav}<div>${body}</div></div>`);
  emit('rendered');
}

function packItemsEditor(pack) {
  const items = new Map((pack.items || []).map((i) => [i.service_id, i.qty]));
  return html`<fieldset class="fieldset"><legend>Composition du pack</legend>
    ${cat.categories.map((c) => html`<p class="small muted" style="margin:6px 0">${fr(c.name)}</p>
      ${cat.services.filter((s) => s.category_id === c.id).map((s) => html`<label class="check" style="margin-bottom:6px">
        <input type="checkbox" data-pack-svc="${s.id}" ${items.has(s.id) ? raw('checked') : ''}> ${fr(s.name)}
        ${s.pricing_mode === 'per_unit' ? html`<input type="number" min="1" data-pack-qty="${s.id}" value="${items.get(s.id) || s.default_qty}" style="width:80px;min-height:30px;border:1px solid var(--line);border-radius:8px;padding:2px 6px">` : ''}</label>`)}`)}
  </fieldset>`;
}

async function savePackItems(packId, form) {
  const items = [...form.querySelectorAll('[data-pack-svc]:checked')].map((cb) => {
    const id = Number(cb.dataset.packSvc);
    const q = form.querySelector(`[data-pack-qty="${id}"]`);
    return { service_id: id, qty: q ? Number(q.value) || 1 : 1 };
  });
  await api('PUT', `/api/admin/packs/${packId}/items`, { items });
}

function bind() {
  root.addEventListener('click', async (e) => {
    const b = (s) => e.target.closest(s);
    let x;
    if ((x = b('[data-section]'))) {
      section = x.dataset.section;
      return renderSection();
    }
    if (b('[data-logout]')) {
      await api('POST', '/api/auth/logout', {});
      await refreshSession();
      return mountLogin();
    }
    if ((x = b('[data-quote]'))) return openQuote(Number(x.dataset.quote));
    if ((x = b('[data-project]'))) return openProject(Number(x.dataset.project));
    if ((x = b('[data-contact]'))) {
      await api('PATCH', `/api/admin/contacts/${x.dataset.contact}`, { status: x.dataset.status });
      stats = await api('GET', '/api/admin/stats');
      return renderSection();
    }
    if ((x = b('[data-edit-service]'))) return openService({ id: Number(x.dataset.editService) });
    if ((x = b('[data-new]'))) {
      const ent = x.dataset.new;
      if (ent === 'services') return openService({ category_id: cat.categories[0]?.id });
      const defaults = { styles: { kind: 'theme' }, categories: { icon: 'sparkle' }, event_types: { icon: 'sparkle' } }[ent] || {};
      return openEntityForm({
        entity: ent,
        title: 'Ajouter',
        specs: SPECS[ent](),
        row: { active: true, ...defaults },
        extra: ent === 'packs' ? packItemsEditor({}) : '',
        after: ent === 'packs' ? (saved, form) => savePackItems(saved.id, form) : null,
      });
    }
    if ((x = b('[data-edit]'))) {
      const ent = x.dataset.edit;
      const id = Number(x.dataset.id);
      const list = { categories: cat.categories, packs: cat.packs, inspirations: cat.inspirations, event_types: cat.eventTypes, styles: cat.styles, partners: cat.partners, faqs: cat.faqs }[ent];
      const row = list.find((r) => r.id === id);
      return openEntityForm({
        entity: ent,
        title: 'Modifier',
        specs: SPECS[ent](),
        row,
        extra: ent === 'packs' ? packItemsEditor(row) : '',
        after: ent === 'packs' ? (saved, form) => savePackItems(saved.id, form) : null,
      });
    }
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('tr.clickable')) e.target.click();
  });
  root.addEventListener('change', (e) => {
    const k = e.target.dataset.filter;
    if (k === 'status') {
      filters.status = e.target.value;
      renderSection();
    }
  });
  let tmr;
  root.addEventListener('input', (e) => {
    if (e.target.dataset.filter === 'q') {
      clearTimeout(tmr);
      tmr = setTimeout(async () => {
        filters.q = e.target.value;
        await renderSection();
        const inp = root.querySelector('[data-filter="q"]');
        inp?.focus();
        inp?.setSelectionRange(inp.value.length, inp.value.length);
      }, 400);
    }
  });
  root.addEventListener('submit', async (e) => {
    if (e.target.id !== 'settings-form') return;
    e.preventDefault();
    try {
      await api('PUT', '/api/admin/settings', formToObject(e.target));
      state.config = await api('GET', '/api/config');
      stats = await api('GET', '/api/admin/stats');
      toast('Paramètres enregistrés.', 'success');
      renderSection();
    } catch (err) {
      showFormError(e.target, err);
    }
  });
}

function mountLogin() {
  root.innerHTML = String(html`<section class="section"><div class="container"><div class="card auth-box"><div class="card-body" style="padding:32px">
    <span class="eyebrow">Maison Farha</span><h1 style="font-size:2rem">Espace équipe</h1>
    ${state.user && state.user.role !== 'admin' ? html`<div class="alert alert-over">${icon('info')}<span>Ce compte n’a pas accès à l’administration.</span></div>` : ''}
    <form id="admin-login" novalidate>
      <div class="field"><label for="a-email">E-mail</label><input id="a-email" name="email" type="email" required autocomplete="username" value="${DEMO ? 'admin@demo.farha' : ''}"></div>
      <div class="field"><label for="a-pw">Mot de passe</label><input id="a-pw" name="password" type="password" required autocomplete="current-password" value="${DEMO ? 'demo-admin-2026' : ''}"></div>
      <button class="btn btn-primary btn-block" type="submit">Se connecter</button>
    </form>
    ${DEMO
      ? html`<p class="hint" style="margin-top:16px">Démo : identifiants pré-remplis (admin@demo.farha / demo-admin-2026). Les données restent dans ce navigateur.</p>`
      : html`<p class="hint" style="margin-top:16px">Le premier compte administrateur se crée sur le serveur : <code>npm run admin:create -- email motdepasse</code>.</p>`}
  </div></div></div></section>`);
  root.querySelector('#admin-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('POST', '/api/auth/login', formToObject(e.target));
      await refreshSession();
      if (state.user?.role !== 'admin') return mountLogin();
      await start();
    } catch (err) {
      showFormError(e.target, err);
    }
  });
}

async function start() {
  await loadCatalog();
  stats = await api('GET', '/api/admin/stats');
  await renderSection();
}

export default {
  title: () => 'Administration',
  async mount(el) {
    root = el;
    section = 'dashboard';
    bind();
    if (state.user?.role === 'admin') {
      try {
        await start();
        return;
      } catch {
        /* session expired */
      }
    }
    mountLogin();
  },
};

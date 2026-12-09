// "Créer mon événement" — 9-step guided configurator with live budget simulator.
import { html, raw, state, project, api, on, formatDate } from '../core.js';
import { t, L, money, priceLabel } from '../i18n.js';
import { icon, mediaOr, itemPreview } from '../visuals.js';
import { estimate, suggestions, applySuggestion, variants, newItem, packEstimate } from '/shared/pricing.js';
import { toast, modal, closeModal, openWhatsapp, projectRecapText, formToObject, showFormError, whatsappLink } from '../ui.js';

const STEPS = ['event', 'info', 'budget', 'style', 'services', 'custom', 'proposals', 'recap', 'quote'];
const svcById = (id) => state.catalog.services.find((s) => s.id === Number(id));
const styles = (kind) => state.catalog.styles.filter((s) => s.kind === kind);
const eventName = (d) => {
  const ev = state.catalog.eventTypes.find((e) => e.slug === d.eventType);
  return ev ? L(ev.name) : d.eventOther || '—';
};

let root;
let cleanup = [];
let lastQuote = null;

function go(step) {
  const n = Math.min(9, Math.max(1, step));
  project.update({ step: n });
  renderAll();
  root.querySelector('.step-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  root.querySelector('.step-panel h1')?.focus({ preventScroll: true });
}

function canProceed(step) {
  const d = project.data;
  if (step === 1 && !d.eventType) return t('create.err.event');
  if (step === 1 && d.eventType === 'autre' && !d.eventOther.trim()) return t('create.err.eventOther');
  if (step === 2 && !(d.guests > 0)) return t('create.err.guests');
  return null;
}

// ---------- Progress ----------
function progress() {
  const cur = project.data.step;
  return html`<div class="progress">
    <div class="progress-bar" role="progressbar" aria-valuemin="1" aria-valuemax="9" aria-valuenow="${cur}" aria-label="${t('create.progress', { n: cur, total: 9 })}"><span style="width:${(cur / 9) * 100}%"></span></div>
    <div class="progress-steps">
      ${STEPS.map(
        (s, i) => html`<button type="button" data-goto="${i + 1}" class="${i + 1 === cur ? 'current' : i + 1 < cur ? 'done' : ''}" ${i + 1 === cur ? raw('aria-current="step"') : ''}>
          <span class="dot">${i + 1 < cur ? icon('check', { size: 13 }) : i + 1}</span>${t(`create.step.${s}`)}</button>`
      )}
    </div></div>`;
}

function stepHeader(n) {
  const key = STEPS[n - 1];
  return html`<header><span class="eyebrow">${t('create.stepOf', { n, total: 9 })}</span>
    <h1 tabindex="-1" style="font-size:clamp(1.8rem,3.5vw,2.5rem)">${t(`create.${key}.title`)}</h1><p>${t(`create.${key}.lead`)}</p></header>`;
}

function stepNav(n, { nextLabel } = {}) {
  return html`<div class="step-nav">
    ${n > 1 ? html`<button type="button" class="btn btn-ghost" data-prev>${icon('arrowL', { size: 18, cls: 'flip' })} ${t('common.back')}</button>` : html`<span></span>`}
    ${n < 9 ? html`<button type="button" class="btn btn-primary" data-next>${nextLabel || t('common.next')} ${icon('arrowR', { size: 18, cls: 'flip' })}</button>` : ''}
  </div>`;
}

// ---------- Steps ----------
function stepEvent() {
  const d = project.data;
  return html`${stepHeader(1)}
    <div class="choice-grid" role="group" aria-label="${t('create.step.event')}">
      ${state.catalog.eventTypes.map(
        (e) => html`<button type="button" class="choice" data-event="${e.slug}" aria-pressed="${d.eventType === e.slug}">
          <span class="tile-ic">${icon(e.icon, { size: 24 })}</span>${L(e.name)}</button>`
      )}
    </div>
    ${d.eventType === 'autre'
      ? html`<div class="field" style="margin-top:20px"><label for="eventOther">${t('create.event.otherLabel')}</label>
          <input id="eventOther" data-field="eventOther" value="${d.eventOther}" maxlength="80" placeholder="${t('create.event.otherPh')}"></div>`
      : ''}
    ${stepNav(1)}`;
}

function stepInfo() {
  const d = project.data;
  const today = new Date().toISOString().slice(0, 10);
  return html`${stepHeader(2)}
    <div class="form-row">
      <div class="field"><label for="date">${t('create.info.date')}</label>
        <input type="date" id="date" data-field="date" min="${today}" value="${d.date}">
        <label class="check" style="margin-top:6px"><input type="checkbox" data-field="flexibleDate" ${d.flexibleDate ? raw('checked') : ''}> ${t('create.info.flexible')}</label></div>
      <div class="field"><label for="guests">${t('create.info.guests')} *</label>
        <input type="number" id="guests" data-field="guests" min="1" max="5000" inputmode="numeric" value="${d.guests || ''}" placeholder="40" required>
        <span class="hint">${t('create.info.guestsHint')}</span></div>
    </div>
    <div class="form-row">
      <div class="field"><label for="city">${t('create.info.city')}</label><input id="city" data-field="city" maxlength="80" value="${d.city}"></div>
      <div class="field"><label for="venue">${t('create.info.venue')}</label><input id="venue" data-field="venue" maxlength="120" value="${d.venue}" placeholder="${t('create.info.venuePh')}"></div>
    </div>
    <div class="field"><label for="notes">${t('create.info.notes')}</label>
      <textarea id="notes" data-field="notes" maxlength="2000" placeholder="${t('create.info.notesPh')}">${d.notes}</textarea></div>
    ${stepNav(2)}`;
}

function perGuestHint() {
  const d = project.data;
  return d.budget && d.guests ? t('create.budget.perGuest', { amount: money(Math.round(d.budget / d.guests)) }) : '';
}

function stepBudget() {
  const d = project.data;
  return html`${stepHeader(3)}
    <div class="field"><label for="budget">${t('create.budget.label')}</label>
      <div class="budget-input"><input type="number" id="budget" data-field="budget" min="0" step="100" inputmode="numeric" value="${d.budget || ''}" placeholder="—">
      <span class="muted">${state.config.settings.currency || 'MAD'}</span></div>
      <span class="hint" data-perguest>${perGuestHint()}</span>
    </div>
    <label class="check"><input type="checkbox" data-nobudget ${d.budget ? '' : raw('checked')}> ${t('create.budget.unknown')}</label>
    <div class="alert alert-info" style="margin-top:22px">${icon('info')}<span>${t('create.budget.help')}</span></div>
    ${stepNav(3)}`;
}

function stepStyle() {
  const s = project.data.style;
  const group = (kind, ic, render) => html`<div class="style-group"><h3>${icon(ic, { size: 20 })} ${t(`create.style.${kind}`)}</h3>
    <div class="choice-grid">${styles(kind).map(render)}</div></div>`;
  const simple = (kind) => (o) =>
    html`<button type="button" class="choice choice-sm" data-style="${kind}" data-val="${o.slug}" aria-pressed="${s[kind] === o.slug}">${L(o.name)}</button>`;
  const ev = project.data.eventType;
  const insp = state.catalog.inspirations.filter((i) => !ev || i.event_types.includes(ev) || ev === 'autre');
  const list = (insp.length ? insp : state.catalog.inspirations).slice(0, 8);
  return html`${stepHeader(4)}
    ${group('theme', 'sparkle', simple('theme'))}
    ${group('palette', 'palette', (o) => html`<button type="button" class="choice choice-sm" data-style="palette" data-val="${o.slug}" aria-pressed="${s.palette === o.slug}">
      <span class="swatches">${o.colors.map((c) => html`<span style="background:${c}"></span>`)}</span>${L(o.name)}</button>`)}
    <div class="field"><label for="colorsNote">${t('create.style.colorsNote')}</label>
      <input id="colorsNote" data-style-text="colorsNote" maxlength="200" value="${s.colorsNote}" placeholder="${t('create.style.colorsNotePh')}"></div>
    ${group('ambiance', 'heart', simple('ambiance'))}
    ${group('decor', 'flower', simple('decor'))}
    <div class="style-group"><h3>${icon('image', { size: 20 })} ${t('create.style.inspirations')}</h3>
      <p class="muted small">${t('create.style.inspirationsLead')}</p>
      <div class="grid grid-4">
        ${list.map((i, k) => {
          const pal = state.catalog.styles.find((x) => x.kind === 'palette' && x.slug === i.palette);
          const on = s.inspirations.includes(i.id);
          return html`<button type="button" class="card insp-card selectable ${on ? 'selected' : ''}" data-insp="${i.id}" aria-pressed="${on}" style="padding:0;text-align:start;cursor:pointer">
            ${mediaOr(i.image, { colors: pal?.colors, iconName: 'flower', seed: k + 2, ratio: '1/1', label: false })}
            <span class="card-body" style="display:block;padding:10px 12px">${L(i.title)}</span></button>`;
        })}
      </div></div>
    ${stepNav(4)}`;
}

function serviceRow(svc) {
  const item = project.data.items.find((i) => i.serviceId === svc.id);
  const on = !!item;
  return html`<div class="svc-pick ${on ? 'on' : ''}">
    <button type="button" class="toggle" data-toggle="${svc.id}" aria-pressed="${on}" aria-label="${on ? t('create.services.remove') : t('create.services.add')} — ${L(svc.name)}">${on ? icon('check', { size: 16 }) : ''}</button>
    <div class="info"><div class="name">${L(svc.name)}</div><p class="desc">${L(svc.description)}</p></div>
    <div class="right">
      <span class="price ${svc.price === null ? 'tbc' : ''}">${priceLabel(svc)}</span>
      ${svc.provider === 'partner' ? html`<span class="chip chip-blush">${t('services.partner')}</span>` : ''}
      ${on && svc.pricing_mode === 'per_unit' ? qtyControl(svc, item) : ''}
      ${on && svc.pricing_mode === 'per_guest' ? html`<span class="hint">${t('create.services.forGuests', { n: project.data.guests || 0 })}</span>` : ''}
    </div></div>`;
}

function qtyControl(svc, item) {
  return html`<span class="qty" role="group" aria-label="${t('create.services.qty')}">
    <button type="button" data-qty="${svc.id}" data-delta="-1" aria-label="${t('create.services.less')}">${icon('minus', { size: 16 })}</button>
    <input type="number" min="${svc.min_qty}" value="${item.qty}" data-qty-input="${svc.id}" aria-label="${t('create.services.qty')} (${L(svc.unit)})">
    <button type="button" data-qty="${svc.id}" data-delta="1" aria-label="${t('create.services.more')}">${icon('plus', { size: 16 })}</button>
  </span><span class="hint">${L(svc.unit)} · min. ${svc.min_qty}</span>`;
}

function stepServices() {
  const c = state.catalog;
  return html`${stepHeader(5)}
    ${c.categories.map((cat) => {
      const svcs = c.services.filter((s) => s.category_id === cat.id);
      if (!svcs.length) return '';
      const n = svcs.filter((s) => project.data.items.some((i) => i.serviceId === s.id)).length;
      return html`<details class="cat-section" open>
        <summary>${icon(cat.icon, { size: 22 })} ${L(cat.name)} <span class="chip count ${n ? 'chip-gold' : ''}">${t('create.services.selectedCount', { n })}</span></summary>
        <div class="list">${svcs.map(serviceRow)}</div></details>`;
    })}
    ${stepNav(5)}`;
}

function optionControls(svc, item) {
  return (svc.options || []).map((o) => {
    const v = item.options?.[o.id];
    if (o.type === 'choice') {
      return html`<div class="opt-group"><div class="label">${L(o.label)}${o.required ? ' *' : ''}</div>
        <div class="opt-values" role="group" aria-label="${L(o.label)}">
          ${o.values.map(
            (val) => html`<button type="button" class="opt-value" data-opt="${svc.id}:${o.id}:${val.id}" aria-pressed="${Number(v) === val.id}">
              ${val.swatch ? html`<span class="sw" style="background:${val.swatch}"></span>` : ''}${L(val.label)}
              ${val.price_delta ? html`<span class="delta">${val.price_delta > 0 ? '+' : ''}${money(val.price_delta)}</span>` : ''}
              ${val.price_delta === null && o.affects_price ? html`<span class="delta">${t('custom.supplementTbc')}</span>` : ''}
            </button>`
          )}
        </div></div>`;
    }
    return html`<div class="field opt-group"><label for="o${o.id}">${L(o.label)}</label>
      <input id="o${o.id}" data-opt-text="${svc.id}:${o.id}" maxlength="${o.max_length}" value="${v || ''}" ${o.type === 'date' ? raw('type="date"') : ''}></div>`;
  });
}

function stepCustom() {
  const items = project.data.items.map((it) => ({ it, svc: svcById(it.serviceId) })).filter((x) => x.svc);
  const custom = items.filter((x) => x.svc.options.length || x.svc.pricing_mode === 'per_unit');
  return html`${stepHeader(6)}
    ${custom.length
      ? custom.map(
          ({ it, svc }) => html`<div class="custom-item ${svc.preview ? '' : 'no-preview'}" data-item="${svc.id}">
            ${svc.preview ? html`<div class="preview-box" data-preview="${svc.id}">${itemPreview(svc, it)}</div>` : ''}
            <div>
              <h3>${L(svc.name)}</h3>
              <p class="muted small">${priceLabel(svc)}</p>
              ${svc.pricing_mode === 'per_unit' ? html`<div class="opt-group"><div class="label">${t('create.services.qty')}</div>${qtyControl(svc, it)}</div>` : ''}
              ${optionControls(svc, it)}
            </div></div>`
        )
      : html`<div class="empty">${icon('sparkle', { size: 28 })}<p>${items.length ? t('create.custom.nothing') : t('create.custom.noServices')}</p>
          ${items.length ? '' : html`<button class="btn btn-outline" data-goto="5">${t('create.custom.chooseServices')}</button>`}</div>`}
    ${stepNav(6)}`;
}

function itemList(p) {
  return html`<ul>${p.items.map((it) => {
    const s = svcById(it.serviceId);
    return s ? html`<li>${L(s.name)}${s.pricing_mode === 'per_unit' ? ` × ${it.qty}` : ''}</li>` : '';
  })}</ul>`;
}

const totalLabel = (est) =>
  est.lines.length === 0 ? '—' : est.total > 0 ? money(est.total) : t('price.toConfirm');

function stepProposals() {
  const d = project.data;
  const c = state.catalog;
  const v = variants(d, c);
  const sug = suggestions(d, c);
  const packs = c.packs.filter((p) => !d.eventType || p.event_types.includes(d.eventType));
  const sameAs = (a, b) => JSON.stringify(a.project.items) === JSON.stringify(b.project.items);
  const insp = c.inspirations.filter(
    (i) => (d.eventType && i.event_types.includes(d.eventType)) || (d.style.theme && i.themes.includes(d.style.theme)) || (d.style.palette && i.palette === d.style.palette)
  );
  const variantCard = (key, data, current) => html`<div class="variant ${current ? 'current' : ''}">
    <span class="chip ${current ? 'chip-gold' : ''}">${t(`create.proposals.${key}`)}</span>
    <div class="vt">${totalLabel(data.estimate)}</div>
    ${data.estimate.pendingCount ? html`<span class="hint">${t('create.summary.pending', { n: data.estimate.pendingCount })}</span>` : ''}
    ${itemList(data.project)}
    ${current ? '' : html`<button type="button" class="btn btn-sm btn-outline" data-variant="${key}">${t('create.proposals.choose')}</button>`}
  </div>`;
  return html`${stepHeader(7)}
    ${d.items.length
      ? html`<h3>${t('create.proposals.variantsTitle')}</h3><p class="muted small">${t('create.proposals.variantsLead')}</p>
        <div class="variants">
          ${sameAs(v.essential, v.current) ? '' : variantCard('essential', v.essential, false)}
          ${variantCard('current', v.current, true)}
          ${sameAs(v.prestige, v.current) ? '' : variantCard('prestige', v.prestige, false)}
        </div>`
      : html`<div class="empty"><p>${t('create.custom.noServices')}</p><button class="btn btn-outline" data-goto="5">${t('create.custom.chooseServices')}</button></div>`}
    ${sug.items.length
      ? html`<h3 style="margin-top:30px">${t('create.proposals.budgetTitle')}</h3>
        <div class="alert alert-over">${icon('info')}<span>${t('create.summary.over', { amount: money(sug.excess) })}</span></div>
        ${sug.items.map(suggestionRow)}`
      : ''}
    ${packs.length
      ? html`<h3 style="margin-top:30px">${t('create.proposals.packsTitle')}</h3>
        <div class="grid grid-3">${packs.map((p, i) => {
          const pe = packEstimate(p, d, c);
          return html`<div class="card">${mediaOr(p.image, { iconName: 'gift', seed: i + 5, ratio: '16/9', label: false })}
            <div class="card-body"><h3>${L(p.name)}</h3><p class="muted small">${L(p.description)}</p>
            <p class="price ${pe.total ? '' : 'tbc'}">${pe.fixed ? money(pe.total) : pe.total ? t('create.proposals.packFrom', { amount: money(pe.total) }) : t('price.toConfirm')}</p>
            <button type="button" class="btn btn-sm btn-outline" data-pack="${p.id}">${t('create.proposals.usePack')}</button></div></div>`;
        })}</div>`
      : ''}
    ${insp.length
      ? html`<h3 style="margin-top:30px">${t('create.proposals.inspTitle')}</h3>
        <div class="grid grid-4">${insp.slice(0, 4).map((i, k) => {
          const pal = c.styles.find((x) => x.kind === 'palette' && x.slug === i.palette);
          return html`<div class="card">${mediaOr(i.image, { colors: pal?.colors, iconName: 'flower', seed: k + 7, ratio: '1/1' })}<div class="card-body">${L(i.title)}</div></div>`;
        })}</div>`
      : ''}
    ${stepNav(7)}`;
}

function suggestionText(s) {
  const from = svcById(s.fromId);
  if (s.kind === 'swap') return t('create.sug.swap', { from: L(from.name), to: L(svcById(s.toId).name) });
  if (s.kind === 'qty') return t('create.sug.qty', { name: L(from.name), qty: s.qty });
  const opt = from.options.find((o) => o.id === s.optionId);
  const val = opt.values.find((x) => x.id === s.valueId);
  return t('create.sug.option', { name: L(from.name), option: L(opt.label), value: L(val.label) });
}

function suggestionRow(s, i) {
  return html`<div class="suggestion"><span>${suggestionText(s)} — <strong>${t('create.sug.saving', { amount: money(s.saving) })}</strong></span>
    <button type="button" class="btn btn-sm btn-soft" data-apply-sug="${i}">${t('create.sug.apply')}</button></div>`;
}

function recapRows() {
  const d = project.data;
  const c = state.catalog;
  const sty = (k) => L(c.styles.find((s) => s.kind === k && s.slug === d.style[k])?.name) || '—';
  const row = (label, value, step) => html`<div class="recap-row"><dt>${label}</dt><dd>${value}</dd>
    ${step ? html`<button type="button" class="link-btn small" data-goto="${step}">${t('common.edit')}</button>` : html`<span></span>`}</div>`;
  const est = estimate(d, c);
  return html`<dl class="recap">
    ${row(t('recap.event'), eventName(d), 1)}
    ${row(t('recap.date'), d.date ? `${formatDate(d.date, state.lang)}${d.flexibleDate ? ` (${t('create.info.flexibleShort')})` : ''}` : t('common.notSpecified'), 2)}
    ${row(t('recap.place'), [d.city, d.venue].filter(Boolean).join(', ') || t('common.notSpecified'), 2)}
    ${row(t('recap.guests'), d.guests || '—', 2)}
    ${row(t('recap.budget'), d.budget ? money(d.budget) : t('create.budget.unknownShort'), 3)}
    ${row(t('recap.style'), `${sty('theme')} · ${sty('palette')} · ${sty('ambiance')} · ${sty('decor')}${d.style.colorsNote ? ` · ${d.style.colorsNote}` : ''}`, 4)}
    ${row(
      t('recap.services'),
      d.items.length
        ? html`<ul style="margin:0;padding-inline-start:18px">${d.items.map((it, i) => {
            const s = svcById(it.serviceId);
            if (!s) return '';
            const line = est.lines[i];
            const opts = s.options
              .map((o) => {
                const v = it.options?.[o.id];
                if (v === undefined || v === '') return null;
                return `${L(o.label)} : ${o.type === 'choice' ? L(o.values.find((x) => x.id === Number(v))?.label) : v}`;
              })
              .filter(Boolean);
            return html`<li>${L(s.name)}${s.pricing_mode === 'per_unit' ? ` × ${it.qty}` : ''} — <span class="${line.total === null ? 'muted' : 'price'}">${line.total === null ? t('price.toConfirm') : money(line.total)}${line.status === 'partial' ? ` + ${t('custom.supplementTbc')}` : ''}</span>
              ${opts.length ? html`<br><span class="small muted">${opts.join(' · ')}</span>` : ''}</li>`;
          })}</ul>`
        : t('create.recap.noServices'),
      5
    )}
    ${row(t('recap.estimate'), html`<strong class="price">${totalLabel(est)}</strong>${est.pendingCount ? html` <span class="small muted">+ ${t('create.summary.pending', { n: est.pendingCount })}</span>` : ''}`, null)}
    ${d.notes ? row(t('create.info.notes'), d.notes, 2) : ''}
  </dl>`;
}

function stepRecap() {
  return html`${stepHeader(8)}${recapRows()}
    <p class="disclaimer">${icon('info', { size: 16 })}<span>${t('estimate.disclaimer')}</span></p>
    ${stepNav(8, { nextLabel: t('create.recap.toQuote') })}`;
}

function stepQuote() {
  if (lastQuote) return quoteSuccess();
  const u = state.user;
  const d = project.data;
  return html`${stepHeader(9)}
    <form id="quote-form" novalidate>
      <div class="form-row">
        <div class="field"><label for="q-name">${t('form.name')} *</label><input id="q-name" name="name" required maxlength="120" autocomplete="name" value="${u?.name || ''}"></div>
        <div class="field"><label for="q-phone">${t('form.phone')}</label><input id="q-phone" name="phone" type="tel" maxlength="30" autocomplete="tel" value="${u?.phone || ''}" placeholder="+212 6…"></div>
      </div>
      <div class="field"><label for="q-email">${t('form.email')}</label><input id="q-email" name="email" type="email" maxlength="200" autocomplete="email" value="${u?.email || ''}">
        <span class="hint">${t('form.phoneOrEmail')}</span></div>
      <fieldset class="fieldset"><legend>${t('form.contactPref')}</legend>
        ${['whatsapp', 'phone', 'email'].map(
          (v) => html`<label class="check" style="margin-bottom:10px"><input type="radio" name="contactPref" value="${v}" ${v === 'whatsapp' ? raw('checked') : ''}> ${t(`form.pref.${v}`)}</label>`
        )}
      </fieldset>
      <div class="field"><label for="q-msg">${t('form.message')}</label><textarea id="q-msg" name="message" maxlength="3000" placeholder="${t('create.quote.messagePh')}"></textarea></div>
      <label class="check"><input type="checkbox" name="consent" required> ${t('create.quote.consent')}</label>
      <div class="alert alert-info">${icon('info')}<span>${t('create.quote.notConfirmed')}</span></div>
      ${d.eventType ? '' : html`<div class="alert alert-over">${icon('info')}<span>${t('create.err.event')}</span></div>`}
      <div class="step-nav">
        <button type="button" class="btn btn-ghost" data-prev>${icon('arrowL', { size: 18, cls: 'flip' })} ${t('common.back')}</button>
        <button type="submit" class="btn btn-primary">${icon('send', { size: 18 })} ${t('create.quote.submit')}</button>
      </div>
    </form>`;
}

function quoteSuccess() {
  const hasWa = !!whatsappLink('');
  return html`<div class="success-box">
    <div class="badge">${icon('check', { size: 36 })}</div>
    <h1 tabindex="-1" style="font-size:2.2rem">${t('create.quote.successTitle')}</h1>
    <p>${t('create.quote.successText', { ref: lastQuote.ref })}</p>
    <p><span class="chip status status-new">${t('status.new')}</span></p>
    <p class="muted small">${t('create.quote.successNext')}</p>
    <div class="actions" style="justify-content:center;margin-top:20px">
      <button type="button" class="btn btn-wa" data-wa-recap>${icon('whatsapp')} ${t('create.quote.sendWa')}</button>
      <a class="btn btn-outline" href="/compte">${t('create.quote.follow')}</a>
      <button type="button" class="btn btn-ghost" data-new-project>${t('create.quote.newProject')}</button>
    </div>
    ${hasWa ? '' : html`<p class="hint" style="margin-top:12px">${t('whatsapp.notConfiguredShort')}</p>`}
    ${state.user ? '' : html`<p class="small muted" style="margin-top:20px">${t('create.quote.accountHint')} <a href="/compte">${t('nav.login')}</a></p>`}
  </div>`;
}

const STEP_RENDER = [stepEvent, stepInfo, stepBudget, stepStyle, stepServices, stepCustom, stepProposals, stepRecap, stepQuote];

// ---------- Summary ----------
function summary() {
  const d = project.data;
  const est = estimate(d, state.catalog);
  const sug = est.overBudget ? suggestions(d, state.catalog, { limit: 2 }) : null;
  const pct = est.budget ? Math.min(100, (est.total / est.budget) * 100) : 0;
  const saveCls = project.saving ? 'saving' : project.error ? 'error' : '';
  const saveTxt = project.saving ? t('create.saving') : project.error ? t('create.saveError') : project.savedAt || project.id ? t('create.saved') : t('create.savedLocal');
  return html`<aside class="summary" aria-label="${t('create.summary.title')}">
    <h2>${icon('wallet')} ${t('create.summary.title')}</h2>
    <div class="muted small">${eventName(d)}${d.guests ? ` · ${t('create.summary.guests', { n: d.guests })}` : ''}</div>
    <div class="total" aria-live="polite">${totalLabel(est)}</div>
    ${est.pendingCount ? html`<div class="hint">+ ${t('create.summary.pending', { n: est.pendingCount })}</div>` : ''}
    ${est.budget
      ? html`<div class="meter ${est.overBudget ? 'over' : ''}"><span style="width:${pct}%"></span></div>
        <div class="small muted">${t('create.summary.budget', { amount: money(est.budget) })}</div>
        ${est.overBudget
          ? html`<div class="alert alert-over">${icon('info', { size: 18 })}<span>${t('create.summary.over', { amount: money(-est.remaining) })}</span></div>
            ${sug.items.map(suggestionRow)}
            ${sug.items.length ? '' : html`<p class="small muted">${t('create.summary.noSuggestion')}</p>`}`
          : est.total > 0
            ? html`<div class="alert alert-ok">${icon('check', { size: 18 })}<span>${t('create.summary.within', { amount: money(est.remaining) })}</span></div>`
            : ''}`
      : ''}
    <ul class="lines">
      ${d.items.length
        ? d.items.map((it, i) => {
            const s = svcById(it.serviceId);
            const l = est.lines[i];
            if (!s) return '';
            return html`<li><span>${L(s.name)}${s.pricing_mode === 'per_unit' ? ` × ${it.qty}` : ''}</span>
              <span class="${l.total === null ? 'tbc' : ''}">${l.status === 'needs_guests' ? t('create.summary.needsGuests') : l.total === null ? t('price.toConfirm') : money(l.total)}</span></li>`;
          })
        : html`<li class="muted"><span>${t('create.summary.empty')}</span></li>`}
    </ul>
    <p class="disclaimer">${icon('info', { size: 16 })}<span>${t('estimate.disclaimer')}</span></p>
    <div class="admin-toolbar" style="margin:14px 0 0">
      <span class="save-state ${saveCls}">${saveTxt}</span>
      <button type="button" class="link-btn small" data-reset>${t('create.reset')}</button>
    </div>
  </aside>`;
}

function mobileBar() {
  const est = estimate(project.data, state.catalog);
  const step = project.data.step;
  return html`<div><div class="mb-label">${t('create.summary.title')}</div><div class="mb-total">${totalLabel(est)}</div></div>
    ${step < 9 ? html`<button type="button" class="btn btn-primary btn-sm" data-next>${t('common.next')}</button>` : ''}`;
}

// ---------- Render ----------
function renderAll() {
  const step = project.data.step;
  root.innerHTML = String(html`<div class="container wizard">
      <div>${progress()}<section class="step-panel" data-step="${step}">${STEP_RENDER[step - 1]()}</section></div>
      <div id="summary-slot">${summary()}</div>
    </div>
    <div class="mobile-bar" id="mobile-bar">${mobileBar()}</div>`);
  document.body.classList.add('has-mobile-bar');
}

function renderSummary() {
  const slot = root.querySelector('#summary-slot');
  if (slot) slot.innerHTML = String(summary());
  const mb = root.querySelector('#mobile-bar');
  if (mb) mb.innerHTML = String(mobileBar());
}

function renderStepOnly() {
  const panel = root.querySelector('.step-panel');
  if (panel) panel.innerHTML = String(STEP_RENDER[project.data.step - 1]());
  renderSummary();
}

// ---------- Mutations ----------
function setItems(items) {
  project.update({ items });
}
function toggleService(id) {
  const items = project.data.items;
  if (items.some((i) => i.serviceId === id)) setItems(items.filter((i) => i.serviceId !== id));
  else setItems([...items, newItem(svcById(id))]);
}
function setQty(id, qty) {
  const svc = svcById(id);
  const q = Math.max(svc.min_qty || 1, Math.min(100000, Math.round(Number(qty) || 0)));
  setItems(project.data.items.map((i) => (i.serviceId === id ? { ...i, qty: q } : i)));
}
function setOption(svcId, optId, value) {
  setItems(project.data.items.map((i) => (i.serviceId === svcId ? { ...i, options: { ...i.options, [optId]: value } } : i)));
}

async function submitQuote(form) {
  const btn = form.querySelector('[type="submit"]');
  const body = formToObject(form);
  if (!project.data.eventType) {
    go(1);
    toast(t('create.err.event'), 'error');
    return;
  }
  if (!body.consent) {
    showFormError(form, { code: 'consent_required', details: { field: 'consent' } });
    return;
  }
  btn.disabled = true;
  try {
    await project.save();
    if (!project.id) throw project.error || new Error('save');
    const res = await api('POST', `/api/projects/${project.id}/quote`, { ...body, lang: state.lang }, { headers: project.headers() });
    lastQuote = { ref: res.ref, estimate: res.estimate };
    renderAll();
    root.querySelector('.step-panel h1')?.focus();
    toast(t('create.quote.sentToast'), 'success');
  } catch (err) {
    showFormError(form, err);
  } finally {
    btn.disabled = false;
  }
}

function confirmReset() {
  const el = modal(
    html`<p>${t('create.resetConfirm')}</p><div class="actions"><button class="btn btn-danger" data-yes>${t('create.reset')}</button><button class="btn btn-ghost" data-close>${t('common.cancel')}</button></div>`,
    { title: t('create.reset') }
  );
  el.querySelector('[data-yes]').addEventListener('click', () => {
    closeModal();
    lastQuote = null;
    project.reset();
    renderAll();
  });
}

function bind() {
  const onClick = (e) => {
    const el = (sel) => e.target.closest(sel);
    let b;
    if ((b = el('[data-goto]'))) return go(Number(b.dataset.goto));
    if (el('[data-prev]')) return go(project.data.step - 1);
    if (el('[data-next]')) {
      const err = canProceed(project.data.step);
      if (err) {
        toast(err, 'error');
        const firstInvalid = root.querySelector('#guests, #eventOther');
        firstInvalid?.focus();
        return;
      }
      return go(project.data.step + 1);
    }
    if ((b = el('[data-event]'))) {
      project.update({ eventType: b.dataset.event });
      renderStepOnly();
      if (b.dataset.event !== 'autre') setTimeout(() => go(2), 220);
      return;
    }
    if ((b = el('[data-style]'))) {
      const k = b.dataset.style;
      const cur = project.data.style[k];
      project.updateStyle({ [k]: cur === b.dataset.val ? '' : b.dataset.val });
      return renderStepOnly();
    }
    if ((b = el('[data-insp]'))) {
      const id = Number(b.dataset.insp);
      const list = project.data.style.inspirations;
      project.updateStyle({ inspirations: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] });
      return renderStepOnly();
    }
    if ((b = el('[data-toggle]'))) {
      toggleService(Number(b.dataset.toggle));
      return renderStepOnly();
    }
    if ((b = el('[data-qty]'))) {
      const id = Number(b.dataset.qty);
      const it = project.data.items.find((i) => i.serviceId === id);
      setQty(id, (it?.qty || 0) + Number(b.dataset.delta) * (svcById(id).min_qty >= 10 ? 5 : 1));
      return renderStepOnly();
    }
    if ((b = el('[data-opt]'))) {
      const [s, o, v] = b.dataset.opt.split(':').map(Number);
      setOption(s, o, v);
      return renderStepOnly();
    }
    if ((b = el('[data-apply-sug]'))) {
      const sug = suggestions(project.data, state.catalog, { limit: project.data.step === 7 ? 6 : 2 }).items[Number(b.dataset.applySug)];
      if (sug) {
        project.update({ items: applySuggestion(project.data, sug.apply).items });
        toast(t('create.sug.applied'), 'success');
        return renderStepOnly();
      }
      return;
    }
    if ((b = el('[data-variant]'))) {
      const v = variants(project.data, state.catalog)[b.dataset.variant];
      project.update({ items: v.project.items });
      toast(t('create.proposals.applied'), 'success');
      return renderStepOnly();
    }
    if ((b = el('[data-pack]'))) {
      const pack = state.catalog.packs.find((p) => p.id === Number(b.dataset.pack));
      const items = [...project.data.items];
      for (const pi of pack.items) {
        const svc = svcById(pi.service_id);
        if (!svc || items.some((i) => i.serviceId === svc.id)) continue;
        items.push({ ...newItem(svc), qty: svc.pricing_mode === 'per_unit' ? Math.max(pi.qty, svc.min_qty) : 1 });
      }
      setItems(items);
      toast(t('create.proposals.packAdded'), 'success');
      return renderStepOnly();
    }
    if (el('[data-reset]')) return confirmReset();
    if (el('[data-wa-recap]')) {
      return openWhatsapp(projectRecapText(project.data, estimate(project.data, state.catalog), lastQuote?.ref));
    }
    if (el('[data-new-project]')) {
      lastQuote = null;
      project.reset();
      return renderAll();
    }
  };

  const onInput = (e) => {
    const f = e.target.dataset.field;
    if (f) {
      let v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      if (f === 'guests') v = Math.max(0, Math.min(5000, parseInt(v, 10) || 0));
      if (f === 'budget') {
        v = Math.max(0, Number(v) || 0) || null;
        const nb = root.querySelector('[data-nobudget]');
        if (nb) nb.checked = !v;
      }
      project.update({ [f]: v }, { silent: true });
      const hint = root.querySelector('[data-perguest]');
      if (hint) hint.textContent = perGuestHint();
      if (f === 'eventOther' || f === 'guests' || f === 'budget' || f === 'flexibleDate') renderSummary();
      return;
    }
    if (e.target.dataset.styleText) {
      project.data.style = { ...project.data.style, [e.target.dataset.styleText]: e.target.value };
      project.update({}, { silent: true });
      return;
    }
    if (e.target.dataset.optText) {
      const [s, o] = e.target.dataset.optText.split(':').map(Number);
      project.update({ items: project.data.items.map((i) => (i.serviceId === s ? { ...i, options: { ...i.options, [o]: e.target.value } } : i)) }, { silent: true });
      const svc = svcById(s);
      const box = root.querySelector(`[data-preview="${s}"]`);
      if (box) box.innerHTML = String(itemPreview(svc, project.data.items.find((i) => i.serviceId === s)));
      return;
    }
  };

  const onChange = (e) => {
    if (e.target.dataset.qtyInput) {
      setQty(Number(e.target.dataset.qtyInput), e.target.value);
      return renderStepOnly();
    }
    if (e.target.matches('[data-nobudget]')) {
      if (e.target.checked) {
        project.update({ budget: null });
        renderStepOnly();
      } else root.querySelector('#budget')?.focus();
    }
  };

  const onSubmit = (e) => {
    if (e.target.id === 'quote-form') {
      e.preventDefault();
      submitQuote(e.target);
    }
  };

  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  root.addEventListener('change', onChange);
  root.addEventListener('submit', onSubmit);
  cleanup.push(on('save-state', renderSummaryState));
  cleanup.push(
    on('project', () => {
      // External changes (assistant actions) → refresh everything.
      if (!root.contains(document.activeElement) || document.activeElement === document.body) renderAll();
      else renderSummary();
    })
  );
}

function renderSummaryState() {
  const el = root?.querySelector('.save-state');
  if (!el) return;
  el.className = `save-state ${project.saving ? 'saving' : project.error ? 'error' : ''}`;
  el.textContent = project.saving ? t('create.saving') : project.error ? t('create.saveError') : t('create.saved');
}

export default {
  title: () => t('cta.create'),
  mount(el, { params }) {
    root = el;
    lastQuote = null;
    const ev = params.get('event');
    if (ev && state.catalog.eventTypes.some((e) => e.slug === ev)) {
      if (project.data.eventType !== ev && project.data.items.length === 0) project.update({ eventType: ev, step: 2 });
      else if (!project.data.eventType) project.update({ eventType: ev, step: 2 });
    }
    const st = Number(params.get('step'));
    if (st >= 1 && st <= 9) project.update({ step: st }, { silent: true });
    if (params.get('event') || params.get('step')) history.replaceState({}, '', '/creer');
    renderAll();
    bind();
    if (!project.id) project.scheduleSave(300);
  },
  unmount() {
    cleanup.forEach((fn) => fn());
    cleanup = [];
    document.body.classList.remove('has-mobile-bar');
    if (project._timer) project.save();
  },
};

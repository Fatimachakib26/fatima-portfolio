// Small UI helpers: modal, toast, WhatsApp links, form utilities.
import { html, raw, esc, $, state } from './core.js';
import { t, L, money, errorMessage } from './i18n.js';
import { icon } from './visuals.js';

export function toast(message, kind = 'info') {
  let box = $('#toasts');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toasts';
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  el.textContent = message;
  box.appendChild(el);
  setTimeout(() => el.classList.add('out'), 3800);
  setTimeout(() => el.remove(), 4300);
}

let lastFocus = null;
export function modal(content, { title = '', wide = false, onClose } = {}) {
  closeModal();
  lastFocus = document.activeElement;
  const wrap = document.createElement('div');
  wrap.className = 'modal-wrap';
  wrap.innerHTML = String(html`
    <div class="modal ${wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true" aria-label="${title}">
      <button class="icon-btn modal-close" data-close aria-label="${t('common.close')}">${icon('close')}</button>
      ${title ? html`<h2 class="modal-title">${title}</h2>` : ''}
      <div class="modal-body">${raw(String(content))}</div>
    </div>`);
  document.body.appendChild(wrap);
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => wrap.classList.add('in'));
  const close = () => {
    closeModal();
    onClose?.();
  };
  wrap.addEventListener('click', (e) => {
    if (e.target === wrap || e.target.closest('[data-close]')) close();
  });
  wrap.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
  const first = wrap.querySelector('input, select, textarea, button:not(.modal-close)') || wrap.querySelector('button');
  first?.focus();
  return wrap.querySelector('.modal');
}

export function closeModal() {
  const w = $('.modal-wrap');
  if (w) {
    w.remove();
    document.body.classList.remove('no-scroll');
    lastFocus?.focus?.();
  }
}

export function whatsappLink(text) {
  const num = state.config.settings.whatsapp_number;
  if (!num) return null;
  return `https://wa.me/${encodeURIComponent(num)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function openWhatsapp(text) {
  const link = whatsappLink(text);
  if (link) {
    // A real link click works everywhere, including sandboxed frames where window.open is refused.
    const a = document.createElement('a');
    a.href = link;
    a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }
  modal(
    html`<p>${t('whatsapp.notConfigured')}</p>
      <div class="actions"><a class="btn btn-primary" href="/contact" data-close>${t('nav.contact')}</a></div>`,
    { title: t('whatsapp.title') }
  );
}

export function formToObject(form) {
  const out = {};
  for (const el of form.elements) {
    if (!el.name || el.disabled) continue;
    if (el.type === 'checkbox') out[el.name] = el.checked;
    else if (el.type === 'radio') {
      if (el.checked) out[el.name] = el.value;
    } else out[el.name] = el.value;
  }
  return out;
}

export function showFormError(form, err) {
  form.querySelectorAll('.field-error').forEach((x) => x.remove());
  form.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
  const field = err?.details?.field;
  const input = field && form.querySelector(`[name="${CSS.escape(field)}"]`);
  const msg = errorMessage(err);
  if (input) {
    input.setAttribute('aria-invalid', 'true');
    const p = document.createElement('p');
    p.className = 'field-error';
    p.textContent = msg;
    input.closest('.field')?.appendChild(p) || input.after(p);
    input.focus();
  } else {
    const p = document.createElement('p');
    p.className = 'field-error form-error';
    p.textContent = msg;
    form.appendChild(p);
  }
}

// Plain-text project recap (used for WhatsApp, with the client's explicit action).
export function projectRecapText(data, est, ref) {
  const c = state.catalog;
  const ev = c.eventTypes.find((e) => e.slug === data.eventType);
  const lines = [t('recap.waIntro')];
  if (ref) lines.push(`${t('recap.reference')} : ${ref}`);
  lines.push(`• ${t('recap.event')} : ${ev ? L(ev.name) : data.eventOther || '—'}`);
  if (data.date) lines.push(`• ${t('recap.date')} : ${data.date}`);
  if (data.city || data.venue) lines.push(`• ${t('recap.place')} : ${[data.city, data.venue].filter(Boolean).join(', ')}`);
  if (data.guests) lines.push(`• ${t('recap.guests')} : ${data.guests}`);
  if (data.budget) lines.push(`• ${t('recap.budget')} : ${money(data.budget)}`);
  if (data.items.length) {
    lines.push(`• ${t('recap.services')} :`);
    for (const it of data.items) {
      const s = c.services.find((x) => x.id === it.serviceId);
      if (s) lines.push(`   – ${L(s.name)}${s.pricing_mode === 'per_unit' ? ` × ${it.qty}` : ''}`);
    }
  }
  if (est) {
    lines.push(
      `• ${t('recap.estimate')} : ${money(est.total)}${est.pendingCount ? ` (+ ${t('recap.pendingShort', { n: est.pendingCount })})` : ''}`
    );
  }
  lines.push(t('recap.waOutro'));
  return lines.join('\n');
}

export const statusLabel = (s) => t(`status.${s}`);
export const statusChip = (s) => html`<span class="chip status status-${s}">${statusLabel(s)}</span>`;

export function emptyState(text, action) {
  return html`<div class="empty">${icon('sparkle', { size: 28 })}<p>${text}</p>${action || ''}</div>`;
}

export { esc };

// Promise-based confirmation that stacks above an open modal (native confirm() is blocked in some frames).
export function confirmDialog(message, { ok = t('common.delete'), cancel = t('common.cancel') } = {}) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'confirm-wrap';
    wrap.innerHTML = String(html`<div class="modal confirm-box" role="alertdialog" aria-modal="true">
      <p>${message}</p>
      <div class="actions"><button type="button" class="btn btn-ghost" data-v="0">${cancel}</button>
      <button type="button" class="btn btn-primary" data-v="1">${ok}</button></div></div>`);
    const done = (v) => {
      wrap.remove();
      resolve(v);
    };
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (b) done(b.dataset.v === '1');
      else if (e.target === wrap) done(false);
    });
    wrap.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        done(false);
      }
    });
    document.body.appendChild(wrap);
    wrap.querySelector('[data-v="1"]').focus();
  });
}

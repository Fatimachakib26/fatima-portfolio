import { html, state, api, emit } from '../core.js';
import { t } from '../i18n.js';
import { icon } from '../visuals.js';
import { formToObject, showFormError, openWhatsapp, toast } from '../ui.js';

export default {
  title: () => t('nav.contact'),
  mount(root) {
    const s = state.config.settings;
    const u = state.user;
    root.innerHTML = String(html`
      <section class="section-tight"><div class="container split" style="align-items:start">
        <div class="reveal">
          <span class="eyebrow">${t('contact.eyebrow')}</span>
          <h1>${t('contact.title')}</h1>
          <p class="muted">${t('contact.lead')}</p>
          <div class="card" style="margin-top:24px"><div class="card-body">
            <h3>${icon('whatsapp')} WhatsApp</h3>
            <p class="muted small">${s.whatsapp_number ? t('contact.waText') : t('whatsapp.notConfiguredShort')}</p>
            <button class="btn btn-wa" data-wa ${s.whatsapp_number ? '' : 'disabled'}>${icon('whatsapp')} ${t('contact.waCta')}</button>
          </div></div>
          <ul class="footer-links" style="margin-top:24px">
            <li>${icon('pin', { size: 18 })} ${s.address || 'Tanger, Maroc'}</li>
            ${s.contact_phone ? html`<li>${icon('chat', { size: 18 })} <a href="tel:${s.contact_phone.replace(/\s/g, '')}">${s.contact_phone}</a></li>` : ''}
            ${s.contact_email ? html`<li>${icon('send', { size: 18 })} <a href="mailto:${s.contact_email}">${s.contact_email}</a></li>` : ''}
          </ul>
        </div>
        <div class="card reveal"><div class="card-body" style="padding:28px">
          <form id="contact-form" novalidate>
            <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
            <div class="field"><label for="c-name">${t('form.name')} *</label><input id="c-name" name="name" required maxlength="120" autocomplete="name" value="${u?.name || ''}"></div>
            <div class="form-row">
              <div class="field"><label for="c-phone">${t('form.phone')}</label><input id="c-phone" name="phone" type="tel" maxlength="30" autocomplete="tel" value="${u?.phone || ''}"></div>
              <div class="field"><label for="c-email">${t('form.email')}</label><input id="c-email" name="email" type="email" maxlength="200" autocomplete="email" value="${u?.email || ''}"></div>
            </div>
            <p class="hint" style="margin-top:-8px">${t('form.phoneOrEmail')}</p>
            <div class="field"><label for="c-subject">${t('form.subject')}</label><input id="c-subject" name="subject" maxlength="160"></div>
            <div class="field"><label for="c-message">${t('form.message')} *</label><textarea id="c-message" name="message" required maxlength="4000"></textarea></div>
            <label class="check"><input type="checkbox" name="consent"> ${t('contact.consent')}</label>
            <div class="actions" style="margin-top:18px"><button class="btn btn-primary" type="submit">${icon('send', { size: 18 })} ${t('contact.send')}</button></div>
          </form>
        </div></div>
      </div></section>`);
    emit('rendered');
    root.querySelector('[data-wa]')?.addEventListener('click', () => openWhatsapp(t('whatsapp.defaultText')));
    root.querySelector('#contact-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const body = formToObject(form);
      if (!body.consent) return showFormError(form, { code: 'consent_required', details: { field: 'consent' } });
      const btn = form.querySelector('[type=submit]');
      btn.disabled = true;
      try {
        await api('POST', '/api/contact', { ...body, lang: state.lang });
        form.outerHTML = String(html`<div class="success-box"><div class="badge">${icon('check', { size: 34 })}</div><h2>${t('contact.sentTitle')}</h2><p class="muted">${t('contact.sentText')}</p></div>`);
        toast(t('contact.sentTitle'), 'success');
      } catch (err) {
        showFormError(form, err);
        btn.disabled = false;
      }
    });
  },
};

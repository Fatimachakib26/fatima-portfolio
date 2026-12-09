import { html, state, api, emit, project, favs, deviceProjects, tokenFor, navigate, formatDateTime } from '../core.js';
import { t, L, money } from '../i18n.js';
import { icon, mediaOr } from '../visuals.js';
import { formToObject, showFormError, toast, statusChip, emptyState, confirmDialog } from '../ui.js';
import { refreshSession } from '../app.js';

let root;
let tab = 'projects';
let authTab = 'login';

async function claimDeviceProjects() {
  for (const p of deviceProjects()) {
    try {
      await api('POST', `/api/projects/${p.id}/claim`, {}, { headers: { 'X-Project-Token': p.token } });
    } catch {
      /* belongs to someone else or deleted */
    }
  }
}

function eventLabel(data) {
  const ev = state.catalog.eventTypes.find((e) => e.slug === data.eventType);
  return ev ? L(ev.name) : data.eventOther || t('account.untitled');
}

function projectCard(p, quotesCount = 0) {
  const d = p.data || {};
  const est = p.estimate || {};
  return html`<div class="list-card">
    <div>
      <h3>${eventLabel(d)}${d.date ? ` — ${d.date}` : ''}</h3>
      <div class="small muted">${d.guests ? t('create.summary.guests', { n: d.guests }) + ' · ' : ''}${t('account.servicesCount', { n: (d.items || []).length })} · ${t('account.updated', { date: formatDateTime(p.updated_at, state.lang) })}</div>
      <div class="small">${t('recap.estimate')} : <span class="price">${est.total ? money(est.total) : t('price.toConfirm')}</span>${est.pendingCount ? ` + ${t('create.summary.pending', { n: est.pendingCount })}` : ''}</div>
    </div>
    <div class="actions">
      ${project.id === p.id ? html`<span class="chip chip-gold">${t('account.current')}</span>` : ''}
      <button class="btn btn-sm btn-outline" data-open="${p.id}">${t('account.continue')}</button>
      ${quotesCount ? '' : html`<button class="btn btn-sm btn-danger" data-del="${p.id}" aria-label="${t('common.delete')}">${icon('trash', { size: 16 })}</button>`}
    </div></div>`;
}

function quoteCard(q) {
  return html`<article class="list-card" style="display:block">
    <div class="admin-toolbar" style="margin-bottom:8px">
      <h3>${t('account.quoteRef', { ref: q.ref })}</h3>${statusChip(q.status)}
    </div>
    <div class="small muted">${t('account.sentOn', { date: formatDateTime(q.created_at, state.lang) })} · ${t('recap.estimate')} : ${q.estimate?.total ? money(q.estimate.total) : t('price.toConfirm')}</div>
    <p class="small" style="margin-top:8px">${t(`status.help.${q.status}`)}</p>
    <div class="thread">
      ${q.messages.length
        ? q.messages.map(
            (m) => html`<div class="msg msg-${m.author}">${m.body}<small>${m.author === 'admin' ? 'Maison Farha' : t('account.you')} · ${formatDateTime(m.created_at, state.lang)}</small></div>`
          )
        : html`<p class="small muted">${t('account.noReply')}</p>`}
    </div>
    <form class="reply-form" data-ref="${q.ref}" data-project="${q.project_id}">
      <div class="field" style="margin-bottom:10px"><label class="sr-only" for="r-${q.ref}">${t('account.reply')}</label>
        <textarea id="r-${q.ref}" name="body" maxlength="3000" required placeholder="${t('account.replyPh')}" style="min-height:70px"></textarea></div>
      <button class="btn btn-sm btn-outline" type="submit">${icon('send', { size: 16 })} ${t('account.send')}</button>
    </form>
  </article>`;
}

async function renderGuest() {
  const dev = deviceProjects();
  const devData = [];
  for (const p of dev.slice(0, 10)) {
    try {
      const [proj, quotes] = await Promise.all([
        api('GET', `/api/projects/${p.id}`, undefined, { headers: { 'X-Project-Token': p.token } }),
        api('GET', `/api/projects/${p.id}/quotes`, undefined, { headers: { 'X-Project-Token': p.token } }),
      ]);
      devData.push({ proj, quotes });
    } catch {
      /* skip */
    }
  }
  root.innerHTML = String(html`<section class="section-tight"><div class="container">
    <div class="split" style="align-items:start">
      <div class="card reveal"><div class="card-body auth-box" style="padding:30px">
        <div class="tabs" role="tablist">
          <button role="tab" aria-selected="${authTab === 'login'}" data-auth="login">${t('account.login')}</button>
          <button role="tab" aria-selected="${authTab === 'register'}" data-auth="register">${t('account.register')}</button>
        </div>
        ${authTab === 'login'
          ? html`<form id="login-form" novalidate>
              <div class="field"><label for="l-email">${t('form.email')}</label><input id="l-email" name="email" type="email" required autocomplete="email"></div>
              <div class="field"><label for="l-pw">${t('form.password')}</label><input id="l-pw" name="password" type="password" required autocomplete="current-password"></div>
              <button class="btn btn-primary btn-block" type="submit">${t('account.login')}</button>
            </form>`
          : html`<form id="register-form" novalidate>
              <div class="field"><label for="r-name">${t('form.name')}</label><input id="r-name" name="name" required maxlength="120" autocomplete="name"></div>
              <div class="field"><label for="r-email">${t('form.email')}</label><input id="r-email" name="email" type="email" required autocomplete="email"></div>
              <div class="field"><label for="r-phone">${t('form.phone')}</label><input id="r-phone" name="phone" type="tel" autocomplete="tel"></div>
              <div class="field"><label for="r-pw">${t('form.password')}</label><input id="r-pw" name="password" type="password" required minlength="10" autocomplete="new-password"><span class="hint">${t('form.passwordHint')}</span></div>
              <button class="btn btn-primary btn-block" type="submit">${t('account.createAccount')}</button>
            </form>`}
        <p class="hint" style="margin-top:16px">${t('account.optional')}</p>
      </div></div>
      <div class="reveal">
        <span class="eyebrow">${t('account.deviceEyebrow')}</span>
        <h2>${t('account.deviceTitle')}</h2>
        <p class="muted">${t('account.deviceLead')}</p>
        ${devData.length
          ? devData.map(({ proj, quotes }) => html`${projectCard(proj, quotes.length)}${quotes.map(quoteCard)}`)
          : emptyState(t('account.noProjects'), html`<a class="btn btn-primary" href="/creer">${t('cta.create')}</a>`)}
      </div>
    </div></div></section>`);
  emit('rendered');
}

async function renderUser() {
  const u = state.user;
  let content = '';
  try {
    if (tab === 'projects') {
      const [projects, quotes] = await Promise.all([api('GET', '/api/me/projects'), api('GET', '/api/me/quotes')]);
      content = projects.length
        ? projects.map((p) => projectCard(p, quotes.filter((q) => q.project_id === p.id).length))
        : emptyState(t('account.noProjects'), html`<a class="btn btn-primary" href="/creer">${t('cta.create')}</a>`);
    } else if (tab === 'quotes') {
      const quotes = await api('GET', '/api/me/quotes');
      content = quotes.length ? quotes.map(quoteCard) : emptyState(t('account.noQuotes'));
    } else if (tab === 'inspirations') {
      const ids = favs.list();
      const list = state.catalog.inspirations.filter((i) => ids.includes(i.id));
      content = list.length
        ? html`<div class="grid grid-4">${list.map((i, k) => {
            const pal = state.catalog.styles.find((s) => s.kind === 'palette' && s.slug === i.palette);
            return html`<div class="card insp-card"><button class="icon-btn fav" data-unfav="${i.id}" aria-pressed="true" aria-label="${t('insp.unsave')}">${icon('heart')}</button>
              ${mediaOr(i.image, { colors: pal?.colors, iconName: 'flower', seed: k, ratio: '1/1' })}<div class="card-body">${L(i.title)}</div></div>`;
          })}</div>`
        : emptyState(t('account.noInspirations'), html`<a class="btn btn-outline" href="/inspirations">${t('nav.inspirations')}</a>`);
    } else if (tab === 'profile') {
      content = html`<form id="profile-form" class="card" style="max-width:560px" novalidate><div class="card-body" style="padding:26px">
        <div class="field"><label for="p-name">${t('form.name')}</label><input id="p-name" name="name" required value="${u.name}"></div>
        <div class="field"><label for="p-phone">${t('form.phone')}</label><input id="p-phone" name="phone" type="tel" value="${u.phone || ''}"></div>
        <div class="field"><label>${t('form.email')}</label><input value="${u.email}" disabled></div>
        <fieldset class="fieldset"><legend>${t('account.changePassword')}</legend>
          <div class="field"><label for="p-cur">${t('account.currentPassword')}</label><input id="p-cur" name="currentPassword" type="password" autocomplete="current-password"></div>
          <div class="field"><label for="p-new">${t('account.newPassword')}</label><input id="p-new" name="newPassword" type="password" minlength="10" autocomplete="new-password"></div>
        </fieldset>
        <button class="btn btn-primary" type="submit">${t('common.save')}</button></div></form>`;
    }
  } catch {
    content = html`<p class="form-error">${t('error.generic')}</p>`;
  }
  const tabs = [
    ['projects', t('account.tabProjects'), 'list'],
    ['quotes', t('account.tabQuotes'), 'send'],
    ['inspirations', t('account.tabInspirations'), 'heart'],
    ['profile', t('account.tabProfile'), 'user'],
  ];
  root.innerHTML = String(html`<section class="section-tight"><div class="container">
    <div class="admin-toolbar">
      <div><span class="eyebrow">${t('nav.mySpace')}</span><h1 style="margin:0">${t('account.hello', { name: u.name || '' })}</h1></div>
      <div class="actions">
        ${u.role === 'admin' ? html`<a class="btn btn-outline btn-sm" href="/admin">${t('account.adminLink')}</a>` : ''}
        <button class="btn btn-ghost btn-sm" data-logout>${icon('logout', { size: 16 })} ${t('account.logout')}</button>
      </div>
    </div>
    <div class="tabs" role="tablist">${tabs.map(
      ([k, label, ic]) => html`<button role="tab" aria-selected="${tab === k}" data-tab="${k}">${icon(ic, { size: 16 })} ${label}</button>`
    )}</div>
    <div>${content}</div>
  </div></section>`);
  emit('rendered');
}

const render = () => (state.user ? renderUser() : renderGuest());

async function openProject(id) {
  try {
    const token = tokenFor(id);
    const p = await api('GET', `/api/projects/${id}`, undefined, { headers: token ? { 'X-Project-Token': token } : {} });
    project.adopt(p, token);
    navigate('/creer');
  } catch {
    toast(t('error.generic'), 'error');
  }
}

export default {
  title: () => t('nav.mySpace'),
  async mount(el) {
    root = el;
    tab = 'projects';
    root.innerHTML = '<div class="boot"><span class="boot-dot"></span></div>';
    await render();
    root.addEventListener('click', async (e) => {
      const b = (s) => e.target.closest(s);
      let x;
      if ((x = b('[data-auth]'))) {
        authTab = x.dataset.auth;
        return render();
      }
      if ((x = b('[data-tab]'))) {
        tab = x.dataset.tab;
        return render();
      }
      if (b('[data-logout]')) {
        await api('POST', '/api/auth/logout', {});
        await refreshSession();
        toast(t('account.loggedOut'), 'success');
        return render();
      }
      if ((x = b('[data-open]'))) return openProject(Number(x.dataset.open));
      if ((x = b('[data-del]'))) {
        if (!(await confirmDialog(t('account.deleteConfirm')))) return;
        const id = Number(x.dataset.del);
        const token = tokenFor(id);
        try {
          await api('DELETE', `/api/projects/${id}`, undefined, { headers: token ? { 'X-Project-Token': token } : {} });
          if (project.id === id) project.reset();
          toast(t('account.deleted'), 'success');
        } catch {
          toast(t('error.generic'), 'error');
        }
        return render();
      }
      if ((x = b('[data-unfav]'))) {
        await favs.toggle(Number(x.dataset.unfav));
        return render();
      }
    });
    root.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const body = formToObject(form);
      const btn = form.querySelector('[type=submit]');
      btn.disabled = true;
      try {
        if (form.id === 'login-form' || form.id === 'register-form') {
          await api('POST', form.id === 'login-form' ? '/api/auth/login' : '/api/auth/register', { ...body, lang: state.lang });
          await refreshSession();
          await claimDeviceProjects();
          await favs.sync();
          toast(t('account.welcome'), 'success');
          return render();
        }
        if (form.id === 'profile-form') {
          await api('PUT', '/api/me', body);
          await refreshSession();
          toast(t('common.saved'), 'success');
          return render();
        }
        if (form.classList.contains('reply-form')) {
          const pid = Number(form.dataset.project);
          const token = tokenFor(pid);
          await api('POST', `/api/quotes/${encodeURIComponent(form.dataset.ref)}/messages`, body, { headers: token ? { 'X-Project-Token': token } : {} });
          toast(t('account.messageSent'), 'success');
          return render();
        }
      } catch (err) {
        showFormError(form, err);
      } finally {
        btn.disabled = false;
      }
    });
  },
};

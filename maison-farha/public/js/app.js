import { html, raw, $, $$, state, api, on, emit, project, favs, navigate, currentUrl, DEMO } from './core.js';
import { t, L, LANGS, initLang, applyLang } from './i18n.js';
import { icon, logoMark } from './visuals.js';
import { openWhatsapp, toast, closeModal } from './ui.js';
import { initAssistant } from './assistant.js';

const ROUTES = [
  { re: /^\/$/, page: 'home' },
  { re: /^\/services\/?$/, page: 'services' },
  { re: /^\/creer\/?$/, page: 'create' },
  { re: /^\/inspirations\/?$/, page: 'inspirations' },
  { re: /^\/contact\/?$/, page: 'contact' },
  { re: /^\/compte\/?$/, page: 'account' },
  { re: /^\/admin\/?$/, page: 'admin' },
];

let currentPage = null;
let currentPath = null;

function header() {
  const links = [
    ['/services', t('nav.services')],
    ['/inspirations', t('nav.inspirations')],
    ['/contact', t('nav.contact')],
  ];
  return html`
    <a class="skip" href="#main">${t('nav.skip')}</a>
    <div class="header-inner container">
      <a class="brand" href="/" aria-label="Maison Farha — ${t('nav.home')}">
        <span class="brand-mark">${logoMark(36)}</span>
        <span class="brand-text"><span class="brand-name">Maison Farha</span><span class="brand-tag">${t('brand.tagline')}</span></span>
      </a>
      <nav class="nav" id="main-nav" aria-label="${t('nav.main')}">
        ${links.map(([href, label]) => html`<a href="${href}" data-nav>${label}</a>`)}
        <a href="/compte" data-nav class="nav-account">${icon('user', { size: 18 })}<span>${state.user ? t('nav.mySpace') : t('nav.login')}</span></a>
        <a class="btn btn-primary btn-sm nav-cta" href="/creer">${t('cta.create')}</a>
      </nav>
      <div class="header-tools">
        <label class="lang-select">
          ${icon('globe', { size: 18 })}
          <span class="sr-only">${t('nav.language')}</span>
          <select id="lang-select" aria-label="${t('nav.language')}">
            ${LANGS.map((l) => html`<option value="${l.code}" ${l.code === state.lang ? raw('selected') : ''}>${l.label}</option>`)}
          </select>
        </label>
        <button class="icon-btn burger" id="burger" aria-expanded="false" aria-controls="main-nav" aria-label="${t('nav.menu')}">${icon('menu')}</button>
      </div>
    </div>`;
}

function footer() {
  const s = state.config.settings;
  const contact = [];
  if (s.contact_phone) contact.push(html`<li><a href="tel:${s.contact_phone.replace(/\s/g, '')}">${s.contact_phone}</a></li>`);
  if (s.contact_email) contact.push(html`<li><a href="mailto:${s.contact_email}">${s.contact_email}</a></li>`);
  if (s.instagram_url) contact.push(html`<li><a href="${s.instagram_url}" target="_blank" rel="noopener">Instagram</a></li>`);
  return html`
    <div class="container footer-grid">
      <div>
        <div class="brand brand-footer">${logoMark(32)}<span class="brand-name">Maison Farha</span></div>
        <p class="muted">${t('footer.about')}</p>
      </div>
      <div>
        <h3 class="footer-title">${t('footer.explore')}</h3>
        <ul class="footer-links">
          <li><a href="/creer">${t('cta.create')}</a></li>
          <li><a href="/services">${t('nav.services')}</a></li>
          <li><a href="/inspirations">${t('nav.inspirations')}</a></li>
          <li><a href="/compte">${t('nav.mySpace')}</a></li>
        </ul>
      </div>
      <div>
        <h3 class="footer-title">${t('footer.contact')}</h3>
        <ul class="footer-links">
          <li>${icon('pin', { size: 16 })} ${s.address || 'Tanger, Maroc'}</li>
          ${contact.length ? contact : html`<li class="muted">${t('footer.contactSoon')}</li>`}
          <li><a href="/contact">${t('footer.writeUs')}</a></li>
        </ul>
      </div>
    </div>
    <div class="container footer-bottom">
      <span>© ${new Date().getFullYear()} Maison Farha</span>
      <span class="muted">${t('footer.estimateNote')}</span>
      <a href="/admin" class="muted">${t('footer.team')}</a>
    </div>`;
}

function renderShell() {
  $('#site-header').innerHTML = String(header());
  $('#site-footer').innerHTML = String(footer());
  $('#wa-float').setAttribute('aria-label', t('whatsapp.float'));
  $('#wa-float').innerHTML = String(icon('whatsapp', { size: 26 }));
  markActiveNav();
}

function markActiveNav() {
  for (const a of $$('[data-nav]')) {
    const href = a.getAttribute('href');
    const { pathname } = currentUrl();
    a.classList.toggle('active', pathname === href || pathname.startsWith(href + '/'));
    if (a.classList.contains('active')) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}

async function route({ force = false } = {}) {
  const path = currentUrl().pathname;
  if (!force && path === currentPath && currentPage) return;
  const match = ROUTES.find((r) => r.re.test(path));
  const main = $('#main');
  currentPage?.unmount?.();
  currentPath = path;
  closeModal();
  document.body.classList.remove('nav-open');
  $('#burger')?.setAttribute('aria-expanded', 'false');
  if (!match) {
    main.innerHTML = String(html`<section class="container section narrow center"><h1>${t('notFound.title')}</h1><p>${t('notFound.text')}</p><a class="btn btn-primary" href="/">${t('nav.home')}</a></section>`);
    currentPage = null;
    document.title = 'Maison Farha';
    return;
  }
  main.setAttribute('aria-busy', 'true');
  try {
    const mod = await import(`./pages/${match.page}.js`);
    currentPage = mod.default;
    // A fresh container per page: listeners bound by a page die with it.
    const pageRoot = document.createElement('div');
    pageRoot.className = `page page-${match.page}`;
    main.replaceChildren(pageRoot);
    await currentPage.mount(pageRoot, { params: new URLSearchParams(currentUrl().search) });
    document.title = `${currentPage.title ? currentPage.title() + ' — ' : ''}Maison Farha`;
  } catch (e) {
    console.error(e);
    main.innerHTML = String(html`<section class="container section narrow center"><h1>${t('error.title')}</h1><p>${t('error.generic')}</p></section>`);
  } finally {
    main.removeAttribute('aria-busy');
  }
  markActiveNav();
  if (DEMO || !location.hash) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  revealOnScroll();
}

let io = null;
export function revealOnScroll() {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    $$('.reveal').forEach((el) => el.classList.add('in'));
    return;
  }
  io?.disconnect();
  io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px' }
  );
  $$('.reveal:not(.in)').forEach((el) => io.observe(el));
}
on('rendered', revealOnScroll);

export async function refreshSession() {
  try {
    const { user } = await api('GET', '/api/me');
    state.user = user;
  } catch {
    state.user = null;
  }
  renderShell();
  emit('user', state.user);
}

async function boot() {
  initLang();
  project.load();
  try {
    const [config, catalog] = await Promise.all([api('GET', '/api/config'), api('GET', '/api/catalog')]);
    state.config = config;
    state.catalog = catalog;
    state.user = config.user;
  } catch {
    $('#main').innerHTML = String(html`<section class="container section narrow center"><h1>${t('error.title')}</h1><p>${t('error.offline')}</p></section>`);
    return;
  }
  renderShell();

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const href = a.getAttribute('href');
    if (!href.startsWith('/') || href.startsWith('//') || a.hasAttribute('download') || href.startsWith('/uploads/')) return;
    e.preventDefault();
    navigate(href);
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'lang-select') applyLang(e.target.value);
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('#burger')) {
      const open = document.body.classList.toggle('nav-open');
      $('#burger').setAttribute('aria-expanded', String(open));
    }
    if (e.target.closest('#wa-float')) openWhatsapp(t('whatsapp.defaultText'));
  });

  on('navigate', () => route());
  window.addEventListener('popstate', () => route());
  on('lang', () => {
    renderShell();
    route({ force: true });
  });

  initAssistant();
  if (state.user) favs.sync();
  await route({ force: true });
  if (project.error) toast(t('error.saveFailed'), 'error');
}

boot();

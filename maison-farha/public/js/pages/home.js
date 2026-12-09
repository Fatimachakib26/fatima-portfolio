import { html, state, emit } from '../core.js';
import { t, L } from '../i18n.js';
import { icon, mediaOr } from '../visuals.js';

const paletteColors = (slug) => state.catalog.styles.find((s) => s.kind === 'palette' && s.slug === slug)?.colors;

export default {
  title: () => t('home.title'),
  mount(root) {
    const c = state.catalog;
    root.innerHTML = String(html`
      <section class="hero">
        <div class="container hero-grid">
          <div class="reveal">
            <span class="eyebrow">${t('home.eyebrow')}</span>
            <h1>${t('home.h1a')} <em>${t('home.h1b')}</em></h1>
            <p class="hero-lead">${t('home.lead')}</p>
            <div class="actions">
              <a class="btn btn-primary btn-lg" href="/creer">${icon('sparkle')} ${t('cta.create')}</a>
              <a class="btn btn-outline btn-lg" href="/inspirations">${t('home.seeInspirations')}</a>
            </div>
            <ul class="hero-points">
              <li>${icon('check', { size: 18 })} ${t('home.point1')}</li>
              <li>${icon('check', { size: 18 })} ${t('home.point2')}</li>
              <li>${icon('check', { size: 18 })} ${t('home.point3')}</li>
            </ul>
          </div>
          <div class="hero-art reveal" aria-hidden="true">
            <div class="arch arch-1">
              <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMid slice">
                <g fill="none" stroke="#fff" stroke-opacity=".7">
                  <path d="M40 250V110a60 60 0 0 1 120 0v140" stroke-width="1"/>
                  <path d="M55 250V115a45 45 0 0 1 90 0v135" stroke-width=".6" stroke-dasharray="2 4"/>
                </g>
                <g transform="translate(100 150)">
                  <circle r="26" fill="#fff" fill-opacity=".35"/><circle r="15" fill="#fff" fill-opacity=".55"/>
                  <circle cx="-38" cy="-30" r="12" fill="#E4B7AE" fill-opacity=".8"/><circle cx="36" cy="-42" r="9" fill="#E6D3B3"/>
                  <circle cx="44" cy="-14" r="14" fill="#fff" fill-opacity=".6"/><circle cx="-30" cy="6" r="8" fill="#C9A961" fill-opacity=".55"/>
                </g>
              </svg>
            </div>
            <div class="arch arch-2">
              <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice">
                <g transform="translate(100 120)">
                  <rect x="-44" y="-10" width="88" height="40" rx="5" fill="#fff" fill-opacity=".75"/>
                  <rect x="-32" y="-40" width="64" height="32" rx="5" fill="#EBCFC8"/>
                  <path d="M-32 -30 q8 8 16 0 t16 0 t16 0 t16 0" fill="none" stroke="#fff" stroke-width="3"/>
                  <path d="M-6 -48 q6 -12 12 0 q-6 5 -12 0z" fill="#C9A961"/>
                </g>
              </svg>
            </div>
            <div class="hero-card">${icon('wallet', { size: 26 })}<span>${t('home.heroCard')}</span></div>
          </div>
        </div>
      </section>

      <section class="section-tight">
        <div class="container">
          <div class="section-head center reveal">
            <span class="eyebrow">${t('home.eventsEyebrow')}</span>
            <h2>${t('home.eventsTitle')}</h2>
          </div>
          <div class="grid grid-5 reveal">
            ${c.eventTypes.map(
              (e) => html`<a class="event-tile" href="/creer?event=${e.slug}">
                <span class="tile-ic">${icon(e.icon, { size: 26 })}</span><span>${L(e.name)}</span></a>`
            )}
          </div>
        </div>
      </section>

      <section class="section band">
        <div class="container">
          <div class="section-head center reveal">
            <span class="eyebrow">${t('home.howEyebrow')}</span>
            <h2>${t('home.howTitle')}</h2>
            <p>${t('home.howLead')}</p>
          </div>
          <div class="grid grid-4 steps">
            ${[1, 2, 3, 4].map(
              (n) => html`<div class="step-card reveal"><span class="num">0${n}</span><h3>${t(`home.how${n}t`)}</h3><p class="muted">${t(`home.how${n}d`)}</p></div>`
            )}
          </div>
          <div class="center" style="margin-top:36px"><a class="btn btn-primary btn-lg" href="/creer">${t('cta.create')}</a></div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head reveal">
            <span class="eyebrow">${t('home.servicesEyebrow')}</span>
            <h2>${t('home.servicesTitle')}</h2>
            <p>${t('home.servicesLead')}</p>
          </div>
          <div class="grid grid-3">
            ${c.categories.map(
              (cat, i) => html`<a class="card card-link reveal" href="/services#${cat.slug}">
                ${mediaOr(cat.image, { iconName: cat.icon, seed: i + 1, ratio: '16/10', colors: ['#F3E4DD', '#FBF4EA', '#E6D3B3'] })}
                <div class="card-body"><h3>${L(cat.name)}</h3><p class="muted small">${L(cat.description)}</p></div></a>`
            )}
          </div>
        </div>
      </section>

      <section class="section band">
        <div class="container">
          <div class="admin-toolbar reveal">
            <div class="section-head" style="margin:0">
              <span class="eyebrow">${t('home.inspEyebrow')}</span>
              <h2>${t('home.inspTitle')}</h2>
            </div>
            <a class="btn btn-outline" href="/inspirations">${t('home.seeAll')} ${icon('arrowR', { size: 18, cls: 'flip' })}</a>
          </div>
          <div class="grid grid-4">
            ${c.inspirations.slice(0, 4).map(
              (ins, i) => html`<a class="card card-link reveal" href="/inspirations">
                ${mediaOr(ins.image, { colors: paletteColors(ins.palette), iconName: 'flower', seed: i + 3, ratio: '4/5' })}
                <div class="card-body"><h3>${L(ins.title)}</h3></div></a>`
            )}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="cta-panel split reveal">
            <div>
              <span class="eyebrow">Farha Assistant</span>
              <h2>${t('home.assistantTitle')}</h2>
              <p class="muted">${t('home.assistantText')}</p>
              <div class="actions">
                <button class="btn btn-primary" data-open-assistant>${icon('chat')} ${t('home.assistantCta')}</button>
                <a class="btn btn-ghost" href="/contact">${t('home.contactCta')}</a>
              </div>
            </div>
            <div>
              <ul class="hero-points" style="flex-direction:column;gap:14px">
                <li>${icon('wallet')} ${t('home.promise1')}</li>
                <li>${icon('palette')} ${t('home.promise2')}</li>
                <li>${icon('people')} ${t('home.promise3')}</li>
              </ul>
            </div>
          </div>
        </div>
      </section>`);
    root.querySelector('[data-open-assistant]')?.addEventListener('click', () => emit('assistant:open'));
    emit('rendered');
  },
};

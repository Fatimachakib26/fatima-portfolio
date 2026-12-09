import { html, state, emit, project, navigate } from '../core.js';
import { t, L, priceLabel } from '../i18n.js';
import { icon, mediaOr } from '../visuals.js';
import { newItem } from '/shared/pricing.js';
import { toast } from '../ui.js';

export default {
  title: () => t('nav.services'),
  mount(root) {
    const c = state.catalog;
    const render = () => {
      const selected = new Set(project.data.items.map((i) => i.serviceId));
      root.innerHTML = String(html`
        <section class="section-tight">
          <div class="container">
            <div class="section-head reveal">
              <span class="eyebrow">${t('services.eyebrow')}</span>
              <h1>${t('services.title')}</h1>
              <p>${t('services.lead')}</p>
            </div>
            <nav class="cat-nav" aria-label="${t('services.categories')}">
              ${c.categories.map((cat) => html`<a class="chip chip-outline" href="#${cat.slug}">${L(cat.name)}</a>`)}
            </nav>
            ${c.categories.map((cat) => {
              const svcs = c.services.filter((s) => s.category_id === cat.id);
              if (!svcs.length) return '';
              return html`<section class="cat-block" id="${cat.slug}">
                <div class="cat-head reveal"><span class="tile-ic">${icon(cat.icon, { size: 26 })}</span>
                  <div><h2 style="margin:0">${L(cat.name)}</h2><p class="muted" style="margin:0">${L(cat.description)}</p></div></div>
                <div class="grid grid-3">
                  ${svcs.map(
                    (s, i) => html`<article class="card svc-card reveal">
                      ${mediaOr(s.image, { iconName: cat.icon, seed: s.id + i, ratio: '16/10', colors: ['#F6E6E1', '#FBF6EE', '#E9DCC3'] })}
                      <div class="card-body">
                        <h3>${L(s.name)}</h3>
                        <p class="muted small" style="margin:0">${L(s.description)}</p>
                        <div class="svc-meta">
                          <span class="price ${s.price === null ? 'tbc' : ''}">${priceLabel(s)}</span>
                          <span class="chip ${s.provider === 'partner' ? 'chip-blush' : 'chip-gold'}">${s.provider === 'partner' ? t('services.partner') : t('services.inHouse')}</span>
                        </div>
                        <button class="btn btn-sm ${selected.has(s.id) ? 'btn-soft' : 'btn-outline'}" data-add="${s.id}" style="margin-top:10px">
                          ${selected.has(s.id) ? html`${icon('check', { size: 16 })} ${t('services.inProject')}` : html`${icon('plus', { size: 16 })} ${t('services.addToProject')}`}
                        </button>
                      </div>
                    </article>`
                  )}
                </div>
              </section>`;
            })}
            <div class="alert alert-info">${icon('info')} <span>${t('services.priceNote')}</span></div>
          </div>
        </section>`);
      emit('rendered');
      if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    };
    render();
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-add]');
      if (!b) return;
      const id = Number(b.dataset.add);
      if (project.data.items.some((i) => i.serviceId === id)) {
        navigate('/creer?step=5');
        return;
      }
      const svc = c.services.find((s) => s.id === id);
      project.update({ items: [...project.data.items, newItem(svc)] });
      toast(t('services.added', { name: L(svc.name) }), 'success');
      render();
    });
  },
};

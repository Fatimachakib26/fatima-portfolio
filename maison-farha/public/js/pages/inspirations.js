import { html, state, emit, on, favs, project } from '../core.js';
import { t, L } from '../i18n.js';
import { icon, mediaOr } from '../visuals.js';
import { toast } from '../ui.js';

let off = [];

export default {
  title: () => t('nav.inspirations'),
  mount(root, { params }) {
    const c = state.catalog;
    const f = { event: params.get('event') || '', theme: '', palette: '', saved: false };
    const pal = (slug) => c.styles.find((s) => s.kind === 'palette' && s.slug === slug);
    const name = (kind, slug) => L(c.styles.find((s) => s.kind === kind && s.slug === slug)?.name);

    const render = () => {
      const list = c.inspirations.filter(
        (i) =>
          (!f.event || i.event_types.includes(f.event)) &&
          (!f.theme || i.themes.includes(f.theme)) &&
          (!f.palette || i.palette === f.palette) &&
          (!f.saved || favs.has(i.id))
      );
      const inProject = new Set(project.data.style.inspirations);
      root.innerHTML = String(html`
        <section class="section-tight"><div class="container">
          <div class="section-head reveal">
            <span class="eyebrow">${t('insp.eyebrow')}</span>
            <h1>${t('insp.title')}</h1>
            <p>${t('insp.lead')}</p>
          </div>
          <div class="filters" role="search">
            <select data-f="event" aria-label="${t('insp.filterEvent')}"><option value="">${t('insp.allEvents')}</option>
              ${c.eventTypes.map((e) => html`<option value="${e.slug}" ${f.event === e.slug ? 'selected' : ''}>${L(e.name)}</option>`)}</select>
            <select data-f="theme" aria-label="${t('insp.filterTheme')}"><option value="">${t('insp.allThemes')}</option>
              ${c.styles.filter((s) => s.kind === 'theme').map((s) => html`<option value="${s.slug}" ${f.theme === s.slug ? 'selected' : ''}>${L(s.name)}</option>`)}</select>
            <select data-f="palette" aria-label="${t('insp.filterPalette')}"><option value="">${t('insp.allPalettes')}</option>
              ${c.styles.filter((s) => s.kind === 'palette').map((s) => html`<option value="${s.slug}" ${f.palette === s.slug ? 'selected' : ''}>${L(s.name)}</option>`)}</select>
            <label class="check"><input type="checkbox" data-f="saved" ${f.saved ? 'checked' : ''}> ${t('insp.onlySaved')} (${favs.list().length})</label>
          </div>
          ${list.length
            ? html`<div class="grid grid-3">${list.map((i, k) => {
                const fav = favs.has(i.id);
                return html`<article class="card insp-card reveal">
                  <button class="icon-btn fav" data-fav="${i.id}" aria-pressed="${fav}" aria-label="${fav ? t('insp.unsave') : t('insp.save')}">${icon('heart')}</button>
                  ${mediaOr(i.image, { colors: pal(i.palette)?.colors, iconName: 'flower', seed: i.id + k, ratio: '4/5' })}
                  <div class="card-body">
                    <h3>${L(i.title)}</h3>
                    ${L(i.description) ? html`<p class="muted small">${L(i.description)}</p>` : ''}
                    <div class="tags">
                      ${i.event_types.slice(0, 2).map((ev) => html`<span class="chip">${L(c.eventTypes.find((e) => e.slug === ev)?.name)}</span>`)}
                      ${i.themes.slice(0, 1).map((th) => html`<span class="chip chip-gold">${name('theme', th)}</span>`)}
                      ${pal(i.palette) ? html`<span class="chip chip-outline"><span class="swatches">${pal(i.palette).colors.map((col) => html`<span style="background:${col};width:14px;height:14px"></span>`)}</span>${L(pal(i.palette).name)}</span>` : ''}
                    </div>
                    <button class="btn btn-sm ${inProject.has(i.id) ? 'btn-soft' : 'btn-outline'}" style="margin-top:14px" data-use="${i.id}">
                      ${inProject.has(i.id) ? html`${icon('check', { size: 16 })} ${t('insp.inProject')}` : t('insp.useInProject')}</button>
                  </div></article>`;
              })}</div>`
            : html`<div class="empty">${icon('image', { size: 28 })}<p>${t('insp.empty')}</p></div>`}
          <p class="hint" style="margin-top:24px">${t('insp.provisionalNote')}</p>
        </div></section>`);
      emit('rendered');
    };
    render();
    root.addEventListener('change', (e) => {
      const k = e.target.dataset.f;
      if (!k) return;
      f[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      render();
    });
    root.addEventListener('click', async (e) => {
      const fb = e.target.closest('[data-fav]');
      if (fb) {
        const now = await favs.toggle(Number(fb.dataset.fav));
        toast(now ? t('insp.saved') : t('insp.removed'), 'success');
        return render();
      }
      const ub = e.target.closest('[data-use]');
      if (ub) {
        const id = Number(ub.dataset.use);
        const list = project.data.style.inspirations;
        const ins = c.inspirations.find((i) => i.id === id);
        const patch = { inspirations: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
        if (!list.includes(id)) {
          if (!project.data.style.palette && ins.palette) patch.palette = ins.palette;
          if (!project.data.style.theme && ins.themes[0]) patch.theme = ins.themes[0];
          toast(t('insp.addedToProject'), 'success');
        }
        project.updateStyle(patch);
        render();
      }
    });
    off.push(on('favs', render));
  },
  unmount() {
    off.forEach((f) => f());
    off = [];
  },
};

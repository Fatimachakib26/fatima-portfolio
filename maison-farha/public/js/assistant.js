// Farha Assistant — floating conversational helper available on every page.
// Guided engine (always available, no key) + optional AI answers from the server.
// It never changes the project without an explicit click from the client.
import { html, raw, $, state, project, api, on } from './core.js';
import { t, L, money } from './i18n.js';
import { icon } from './visuals.js';
import { estimate, suggestions, applySuggestion } from '/shared/pricing.js';
import { openWhatsapp, projectRecapText, whatsappLink } from './ui.js';

let open = false;
let messages = []; // { from: 'bot'|'user', body: Raw|string, quick?: [] }
let history = []; // plain-text history for the AI mode
let awaiting = null; // 'guests' | 'budget' | 'date' | null
let collected = {};
let started = false;

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ً-ْ]/g, '');

function eventLabel(slug) {
  const ev = state.catalog.eventTypes.find((e) => e.slug === slug);
  return ev ? L(ev.name) : project.data.eventOther || '';
}

// ---------- Rendering ----------
function fab() {
  return html`<button class="assistant-fab" id="as-fab" aria-expanded="${open}" aria-controls="as-panel">
    <span class="av">${icon('sparkle', { size: 22 })}</span><span class="lbl">Farha Assistant</span></button>`;
}

function quickHtml(q) {
  return html`<div class="quick">${q.map((b) =>
    b.href
      ? html`<a href="${b.href}" class="${b.primary ? 'primary' : ''}" ${b.external ? raw('target="_blank" rel="noopener"') : ''}>${b.label}</a>`
      : html`<button type="button" data-act="${b.act}" class="${b.primary ? 'primary' : ''}">${b.label}</button>`
  )}</div>`;
}

function panel() {
  const last = messages.length - 1;
  return html`<section class="assistant" id="as-panel" role="dialog" aria-label="Farha Assistant">
    <header class="as-head"><span class="av">${icon('sparkle', { size: 20 })}</span>
      <div><h2>Farha Assistant</h2><div class="sub">${t('assistant.subtitle')}</div></div>
      <button class="icon-btn" data-act="close" aria-label="${t('common.close')}">${icon('close', { size: 18 })}</button></header>
    <div class="as-body" id="as-body" aria-live="polite">
      ${messages.map(
        (m, i) => html`<div class="bubble ${m.from} ${m.typing ? 'typing' : ''}">${m.body}</div>${m.quick && i === last ? quickHtml(m.quick) : ''}`
      )}
    </div>
    <form class="as-form" id="as-form">
      <label class="sr-only" for="as-input">${t('assistant.placeholder')}</label>
      <input id="as-input" autocomplete="off" maxlength="600" placeholder="${awaitingPlaceholder()}">
      <button type="submit" aria-label="${t('assistant.send')}">${icon('send', { size: 18, cls: 'flip' })}</button>
    </form>
    <div class="as-mode">${state.config.ai ? t('assistant.modeAi') : t('assistant.modeGuided')}</div>
  </section>`;
}

function awaitingPlaceholder() {
  if (awaiting === 'guests') return t('assistant.ph.guests');
  if (awaiting === 'budget') return t('assistant.ph.budget');
  if (awaiting === 'date') return t('assistant.ph.date');
  return t('assistant.placeholder');
}

function render({ focus = false } = {}) {
  const rootEl = $('#assistant-root');
  rootEl.innerHTML = String(html`${fab()}${open ? panel() : ''}`);
  if (open) {
    const body = $('#as-body');
    body.scrollTop = body.scrollHeight;
    if (focus) $('#as-input')?.focus();
  }
}

function bot(body, quick) {
  messages.push({ from: 'bot', body: typeof body === 'string' ? body : body, quick });
  if (typeof body === 'string') history.push({ role: 'assistant', content: body });
  render();
}
function user(text) {
  messages.push({ from: 'user', body: text });
  history.push({ role: 'user', content: text });
  render();
}

// ---------- Menus ----------
const MENU = () => [
  { act: 'start', label: project.data.eventType ? t('assistant.menu.continue') : t('assistant.menu.start'), primary: true },
  { act: 'ideas', label: t('assistant.menu.ideas') },
  { act: 'budget', label: t('assistant.menu.budget') },
  { act: 'estimate', label: t('assistant.menu.estimate') },
  { act: 'summary', label: t('assistant.menu.summary') },
  { act: 'faq', label: t('assistant.menu.faq') },
  { act: 'human', label: t('assistant.menu.human') },
];

function greet() {
  const d = project.data;
  if (d.eventType) {
    bot(
      t('assistant.welcomeBack', {
        event: eventLabel(d.eventType),
        guests: d.guests ? t('assistant.forGuests', { n: d.guests }) : '',
      }),
      MENU()
    );
  } else {
    bot(t('assistant.welcome'), MENU());
  }
}

// ---------- Guided start: ask only what is missing, one question at a time ----------
function nextQuestion() {
  const d = { ...project.data, ...collected };
  if (!d.eventType) {
    awaiting = null;
    return bot(t('assistant.q.event'), [
      ...state.catalog.eventTypes.map((e) => ({ act: `event:${e.slug}`, label: L(e.name) })),
    ]);
  }
  if (!d.guests && collected.guests !== 0) {
    awaiting = 'guests';
    return bot(t('assistant.q.guests'), [{ act: 'skip:guests', label: t('assistant.notYet') }]);
  }
  if (!d.budget && collected.budget !== 0) {
    awaiting = 'budget';
    return bot(t('assistant.q.budget'), [{ act: 'skip:budget', label: t('assistant.notDefined') }]);
  }
  if (!d.date && collected.date !== '') {
    awaiting = 'date';
    return bot(t('assistant.q.date'), [{ act: 'skip:date', label: t('assistant.notFixed') }]);
  }
  awaiting = null;
  proposeCollected();
}

function proposeCollected() {
  const c = Object.fromEntries(Object.entries(collected).filter(([, v]) => v !== '' && v !== 0 && v !== null));
  if (!Object.keys(c).length) {
    return bot(t('assistant.allSet'), [
      { href: '/creer', label: t('assistant.openConfigurator'), primary: true },
      { act: 'ideas', label: t('assistant.menu.ideas') },
      { act: 'menu', label: t('assistant.menu.back') },
    ]);
  }
  const lines = [];
  if (c.eventType) lines.push(`${t('recap.event')} : ${eventLabel(c.eventType)}`);
  if (c.guests) lines.push(`${t('recap.guests')} : ${c.guests}`);
  if (c.budget) lines.push(`${t('recap.budget')} : ${money(c.budget)}`);
  if (c.date) lines.push(`${t('recap.date')} : ${c.date}`);
  bot(html`${t('assistant.noted')}<div class="as-card"><ul>${lines.map((l) => html`<li>${l}</li>`)}</ul></div>${t('assistant.askApply')}`, [
    { act: 'apply-collected', label: t('assistant.yesApply'), primary: true },
    { act: 'decline', label: t('assistant.noThanks') },
  ]);
}

function parseNumber(text) {
  const arabic = '٠١٢٣٤٥٦٧٨٩';
  const s = String(text).replace(/[٠-٩]/g, (d) => String(arabic.indexOf(d)));
  const m = s.replace(/[\s.,](?=\d{3}\b)/g, '').match(/\d+(?:[.,]\d+)?/);
  if (!m) return null;
  let n = Number(m[0].replace(',', '.'));
  if (/\d\s*k\b/i.test(s)) n *= 1000;
  return n;
}

function parseDate(text) {
  const s = String(text).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (m) {
    const y = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  return null;
}

function handleAwaiting(text) {
  if (awaiting === 'guests') {
    const n = parseNumber(text);
    if (!n || n < 1 || n > 5000) return bot(t('assistant.err.guests'), [{ act: 'skip:guests', label: t('assistant.notYet') }]);
    collected.guests = Math.round(n);
    return nextQuestion();
  }
  if (awaiting === 'budget') {
    const n = parseNumber(text);
    if (!n || n < 1) return bot(t('assistant.err.budget'), [{ act: 'skip:budget', label: t('assistant.notDefined') }]);
    collected.budget = Math.round(n);
    return nextQuestion();
  }
  if (awaiting === 'date') {
    const d = parseDate(text);
    if (!d || Number.isNaN(new Date(d).getTime())) return bot(t('assistant.err.date'), [{ act: 'skip:date', label: t('assistant.notFixed') }]);
    collected.date = d;
    return nextQuestion();
  }
}

// ---------- Topics ----------
function ideas() {
  const d = project.data;
  const slug = d.eventType || 'autre';
  const tipKey = `assistant.tips.${slug}`;
  const tip = t(tipKey) === tipKey ? t('assistant.tips.autre') : t(tipKey);
  const insp = state.catalog.inspirations.filter((i) => i.event_types.includes(slug)).slice(0, 3);
  bot(
    html`${d.eventType ? t('assistant.ideasFor', { event: eventLabel(slug) }) : t('assistant.ideasGeneric')}
      <div class="as-card">${tip}</div>
      ${insp.length ? html`<div class="as-card">${t('assistant.inspirationsMatch')}<ul>${insp.map((i) => html`<li>${L(i.title)}</li>`)}</ul></div>` : ''}`,
    [
      { href: '/inspirations' + (d.eventType ? `?event=${d.eventType}` : ''), label: t('assistant.seeInspirations') },
      { href: '/creer?step=4', label: t('assistant.chooseStyle'), primary: true },
      { act: 'menu', label: t('assistant.menu.back') },
    ]
  );
}

function budgetTopic() {
  const d = project.data;
  if (!d.budget) {
    awaiting = 'budget';
    collected = {};
    return bot(t('assistant.q.budget'), [{ act: 'skip:budget', label: t('assistant.notDefined') }]);
  }
  if (!d.items.length) {
    return bot(t('assistant.budgetNoItems', { budget: money(d.budget) }), [
      { href: '/creer?step=5', label: t('assistant.chooseServices'), primary: true },
      { act: 'menu', label: t('assistant.menu.back') },
    ]);
  }
  const sug = suggestions(d, state.catalog, { limit: 4 });
  const est = sug.estimate;
  const pending = est.pendingCount ? ` ${t('assistant.pendingNote', { n: est.pendingCount })}` : '';
  if (!est.overBudget) {
    return bot(t('assistant.withinBudget', { total: money(est.total), budget: money(d.budget), left: money(est.remaining) }) + pending, [
      { act: 'summary', label: t('assistant.menu.summary') },
      { act: 'menu', label: t('assistant.menu.back') },
    ]);
  }
  if (!sug.items.length) {
    return bot(t('assistant.overNoSug', { total: money(est.total), budget: money(d.budget) }) + pending, [
      { href: '/creer?step=5', label: t('assistant.reviewServices') },
      { act: 'human', label: t('assistant.menu.human') },
    ]);
  }
  bot(
    html`${t('assistant.overBudget', { total: money(est.total), budget: money(d.budget), excess: money(sug.excess) })}${pending}
      <div class="as-card"><ul>${sug.items.map((s, i) => html`<li>${sugText(s)} — <strong>−${money(s.saving)}</strong> <button type="button" class="link-btn" data-act="sug:${i}">${t('create.sug.apply')}</button></li>`)}</ul></div>
      ${t('assistant.yourChoice')}`,
    [{ act: 'menu', label: t('assistant.menu.back') }]
  );
}

function sugText(s) {
  const svc = (id) => state.catalog.services.find((x) => x.id === id);
  const from = svc(s.fromId);
  if (s.kind === 'swap') return t('create.sug.swap', { from: L(from.name), to: L(svc(s.toId).name) });
  if (s.kind === 'qty') return t('create.sug.qty', { name: L(from.name), qty: s.qty });
  const opt = from.options.find((o) => o.id === s.optionId);
  return t('create.sug.option', { name: L(from.name), option: L(opt.label), value: L(opt.values.find((v) => v.id === s.valueId).label) });
}

function estimateTopic() {
  const est = estimate(project.data, state.catalog);
  const cur = project.data.items.length
    ? t('assistant.currentEstimate', { total: est.total ? money(est.total) : t('price.toConfirm') }) +
      (est.pendingCount ? ` ${t('assistant.pendingNote', { n: est.pendingCount })}` : '')
    : '';
  bot(`${t('assistant.estimateExplain')}${cur ? `\n\n${cur}` : ''}\n\n${t('estimate.disclaimer')}`, [
    { act: 'budget', label: t('assistant.menu.budget') },
    { act: 'menu', label: t('assistant.menu.back') },
  ]);
}

function summaryTopic() {
  const d = project.data;
  if (!d.eventType && !d.items.length) {
    return bot(t('assistant.nothingYet'), [{ act: 'start', label: t('assistant.menu.start'), primary: true }]);
  }
  const est = estimate(d, state.catalog);
  bot(html`${t('assistant.summaryIntro')}<div class="as-card" style="white-space:pre-wrap">${projectRecapText(d, est).split('\n').slice(1, -1).join('\n')}</div>`, [
    { href: '/creer?step=8', label: t('assistant.seeRecap'), primary: true },
    { act: 'human', label: t('assistant.menu.human') },
    { act: 'menu', label: t('assistant.menu.back') },
  ]);
}

function faqTopic() {
  bot(t('assistant.faqIntro'), [
    ...state.catalog.faqs.map((f) => ({ act: `faq:${f.id}`, label: L(f.question) })),
    { act: 'menu', label: t('assistant.menu.back') },
  ]);
}

function humanTopic() {
  const hasWa = !!whatsappLink('');
  bot(hasWa ? t('assistant.humanWa') : t('assistant.humanNoWa'), [
    ...(hasWa
      ? [
          { act: 'wa-recap', label: t('assistant.waWithRecap'), primary: true },
          { act: 'wa-plain', label: t('assistant.waPlain') },
        ]
      : []),
    { href: '/contact', label: t('assistant.contactForm') },
    { href: '/creer?step=9', label: t('assistant.requestQuote') },
  ]);
}

// ---------- Free text understanding ----------
const INTENTS = [
  ['human', ['whatsapp', 'humain', 'equipe', 'appeler', 'telephone', 'conseillere', 'parler a', 'human', 'team', 'call', 'agent', 'واتساب', 'الفريق', 'نتكلم', 'نهضر', 'اتصال', 'شخص']],
  ['budget', ['budget', 'cher', 'moins cher', 'economis', 'reduire', 'expensive', 'cheaper', 'afford', 'ميزانية', 'الميزانية', 'غالي', 'رخيص', 'فلوس', 'flous', 'mizania']],
  ['estimate', ['estimation', 'estimer', 'total', 'calcul', 'combien', 'prix', 'tarif', 'cout', 'estimate', 'price', 'cost', 'how much', 'تقدير', 'ثمن', 'سعر', 'شحال', 'بشحال', 'تمن']],
  ['summary', ['resume', 'recap', 'mes choix', 'summary', 'my choices', 'ملخص', 'اختياراتي', 'شنو ختاريت']],
  ['ideas', ['idee', 'inspiration', 'theme', 'deco', 'couleur', 'style', 'idea', 'colour', 'color', 'فكرة', 'أفكار', 'افكار', 'ديكور', 'الوان', 'ألوان', 'ثيم']],
  ['start', ['commencer', 'creer', 'organiser', 'preparer', 'start', 'create', 'plan', 'organise', 'organize', 'نبدا', 'نبدأ', 'نظم', 'نوجد', 'تنظيم']],
  ['greet', ['bonjour', 'salut', 'bonsoir', 'hello', 'hi', 'hey', 'salam', 'السلام', 'مرحبا', 'سلام', 'أهلا', 'اهلا']],
];

function detectEvent(text) {
  const n = norm(text);
  const map = {
    'baby-shower': ['baby shower', 'babyshower', 'بيبي شاور', 'استقبال المولود'],
    'gender-reveal': ['gender', 'reveal', 'جوندر', 'كشف جنس'],
    'khotba-fiancailles': ['khotba', 'fianc', 'engagement', 'خطوبة', 'الخطوبة', 'خطبة'],
    anniversaire: ['anniversaire', 'birthday', 'عيد ميلاد', 'عيد الميلاد'],
    sbou3: ['sbou', 'naissance', 'birth', 'سبوع', 'السبوع', 'عقيقة'],
    henna: ['henna', 'henne', 'حنة', 'حناء', 'الحنة'],
    brunch: ['brunch', 'برانش'],
    'reception-privee': ['reception', 'soiree', 'party', 'حفل خاص', 'حفلة خاصة'],
    'celebration-familiale': ['famille', 'familiale', 'family', 'عائلي', 'عائلية'],
  };
  for (const [slug, kws] of Object.entries(map)) if (kws.some((k) => n.includes(norm(k)))) return slug;
  return null;
}

function faqMatch(text) {
  const words = norm(text).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2);
  if (!words.length) return null;
  let best = null;
  let bestScore = 0;
  for (const f of state.catalog.faqs) {
    const hay = norm(`${f.keywords} ${Object.values(f.question).join(' ')}`);
    const score = words.reduce((s, w) => s + (hay.includes(w) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      best = f;
    }
  }
  return bestScore >= 2 || (bestScore === 1 && words.length <= 2) ? best : null;
}

function ruleAnswer(text) {
  const n = norm(text);
  const ev = detectEvent(text);
  if (ev && ev !== project.data.eventType) {
    collected = { eventType: ev };
    return bot(t('assistant.detectedEvent', { event: eventLabel(ev) }), [
      { act: 'continue-guided', label: t('assistant.yesContinue'), primary: true },
      { act: 'menu', label: t('assistant.menu.back') },
    ]);
  }
  const faq = faqMatch(text);
  for (const [intent, kws] of INTENTS) {
    if (!kws.some((k) => n.includes(norm(k)))) continue;
    if (intent === 'estimate' && faq) break;
    return dispatch(intent === 'greet' ? 'menu-greet' : intent);
  }
  if (faq) return bot(L(faq.answer), [{ act: 'faq', label: t('assistant.otherQuestions') }, { act: 'human', label: t('assistant.menu.human') }]);
  bot(t('assistant.notUnderstood'), MENU());
}

async function freeText(text) {
  if (awaiting) return handleAwaiting(text);
  if (state.config.ai) {
    messages.push({ from: 'bot', body: raw('<span></span><span></span><span></span>'), typing: true });
    render();
    try {
      const res = await api('POST', '/api/assistant', { messages: history.slice(-12), project: project.data, lang: state.lang });
      messages = messages.filter((m) => !m.typing);
      if (res.reply) return bot(res.reply, [{ act: 'menu', label: t('assistant.menu.options') }, { act: 'human', label: t('assistant.menu.human') }]);
    } catch {
      messages = messages.filter((m) => !m.typing);
    }
  }
  ruleAnswer(text);
}

// ---------- Actions ----------
function dispatch(act) {
  if (act === 'close') {
    open = false;
    return render();
  }
  if (act === 'menu') return bot(t('assistant.howHelp'), MENU());
  if (act === 'menu-greet') return bot(t('assistant.hello'), MENU());
  if (act === 'start') {
    collected = {};
    if (project.data.eventType && project.data.guests && project.data.budget && project.data.date) {
      return bot(t('assistant.allSet'), [
        { href: '/creer', label: t('assistant.openConfigurator'), primary: true },
        { act: 'ideas', label: t('assistant.menu.ideas') },
      ]);
    }
    return nextQuestion();
  }
  if (act === 'continue-guided') return nextQuestion();
  if (act.startsWith('event:')) {
    collected.eventType = act.slice(6);
    return nextQuestion();
  }
  if (act.startsWith('skip:')) {
    const k = act.slice(5);
    collected[k] = k === 'date' ? '' : 0;
    return nextQuestion();
  }
  if (act === 'apply-collected') {
    const patch = Object.fromEntries(Object.entries(collected).filter(([, v]) => v !== '' && v !== 0 && v !== null));
    project.update(patch);
    collected = {};
    awaiting = null;
    return bot(t('assistant.applied'), [
      { href: project.data.guests ? '/creer?step=4' : '/creer?step=2', label: t('assistant.continueConfigurator'), primary: true },
      { act: 'ideas', label: t('assistant.menu.ideas') },
    ]);
  }
  if (act === 'decline') {
    collected = {};
    awaiting = null;
    return bot(t('assistant.declined'), MENU());
  }
  if (act.startsWith('sug:')) {
    const sug = suggestions(project.data, state.catalog, { limit: 4 }).items[Number(act.slice(4))];
    if (!sug) return bot(t('assistant.sugGone'), MENU());
    project.update({ items: applySuggestion(project.data, sug.apply).items });
    const est = estimate(project.data, state.catalog);
    return bot(t('assistant.sugApplied', { total: money(est.total) }), [
      { act: 'budget', label: t('assistant.checkAgain') },
      { href: '/creer?step=8', label: t('assistant.seeRecap') },
    ]);
  }
  if (act.startsWith('faq:')) {
    const f = state.catalog.faqs.find((x) => x.id === Number(act.slice(4)));
    if (f) {
      messages.push({ from: 'user', body: L(f.question) });
      return bot(L(f.answer), [{ act: 'faq', label: t('assistant.otherQuestions') }, { act: 'menu', label: t('assistant.menu.back') }]);
    }
  }
  if (act === 'wa-recap') return openWhatsapp(projectRecapText(project.data, estimate(project.data, state.catalog)));
  if (act === 'wa-plain') return openWhatsapp(t('whatsapp.defaultText'));
  const topics = { ideas, budget: budgetTopic, estimate: estimateTopic, summary: summaryTopic, faq: faqTopic, human: humanTopic };
  if (topics[act]) return topics[act]();
}

const QUICK_ECHO = new Set(['start', 'ideas', 'budget', 'estimate', 'summary', 'faq', 'human']);

export function initAssistant() {
  render();
  const rootEl = $('#assistant-root');
  rootEl.addEventListener('click', (e) => {
    if (e.target.closest('#as-fab')) {
      open = !open;
      if (open && !started) {
        started = true;
        greet();
      }
      return render({ focus: open });
    }
    const a = e.target.closest('[data-act]');
    if (a) {
      const act = a.dataset.act;
      if (QUICK_ECHO.has(act) || act.startsWith('event:') || act.startsWith('skip:') || act === 'apply-collected' || act === 'decline') {
        messages.push({ from: 'user', body: a.textContent.trim() });
        history.push({ role: 'user', content: a.textContent.trim() });
      }
      dispatch(act);
      return;
    }
    const link = e.target.closest('a[href^="/"]');
    if (link && window.innerWidth < 560) {
      open = false;
      render();
    }
  });
  rootEl.addEventListener('submit', (e) => {
    if (e.target.id !== 'as-form') return;
    e.preventDefault();
    const input = $('#as-input');
    const text = input.value.trim();
    if (!text) return;
    user(text);
    freeText(text);
    $('#as-input')?.focus();
  });
  rootEl.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) {
      open = false;
      render();
      $('#as-fab')?.focus();
    }
  });
  on('assistant:open', () => {
    open = true;
    if (!started) {
      started = true;
      greet();
    }
    render({ focus: true });
  });
  on('lang', () => render());
}

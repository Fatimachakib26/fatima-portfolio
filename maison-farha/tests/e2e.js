// End-to-end browser test of the client journey and the admin dashboard.
// Usage: npm run test:e2e   (requires Playwright + Chromium available on the machine)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'farha-e2e-'));
process.env.ADMIN_EMAIL = 'admin@example.test';
process.env.ADMIN_PASSWORD = 'admin-password-123';
delete process.env.ANTHROPIC_API_KEY;
const { createApp } = await import('../server/index.js');
const { server } = createApp({ dataDir });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const shots = process.env.E2E_SHOTS || path.join(path.dirname(new URL(import.meta.url).pathname), 'screenshots');
fs.mkdirSync(shots, { recursive: true });

const browser = await chromium.launch();
const errors = [];
function watch(page, label) {
  page.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text()) && !/ERR_|net::/.test(m.text())) errors.push(`${label}: ${m.text()}`);
  });
}
const step = async (name, fn) => {
  process.stdout.write(`• ${name} … `);
  await fn();
  console.log('ok');
};

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'fr-FR' });
  // Block external font requests so tests run offline.
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage();
  watch(page, 'client');

  await step('home page renders (FR)', async () => {
    await page.goto(base + '/');
    await page.waitForSelector('.hero h1');
    assert.match(await page.textContent('.hero h1'), /célébration/);
    await page.screenshot({ path: path.join(shots, 'home-fr.png'), fullPage: false });
  });

  await step('language switch to Arabic sets RTL', async () => {
    await page.selectOption('#lang-select', 'ar');
    await page.waitForFunction(() => document.documentElement.dir === 'rtl');
    assert.equal(await page.getAttribute('html', 'lang'), 'ar');
    await page.screenshot({ path: path.join(shots, 'home-ar.png') });
    await page.selectOption('#lang-select', 'dar');
    await page.waitForFunction(() => document.documentElement.lang === 'ar-MA' || document.documentElement.lang === 'dar' || document.documentElement.dir === 'rtl');
    await page.selectOption('#lang-select', 'en');
    await page.waitForFunction(() => document.documentElement.dir === 'ltr');
    assert.match(await page.textContent('.hero h1'), /celebration/i);
    await page.selectOption('#lang-select', 'fr');
  });

  await step('services page lists categories with "Prix à confirmer"', async () => {
    await page.goto(base + '/services');
    await page.waitForSelector('text=Prix à confirmer');
  });

  await step('configurator: full journey to quote', async () => {
    const cat = await page.evaluate(() => fetch('/api/catalog').then((r) => r.json()));
    const id = (slug) => cat.services.find((x) => x.slug === slug).id;
    await page.goto(base + '/creer');
    await page.click('[data-event="baby-shower"]'); // auto-advances to step 2
    await page.waitForSelector('#guests');
    await page.click('[data-next]');
    await page.waitForSelector('.toast'); // guests required
    await page.fill('#guests', '40');
    await page.fill('#date', '2027-06-21');
    await page.click('[data-next]');
    await page.fill('#budget', '15000');
    await page.click('[data-next]');
    await page.click('[data-style="theme"] >> nth=0');
    await page.click('[data-next]');
    await page.click(`[data-toggle="${id('gateau-personnalise')}"]`);
    await page.click(`[data-toggle="${id('sables-decores')}"]`);
    await page.click(`[data-toggle="${id('deco-espace-signature')}"]`).catch(() => {});
    // go back and forth: selection must be kept
    await page.click('[data-prev]');
    await page.click('[data-next]');
    assert.equal(await page.getAttribute(`[data-toggle="${id('gateau-personnalise')}"]`, 'aria-pressed'), 'true');
    await page.click('[data-next]');
    // personalisation: choose a model, type a name, preview updates
    await page.click(`[data-item="${id('gateau-personnalise')}"] .opt-value >> nth=1`);
    const nameInput = page.locator(`[data-item="${id('gateau-personnalise')}"] input[data-opt-text]`).first();
    await nameInput.fill('Lina');
    await page.waitForFunction((sid) => document.querySelector(`[data-preview="${sid}"]`)?.textContent.includes('Lina'), id('gateau-personnalise'));
    await page.screenshot({ path: path.join(shots, 'custom.png') });
    await page.click('[data-next]');
    await page.waitForSelector('[data-variant], .variants');
    await page.screenshot({ path: path.join(shots, 'proposals.png') });
    await page.click('[data-next]');
    assert.match(await page.textContent('.step-panel'), /Prix à confirmer|à confirmer/);
    await page.screenshot({ path: path.join(shots, 'recap.png'), fullPage: true });
    await page.click('[data-next]');
    await page.fill('#q-name', 'Cliente Test');
    await page.fill('#q-phone', '+212600000000');
    await page.check('input[name="consent"]');
    await page.click('#quote-form button[type="submit"]');
    await page.waitForSelector('text=/MF-\\d{4}-\\d{4}/');
    await page.screenshot({ path: path.join(shots, 'quote-sent.png') });
  });

  await step('client space shows the request on this device', async () => {
    await page.goto(base + '/compte');
    await page.waitForSelector('text=MF-');
    assert.match(await page.textContent('main'), /Nouvelle demande/);
  });

  await step('assistant: guided conversation without AI', async () => {
    await page.click('.assistant-fab');
    await page.waitForSelector('#as-panel .bubble');
    await page.fill('#as-input', 'je veux faire un sbou3');
    await page.press('#as-input', 'Enter');
    await page.waitForSelector('#as-panel .bubble.bot >> nth=1');
    const txt = await page.textContent('#as-panel');
    assert.match(txt, /Sbou3|sbou3/i);
    await page.screenshot({ path: path.join(shots, 'assistant.png') });
  });

  await step('WhatsApp button explains when number is not configured', async () => {
    await page.click('#wa-float');
    await page.waitForSelector('.modal');
    assert.match(await page.textContent('.modal'), /bientôt/);
    await page.keyboard.press('Escape');
  });

  // ---- Admin ----
  const actx = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: 'fr-FR' });
  await actx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const ap = await actx.newPage();
  watch(ap, 'admin');

  await step('admin login', async () => {
    await ap.goto(base + '/admin');
    await ap.fill('input[name="email"]', 'admin@example.test');
    await ap.fill('input[name="password"]', 'admin-password-123');
    await ap.click('button[type="submit"]');
    await ap.waitForSelector('.kpis');
    await ap.screenshot({ path: path.join(shots, 'admin-dashboard.png') });
  });

  await step('admin: open quote, change status, add note & reply', async () => {
    await ap.click('[data-section="quotes"]');
    await ap.waitForSelector('text=MF-');
    await ap.click('[data-quote]');
    await ap.waitForSelector('#q-status');
    await ap.selectOption('#q-status', 'quote_sent');
    await ap.waitForSelector('text=Statut mis à jour');
    await ap.waitForFunction(() => document.querySelector('#q-status')?.value === 'quote_sent');
    await ap.fill('#q-body', 'Remarque réservée équipe');
    await ap.check('#q-msg input[name="internal"]');
    await ap.click('#q-msg button[type="submit"]');
    await ap.waitForSelector('.msg-internal >> text=Remarque réservée équipe');
    await ap.fill('#q-body', 'Bonjour, votre devis est prêt.');
    await ap.uncheck('#q-msg input[name="internal"]');
    await ap.click('#q-msg button[type="submit"]');
    await ap.waitForSelector('.msg-admin >> text=votre devis est prêt');
    await ap.screenshot({ path: path.join(shots, 'admin-quote.png') });
    await ap.keyboard.press('Escape');
  });

  await step('admin: set a service price', async () => {
    await ap.click('[data-section="services"]');
    await ap.waitForSelector('text=Gâteau personnalisé');
    await ap.click('tr:has-text("Gâteau personnalisé")');
    await ap.fill('.modal input[name="price"]', '900');
    await ap.click('.modal form button[type="submit"] >> nth=0');
    await ap.waitForSelector('tr:has-text("Gâteau personnalisé") >> text=900');
  });

  await step('admin: configure WhatsApp number', async () => {
    await ap.click('[data-section="settings"]');
    await ap.fill('input[name="whatsapp_number"]', '212600000000');
    await ap.click('#settings-form button[type="submit"]');
    await ap.waitForSelector('text=Paramètres enregistrés');
  });

  await step('client sees reply, status and real price', async () => {
    await page.goto(base + '/compte');
    await page.waitForSelector('text=Devis envoyé');
    assert.match(await page.textContent('main'), /votre devis est prêt/);
    assert.doesNotMatch(await page.textContent('main'), /Remarque réservée équipe/);
    await page.goto(base + '/services');
    await page.waitForSelector('text=900');
  });

  await step('mobile layout (Arabic)', async () => {
    const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true });
    await m.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    const mp = await m.newPage();
    watch(mp, 'mobile');
    await mp.goto(base + '/creer?lang=ar');
    await mp.waitForFunction(() => document.documentElement.dir === 'rtl');
    await mp.screenshot({ path: path.join(shots, 'mobile-ar.png') });
    const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 1, `horizontal overflow ${overflow}px`);
    await m.close();
  });

  assert.deepEqual(errors, [], 'browser errors');
  console.log('\nAll end-to-end checks passed. Screenshots in', shots);
} finally {
  await browser.close();
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
}

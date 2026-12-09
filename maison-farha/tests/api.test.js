// API tests: run with `npm test`. Uses a throwaway data directory; never touches ./data.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'farha-test-'));
process.env.ADMIN_EMAIL = 'admin@example.test';
process.env.ADMIN_PASSWORD = 'admin-password-123';
delete process.env.ANTHROPIC_API_KEY;
delete process.env.ANTHROPIC_AUTH_TOKEN;

const { createApp } = await import('../server/index.js');
let server, base;

before(async () => {
  ({ server } = createApp({ dataDir }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

function client() {
  let cookie = '';
  return async function call(method, url, body, headers = {}) {
    const h = { ...headers };
    if (method !== 'GET') h['X-Requested-With'] = 'farha';
    if (cookie) h.Cookie = cookie;
    let payload;
    if (body instanceof Buffer) payload = body;
    else if (body !== undefined) {
      h['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    const res = await fetch(base + url, { method, headers: h, body: payload });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = text; }
    return { status: res.status, body: json, headers: res.headers };
  };
}

const anon = client();
const admin = client();
const shopper = client();
let catalog, project, token, quoteRef, quoteId;

test('public config hides secrets and reports unconfigured contact settings', async () => {
  const r = await anon('GET', '/api/config');
  assert.equal(r.status, 200);
  assert.equal(r.body.settings.whatsapp_number, '');
  assert.equal(r.body.ai, false);
  assert.ok(!JSON.stringify(r.body).includes('quote_counter'));
});

test('catalogue is seeded with no invented prices', async () => {
  const r = await anon('GET', '/api/catalog');
  assert.equal(r.status, 200);
  catalog = r.body;
  assert.equal(catalog.categories.length, 6);
  assert.ok(catalog.services.length > 20);
  assert.ok(catalog.services.every((s) => s.price === null));
  assert.ok(catalog.packs.every((p) => p.price === null));
  assert.equal(catalog.partners, undefined);
});

test('CSRF header is required on writes', async () => {
  const r = await fetch(base + '/api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(r.status, 403);
});

test('security headers are sent', async () => {
  const r = await anon('GET', '/');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-security-policy'), /default-src 'self'/);
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
});

test('anonymous project: create, update, token-protected access', async () => {
  const cake = catalog.services.find((s) => s.slug === 'gateau-personnalise');
  const r = await anon('POST', '/api/projects', {
    lang: 'fr',
    data: { eventType: 'baby-shower', guests: 40, budget: 15000, items: [{ serviceId: cake.id, qty: 1, options: {} }] },
  });
  assert.equal(r.status, 200);
  assert.ok(r.body.token.length >= 20);
  project = r.body;
  token = r.body.token;
  assert.equal(project.estimate.total, 0);
  assert.equal(project.estimate.lines[0].status, 'to_confirm');

  const noToken = await anon('GET', `/api/projects/${project.id}`);
  assert.equal(noToken.status, 403);
  const wrong = await anon('GET', `/api/projects/${project.id}`, undefined, { 'X-Project-Token': 'x'.repeat(40) });
  assert.equal(wrong.status, 403);

  const upd = await anon('PUT', `/api/projects/${project.id}`, { data: { ...project.data, guests: 60, city: 'Tanger' } }, { 'X-Project-Token': token });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.data.guests, 60);
});

test('project input is sanitised', async () => {
  const r = await anon('POST', '/api/projects', { data: { guests: 999999, date: 'not-a-date', items: [{ serviceId: 'x' }] } });
  assert.equal(r.status, 200);
  assert.ok(r.body.data.guests <= 5000);
  assert.equal(r.body.data.date, '');
  assert.equal(r.body.data.items.length, 0);
});

test('quote request validation and submission', async () => {
  const h = { 'X-Project-Token': token };
  const noConsent = await anon('POST', `/api/projects/${project.id}/quote`, { name: 'Test', phone: '0600000000' }, h);
  assert.equal(noConsent.status, 400);
  assert.equal(noConsent.body.error, 'consent_required');
  const noContact = await anon('POST', `/api/projects/${project.id}/quote`, { name: 'Test', consent: true }, h);
  assert.equal(noContact.body.error, 'contact_required');

  const ok = await anon('POST', `/api/projects/${project.id}/quote`, { name: 'Client Test', phone: '+212600000000', consent: true, contactPref: 'whatsapp', message: 'Bonjour' }, h);
  assert.equal(ok.status, 200);
  assert.match(ok.body.ref, /^MF-\d{4}-0001$/);
  assert.equal(ok.body.status, 'new');
  quoteRef = ok.body.ref;

  const del = await anon('DELETE', `/api/projects/${project.id}`, undefined, h);
  assert.equal(del.body.error, 'project_has_quotes');
});

test('admin endpoints require an admin session', async () => {
  assert.equal((await anon('GET', '/api/admin/stats')).status, 401);
  const reg = await shopper('POST', '/api/auth/register', { email: 'client@example.test', password: 'client-password-1', name: 'Cliente' });
  assert.equal(reg.status, 200);
  assert.equal((await shopper('GET', '/api/admin/stats')).status, 403);
});

test('accounts: duplicate email, wrong password, claim project', async () => {
  const dup = await anon('POST', '/api/auth/register', { email: 'client@example.test', password: 'another-password', name: 'X' });
  assert.equal(dup.status, 409);
  const weak = await anon('POST', '/api/auth/register', { email: 'b@example.test', password: 'short', name: 'X' });
  assert.equal(weak.status, 400);
  const bad = await client()('POST', '/api/auth/login', { email: 'client@example.test', password: 'wrong-password' });
  assert.equal(bad.status, 401);

  const claim = await shopper('POST', `/api/projects/${project.id}/claim`, undefined, { 'X-Project-Token': token });
  assert.equal(claim.status, 200);
  const mine = await shopper('GET', '/api/me/quotes');
  assert.equal(mine.body.length, 1);
  assert.equal(mine.body[0].ref, quoteRef);
});

test('admin: login, set prices, estimate becomes real', async () => {
  const login = await admin('POST', '/api/auth/login', { email: 'admin@example.test', password: 'admin-password-123' });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.role, 'admin');

  const stats = await admin('GET', '/api/admin/stats');
  assert.equal(stats.body.quotes.new, 1);
  assert.equal(stats.body.whatsappConfigured, false);

  const cake = catalog.services.find((s) => s.slug === 'gateau-personnalise');
  const upd = await admin('PUT', `/api/admin/services/${cake.id}`, { price: 800 });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.price, 800);

  const p = await shopper('PUT', `/api/projects/${project.id}`, { data: project.data });
  const line = p.body.estimate.lines[0];
  // price-affecting options (model/size) still have no supplement configured → partial, not invented
  assert.ok(['priced', 'partial'].includes(line.status));
  assert.equal(p.body.estimate.total, 800);
});

test('admin: quotes, status changes, internal notes stay internal', async () => {
  const list = await admin('GET', '/api/admin/quotes');
  assert.equal(list.body.length, 1);
  quoteId = list.body[0].id;
  assert.equal((await admin('PATCH', `/api/admin/quotes/${quoteId}`, { status: 'bogus' })).status, 400);
  assert.equal((await admin('PATCH', `/api/admin/quotes/${quoteId}`, { status: 'quote_sent' })).body.status, 'quote_sent');
  await admin('POST', `/api/admin/quotes/${quoteId}/messages`, { body: 'Note interne secrète', internal: true });
  await admin('POST', `/api/admin/quotes/${quoteId}/messages`, { body: 'Votre devis est prêt.', internal: false });

  const mine = await shopper('GET', '/api/me/quotes');
  assert.equal(mine.body[0].status, 'quote_sent');
  const bodies = mine.body[0].messages.map((m) => m.body);
  assert.deepEqual(bodies, ['Votre devis est prêt.']);

  const reply = await shopper('POST', `/api/quotes/${quoteRef}/messages`, { body: 'Merci !' });
  assert.equal(reply.status, 200);
  const detail = await admin('GET', `/api/admin/quotes/${quoteId}`);
  assert.equal(detail.body.messages.length, 3);
});

test('admin: settings validation (WhatsApp number)', async () => {
  assert.equal((await admin('PUT', '/api/admin/settings', { whatsapp_number: 'abc' })).status, 400);
  assert.equal((await admin('PUT', '/api/admin/settings', { whatsapp_number: '+212 600-000000' })).status, 200);
  const cfg = await anon('GET', '/api/config');
  assert.equal(cfg.body.settings.whatsapp_number, '212600000000');
});

test('admin: catalogue CRUD', async () => {
  const cat = catalog.categories[0];
  const created = await admin('POST', '/api/admin/services', {
    category_id: cat.id, name: { fr: 'Service test', en: 'Test service' }, pricing_mode: 'per_guest', price: 50,
  });
  assert.equal(created.status, 200);
  assert.equal(created.body.slug, 'service-test');
  const noName = await admin('POST', '/api/admin/services', { category_id: cat.id });
  assert.equal(noName.status, 400);
  const delCat = await admin('DELETE', `/api/admin/categories/${cat.id}`);
  assert.equal(delCat.body.error, 'category_not_empty');
  assert.equal((await admin('DELETE', `/api/admin/services/${created.body.id}`)).status, 200);
  assert.equal((await admin('GET', '/api/admin/unknown')).status, 404);
});

test('admin: uploads validate image bytes', async () => {
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da6364f8ffbf1e000502027fa1d0e5c80000000049454e44ae426082', 'hex');
  const ok = await admin('POST', '/api/admin/uploads', png, { 'Content-Type': 'image/png' });
  assert.equal(ok.status, 200);
  const served = await fetch(base + ok.body.url);
  assert.equal(served.status, 200);
  const fake = await admin('POST', '/api/admin/uploads', Buffer.from('<script>alert(1)</script>xxxxxxxx'), { 'Content-Type': 'image/png' });
  assert.equal(fake.status, 400);
  const svg = await admin('POST', '/api/admin/uploads', Buffer.from('<svg/>'), { 'Content-Type': 'image/svg+xml' });
  assert.equal(svg.status, 415);
});

test('contact form', async () => {
  assert.equal((await anon('POST', '/api/contact', { name: 'A', email: 'a@example.test', message: 'Bonjour à vous' })).body.error, 'consent_required');
  assert.equal((await anon('POST', '/api/contact', { name: 'A', email: 'a@example.test', message: 'Bonjour', consent: true })).status, 200);
  const list = await admin('GET', '/api/admin/contacts');
  assert.equal(list.body.length, 1);
});

test('assistant AI endpoint is disabled without a server-side key', async () => {
  const r = await anon('POST', '/api/assistant', { lang: 'fr', messages: [{ role: 'user', content: 'Bonjour' }] });
  assert.equal(r.status, 503);
  assert.equal(r.body.error, 'ai_unavailable');
});

test('path traversal and SPA fallback', async () => {
  assert.notEqual((await fetch(base + '/..%2f..%2fpackage.json')).status, 200);
  const spa = await fetch(base + '/creer');
  assert.equal(spa.status, 200);
  assert.match(await spa.text(), /id="main"/);
});

import { readJson, rateLimit, bad } from '../lib/http.js';
import { str, email, phone, bool } from '../lib/validate.js';
import { getSettings, loadCatalog } from '../db.js';
import { aiAvailable } from './assistant.js';

const PUBLIC_SETTINGS = ['whatsapp_number', 'contact_email', 'contact_phone', 'instagram_url', 'address', 'currency'];

export function publicRoutes(r) {
  r.get('/api/config', ({ db, user }) => {
    const s = getSettings(db);
    const settings = {};
    for (const k of PUBLIC_SETTINGS) settings[k] = s[k] || '';
    return {
      settings,
      ai: aiAvailable() && s.assistant_ai_enabled === '1',
      user,
    };
  });

  r.get('/api/catalog', ({ db }) => {
    const c = loadCatalog(db);
    delete c.partners;
    return c;
  });

  r.post('/api/contact', async ({ req, db, ip }) => {
    rateLimit(`contact:${ip}`, 8, 3600_000);
    const b = await readJson(req);
    if (b.website) return { ok: true }; // honeypot
    const name = str(b.name, 'name', { required: true, max: 120 });
    const mail = email(b.email);
    const tel = phone(b.phone);
    if (!mail && !tel) throw bad('contact_required');
    const subject = str(b.subject, 'subject', { max: 160 });
    const message = str(b.message, 'message', { required: true, max: 4000, min: 5 });
    if (!bool(b.consent)) throw bad('consent_required');
    const lang = ['fr', 'ar', 'dar', 'en'].includes(b.lang) ? b.lang : 'fr';
    db.prepare(
      'INSERT INTO contact_messages (name, email, phone, subject, message, lang, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(name, mail, tel, subject, message, lang, Date.now());
    return { ok: true };
  });
}

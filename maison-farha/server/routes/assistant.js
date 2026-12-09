// Farha Assistant — optional AI mode.
// The guided assistant runs entirely in the browser and needs no key. When ANTHROPIC_API_KEY is set
// on the SERVER, free-text questions are answered by Claude with the client's project as context.
// The key never reaches the browser, and the model has no tools: it can advise, never modify.

import { readJson, rateLimit, bad, HttpError } from '../lib/http.js';
import { sanitizeProject } from '../lib/project.js';
import { loadCatalog, getSettings } from '../db.js';
import { estimate, formatMoney } from '../../shared/pricing.js';

const LANG_NAMES = {
  fr: 'français',
  ar: 'arabe standard (العربية الفصحى)',
  dar: 'darija marocaine écrite en lettres arabes',
  en: 'anglais',
};

export function aiAvailable() {
  if (process.env.FARHA_AI === '0') return false;
  // Both a server-side key and the model id (FARHA_AI_MODEL) are required: nothing is guessed.
  return !!((process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) && process.env.FARHA_AI_MODEL);
}

let clientPromise = null;
async function getClient() {
  if (!clientPromise) {
    clientPromise = import('@anthropic-ai/sdk').then(({ default: Anthropic }) => new Anthropic());
  }
  return clientPromise;
}

const L = (obj, lang) => (obj && (obj[lang] || obj.fr)) || '';

function catalogSummary(catalog, currency) {
  const lines = [];
  for (const cat of catalog.categories) {
    lines.push(`## ${cat.name.fr}`);
    for (const s of catalog.services.filter((x) => x.category_id === cat.id)) {
      const mode = { fixed: 'forfait', per_guest: 'par invité', per_unit: `par ${L(s.unit, 'fr') || 'unité'}` }[s.pricing_mode];
      const price = s.price === null ? 'Prix à confirmer' : `${formatMoney(s.price, 'fr', currency)} (${mode})`;
      const who = s.provider === 'partner' ? ', réalisé par un partenaire' : '';
      lines.push(`- ${s.name.fr} — ${price}${who}. ${s.description.fr || ''}`);
    }
  }
  return lines.join('\n');
}

function projectSummary(data, catalog, currency) {
  const ev = catalog.eventTypes.find((e) => e.slug === data.eventType);
  const est = estimate(data, catalog);
  const svc = (id) => catalog.services.find((s) => s.id === id);
  const style = (kind, slug) => catalog.styles.find((s) => s.kind === kind && s.slug === slug)?.name?.fr;
  const parts = [
    `Type d'événement : ${ev ? ev.name.fr : data.eventOther || 'non renseigné'}`,
    `Date : ${data.date || 'non renseignée'}`,
    `Ville / lieu : ${[data.city, data.venue].filter(Boolean).join(', ') || 'non renseigné'}`,
    `Invités : ${data.guests || 'non renseigné'}`,
    `Budget : ${data.budget ? formatMoney(data.budget, 'fr', currency) : 'non renseigné'}`,
    `Style : thème ${style('theme', data.style.theme) || '—'}, palette ${style('palette', data.style.palette) || '—'}, ambiance ${style('ambiance', data.style.ambiance) || '—'}, décoration ${style('decor', data.style.decor) || '—'}`,
    `Prestations choisies : ${data.items.map((it) => svc(it.serviceId)?.name?.fr).filter(Boolean).join(', ') || 'aucune'}`,
    `Estimation actuelle (tarifs connus uniquement) : ${formatMoney(est.total, 'fr', currency)}${est.pendingCount ? `, dont ${est.pendingCount} élément(s) « à confirmer » non inclus` : ''}${est.overBudget ? ' — AU-DESSUS du budget' : ''}`,
  ];
  return parts.join('\n');
}

function systemPrompt({ catalog, settings, data, lang }) {
  const currency = settings.currency || 'MAD';
  return `Tu es « Farha Assistant », l'assistante de Maison Farha, agence événementielle basée à Tanger (Maroc) qui accompagne les particuliers pour leurs événements privés et familiaux : baby showers, gender reveals, khotba et fiançailles, anniversaires, sbou3, henna, brunchs, réceptions privées et célébrations familiales.

Ton rôle : accueillir chaleureusement, comprendre le besoin, poser des questions simples UNE PAR UNE, expliquer les prestations, proposer des idées adaptées au budget, aider à personnaliser, expliquer l'estimation, résumer les choix et orienter vers l'équipe humaine quand c'est nécessaire.

Règles impératives :
- Réponds en ${LANG_NAMES[lang] || 'français'}, avec un ton doux, élégant et bienveillant. Réponses courtes : 120 mots maximum.
- N'invente JAMAIS de prix, de disponibilité, de partenaire, d'avis client ni de coordonnées. Utilise uniquement les tarifs listés ci-dessous ; si un tarif est « Prix à confirmer », dis-le et propose une demande de devis.
- Ne présente jamais une réservation ou une commande comme confirmée : seule l'équipe Maison Farha confirme, après étude et devis.
- Tu ne peux pas modifier le projet de la cliente. Suggère, et indique où cliquer dans le configurateur (« Créer mon événement ») ; la décision lui appartient.
- Ne redemande pas une information déjà présente dans le projet ci-dessous.
- Si la demande sort de ton champ ou nécessite une confirmation (disponibilité, négociation, réservation), ou si la cliente le souhaite, propose de contacter l'équipe via ${settings.whatsapp_number ? 'WhatsApp (bouton vert) ou ' : ''}le formulaire de contact.
- L'estimation est indicative : le devis final dépend des disponibilités, des quantités, des prestataires et de la validation de Maison Farha.

# Catalogue actuel
${catalogSummary(catalog, currency)}

# Projet actuel de la cliente
${projectSummary(data, catalog, currency)}`;
}

function cleanMessages(raw) {
  if (!Array.isArray(raw)) throw bad('invalid', { field: 'messages' });
  const msgs = [];
  for (const m of raw.slice(-14)) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') continue;
    const content = m.content.trim().slice(0, 1500);
    if (!content) continue;
    const last = msgs[msgs.length - 1];
    if (last && last.role === m.role) last.content += `\n\n${content}`;
    else msgs.push({ role: m.role, content });
  }
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') throw bad('invalid', { field: 'messages' });
  return msgs;
}

export function assistantRoutes(r) {
  r.post('/api/assistant', async (ctx) => {
    const settings = getSettings(ctx.db);
    if (!aiAvailable() || settings.assistant_ai_enabled !== '1') throw new HttpError(503, 'ai_unavailable');
    rateLimit(`ai:${ctx.ip}`, 30, 3600_000);
    const b = await readJson(ctx.req);
    const lang = ['fr', 'ar', 'dar', 'en'].includes(b.lang) ? b.lang : 'fr';
    const messages = cleanMessages(b.messages);
    const data = sanitizeProject(b.project || {});
    const catalog = loadCatalog(ctx.db);
    const client = await getClient();
    let response;
    try {
      response = await client.beta.messages.create({
        model: process.env.FARHA_AI_MODEL,
        max_tokens: 4000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'low' },
        system: systemPrompt({ catalog, settings, data, lang }),
        messages,
      });
    } catch (err) {
      console.error('[assistant] API error:', err?.status, err?.message);
      throw new HttpError(502, 'ai_error');
    }
    if (response.stop_reason === 'refusal') return { reply: null, code: 'refusal' };
    const reply = response.content
      .filter((blk) => blk.type === 'text')
      .map((blk) => blk.text)
      .join('\n')
      .trim();
    return { reply: reply || null, code: reply ? 'ok' : 'empty' };
  });
}

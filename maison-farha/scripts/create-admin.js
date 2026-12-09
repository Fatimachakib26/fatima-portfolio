// Usage: npm run admin:create -- admin@exemple.ma "mot-de-passe-long"
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../server/db.js';
import { hashPassword, validatePassword } from '../server/lib/auth.js';

const [emailArg, password, ...nameParts] = process.argv.slice(2);
if (!emailArg || !password) {
  console.error('Usage: npm run admin:create -- <email> <mot-de-passe (10 caractères min.)> [nom]');
  process.exit(1);
}
const email = emailArg.trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
  console.error('Adresse e-mail invalide.');
  process.exit(1);
}
if (!validatePassword(password)) {
  console.error('Le mot de passe doit contenir au moins 10 caractères.');
  process.exit(1);
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const db = openDb(process.env.DATA_DIR || path.join(root, 'data'));
const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
if (existing) {
  db.prepare("UPDATE users SET password_hash = ?, role = 'admin', active = 1 WHERE id = ?").run(hashPassword(password), existing.id);
  console.log(`Compte existant promu administrateur et mot de passe mis à jour : ${email}`);
} else {
  db.prepare('INSERT INTO users (email, password_hash, name, role, created_at) VALUES (?, ?, ?, ?, ?)').run(
    email, hashPassword(password), nameParts.join(' ') || 'Administration', 'admin', Date.now()
  );
  console.log(`Administrateur créé : ${email}`);
}

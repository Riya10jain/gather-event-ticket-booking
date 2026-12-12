import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { initDb, closeDb, getDb } from '../db/database';

function getArg(name: string): string | undefined {
  const prefix = `--${name}=`;
  const arg = process.argv.find((a) => a.startsWith(prefix));
  if (arg) return arg.slice(prefix.length);
  return process.env[name.toUpperCase()];
}

async function main() {
  const name = (getArg('name') || process.env.ADMIN_NAME || '').trim();
  const email = (getArg('email') || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = getArg('password') || process.env.ADMIN_PASSWORD || '';

  if (!name) throw new Error('Missing admin name. Provide --name=... or ADMIN_NAME.');
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Missing/invalid admin email. Provide --email=... or ADMIN_EMAIL.');
  if (!password || password.length < 6) throw new Error('Missing/weak admin password. Provide --password=... or ADMIN_PASSWORD (min 6 chars).');

  initDb();
  const db = getDb();
  const existing = db.prepare('SELECT id, role FROM users WHERE email = ?').get(email) as { id: number; role: string } | undefined;

  if (existing) {
    if (existing.role === 'admin') {
      console.log(`Admin already exists for ${email} (no changes made).`);
    } else {
      console.log(`User ${email} already exists with role='${existing.role}'. No role changes were made.`);
      console.log('Use a different email, or manually review the database if you intended to promote this account.');
      process.exitCode = 2;
    }
    closeDb();
    return;
  }

  const password_hash = bcrypt.hashSync(password, 10);
  db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(name, email, password_hash, 'admin');

  console.log(`Admin account created for ${email}.`);
  closeDb();
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});

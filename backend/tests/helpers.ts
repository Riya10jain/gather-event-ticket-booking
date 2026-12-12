import { initDb, closeDb, getDb } from '../src/db/database';
import { createApp } from '../src/app';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

export function setupTestApp() {
  const dbPath = path.join(__dirname, `../data/test-${process.pid}-${Date.now()}.db`);
  initDb(dbPath);
  const app = createApp();
  return { app, dbPath };
}

export function teardownTestApp(dbPath: string) {
  closeDb();
  for (const suffix of ['', '-wal', '-shm']) {
    const p = dbPath + suffix;
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
}

export async function registerUser(app: any, overrides: Partial<{ name: string; email: string; password: string; role: string }> = {}) {
  const payload = {
    name: 'Test User',
    email: `user${Date.now()}${Math.random()}@example.com`,
    password: 'password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  return { res, payload };
}

export async function registerAdmin(app: any) {
  // Admin accounts are provisioned outside public registration.
  // For tests we insert an admin user directly in the test DB, then log in via the public API.
  const payload = {
    name: 'Admin',
    email: `admin${Date.now()}${Math.random()}@example.com`,
    password: 'password123',
  };
  const db = getDb();
  const password_hash = bcrypt.hashSync(payload.password, 10);
  db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(payload.name, payload.email.toLowerCase(), password_hash, 'admin');

  const res = await request(app).post('/api/auth/login').send({ email: payload.email, password: payload.password });
  return { res, payload };
}

export function futureDate(daysAhead = 7): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(18, 0, 0, 0);
  return d.toISOString();
}

export function pastDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString();
}

export function eventPayload(overrides: Record<string, any> = {}) {
  return {
    event_code: `EVT-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    name: 'Tech Conference',
    venue: 'Convention Center',
    category: 'conference',
    date_time: futureDate(),
    ticket_price: 500,
    seats_available: 100,
    ...overrides,
  };
}

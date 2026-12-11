import { initDb, closeDb, getDb } from '../src/db/database';
import { createApp } from '../src/app';
import request from 'supertest';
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
  return registerUser(app, { name: 'Admin', email: `admin${Date.now()}${Math.random()}@example.com`, role: 'admin' });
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

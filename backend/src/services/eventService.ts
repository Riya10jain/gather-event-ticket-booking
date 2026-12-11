import { getDb } from '../db/database';
import { Event } from '../types';
import { AppError } from './authService';

export interface CreateEventInput {
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
}

export interface UpdateEventInput extends Partial<CreateEventInput> {}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: string;
  date_from?: string;
  date_to?: string;
  min_price?: number;
  max_price?: number;
}

function validateEventInput(input: Partial<CreateEventInput>, partial = false): void {
  const required: (keyof CreateEventInput)[] = ['event_code', 'name', 'venue', 'category', 'date_time', 'ticket_price', 'seats_available'];
  if (!partial) {
    for (const key of required) {
      if (input[key] === undefined || input[key] === null || (typeof input[key] === 'string' && !(input[key] as string).trim())) {
        throw new AppError(400, `${key} is required`);
      }
    }
  }
  if (input.event_code !== undefined && !String(input.event_code).trim()) throw new AppError(400, 'event_code is required');
  if (input.name !== undefined && !String(input.name).trim()) throw new AppError(400, 'name is required');
  if (input.venue !== undefined && !String(input.venue).trim()) throw new AppError(400, 'venue is required');
  if (input.category !== undefined && !String(input.category).trim()) throw new AppError(400, 'category is required');
  if (input.date_time !== undefined) {
    const d = new Date(input.date_time);
    if (Number.isNaN(d.getTime())) throw new AppError(400, 'date_time must be a valid ISO date-time');
  }
  if (input.ticket_price !== undefined) {
    if (typeof input.ticket_price !== 'number' || !Number.isFinite(input.ticket_price) || input.ticket_price < 0) {
      throw new AppError(400, 'ticket_price must be a non-negative number');
    }
  }
  if (input.seats_available !== undefined) {
    if (!Number.isInteger(input.seats_available) || input.seats_available < 0) {
      throw new AppError(400, 'seats_available must be a non-negative integer');
    }
  }
}

export function createEvent(input: CreateEventInput, createdBy: number): Event {
  validateEventInput(input);
  const db = getDb();
  const dup = db.prepare('SELECT id FROM events WHERE event_code = ?').get(input.event_code.trim());
  if (dup) throw new AppError(409, 'Event code already exists. Please use a unique event code.');

  const info = db
    .prepare(
      `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      input.event_code.trim(),
      input.name.trim(),
      input.venue.trim(),
      input.category.trim(),
      new Date(input.date_time).toISOString(),
      input.ticket_price,
      input.seats_available,
      createdBy
    );
  return getEventById(Number(info.lastInsertRowid));
}

export function getEventById(id: number): Event {
  const db = getDb();
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(id) as Event | undefined;
  if (!row) throw new AppError(404, 'Event not found');
  return row;
}

export function listUpcomingEvents(): Event[] {
  const db = getDb();
  return db
    .prepare(`SELECT * FROM events WHERE date_time > datetime('now') ORDER BY date_time ASC`)
    .all() as Event[];
}

export function searchEvents(filters: EventFilters): Event[] {
  const db = getDb();
  const conditions: string[] = [];
  const params: any[] = [];

  if (filters.name) { conditions.push('LOWER(name) LIKE ?'); params.push(`%${filters.name.toLowerCase()}%`); }
  if (filters.venue) { conditions.push('LOWER(venue) LIKE ?'); params.push(`%${filters.venue.toLowerCase()}%`); }
  if (filters.category) { conditions.push('LOWER(category) LIKE ?'); params.push(`%${filters.category.toLowerCase()}%`); }
  if (filters.date_from) {
    const d = new Date(filters.date_from);
    if (Number.isNaN(d.getTime())) throw new AppError(400, 'date_from must be a valid date');
    conditions.push('date_time >= ?'); params.push(d.toISOString());
  }
  if (filters.date_to) {
    const d = new Date(filters.date_to);
    if (Number.isNaN(d.getTime())) throw new AppError(400, 'date_to must be a valid date');
    conditions.push('date_time <= ?'); params.push(d.toISOString());
  }
  if (filters.min_price !== undefined) {
    const n = Number(filters.min_price);
    if (Number.isNaN(n) || n < 0) throw new AppError(400, 'min_price must be a non-negative number');
    conditions.push('ticket_price >= ?'); params.push(n);
  }
  if (filters.max_price !== undefined) {
    const n = Number(filters.max_price);
    if (Number.isNaN(n) || n < 0) throw new AppError(400, 'max_price must be a non-negative number');
    conditions.push('ticket_price <= ?'); params.push(n);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return db.prepare(`SELECT * FROM events ${where} ORDER BY date_time ASC`).all(...params) as Event[];
}

export function updateEvent(id: number, input: UpdateEventInput): Event {
  const existing = getEventById(id);
  validateEventInput(input, true);
  const db = getDb();

  if (input.event_code !== undefined) {
    const dup = db.prepare('SELECT id FROM events WHERE event_code = ? AND id != ?').get(input.event_code.trim(), id);
    if (dup) throw new AppError(409, 'Event code already exists. Please use a unique event code.');
  }

  const next = {
    event_code: input.event_code !== undefined ? input.event_code.trim() : existing.event_code,
    name: input.name !== undefined ? input.name.trim() : existing.name,
    venue: input.venue !== undefined ? input.venue.trim() : existing.venue,
    category: input.category !== undefined ? input.category.trim() : existing.category,
    date_time: input.date_time !== undefined ? new Date(input.date_time).toISOString() : existing.date_time,
    ticket_price: input.ticket_price !== undefined ? input.ticket_price : existing.ticket_price,
    seats_available: input.seats_available !== undefined ? input.seats_available : existing.seats_available,
  };

  db.prepare(
    `UPDATE events SET event_code=?, name=?, venue=?, category=?, date_time=?, ticket_price=?, seats_available=? WHERE id=?`
  ).run(next.event_code, next.name, next.venue, next.category, next.date_time, next.ticket_price, next.seats_available, id);

  return getEventById(id);
}

export function deleteEvent(id: number): void {
  getEventById(id); // ensure exists
  const db = getDb();
  const booking = db.prepare('SELECT id FROM bookings WHERE event_id = ? AND status = ?').get(id, 'confirmed') as { id: number } | undefined;
  if (booking) throw new AppError(409, 'Cannot delete an event that has confirmed bookings. Cancel bookings first.');
  db.prepare('DELETE FROM bookings WHERE event_id = ?').run(id); // remove cancelled history
  db.prepare('DELETE FROM events WHERE id = ?').run(id);
}

export function addSeats(id: number, seats: number): Event {
  if (!Number.isInteger(seats) || seats < 1) throw new AppError(400, 'seats must be a whole number of at least 1');
  const db = getDb();
  const event = getEventById(id);
  db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(seats, id);
  return getEventById(id);
}

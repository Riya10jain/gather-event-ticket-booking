import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { setupTestApp, teardownTestApp, registerUser, registerAdmin, eventPayload, futureDate, pastDate } from './helpers';

let app: any;
let dbPath: string;

beforeEach(() => {
  const ctx = setupTestApp();
  app = ctx.app;
  dbPath = ctx.dbPath;
});

afterEach(() => {
  teardownTestApp(dbPath);
});

async function setupEvent(overrides: Record<string, any> = {}) {
  const { res: adminRes } = await registerAdmin(app);
  const adminToken = adminRes.body.token;
  const payload = eventPayload(overrides);
  const eventRes = await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send(payload);
  return { adminToken, event: eventRes.body.event, payload };
}

describe('POST /api/events/:id/book', () => {
  it('books tickets and decrements seats', async () => {
    const { event } = await setupEvent({ seats_available: 10, ticket_price: 200 });
    const { res: userRes } = await registerUser(app);
    const token = userRes.body.token;

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.booking.tickets).toBe(3);
    expect(res.body.booking.total_price).toBe(600);
    expect(res.body.booking.status).toBe('confirmed');
    expect(res.body.booking.user_id).toBe(userRes.body.user.id);

    const events = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);
    const updated = events.body.events.find((e: any) => e.id === event.id);
    expect(updated.seats_available).toBe(7);
  });

  it('rejects booking more tickets than available', async () => {
    const { event } = await setupEvent({ seats_available: 2 });
    const { res: userRes } = await registerUser(app);
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userRes.body.token}`)
      .send({ tickets: 5 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/not enough seats/i);

    // seats unchanged (public listing is accessible without auth)
    const events = await request(app).get('/api/events');
    expect(events.status).toBe(200);
    const updated = events.body.events.find((e: any) => e.id === event.id);
    expect(updated.seats_available).toBe(2);
  });

  it('rejects booking 0 tickets', async () => {
    const { event } = await setupEvent();
    const { res: userRes } = await registerUser(app);
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userRes.body.token}`)
      .send({ tickets: 0 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/whole number/i);
  });

  it('rejects non-integer tickets', async () => {
    const { event } = await setupEvent();
    const { res: userRes } = await registerUser(app);
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userRes.body.token}`)
      .send({ tickets: 1.5 });
    expect(res.status).toBe(400);
  });

  it('rejects negative tickets', async () => {
    const { event } = await setupEvent();
    const { res: userRes } = await registerUser(app);
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userRes.body.token}`)
      .send({ tickets: -2 });
    expect(res.status).toBe(400);
  });

  it('rejects booking for a past event', async () => {
    const { event } = await setupEvent({ date_time: pastDate() });
    const { res: userRes } = await registerUser(app);
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userRes.body.token}`)
      .send({ tickets: 1 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already started|passed/i);
  });

  it('rejects unauthenticated booking', async () => {
    const { event } = await setupEvent();
    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
  });

  it('rejects booking for non-existent event', async () => {
    const { res: userRes } = await registerUser(app);
    const res = await request(app)
      .post(`/api/events/9999/book`)
      .set('Authorization', `Bearer ${userRes.body.token}`)
      .send({ tickets: 1 });
    expect(res.status).toBe(404);
  });
});

describe('GET /api/bookings/me', () => {
  it('returns the logged-in user bookings', async () => {
    const { event } = await setupEvent({ seats_available: 10, ticket_price: 100 });
    const { res: u1 } = await registerUser(app);
    const { res: u2 } = await registerUser(app, { email: 'other@example.com' });

    await request(app).post(`/api/events/${event.id}/book`).set('Authorization', `Bearer ${u1.body.token}`).send({ tickets: 2 });
    await request(app).post(`/api/events/${event.id}/book`).set('Authorization', `Bearer ${u2.body.token}`).send({ tickets: 1 });

    const res = await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${u1.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].tickets).toBe(2);
    expect(res.body.bookings[0].total_price).toBe(200);
    expect(res.body.bookings[0].event_name).toBe(event.name);
    expect(res.body.bookings[0].status).toBe('confirmed');
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/bookings/me');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels a booking and returns seats', async () => {
    const { event } = await setupEvent({ seats_available: 10 });
    const { res: userRes } = await registerUser(app);
    const token = userRes.body.token;

    const bookRes = await request(app).post(`/api/events/${event.id}/book`).set('Authorization', `Bearer ${token}`).send({ tickets: 4 });
    const bookingId = bookRes.body.booking.id;

    const res = await request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.booking.status).toBe('cancelled');

    const events = await request(app).get('/api/events');
    expect(events.status).toBe(200);
    const updated = events.body.events.find((e: any) => e.id === event.id);
    expect(updated.seats_available).toBe(10);
  });

  it('prevents cancelling someone else\'s booking', async () => {
    const { event } = await setupEvent({ seats_available: 10 });
    const { res: u1 } = await registerUser(app);
    const { res: u2 } = await registerUser(app, { email: 'other@example.com' });

    const bookRes = await request(app).post(`/api/events/${event.id}/book`).set('Authorization', `Bearer ${u1.body.token}`).send({ tickets: 2 });
    const bookingId = bookRes.body.booking.id;

    const res = await request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', `Bearer ${u2.body.token}`);
    expect(res.status).toBe(403);
  });

  it('prevents double cancellation', async () => {
    const { event } = await setupEvent({ seats_available: 10 });
    const { res: userRes } = await registerUser(app);
    const token = userRes.body.token;
    const bookRes = await request(app).post(`/api/events/${event.id}/book`).set('Authorization', `Bearer ${token}`).send({ tickets: 2 });
    const bookingId = bookRes.body.booking.id;

    await request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', `Bearer ${token}`);
    const res = await request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already been cancelled/i);
  });

  it('prevents cancellation after event has started/passed', async () => {
    // Create future event, book, then move event to past directly in DB
    const { event } = await setupEvent({ seats_available: 10, date_time: futureDate(1) });
    const { res: userRes } = await registerUser(app);
    const token = userRes.body.token;
    const bookRes = await request(app).post(`/api/events/${event.id}/book`).set('Authorization', `Bearer ${token}`).send({ tickets: 1 });
    const bookingId = bookRes.body.booking.id;

    // move event into past
    const { getDb } = await import('../src/db/database');
    getDb().prepare("UPDATE events SET date_time = ? WHERE id = ?").run(new Date(Date.now() - 3600000).toISOString(), event.id);

    const res = await request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already started|passed/i);
  });

  it('returns 404 for unknown booking', async () => {
    const { res: userRes } = await registerUser(app);
    const res = await request(app).post('/api/bookings/9999/cancel').set('Authorization', `Bearer ${userRes.body.token}`);
    expect(res.status).toBe(404);
  });
});

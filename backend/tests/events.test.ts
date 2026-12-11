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

async function createEventAsAdmin(overrides: Record<string, any> = {}) {
  const { res: adminRes } = await registerAdmin(app);
  const token = adminRes.body.token;
  const payload = eventPayload(overrides);
  const res = await request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send(payload);
  return { res, token, payload };
}

describe('POST /api/events', () => {
  it('allows admin to create an event', async () => {
    const { res, payload } = await createEventAsAdmin();
    expect(res.status).toBe(201);
    expect(res.body.event.name).toBe(payload.name);
    expect(res.body.event.event_code).toBe(payload.event_code);
    expect(res.body.event.seats_available).toBe(100);
  });

  it('rejects non-admin user', async () => {
    const { res: userRes } = await registerUser(app);
    const token = userRes.body.token;
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(eventPayload());
    expect(res.status).toBe(403);
  });

  it('rejects unauthenticated request', async () => {
    const res = await request(app).post('/api/events').send(eventPayload());
    expect(res.status).toBe(401);
  });

  it('rejects duplicate event code', async () => {
    const { token } = await createEventAsAdmin({ event_code: 'DUP-1' });
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(eventPayload({ event_code: 'DUP-1' }));
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/unique|already exists/i);
  });

  it('rejects missing required fields', async () => {
    const { res: adminRes } = await registerAdmin(app);
    const token = adminRes.body.token;
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Incomplete' });
    expect(res.status).toBe(400);
  });

  it('rejects negative price', async () => {
    const { res } = await createEventAsAdmin({ ticket_price: -10 });
    expect(res.status).toBe(400);
  });

  it('rejects non-integer seats', async () => {
    const { res } = await createEventAsAdmin({ seats_available: 10.5 });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/events', () => {
  it('lists upcoming events only', async () => {
    const { token } = await createEventAsAdmin({ event_code: 'FUT-1', date_time: futureDate(5) });
    // create a past event by inserting directly through API? Can't because API doesn't block past creation, but listing filters.
    await request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send(eventPayload({ event_code: 'PAST-1', date_time: pastDate() }));
    await request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send(eventPayload({ event_code: 'FUT-2', date_time: futureDate(10) }));

    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const codes = res.body.events.map((e: any) => e.event_code);
    expect(codes).toContain('FUT-1');
    expect(codes).toContain('FUT-2');
    expect(codes).not.toContain('PAST-1');
  });
});

describe('GET /api/events/search', () => {
  it('filters by name, venue, category, date range, price range', async () => {
    const { token } = await createEventAsAdmin({ event_code: 'S1', name: 'Rock Concert', venue: 'Stadium', category: 'concert', ticket_price: 1000, date_time: futureDate(3) });
    await request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send(eventPayload({ event_code: 'S2', name: 'Tech Conf', venue: 'Hall A', category: 'conference', ticket_price: 500, date_time: futureDate(10) }));
    await request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send(eventPayload({ event_code: 'S3', name: 'Jazz Night', venue: 'Stadium', category: 'concert', ticket_price: 2000, date_time: futureDate(20) }));

    let res = await request(app).get('/api/events/search').set('Authorization', `Bearer ${token}`).query({ name: 'rock' });
    expect(res.body.events.map((e: any) => e.event_code)).toEqual(['S1']);

    res = await request(app).get('/api/events/search').set('Authorization', `Bearer ${token}`).query({ venue: 'stadium' });
    expect(res.body.events.map((e: any) => e.event_code).sort()).toEqual(['S1', 'S3']);

    res = await request(app).get('/api/events/search').set('Authorization', `Bearer ${token}`).query({ category: 'conference' });
    expect(res.body.events.map((e: any) => e.event_code)).toEqual(['S2']);

    res = await request(app).get('/api/events/search').set('Authorization', `Bearer ${token}`).query({ min_price: 800, max_price: 1500 });
    expect(res.body.events.map((e: any) => e.event_code)).toEqual(['S1']);

    res = await request(app).get('/api/events/search').set('Authorization', `Bearer ${token}`).query({ date_from: futureDate(8), date_to: futureDate(15) });
    expect(res.body.events.map((e: any) => e.event_code)).toEqual(['S2']);
  });
});

describe('PUT /api/events/:id', () => {
  it('updates an event as admin', async () => {
    const { token, res: createRes } = await createEventAsAdmin({ event_code: 'UPD-1', name: 'Old Name' });
    const id = createRes.body.event.id;
    const res = await request(app)
      .put(`/api/events/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'New Name', ticket_price: 750 });
    expect(res.status).toBe(200);
    expect(res.body.event.name).toBe('New Name');
    expect(res.body.event.ticket_price).toBe(750);
    expect(res.body.event.event_code).toBe('UPD-1');
  });

  it('rejects update that creates duplicate event code', async () => {
    const { token } = await createEventAsAdmin({ event_code: 'CODE-A' });
    const res2 = await request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send(eventPayload({ event_code: 'CODE-B' }));
    const idB = res2.body.event.id;
    const res = await request(app).put(`/api/events/${idB}`).set('Authorization', `Bearer ${token}`).send({ event_code: 'CODE-A' });
    expect(res.status).toBe(409);
  });

  it('rejects non-admin', async () => {
    const { res: createRes } = await createEventAsAdmin();
    const { res: userRes } = await registerUser(app);
    const res = await request(app)
      .put(`/api/events/${createRes.body.event.id}`)
      .set('Authorization', `Bearer ${userRes.body.token}`)
      .send({ name: 'Hack' });
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/events/:id', () => {
  it('deletes an event as admin', async () => {
    const { token, res: createRes } = await createEventAsAdmin();
    const id = createRes.body.event.id;
    const res = await request(app).delete(`/api/events/${id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const list = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);
    expect(list.body.events.find((e: any) => e.id === id)).toBeUndefined();
  });

  it('rejects deleting event with confirmed bookings', async () => {
    const { token, res: createRes } = await createEventAsAdmin({ seats_available: 10 });
    const eventId = createRes.body.event.id;
    const { res: userRes } = await registerUser(app);
    await request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${userRes.body.token}`).send({ tickets: 1 });

    const res = await request(app).delete(`/api/events/${eventId}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(409);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('adds seats as admin', async () => {
    const { token, res: createRes } = await createEventAsAdmin({ seats_available: 10 });
    const id = createRes.body.event.id;
    const res = await request(app)
      .post(`/api/events/${id}/add-seats`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seats: 50 });
    expect(res.status).toBe(200);
    expect(res.body.event.seats_available).toBe(60);
  });

  it('rejects invalid seats value', async () => {
    const { token, res: createRes } = await createEventAsAdmin();
    const id = createRes.body.event.id;
    const res = await request(app)
      .post(`/api/events/${id}/add-seats`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seats: 0 });
    expect(res.status).toBe(400);
  });

  it('rejects non-admin', async () => {
    const { res: createRes } = await createEventAsAdmin();
    const { res: userRes } = await registerUser(app);
    const res = await request(app)
      .post(`/api/events/${createRes.body.event.id}/add-seats`)
      .set('Authorization', `Bearer ${userRes.body.token}`)
      .send({ seats: 10 });
    expect(res.status).toBe(403);
  });
});

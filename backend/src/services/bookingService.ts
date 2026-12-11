import { getDb } from '../db/database';
import { Booking } from '../types';
import { AppError } from './authService';
import { getEventById } from './eventService';

export interface BookingWithEvent extends Booking {
  event_name: string;
  event_code: string;
  venue: string;
  date_time: string;
  category: string;
}

export function bookTickets(eventId: number, userId: number, tickets: number): Booking {
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw new AppError(400, 'tickets must be a whole number of at least 1');
  }

  const db = getDb();
  const tx = db.transaction(() => {
    const event = getEventById(eventId);

    const now = new Date();
    const eventTime = new Date(event.date_time);
    if (eventTime <= now) {
      throw new AppError(400, 'Cannot book tickets for an event that has already started or passed');
    }

    if (tickets > event.seats_available) {
      throw new AppError(400, `Not enough seats available. Requested ${tickets}, but only ${event.seats_available} seat(s) remain.`);
    }

    const total_price = Number((event.ticket_price * tickets).toFixed(2));
    db.prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ?').run(tickets, eventId);

    const info = db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, status) VALUES (?, ?, ?, ?, 'confirmed')`
      )
      .run(userId, eventId, tickets, total_price);

    return db.prepare('SELECT * FROM bookings WHERE id = ?').get(info.lastInsertRowid) as Booking;
  });

  return tx();
}

export function listUserBookings(userId: number): BookingWithEvent[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT b.*, e.name as event_name, e.event_code, e.venue, e.date_time, e.category
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.user_id = ?
       ORDER BY b.booked_at DESC`
    )
    .all(userId) as BookingWithEvent[];
}

export function cancelBooking(bookingId: number, userId: number): Booking {
  const db = getDb();
  const tx = db.transaction(() => {
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as Booking | undefined;
    if (!booking) throw new AppError(404, 'Booking not found');
    if (booking.user_id !== userId) throw new AppError(403, 'You can only cancel your own bookings');
    if (booking.status === 'cancelled') throw new AppError(400, 'This booking has already been cancelled');

    const event = getEventById(booking.event_id);
    const now = new Date();
    if (new Date(event.date_time) <= now) {
      throw new AppError(400, 'Cannot cancel a booking for an event that has already started or passed');
    }

    db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(bookingId);
    db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(booking.tickets, booking.event_id);

    return db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as Booking;
  });

  return tx();
}

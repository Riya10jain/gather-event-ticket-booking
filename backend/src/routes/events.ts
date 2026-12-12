import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { createEvent, listUpcomingEvents, searchEvents, updateEvent, deleteEvent, addSeats } from '../services/eventService';
import { bookTickets } from '../services/bookingService';
import { AppError } from '../services/authService';

const router = Router();

// Public: visitors can browse upcoming events without authentication.
router.get('/', (_req, res) => {
  try {
    const events = listUpcomingEvents();
    res.json({ events });
  } catch (err: any) {
    handleError(res, err);
  }
});

// Public: visitors can search upcoming events without authentication.
router.get('/search', (req, res) => {
  try {
    const { name, venue, category, date_from, date_to, min_price, max_price } = req.query;
    const events = searchEvents({
      name: name as string | undefined,
      venue: venue as string | undefined,
      category: category as string | undefined,
      date_from: date_from as string | undefined,
      date_to: date_to as string | undefined,
      min_price: min_price !== undefined ? Number(min_price) : undefined,
      max_price: max_price !== undefined ? Number(max_price) : undefined,
    });
    res.json({ events });
  } catch (err: any) {
    handleError(res, err);
  }
});

router.post('/', requireAuth, requireAdmin, (req, res) => {
  try {
    const event = createEvent(req.body || {}, req.user!.userId);
    res.status(201).json({ event });
  } catch (err: any) {
    handleError(res, err);
  }
});

router.put('/:id', requireAuth, requireAdmin, (req, res) => {
  try {
    const id = parseId(req.params.id);
    const event = updateEvent(id, req.body || {});
    res.json({ event });
  } catch (err: any) {
    handleError(res, err);
  }
});

router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  try {
    const id = parseId(req.params.id);
    deleteEvent(id);
    res.json({ message: 'Event deleted' });
  } catch (err: any) {
    handleError(res, err);
  }
});

router.post('/:id/book', requireAuth, (req, res) => {
  try {
    const id = parseId(req.params.id);
    const tickets = req.body?.tickets;
    const booking = bookTickets(id, req.user!.userId, tickets);
    res.status(201).json({ booking });
  } catch (err: any) {
    handleError(res, err);
  }
});

router.post('/:id/add-seats', requireAuth, requireAdmin, (req, res) => {
  try {
    const id = parseId(req.params.id);
    const seats = req.body?.seats;
    const event = addSeats(id, seats);
    res.json({ event });
  } catch (err: any) {
    handleError(res, err);
  }
});

function parseId(raw: string): number {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) throw new AppError(400, 'Invalid id');
  return n;
}

function handleError(res: any, err: any) {
  if (err instanceof AppError) return res.status(err.status).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
}

export default router;

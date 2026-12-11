import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { listUserBookings, cancelBooking } from '../services/bookingService';
import { AppError } from '../services/authService';

const router = Router();

router.get('/me', requireAuth, (req, res) => {
  try {
    const bookings = listUserBookings(req.user!.userId);
    res.json({ bookings });
  } catch (err: any) {
    handleError(res, err);
  }
});

router.post('/:id/cancel', requireAuth, (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'Invalid id');
    const booking = cancelBooking(id, req.user!.userId);
    res.json({ booking });
  } catch (err: any) {
    handleError(res, err);
  }
});

function handleError(res: any, err: any) {
  if (err instanceof AppError) return res.status(err.status).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
}

export default router;

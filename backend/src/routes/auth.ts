import { Router } from 'express';
import { register, login, AppError } from '../services/authService';

const router = Router();

router.post('/register', (req, res) => {
  try {
    const { name, email, password, role } = req.body || {};
    const result = register({ name, email, password, role });
    res.status(201).json(result);
  } catch (err: any) {
    handleError(res, err);
  }
});

router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body || {};
    const result = login({ email, password });
    res.status(200).json(result);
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

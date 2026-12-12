import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDb } from '../db/database';
import { AuthPayload, Role, User } from '../types';

const JWT_EXPIRES_IN = '7d';

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production.');
  }
  // Development/test fallback only. Never used in production.
  return 'dev-insecure-secret-change-me';
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export function register(input: RegisterInput): { user: Omit<User, 'password_hash'>; token: string } {
  const { name, email, password } = input;
  if (!name || !name.trim()) throw new AppError(400, 'Name is required');
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError(400, 'A valid email is required');
  if (!password || password.length < 6) throw new AppError(400, 'Password must be at least 6 characters');

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) throw new AppError(409, 'Email is already registered');

  const password_hash = bcrypt.hashSync(password, 10);
  // Public registration always creates a standard user account.
  const userRole: Role = 'user';
  const info = db
    .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(name.trim(), email.toLowerCase(), password_hash, userRole);

  const user = db.prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?').get(info.lastInsertRowid) as Omit<User, 'password_hash'>;
  const token = signToken({ userId: user.id, email: user.email, role: user.role });
  return { user, token };
}

export function login(input: LoginInput): { user: Omit<User, 'password_hash'>; token: string } {
  const { email, password } = input;
  if (!email || !password) throw new AppError(400, 'Email and password are required');

  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase()) as User | undefined;
  if (!row) throw new AppError(401, 'Invalid email or password');
  if (!bcrypt.compareSync(password, row.password_hash)) throw new AppError(401, 'Invalid email or password');

  const user = { id: row.id, name: row.name, email: row.email, role: row.role, created_at: row.created_at };
  const token = signToken({ userId: row.id, email: row.email, role: row.role });
  return { user, token };
}

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): AuthPayload {
  try {
    return jwt.verify(token, getJwtSecret()) as AuthPayload;
  } catch {
    throw new AppError(401, 'Invalid or expired token');
  }
}

export class AppError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

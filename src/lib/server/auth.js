import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const dbSecretSeed =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.STORAGE_URL;

const JWT_SECRET =
  process.env.JWT_SECRET ||
  (dbSecretSeed
    ? crypto.createHash('sha256').update(`vt-jwt:${dbSecretSeed}`).digest('hex')
    : null);

if (!JWT_SECRET) {
  console.error('FATAL: JWT_SECRET (or DATABASE_URL/POSTGRES_URL) environment variable is required');
  // Thrown lazily by signToken/verifyToken so `next build` can run without secrets.
}

// Dummy bcrypt hash for timing-attack mitigation on username enumeration
export const DUMMY_HASH = '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgOzt0rt7zu';

export function signToken(payload) {
  if (!JWT_SECRET) throw new Error('JWT_SECRET is not configured');
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d', algorithm: 'HS256' });
}

export function verifyToken(token) {
  if (!JWT_SECRET) return null;
  try {
    return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

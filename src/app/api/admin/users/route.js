import bcrypt from 'bcryptjs';
import { query } from '@/lib/server/db';
import { handler, json } from '@/lib/server/http';
import { validatePassword } from '@/lib/server/validate';

export const GET = handler(async () => {
  const { rows } = await query(
    `SELECT id, username, display_name, is_admin, is_disabled, failed_login_attempts, created_at
     FROM users ORDER BY created_at DESC`
  );
  return json(rows);
}, { auth: 'admin' });

export const POST = handler(async ({ body }) => {
  const { username, display_name, password, is_admin } = body;
  if (!username || !password || typeof username !== 'string') {
    return json({ error: 'Username and password required' }, 400);
  }
  const pwdError = validatePassword(password);
  if (pwdError) return json({ error: pwdError }, 400);

  const existing = await query('SELECT id FROM users WHERE username = $1', [username]);
  if (existing.rows.length > 0) return json({ error: 'Username already exists' }, 409);

  const hash = await bcrypt.hash(password, 12);
  try {
    const { rows } = await query(
      `INSERT INTO users (username, password_hash, display_name, is_admin)
       VALUES ($1, $2, $3, $4)
       RETURNING id, username, display_name, is_admin, is_disabled, created_at`,
      [username, hash, display_name || username, !!is_admin]
    );
    return json(rows[0], 201);
  } catch (err) {
    if (err.code === '23505') return json({ error: 'Username already exists' }, 409);
    throw err;
  }
}, { auth: 'admin' });

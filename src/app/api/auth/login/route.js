import bcrypt from 'bcryptjs';
import { query } from '@/lib/server/db';
import { DUMMY_HASH } from '@/lib/server/auth';
import { handler, json } from '@/lib/server/http';
import { sessionResponse } from '@/lib/server/session';

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 30;

export const POST = handler(async ({ body }) => {
  const { username, password } = body;
  if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
    return json({ error: 'Username and password required' }, 400);
  }

  const { rows } = await query(
    `SELECT id, username, password_hash, display_name, is_admin, is_disabled,
            failed_login_attempts, locked_until
     FROM users WHERE username = $1`,
    [username]
  );

  if (rows.length === 0) {
    // Dummy comparison so response time doesn't reveal whether the username exists
    await bcrypt.compare(password, DUMMY_HASH);
    return json({ error: 'Invalid credentials' }, 401);
  }

  const user = rows[0];
  if (user.is_disabled) return json({ error: 'Account disabled' }, 403);

  if (user.locked_until && new Date(user.locked_until) > new Date()) {
    const mins = Math.ceil((new Date(user.locked_until) - new Date()) / 60000);
    return json({ error: `Account locked. Try again in ${mins} minutes.` }, 429);
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    const attempts = user.failed_login_attempts + 1;
    if (attempts >= MAX_LOGIN_ATTEMPTS) {
      const lockedUntil = new Date(Date.now() + LOCKOUT_MINUTES * 60000);
      await query('UPDATE users SET failed_login_attempts = $1, locked_until = $2 WHERE id = $3', [attempts, lockedUntil, user.id]);
      return json({ error: `Too many failed attempts. Account locked for ${LOCKOUT_MINUTES} minutes.` }, 429);
    }
    await query('UPDATE users SET failed_login_attempts = $1 WHERE id = $2', [attempts, user.id]);
    return json({ error: 'Invalid credentials' }, 401);
  }

  await query('UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = $1', [user.id]);
  return json(sessionResponse(user));
});

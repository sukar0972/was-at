import bcrypt from 'bcryptjs';
import { query } from '@/lib/server/db';
import { handler, json } from '@/lib/server/http';
import { sessionResponse } from '@/lib/server/session';

export const POST = handler(async ({ body }) => {
  const { username, password, display_name } = body;
  if (!username || typeof username !== 'string' || username.trim().length < 2 || username.length > 50) {
    return json({ error: 'Username must be between 2 and 50 characters' }, 400);
  }
  if (!password || typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return json({ error: 'Password must be between 8 and 128 characters' }, 400);
  }

  const cleanUsername = username.trim();
  const cleanDisplayName = (display_name && typeof display_name === 'string' ? display_name.trim() : '') || cleanUsername;

  const hash = await bcrypt.hash(password, 12);
  const { rows } = await query(
    `INSERT INTO users (username, password_hash, display_name, is_admin)
     SELECT $1, $2, $3, TRUE
     WHERE NOT EXISTS (SELECT 1 FROM users)
     RETURNING id, username, display_name, is_admin`,
    [cleanUsername, hash, cleanDisplayName]
  );
  if (rows.length === 0) return json({ error: 'Setup has already been completed' }, 403);
  return json(sessionResponse(rows[0]), 201);
});

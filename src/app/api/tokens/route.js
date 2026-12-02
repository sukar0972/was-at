import { query } from '@/lib/server/db';
import { handler, json } from '@/lib/server/http';
import { newApiToken } from '@/lib/server/tokens';

export const GET = handler(async ({ userId }) => {
  const { rows } = await query(
    `SELECT id, name, kind, last_used_at, created_at
     FROM api_tokens WHERE user_id = $1
     ORDER BY (kind = 'shortcut') DESC, created_at DESC`,
    [userId]
  );
  return json(rows);
}, { auth: 'session' });

export const POST = handler(async ({ body, userId }) => {
  const rawName = typeof body.name === 'string' ? body.name.trim() : '';
  const name = (rawName || 'API token').slice(0, 100);
  const { token, tokenHash } = newApiToken();
  const { rows } = await query(
    `INSERT INTO api_tokens (user_id, token_hash, name, kind)
     VALUES ($1, $2, $3, 'manual')
     RETURNING id, name, kind, last_used_at, created_at`,
    [userId, tokenHash, name]
  );
  return json({ ...rows[0], token }, 201);
}, { auth: 'session' });

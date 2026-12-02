import { query } from '@/lib/server/db';
import { handler, json } from '@/lib/server/http';

export const GET = handler(async ({ userId }) => {
  const { rows } = await query(
    'SELECT id, username, display_name, is_admin, is_disabled, created_at FROM users WHERE id = $1',
    [userId]
  );
  if (rows.length === 0 || rows[0].is_disabled) return json({ error: 'Account disabled or deleted' }, 401);
  return json(rows[0]);
}, { auth: 'session' });

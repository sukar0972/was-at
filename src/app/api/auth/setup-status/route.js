import { query } from '@/lib/server/db';
import { handler, json } from '@/lib/server/http';

export const GET = handler(async () => {
  const { rows } = await query('SELECT COUNT(*)::int AS count FROM users');
  return json({ needsSetup: rows[0].count === 0 });
});

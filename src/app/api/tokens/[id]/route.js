import { query } from '@/lib/server/db';
import { handler, json, noContent } from '@/lib/server/http';
import { isUuid } from '@/lib/server/validate';

export const DELETE = handler(async ({ params, userId }) => {
  if (!isUuid(params.id)) return json({ error: 'Invalid token id' }, 400);
  const result = await query('DELETE FROM api_tokens WHERE id = $1 AND user_id = $2', [params.id, userId]);
  if (result.rowCount === 0) return json({ error: 'Token not found' }, 404);
  return noContent();
}, { auth: 'session' });

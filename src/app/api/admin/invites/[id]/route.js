import { query } from '@/lib/server/db';
import { handler, json, noContent } from '@/lib/server/http';
import { isUuid } from '@/lib/server/validate';

export const DELETE = handler(async ({ params }) => {
  if (!isUuid(params.id)) return json({ error: 'Invalid invite id' }, 400);
  const result = await query('UPDATE invites SET revoked_at = NOW() WHERE id = $1 AND revoked_at IS NULL', [params.id]);
  if (result.rowCount === 0) return json({ error: 'Invite not found or already revoked' }, 404);
  return noContent();
}, { auth: 'admin' });

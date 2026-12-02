import { query } from '@/lib/server/db';
import { handler, json, noContent } from '@/lib/server/http';
import { isUuid } from '@/lib/server/validate';
import { parseLocationBody, DUPLICATE_NAME } from '@/lib/server/locations';

async function checkOwner(id, userId) {
  const { rows } = await query('SELECT user_id FROM locations WHERE id = $1', [id]);
  if (rows.length === 0) return json({ error: 'Location not found' }, 404);
  if (rows[0].user_id !== userId) return json({ error: 'Forbidden' }, 403);
  return null;
}

export const PUT = handler(async ({ body, params, userId }) => {
  const { id } = params;
  if (!isUuid(id)) return json({ error: 'Invalid location id' }, 400);
  const parsed = parseLocationBody(body);
  if (parsed.error) return json({ error: parsed.error }, 400);

  const denied = await checkOwner(id, userId);
  if (denied) return denied;

  const { name, address, lat, lng, radius } = parsed.values;
  try {
    const { rows } = await query(
      `UPDATE locations
       SET name = $1, address = $2, latitude = $3, longitude = $4, radius_meters = $5
       WHERE id = $6 AND user_id = $7
       RETURNING *`,
      [name, address, lat, lng, radius, id, userId]
    );
    return json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return json({ error: DUPLICATE_NAME }, 409);
    throw err;
  }
}, { auth: 'session' });

export const DELETE = handler(async ({ params, userId }) => {
  const { id } = params;
  if (!isUuid(id)) return json({ error: 'Invalid location id' }, 400);
  const denied = await checkOwner(id, userId);
  if (denied) return denied;
  await query('DELETE FROM locations WHERE id = $1 AND user_id = $2', [id, userId]);
  return noContent();
}, { auth: 'session' });

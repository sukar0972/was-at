import { query } from '@/lib/server/db';
import { handler, json } from '@/lib/server/http';
import { parseLocationBody, DUPLICATE_NAME } from '@/lib/server/locations';

export const GET = handler(async ({ userId }) => {
  const { rows } = await query(
    `SELECT l.*, COUNT(v.id) as visit_count
     FROM locations l
     LEFT JOIN visits v ON v.location_id = l.id
     WHERE l.user_id = $1
     GROUP BY l.id
     ORDER BY l.created_at DESC`,
    [userId]
  );
  return json(rows);
}, { auth: 'session' });

export const POST = handler(async ({ body, userId }) => {
  const parsed = parseLocationBody(body);
  if (parsed.error) return json({ error: parsed.error }, 400);
  const { name, address, lat, lng, radius } = parsed.values;
  try {
    const { rows } = await query(
      `INSERT INTO locations (user_id, name, address, latitude, longitude, radius_meters)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [userId, name, address, lat, lng, radius]
    );
    return json(rows[0], 201);
  } catch (err) {
    if (err.code === '23505') return json({ error: DUPLICATE_NAME }, 409);
    throw err;
  }
}, { auth: 'session' });

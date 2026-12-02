import { query } from '@/lib/server/db';
import { handler, json } from '@/lib/server/http';
import { isUuid } from '@/lib/server/validate';
import { authSessionOrApiToken, logVisit, okShape } from '@/lib/server/visits';

// Standard REST endpoint: session JWT or API token
export const POST = handler(async ({ req, body }) => {
  const auth = await authSessionOrApiToken(req);
  if (auth.response) return auth.response;
  return logVisit(auth.userId, body, { softDuplicate: false });
}, { errorShape: okShape });

// Visit history
export const GET = handler(async ({ searchParams, userId }) => {
  const start = searchParams.get('start');
  const end = searchParams.get('end');
  const locationId = searchParams.get('location_id');

  let sql = `SELECT v.id, v.location_id, v.visited_at, v.visited_at AS timestamp, v.created_at,
                    l.name as location_name
             FROM visits v
             JOIN locations l ON l.id = v.location_id
             WHERE v.user_id = $1`;
  const params = [userId];
  let idx = 2;

  if (start) {
    const startDate = new Date(start);
    if (isNaN(startDate.getTime())) return json({ error: 'Invalid start date' }, 400);
    sql += ` AND v.visited_at >= $${idx++}`;
    params.push(startDate);
  }
  if (end) {
    const endDate = new Date(end);
    if (isNaN(endDate.getTime())) return json({ error: 'Invalid end date' }, 400);
    if (/^\d{4}-\d{2}-\d{2}$/.test(end)) endDate.setUTCHours(23, 59, 59, 999);
    sql += ` AND v.visited_at <= $${idx++}`;
    params.push(endDate);
  }
  if (locationId) {
    if (!isUuid(locationId)) return json({ error: 'Invalid location_id' }, 400);
    sql += ` AND v.location_id = $${idx}`;
    params.push(locationId);
  }
  sql += ' ORDER BY v.visited_at DESC';

  const { rows } = await query(sql, params);
  return json(rows);
}, { auth: 'session' });

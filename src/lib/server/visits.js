import crypto from 'crypto';
import { query, transaction } from './db.js';
import { verifyToken } from './auth.js';
import { bearer, json } from './http.js';
import { isUuid, normalizeLocationName } from './validate.js';

const DEDUP_MINUTES = 30;
const MAX_FUTURE_SKEW_MS = 5 * 60000;

export const fail = (status, error) => json({ ok: false, error }, status);
export const okShape = (error) => ({ ok: false, error });

async function userForApiToken(rawToken) {
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const { rows } = await query(
    `UPDATE api_tokens t SET last_used_at = NOW()
     FROM users u
     WHERE t.token_hash = $1 AND u.id = t.user_id AND NOT u.is_disabled
     RETURNING t.user_id`,
    [tokenHash]
  );
  return rows[0]?.user_id || null;
}

/**
 * API tokens only (never session JWTs), from the Authorization header or a JSON body `token`.
 * Tokens are never read from the query string so they don't end up in access logs.
 * Returns { userId } or { response }.
 */
export async function authApiToken(req, body) {
  const raw = bearer(req) || (typeof body.token === 'string' ? body.token.trim() : null);
  if (!raw) return { response: fail(401, 'Missing API token') };
  const userId = await userForApiToken(raw);
  if (!userId) return { response: fail(401, 'Invalid or revoked API token') };
  return { userId };
}

/** Session JWT or API token, from the Authorization header only. */
export async function authSessionOrApiToken(req) {
  const raw = bearer(req);
  if (!raw) return { response: fail(401, 'Unauthorized') };
  const decoded = verifyToken(raw);
  if (decoded) return { userId: decoded.sub };
  return authApiToken(req, {});
}

async function resolveOrCreateLocation(userId, { locationId, locationName, create }) {
  if (locationId) {
    if (!isUuid(locationId)) return { error: 'Invalid location_id', status: 400 };
    const { rows } = await query('SELECT id, name FROM locations WHERE id = $1 AND user_id = $2', [locationId, userId]);
    if (rows.length === 0) return { error: 'Location not found', status: 404 };
    return { location: rows[0] };
  }

  const name = normalizeLocationName(locationName);
  if (!name) return { error: 'Provide location_id or name', status: 400 };

  const findSql = `SELECT id, name FROM locations
                   WHERE user_id = $1 AND lower(regexp_replace(trim(name), '\\s+', ' ', 'g')) = lower($2)
                   ORDER BY created_at LIMIT 1`;
  const { rows: existing } = await query(findSql, [userId, name]);
  if (existing.length > 0) return { location: existing[0] };

  if (!create) return { error: `Unknown location "${name}"`, status: 404 };

  try {
    const { rows } = await query(
      `INSERT INTO locations (user_id, name, address, latitude, longitude, radius_meters)
       VALUES ($1, $2, '', 0, 0, 100)
       RETURNING id, name`,
      [userId, name]
    );
    return { location: rows[0], created: true };
  } catch (err) {
    // Lost a race against a concurrent request creating the same name (unique index)
    if (err.code === '23505') {
      const { rows } = await query(findSql, [userId, name]);
      if (rows.length > 0) return { location: rows[0] };
    }
    throw err;
  }
}

export async function logVisit(userId, body, { softDuplicate }) {
  const visitedAt = body.timestamp ? new Date(body.timestamp) : new Date();
  if (isNaN(visitedAt.getTime())) return fail(400, 'Invalid timestamp');
  if (visitedAt.getTime() > Date.now() + MAX_FUTURE_SKEW_MS) return fail(400, 'Timestamp is in the future');

  const resolved = await resolveOrCreateLocation(userId, {
    locationId: body.location_id,
    locationName: body.name ?? body.location,
    create: body.create !== false,
  });
  if (resolved.error) return fail(resolved.status, resolved.error);
  const { location } = resolved;

  // Serialize per location so concurrent arrivals can't both pass the duplicate check
  const inserted = await transaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`${userId}:${location.id}`]);
    const { rows } = await client.query(
      `INSERT INTO visits (location_id, user_id, visited_at)
       SELECT $1, $2, $3::timestamptz
       WHERE NOT EXISTS (
         SELECT 1 FROM visits
         WHERE location_id = $1 AND user_id = $2
           AND visited_at > $3::timestamptz - make_interval(mins => $4)
           AND visited_at < $3::timestamptz + make_interval(mins => $4)
       )
       RETURNING id, location_id, visited_at`,
      [location.id, userId, visitedAt, DEDUP_MINUTES]
    );
    return rows[0];
  });

  if (!inserted) {
    if (softDuplicate) {
      return json({
        ok: true,
        duplicate: true,
        location_name: location.name,
        message: `Already logged within ${DEDUP_MINUTES} minutes`,
      });
    }
    return fail(409, `Duplicate visit: already logged within ${DEDUP_MINUTES} minutes`);
  }

  return json({
    ok: true,
    ...inserted,
    location_name: location.name,
    location_created: Boolean(resolved.created),
  }, 201);
}

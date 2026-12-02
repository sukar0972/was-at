import crypto from 'crypto';
import { query } from '@/lib/server/db';
import { handler, json } from '@/lib/server/http';
import { hashInvite } from '@/lib/server/settings';

const MAX_EXPIRY_HOURS = 24 * 30;

export const GET = handler(async () => {
  const { rows } = await query(
    `SELECT i.id, i.note, i.expires_at, i.max_uses, i.uses, i.revoked_at, i.created_at,
            u.username AS created_by_username,
            CASE
              WHEN i.revoked_at IS NOT NULL THEN 'revoked'
              WHEN i.expires_at <= NOW() THEN 'expired'
              WHEN i.max_uses IS NOT NULL AND i.uses >= i.max_uses THEN 'used'
              ELSE 'active'
            END AS status
     FROM invites i LEFT JOIN users u ON u.id = i.created_by
     ORDER BY i.created_at DESC
     LIMIT 100`
  );
  return json(rows);
}, { auth: 'admin' });

export const POST = handler(async ({ body, userId }) => {
  const hours = Number(body.expires_in_hours ?? 24);
  if (!Number.isFinite(hours) || hours <= 0 || hours > MAX_EXPIRY_HOURS) {
    return json({ error: `expires_in_hours must be between 1 and ${MAX_EXPIRY_HOURS}` }, 400);
  }
  const rawMax = body.max_uses;
  const maxUses = rawMax === null || rawMax === undefined || rawMax === '' ? null : Number(rawMax);
  if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > 1000)) {
    return json({ error: 'max_uses must be a whole number from 1 to 1000, or empty for unlimited' }, 400);
  }
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 100) || null : null;

  const token = crypto.randomBytes(24).toString('base64url');
  const { rows } = await query(
    `INSERT INTO invites (token_hash, note, created_by, expires_at, max_uses)
     VALUES ($1, $2, $3, NOW() + make_interval(secs => $4), $5)
     RETURNING id, note, expires_at, max_uses, uses, revoked_at, created_at, 'active' AS status`,
    [hashInvite(token), note, userId, Math.round(hours * 3600), maxUses]
  );
  // The raw token is only returned here; only its hash is stored.
  return json({ ...rows[0], token }, 201);
}, { auth: 'admin' });

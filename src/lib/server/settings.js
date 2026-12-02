import crypto from 'crypto';
import { query } from './db.js';

export const SIGNUP_MODES = ['closed', 'invite', 'open'];

export async function getSignupMode() {
  const { rows } = await query(`SELECT value FROM app_settings WHERE key = 'signup_mode'`);
  const mode = rows[0]?.value;
  return SIGNUP_MODES.includes(mode) ? mode : 'closed';
}

export async function setSignupMode(mode) {
  await query(
    `INSERT INTO app_settings (key, value, updated_at) VALUES ('signup_mode', $1, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [mode]
  );
}

export function hashInvite(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/** SQL predicate for an invite that can still be used. */
export const INVITE_USABLE_SQL = `revoked_at IS NULL AND expires_at > NOW() AND (max_uses IS NULL OR uses < max_uses)`;


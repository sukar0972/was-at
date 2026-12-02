import bcrypt from 'bcryptjs';
import { transaction } from '@/lib/server/db';
import { handler, json, HttpError } from '@/lib/server/http';
import { getSignupMode, hashInvite, INVITE_USABLE_SQL } from '@/lib/server/settings';
import { validatePassword, validateUsername } from '@/lib/server/validate';
import { sessionResponse } from '@/lib/server/session';

export const POST = handler(async ({ body }) => {
  const { username, password, display_name, invite } = body;
  const usernameError = validateUsername(username);
  if (usernameError) return json({ error: usernameError }, 400);
  const pwdError = validatePassword(password);
  if (pwdError) return json({ error: pwdError }, 400);
  if (display_name !== undefined && (typeof display_name !== 'string' || display_name.length > 100)) {
    return json({ error: 'Display name must be up to 100 characters' }, 400);
  }

  const cleanUsername = username.trim();
  const cleanDisplayName = (display_name || '').trim() || cleanUsername;

  const mode = await getSignupMode();
  const hasInvite = typeof invite === 'string' && invite.length > 0;
  if (mode === 'closed') return json({ error: 'Sign-up is disabled. Ask an administrator for an account.' }, 403);
  if (mode === 'invite' && !hasInvite) return json({ error: 'Sign-up requires an invite link.' }, 403);

  const hash = await bcrypt.hash(password, 12);
  try {
    const user = await transaction(async (client) => {
      if (hasInvite) {
        // Consume the invite atomically so a single-use link can't be used twice.
        const { rows } = await client.query(
          `UPDATE invites SET uses = uses + 1
           WHERE token_hash = $1 AND ${INVITE_USABLE_SQL}
           RETURNING id`,
          [hashInvite(invite)]
        );
        if (rows.length === 0) throw new HttpError(403, 'This invite link is invalid, used up, or has expired.');
      }
      const { rows } = await client.query(
        `INSERT INTO users (username, password_hash, display_name, is_admin)
         VALUES ($1, $2, $3, FALSE)
         RETURNING id, username, display_name, is_admin`,
        [cleanUsername, hash, cleanDisplayName]
      );
      return rows[0];
    });
    return json(sessionResponse(user), 201);
  } catch (err) {
    if (err.code === '23505') return json({ error: 'That username is taken' }, 409);
    throw err;
  }
});

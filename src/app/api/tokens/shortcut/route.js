import { transaction } from '@/lib/server/db';
import { handler, json } from '@/lib/server/http';
import { newApiToken } from '@/lib/server/tokens';

/**
 * Create or rotate the user's single iOS Shortcut token. Any previous Shortcut token stops working.
 * The raw token is returned only in this response.
 */
export const POST = handler(async ({ userId }) => {
  const { token, tokenHash } = newApiToken();
  const row = await transaction(async (client) => {
    await client.query(`DELETE FROM api_tokens WHERE user_id = $1 AND kind = 'shortcut'`, [userId]);
    const { rows } = await client.query(
      `INSERT INTO api_tokens (user_id, token_hash, name, kind)
       VALUES ($1, $2, 'iOS Shortcut', 'shortcut')
       RETURNING id, name, kind, last_used_at, created_at`,
      [userId, tokenHash]
    );
    return rows[0];
  });
  return json({ ...row, token }, 201);
}, { auth: 'session' });

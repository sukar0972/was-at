import { query } from '@/lib/server/db';
import { handler, json } from '@/lib/server/http';
import { getSignupMode, hashInvite, INVITE_USABLE_SQL } from '@/lib/server/settings';

// Public: tells the login page whether to offer signup, and whether an invite link is still usable.
export const GET = handler(async ({ searchParams }) => {
  const mode = await getSignupMode();
  const code = searchParams.get('invite');
  let invite = null;
  if (code) {
    const { rows } = await query(
      `SELECT expires_at FROM invites WHERE token_hash = $1 AND ${INVITE_USABLE_SQL}`,
      [hashInvite(code)]
    );
    invite = rows.length && mode !== 'closed' ? { valid: true, expires_at: rows[0].expires_at } : { valid: false };
  }
  return json({ mode, invite });
});

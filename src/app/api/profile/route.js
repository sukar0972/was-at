import bcrypt from 'bcryptjs';
import { query } from '@/lib/server/db';
import { handler, json } from '@/lib/server/http';
import { validatePassword } from '@/lib/server/validate';

export const GET = handler(async ({ userId }) => {
  const { rows } = await query('SELECT id, username, display_name, is_admin, created_at FROM users WHERE id = $1', [userId]);
  if (rows.length === 0) return json({ error: 'User not found' }, 404);
  return json(rows[0]);
}, { auth: 'session' });

export const PUT = handler(async ({ body, userId }) => {
  const { display_name, current_password, new_password } = body;
  if (display_name !== undefined && (typeof display_name !== 'string' || display_name.length > 100)) {
    return json({ error: 'Display name must be a string up to 100 characters' }, 400);
  }

  const { rows: userRows } = await query('SELECT password_hash FROM users WHERE id = $1', [userId]);
  if (userRows.length === 0) return json({ error: 'User not found' }, 404);

  const updates = [];
  const values = [];
  let idx = 1;
  let passwordChanged = false;

  if (display_name !== undefined) {
    updates.push(`display_name = $${idx++}`);
    values.push(display_name);
  }
  if (new_password) {
    if (!current_password || typeof current_password !== 'string') {
      return json({ error: 'Current password required to change password' }, 400);
    }
    const pwdError = validatePassword(new_password);
    if (pwdError) return json({ error: pwdError }, 400);
    const valid = await bcrypt.compare(current_password, userRows[0].password_hash);
    if (!valid) return json({ error: 'Current password is incorrect' }, 400); // not 401: that would sign the client out
    updates.push(`password_hash = $${idx++}`);
    values.push(await bcrypt.hash(new_password, 12));
    passwordChanged = true;
  }
  if (updates.length === 0) return json({ error: 'No fields to update' }, 400);

  values.push(userId);
  const { rows } = await query(
    `UPDATE users SET ${updates.join(', ')} WHERE id = $${idx}
     RETURNING id, username, display_name, is_admin, created_at`,
    values
  );
  // Changing the password revokes all API tokens
  if (passwordChanged) await query('DELETE FROM api_tokens WHERE user_id = $1', [userId]);
  return json(rows[0]);
}, { auth: 'session' });

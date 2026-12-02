import bcrypt from 'bcryptjs';
import { query } from '@/lib/server/db';
import { handler, json, noContent } from '@/lib/server/http';
import { isUuid, validatePassword } from '@/lib/server/validate';

export const PUT = handler(async ({ body, params, userId }) => {
  const { id } = params;
  if (!isUuid(id)) return json({ error: 'User not found' }, 404);
  const { display_name, password, is_admin, is_disabled } = body;

  if (is_disabled !== undefined && id === userId && !!is_disabled) {
    return json({ error: 'Cannot disable your own account' }, 400);
  }
  if (is_admin !== undefined && id === userId && !is_admin) {
    return json({ error: 'Cannot remove your own admin status' }, 400);
  }

  const updates = [];
  const values = [];
  let idx = 1;
  let passwordChanged = false;

  if (display_name !== undefined) {
    if (typeof display_name !== 'string' || display_name.length > 100) {
      return json({ error: 'Display name must be a string up to 100 characters' }, 400);
    }
    updates.push(`display_name = $${idx++}`);
    values.push(display_name);
  }
  if (password !== undefined && password !== '') {
    const pwdError = validatePassword(password);
    if (pwdError) return json({ error: pwdError }, 400);
    updates.push(`password_hash = $${idx++}`);
    values.push(await bcrypt.hash(password, 12));
    passwordChanged = true;
  }
  if (is_admin !== undefined) {
    updates.push(`is_admin = $${idx++}`);
    values.push(!!is_admin);
  }
  if (is_disabled !== undefined) {
    updates.push(`is_disabled = $${idx++}`);
    values.push(!!is_disabled);
  }
  if (updates.length === 0) return json({ error: 'No fields to update' }, 400);

  values.push(id);
  const { rows } = await query(
    `UPDATE users SET ${updates.join(', ')} WHERE id = $${idx}
     RETURNING id, username, display_name, is_admin, is_disabled, created_at`,
    values
  );
  if (rows.length === 0) return json({ error: 'User not found' }, 404);

  // An admin password reset revokes all of that user's API tokens
  if (passwordChanged) await query('DELETE FROM api_tokens WHERE user_id = $1', [id]);
  return json(rows[0]);
}, { auth: 'admin' });

export const DELETE = handler(async ({ params, userId }) => {
  const { id } = params;
  if (id === userId) return json({ error: 'Cannot delete yourself' }, 400);
  if (!isUuid(id)) return json({ error: 'User not found' }, 404);
  const result = await query('DELETE FROM users WHERE id = $1', [id]);
  if (result.rowCount === 0) return json({ error: 'User not found' }, 404);
  return noContent();
}, { auth: 'admin' });

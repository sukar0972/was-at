import { signToken } from './auth.js';

export function publicUser(user) {
  return { id: user.id, username: user.username, display_name: user.display_name, is_admin: user.is_admin };
}

export function sessionResponse(user) {
  const token = signToken({
    sub: user.id,
    username: user.username,
    display_name: user.display_name,
    is_admin: user.is_admin,
  });
  return { token, user: publicUser(user) };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value) {
  return typeof value === 'string' && UUID_RE.test(value);
}

/** Trim, collapse internal whitespace, and cap length so "Gym", " gym " and "Gym  " match. */
export function normalizeLocationName(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, 100);
}

export function validatePassword(password) {
  if (!password || typeof password !== 'string' || password.length < 8) return 'Password must be at least 8 characters';
  if (password.length > 128) return 'Password must not exceed 128 characters';
  return null;
}

export function validateUsername(username) {
  if (typeof username !== 'string') return 'Username is required';
  const clean = username.trim();
  if (clean.length < 2 || clean.length > 50) return 'Username must be between 2 and 50 characters';
  if (!/^[A-Za-z0-9._-]+$/.test(clean)) return 'Username may only contain letters, numbers, dots, dashes and underscores';
  return null;
}

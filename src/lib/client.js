const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '';

// Older builds cached a raw API token in localStorage; remove it so it can't leak.
if (typeof window !== 'undefined') {
  try { localStorage.removeItem('vt_shortcut_token'); } catch { /* storage unavailable */ }
}

function getToken() {
  return localStorage.getItem('vt_token');
}

async function apiRequest(method, endpoint, body) {
  const url = `${BASE_URL}${endpoint}`;
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401) {
    localStorage.removeItem('vt_token');
    localStorage.removeItem('vt_user');
    throw new Error('Unauthorized');
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `HTTP ${res.status}`);
  }

  if (res.status === 204) return null;
  return res.json();
}

// Auth
export async function fetchSetupStatus() {
  return apiRequest('GET', '/api/auth/setup-status');
}

export async function setupInitialAdmin({ username, password, display_name }) {
  const result = await apiRequest('POST', '/api/auth/setup', { username, password, display_name });
  localStorage.setItem('vt_token', result.token);
  localStorage.setItem('vt_user', JSON.stringify(result.user));
  return result;
}

export async function fetchSignupInfo(invite) {
  const qs = invite ? `?invite=${encodeURIComponent(invite)}` : '';
  return apiRequest('GET', `/api/auth/signup-info${qs}`);
}

export async function signup({ username, password, display_name, invite }) {
  const result = await apiRequest('POST', '/api/auth/signup', { username, password, display_name, invite });
  localStorage.setItem('vt_token', result.token);
  localStorage.setItem('vt_user', JSON.stringify(result.user));
  return result;
}

export async function login(username, password) {
  const result = await apiRequest('POST', '/api/auth/login', { username, password });
  localStorage.setItem('vt_token', result.token);
  localStorage.setItem('vt_user', JSON.stringify(result.user));
  return result;
}

export function logout() {
  localStorage.removeItem('vt_token');
  localStorage.removeItem('vt_user');
}

export function getCurrentUser() {
  if (typeof window === 'undefined') return null;
  try {
    const user = localStorage.getItem('vt_user');
    return user ? JSON.parse(user) : null;
  } catch {
    return null;
  }
}

export async function fetchMe() {
  return apiRequest('GET', '/api/auth/me');
}

// Locations
export async function fetchLocations() {
  return apiRequest('GET', '/api/locations');
}

export async function createLocation(data) {
  return apiRequest('POST', '/api/locations', data);
}

export async function updateLocation(id, data) {
  return apiRequest('PUT', `/api/locations/${id}`, data);
}

export async function deleteLocation(id) {
  return apiRequest('DELETE', `/api/locations/${id}`);
}

// Visits
export async function fetchVisits({ start, end }) {
  const params = new URLSearchParams();
  if (start) params.set('start', start);
  if (end) params.set('end', end);
  return apiRequest('GET', `/api/visits?${params}`);
}

export async function fetchVisitStats({ viewMode, currentDate }) {
  const params = new URLSearchParams();
  if (viewMode) params.set('viewMode', viewMode);
  if (currentDate) {
    params.set('year', currentDate.getFullYear());
    params.set('month', currentDate.getMonth());
  }
  return apiRequest('GET', `/api/visits/stats?${params}`);
}

// Admin
export async function fetchAdminUsers() {
  return apiRequest('GET', '/api/admin/users');
}

export async function createAdminUser(data) {
  return apiRequest('POST', '/api/admin/users', data);
}

export async function updateAdminUser(id, data) {
  return apiRequest('PUT', `/api/admin/users/${id}`, data);
}

export async function deleteAdminUser(id) {
  return apiRequest('DELETE', `/api/admin/users/${id}`);
}

// API Tokens
export async function fetchTokens() {
  return apiRequest('GET', '/api/tokens');
}

export async function createToken(name) {
  return apiRequest('POST', '/api/tokens', { name });
}

/** Create or rotate the single iOS Shortcut token. The raw token is only in this response. */
export async function rotateShortcutToken() {
  return apiRequest('POST', '/api/tokens/shortcut');
}

export async function deleteToken(id) {
  return apiRequest('DELETE', `/api/tokens/${id}`);
}

// Profile
export async function updateProfile(data) {
  return apiRequest('PUT', '/api/profile', data);
}

// Admin: signup settings and invites
export async function fetchAdminSettings() {
  return apiRequest('GET', '/api/admin/settings');
}

export async function updateAdminSettings(data) {
  return apiRequest('PUT', '/api/admin/settings', data);
}

export async function fetchInvites() {
  return apiRequest('GET', '/api/admin/invites');
}

export async function createInvite(data) {
  return apiRequest('POST', '/api/admin/invites', data);
}

export async function revokeInvite(id) {
  return apiRequest('DELETE', `/api/admin/invites/${id}`);
}


import { verifyToken } from './auth.js';

const MAX_BODY_BYTES = 10 * 1024;

export class HttpError extends Error {
  constructor(status, message, extra) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

export function json(data, status = 200, headers) {
  return Response.json(data, { status, headers });
}

export function noContent() {
  return new Response(null, { status: 204 });
}

export function bearer(req) {
  const header = req.headers.get('authorization');
  return header && header.startsWith('Bearer ') ? header.slice(7).trim() : null;
}

/** Parse a JSON body (max 10 KB). Empty bodies become {}; malformed JSON is a 400. */
async function readBody(req) {
  if (req.method === 'GET' || req.method === 'HEAD') return {};
  const text = await req.text();
  if (text.length > MAX_BODY_BYTES) throw new HttpError(413, 'Request body too large');
  if (!text.trim()) return {};
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    throw new HttpError(400, 'Invalid JSON body');
  }
}

/**
 * Wrap a route handler. `auth`: 'session' (JWT required), 'admin' (JWT + admin), or undefined (public).
 * The handler receives { req, body, params, searchParams, user, userId } and returns a Response.
 */
export function handler(fn, { auth, errorShape = (msg) => ({ error: msg }) } = {}) {
  return async (req, ctx) => {
    try {
      let user = null;
      if (auth) {
        const raw = bearer(req);
        if (!raw) return json(errorShape('Unauthorized'), 401);
        user = verifyToken(raw);
        if (!user) return json(errorShape('Invalid or expired token'), 401);
        if (auth === 'admin' && !user.is_admin) return json(errorShape('Forbidden: admin required'), 403);
      }
      const body = await readBody(req);
      const params = ctx?.params ? await ctx.params : {};
      const searchParams = new URL(req.url).searchParams;
      return await fn({ req, body, params, searchParams, user, userId: user?.sub });
    } catch (err) {
      if (err instanceof HttpError) return json({ ...errorShape(err.message), ...err.extra }, err.status);
      console.error(`${req.method} ${new URL(req.url).pathname} error:`, err);
      return json(errorShape('Server error'), 500);
    }
  };
}

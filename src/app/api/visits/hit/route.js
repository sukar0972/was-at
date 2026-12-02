import { handler, json } from '@/lib/server/http';
import { authApiToken, logVisit, okShape } from '@/lib/server/visits';

// iOS Shortcut endpoint. POST only: a GET that writes data gets triggered by link previews and prefetchers.
export const POST = handler(async ({ req, body }) => {
  const auth = await authApiToken(req, body);
  if (auth.response) return auth.response;
  return logVisit(auth.userId, body, { softDuplicate: true });
}, { errorShape: okShape });

export function GET() {
  return json(
    okShape('Use POST with an Authorization: Bearer <API token> header and a JSON body like {"name":"Gym"}'),
    405,
    { Allow: 'POST' }
  );
}

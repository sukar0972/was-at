import { handler, json } from '@/lib/server/http';
import { getSignupMode, setSignupMode, SIGNUP_MODES } from '@/lib/server/settings';

export const GET = handler(async () => json({ signup_mode: await getSignupMode() }), { auth: 'admin' });

export const PUT = handler(async ({ body }) => {
  const mode = body.signup_mode;
  if (!SIGNUP_MODES.includes(mode)) {
    return json({ error: `signup_mode must be one of: ${SIGNUP_MODES.join(', ')}` }, 400);
  }
  await setSignupMode(mode);
  return json({ signup_mode: mode });
}, { auth: 'admin' });

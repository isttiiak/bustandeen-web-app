import axios from 'axios';

const CODES = new Map([
  ['servant_only', 'Only the Servant can do this.'],
  ['wrong_domain', 'This is not part of your area.'],
]);

interface ErrorBody {
  error?: unknown;
  details?: { message?: unknown }[];
}

const responseOf = (err: unknown) => (axios.isAxiosError(err) ? err.response : undefined);

/** The server's own explanation, when it wrote one for people: not a code
 *  ("servant_only") and not the general text of a crash. */
export function serverReason(err: unknown): string | undefined {
  const res = responseOf(err);
  if (!res || res.status === 500) return undefined;
  const body = res.data as ErrorBody | undefined;
  const detail = body?.details?.[0]?.message;
  if (typeof detail === 'string') return detail;
  if (typeof body?.error !== 'string') return undefined;
  return CODES.get(body.error) ?? (body.error.includes(' ') ? body.error : undefined);
}

/**
 * What to say when an action failed, or null when lib/api.ts has already
 * said it or changed the screen: signed out, a password or a code is needed,
 * too many requests, or the server cannot check the session.
 */
export function actionErrorText(err: unknown): string | null {
  const res = responseOf(err);
  const code = (res?.data as ErrorBody | undefined)?.error;
  if (res?.status === 401 || res?.status === 429) return null;
  if (code === 'mfa_required' || code === 'admin_unavailable') return null;
  if (axios.isAxiosError(err) && !res) {
    return 'No answer from the server. Check your connection, then check whether it went through before you try again.';
  }
  return serverReason(err) ?? 'That did not go through. Please try again.';
}

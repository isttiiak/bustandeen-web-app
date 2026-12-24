/** How long a password entry lasts: ADMIN_SESSION_MAX_SECONDS in the
 *  backend's middleware/auth.ts, which is what really ends a session. */
export const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000;
const WARN_MS = 10 * 60 * 1000;
/** Asked a little late, or the server would still say yes. */
const OVER_MS = 30 * 1000;

export function sessionPhase(endsAt: number | null, now: number): 'fine' | 'ending' | 'over' {
  if (endsAt === null || now < endsAt - WARN_MS) return 'fine';
  return now < endsAt + OVER_MS ? 'ending' : 'over';
}

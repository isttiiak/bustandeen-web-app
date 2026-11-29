/** Offline writes older than 14 days are dropped by the app, so no real moment is older. */
const MAX_MOMENT_AGE_MS = 15 * 86_400_000;
const CLOCK_SLACK_MS = 5 * 60_000;

/** A moment sent by a device (ISO), when it can be true: not ahead of the clock, not older
 * than the offline queue. */
export function believableMoment(at: string | undefined): Date | undefined {
  if (!at) return undefined;
  const ms = Date.parse(at);
  const now = Date.now();
  return ms <= now + CLOCK_SLACK_MS && ms >= now - MAX_MOMENT_AGE_MS ? new Date(ms) : undefined;
}

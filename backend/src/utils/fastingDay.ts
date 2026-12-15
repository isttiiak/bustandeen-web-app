// The ḥarām fasting days, for the server check on a logged fast (native app task P7-02). The same rule as
// @bustandeen/core's `haramFast` (packages/core/src/fasting.ts), which the website and the app use; the backend
// cannot import core (its rootDir is src), so it is copied here and a test replays core's golden vectors
// (packages/core/fixtures/fasting.json) against it, so the two cannot drift.
//
// Fasting is ḥarām on the two Eids (Sahih al-Bukhari 1991) and on the days of Tashrīq, 11 to 13 Dhul Ḥijjah
// (Sahih Muslim 1141). Bustandeen blocks logging a fast on them (owner, 2026-12-06).

export type HaramFastId = 'eid_fitr' | 'eid_adha' | 'tashriq';

/** The ḥarām fast of a Hijri day, or null: 1 Shawwāl, 10 Dhul Ḥijjah, 11 to 13 Dhul Ḥijjah. */
export function haramFast(hijri: { month: number; day: number }): HaramFastId | null {
  const { month, day } = hijri;
  if (month === 10 && day === 1) return 'eid_fitr';
  if (month === 12 && day === 10) return 'eid_adha';
  if (month === 12 && day >= 11 && day <= 13) return 'tashriq';
  return null;
}

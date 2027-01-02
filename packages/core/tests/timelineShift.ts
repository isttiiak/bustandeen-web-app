// The day timeline as recorded from 0.8.0 (dayTimeline.recorded.json), moved by what 0.9.0 changed on purpose: after
// Fajr, with a place, tonight's night now closes at the place's real tomorrow's Fajr instead of today's Fajr + 24 h.
// 0.20.0 then counts the night from sunset (nightFromSunset.ts).
// Used by core's replay (dayTimeline.test.ts) and the website's (frontend/src/utils/dayTimeline.recorded.test.ts).

import { reckon } from './nightFromSunset.js';

type Row = unknown[];

/**
 * Compares a timeline with its 0.8.0 record. `endShift` (ms): the real tomorrow's Fajr minus today's + 24 h at that
 * moment, or null without a place. After Fajr (ʿIshāʾ has no final end) ʿIshāʾ's best end moves by half of it, the
 * Tahajjud start by two thirds and its end by all of it. `lastSunset` (ms): with a place and before Fajr, the sunset of
 * the evening before, which opened that night; else null, and it is the recorded one. ʿIshāʾ's `endTime` and the
 * Tahajjud start follow from it. Everything else must be exactly as recorded. Returns the shift applied (0 when none), so the caller can list the sizes.
 */
export function expectAsRecorded(
  now: Row[],
  recorded: Row[],
  endShift: number | null,
  lastSunset: number | null,
  fail: (message: string) => void
): number {
  const isha = recorded.find((r) => r[0] === 'isha');
  const tonight = endShift !== null && isha !== undefined && isha[4] === null;
  const shift = tonight && Number.isFinite(endShift) ? endShift : 0;
  const moved = recorded.map((r): Row => {
    if (shift === 0) return r;
    const plus = (v: unknown, d: number) => (typeof v === 'number' ? v + d : v);
    if (r[0] === 'isha') return [r[0], r[1], r[2], plus(r[3], shift / 2), r[4]];
    if (r[0] === 'tahajjud') return [r[0], r[1], plus(r[2], (shift * 2) / 3), plus(r[3], shift)];
    return r;
  });
  const at = (id: string, i: number) => {
    const v = moved.find((r) => r[0] === id)?.[i];
    return typeof v === 'number' ? v : NaN;
  };
  const night = reckon({
    sunset: lastSunset ?? at('sunset', 2),
    isha: at('isha', 2),
    fajr: at('tahajjud', 3),
  });
  const expected = moved.map((r): Row => {
    if (r[0] === 'isha') return [r[0], r[1], r[2], night.earlyEnd, r[4]];
    if (r[0] === 'tahajjud') return [r[0], r[1], night.tahajjud, r[3]];
    return r;
  });
  if (now.length !== expected.length) fail(`${now.length} entries, recorded ${expected.length}`);
  // By id, not position: where the night is about 0 minutes long (London in June: ʿIshāʾ and Fajr in the same
  // minute) a shift of seconds can put Tahajjud before ʿIshāʾ.
  now.forEach((row) => {
    const want = expected.find((r) => r[0] === row[0]) ?? [];
    row.forEach((v, j) => {
      const w = want[j];
      // A third of a shift is not a whole millisecond: Date truncates it.
      const same = typeof v === 'number' && typeof w === 'number' ? Math.abs(v - w) <= 1 : v === w;
      if (!same) fail(`${String(row[0])}[${j}] is ${String(v)}, recorded ${String(w)}`);
    });
  });
  return shift;
}

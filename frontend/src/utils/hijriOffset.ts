// The pure moon-sighting rule (T4.1) lives in @bustandeen/core since core
// 0.10.0 (packages/core/src/hijriOffset.ts), shared with the native app. This
// file keeps the website's import path; the prerendered Ramadan calendars
// (T4.4) and islamicCalendar.ts read it from here.
export {
  addDays,
  clampOffset,
  daysBetween,
  nextHijriMonth,
  recordShift,
  resolveHijriDay,
  ummAlQura,
} from '@bustandeen/core';
export type { HijriDaySource, HijriYmd, MoonSightingRecord } from '@bustandeen/core';

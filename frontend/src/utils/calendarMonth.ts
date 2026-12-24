// The Islamic calendar's months (Library) live in @bustandeen/core
// (calendarMonth.ts) since core 0.14.0, shared with the native app. This file
// keeps the website's import path. The Hijri inputs are read once per render
// with readHijriInputs() (islamicCalendar.ts).
export {
  calendarDays,
  calendarWindow,
  leadingBlanks,
  monthDays,
  monthInWindow,
  stepMonth,
  weekdayOrder,
} from '@bustandeen/core';
export type {
  CalendarDay,
  CalendarKind,
  CalendarWindow,
  DayResolver,
  HijriInputs,
} from '@bustandeen/core';

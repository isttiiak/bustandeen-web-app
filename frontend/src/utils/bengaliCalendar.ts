// The Bangladesh national calendar (বঙ্গাব্দ), as revised by Bangla Academy
// in 2019. The rule and its sources live in @bustandeen/core
// (bengaliCalendar.ts) since core 0.14.0, shared with the native app; this
// file keeps how the date is written.
//
// Always written in Bangla (digits and month names), in either app language,
// so it never looks like the Gregorian or Hijri date beside it. Pure: no
// storage, no i18n, so the static pages can use it too.

import type { BengaliDate } from '@bustandeen/core';

export { bengaliDate, bengaliMonthLength } from '@bustandeen/core';
export type { BengaliDate };

export const BENGALI_MONTHS = [
  'বৈশাখ',
  'জ্যৈষ্ঠ',
  'আষাঢ়',
  'শ্রাবণ',
  'ভাদ্র',
  'আশ্বিন',
  'কার্তিক',
  'অগ্রহায়ণ',
  'পৌষ',
  'মাঘ',
  'ফাল্গুন',
  'চৈত্র',
] as const;

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

/** Bangla digits for a number or a string with ASCII digits ("2026" -> "২০২৬"). */
export function bnDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

/** "৩০ আশ্বিন ১৪৩৩ বঙ্গাব্দ" */
export function formatBengaliDate(b: BengaliDate): string {
  return `${bnDigits(b.day)} ${BENGALI_MONTHS[b.month - 1]} ${bnDigits(b.year)} বঙ্গাব্দ`;
}

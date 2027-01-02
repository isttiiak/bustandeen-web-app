// The days the Prayer Times page can show: wide enough for any use, and inside the years the browser's Umm al-Qura
// calendar covers, so each day has its Hijri date.
export const FIRST_DAY = '1940-01-01';
export const LAST_DAY = '2076-12-31';

/** False for the half-typed dates a date input reports ("0002-01-05" while 2027 is being typed) and an empty one. */
export function isShowableDay(ymd: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(ymd) && ymd >= FIRST_DAY && ymd <= LAST_DAY;
}

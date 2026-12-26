/** A record's distance from Umm al-Qura in words (recordShift). */
export function shiftText(shift: number | null): string {
  if (shift === null) return "more than 2 days from Umm al-Qura's 1st: check the month and date";
  if (shift === 0) return 'the same day as Umm al-Qura';
  const n = Math.abs(shift);
  return `${n} day${n > 1 ? 's' : ''} ${shift < 0 ? 'after' : 'before'} Umm al-Qura`;
}

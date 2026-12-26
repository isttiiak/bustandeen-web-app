import { describe, expect, it } from 'vitest';
import {
  dateProblem,
  longDate,
  possibleDates,
  previewDays,
  suggestedMonth,
  suggestedNote,
  type FormRecord,
} from './moonForm.js';

// Records are fixtures. Umm al-Qura 1448: Sha'ban 9 Jan 2027, Ramadan 8 Feb, Shawwal 9 Mar.
const rec = (hijriMonth: number, startDate: string, extra: Partial<FormRecord> = {}) => ({
  _id: `r${hijriMonth}-${startDate}`,
  country: 'BD',
  hijriYear: 1448,
  hijriMonth,
  startDate,
  active: true,
  createdBy: 'a@example.test',
  ...extra,
});
const RAJAB = rec(7, '2026-12-11');
const m = (month: number, year = 1448) => ({ year, month });

describe('suggestedMonth', () => {
  it('follows the last record, not Umm al-Qura: the next month from the 29th on', () => {
    expect(suggestedMonth([RAJAB], 'BD', '2027-01-07')).toEqual(m(7));
    expect(suggestedMonth([RAJAB], 'BD', '2027-01-08')).toEqual(m(8));
    // The old form offered Ramadan here
    expect(suggestedMonth([RAJAB], 'BD', '2027-01-09')).toEqual(m(8));
    expect(suggestedMonth([RAJAB], 'BD', '2027-02-08')).toEqual(m(8));
  });
  it('stays on the month just entered, also the evening before it begins', () => {
    expect(suggestedMonth([RAJAB, rec(8, '2027-01-10')], 'BD', '2027-01-09')).toEqual(m(8));
  });
  it('counts only active records of that country, and crosses the year', () => {
    const others = [
      rec(9, '2027-02-08', { active: false }),
      rec(9, '2027-02-08', { country: 'PK' }),
    ];
    expect(suggestedMonth([RAJAB, ...others], 'BD', '2027-01-08')).toEqual(m(8));
    expect(suggestedMonth([rec(12, '2027-05-08')], 'BD', '2027-06-05')).toEqual(m(1, 1449));
  });
  it('without a record it is the month Umm al-Qura is in, or the one due', () => {
    expect(suggestedMonth([], 'BD', '2027-01-20')).toEqual(m(8));
    expect(suggestedMonth([], 'BD', '2027-02-07')).toEqual(m(9));
  });
});

describe('the dates', () => {
  it('are the two days after a month of 29 or 30 days', () => {
    expect(possibleDates(RAJAB).map((d) => longDate(d))).toEqual([
      'Saturday 9 January 2027',
      'Sunday 10 January 2027',
    ]);
  });
  it('29 and 30 days can be saved; 28 and 31 cannot, and it names the record to look at', () => {
    for (const day of possibleDates(RAJAB))
      expect(dateProblem([RAJAB], 'BD', m(8), day)).toBeNull();
    expect(dateProblem([RAJAB], 'BD', m(8), '2027-01-11')).toBe(
      'Rajab would then have 31 days, so this cannot be saved. If the date of Rajab is wrong, change that record first.'
    );
    expect(dateProblem([RAJAB], 'BD', m(8), '2027-01-08')).toContain('28 days');
  });
  it('a change is also checked against the month after', () => {
    const records = [RAJAB, rec(8, '2027-01-10'), rec(9, '2027-02-09')];
    expect(dateProblem(records, 'BD', m(8), '2027-01-09')).toMatch(
      /^Sha'ban would then have 31 days.*date of Ramadan is wrong/
    );
  });
  it('without neighbours it must be near Umm al-Qura', () => {
    expect(dateProblem([], 'BD', m(9), '2027-02-10')).toBeNull();
    expect(dateProblem([], 'BD', m(9), '2027-02-11')).toContain('more than 2 days');
  });
});

it('the preview shows the 30th before a late start, and leaves the replaced record out', () => {
  const days = previewDays([RAJAB, rec(8, '2027-01-09')], 'BD', m(8), '2027-01-10');
  expect(days[2]).toMatchObject({ day: '2027-01-09', shown: { month: 7, day: 30 } });
  expect(days[3]).toMatchObject({ day: '2027-01-10', shown: { month: 8, day: 1 }, differs: true });
});

it('a note is offered for Bangladesh only', () => {
  expect(suggestedNote('BD', m(8), '2027-01-10')).toBe(
    "National Moon Sighting Committee: Sha'ban 1448 begins on Sunday 10 January 2027."
  );
  expect(suggestedNote('PK', m(8), '2027-01-10')).toBe('');
});

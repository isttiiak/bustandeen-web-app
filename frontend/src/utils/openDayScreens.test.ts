// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  formatHijriDate,
  getHijriOfDay,
  getHijriToday,
  getTodaySpecialDays,
} from './islamicCalendar.js';
import { getDayRuling } from './fastingRules.js';
import { nextSunnahFast, quickFastPlan } from './fastingQuick.js';
import { hijriDayOf } from './fastingHijriDay.js';
import { getRamadanWindow } from './ramadan.js';
import { getTodaySadaqahVirtueDay } from './sadaqahVirtueDays.js';
import { isRamadanNow } from '../components/salat/salatParts.js';

// What the screens are told at the end of Ramadan 1448 (utils/openDay.ts holds the rule). Bangladesh's Ramadan began on
// 9 February 2027, so 10 March is the 30th fast or Eid until Shawwāl is entered.

const rec = (hijriMonth: number, startDate: string) => ({
  country: 'BD',
  hijriYear: 1448,
  hijriMonth,
  startDate,
});
const RAMADAN = rec(9, '2027-02-09');
const noon = (ymd: string) => new Date(`${ymd}T12:00:00`);

/** The device's clock at noon of `ymd`, its records, and its own number when it has one. */
function on(ymd: string, records: object[], own?: number) {
  vi.setSystemTime(noon(ymd));
  localStorage.setItem('bustandeen_hijri_country', 'BD');
  localStorage.setItem('bustandeen_moon_sighting', JSON.stringify(records));
  if (own !== undefined) {
    localStorage.setItem('bustandeen_hijri_offset', String(own));
    localStorage.setItem('bustandeen_hijri_manual', '1');
  }
}
const specials = () => getTodaySpecialDays().map((d) => d.id);

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});

describe.each([
  ['Automatic', undefined],
  ['own number -1', -1],
])('10 March 2027, Shawwāl not entered: %s', (_name, own) => {
  beforeEach(() => on('2027-03-10', [RAMADAN], own));

  it('names both dates and never Eid', () => {
    expect(formatHijriDate(getHijriToday()!)).toBe('30 Ramaḍān or 1 Shawwāl 1448 AH');
    expect(specials()).not.toContain('eid_fitr');
  });
  it('says neither "fasting is ḥarām" nor "fast", and names no next fast that may be Eid', () => {
    const ruling = getDayRuling(noon('2027-03-10'));
    expect(ruling).toMatchObject({ level: 'open', open: 'thirtieth', recommended: [] });
    expect(quickFastPlan(ruling)).toEqual({ kind: 'open', open: 'thirtieth' });
    const next = nextSunnahFast(noon('2027-03-10'))!;
    expect(next.date.getDate()).toBeGreaterThan(11);
  });
  it('keeps the Ramadan page, and the server does not refuse that fast', () => {
    expect(getRamadanWindow()).toMatchObject({
      active: true,
      todayNumber: 30,
      possible30: '2027-03-10',
    });
    expect(hijriDayOf('2027-03-10').certain).toBe(false);
    expect(isRamadanNow()).toBe(true);
    expect(getTodaySadaqahVirtueDay()?.id).not.toBe('ramadan');
  });
  it('11 March may be Eid too', () => {
    vi.setSystemTime(noon('2027-03-11'));
    expect(formatHijriDate(getHijriToday()!)).toBe('1 or 2 Shawwāl 1448 AH');
    expect(getDayRuling(noon('2027-03-11'))).toMatchObject({ level: 'open', open: 'maybeEid' });
    expect(specials()).toEqual([]);
  });
});

describe('once Shawwāl is entered', () => {
  it('29 days: 10 March is Eid', () => {
    on('2027-03-10', [RAMADAN, rec(10, '2027-03-10')]);
    expect(formatHijriDate(getHijriToday()!)).toBe('1 Shawwāl 1448 AH');
    expect(specials()).toContain('eid_fitr');
    expect(getDayRuling(noon('2027-03-10'))).toMatchObject({ level: 'haram' });
    expect(hijriDayOf('2027-03-10').certain).toBe(true);
    expect(getRamadanWindow().active).toBe(false);
  });
  it('30 days: 10 March is the 30th fast', () => {
    on('2027-03-10', [RAMADAN, rec(10, '2027-03-11')]);
    expect(formatHijriDate(getHijriToday()!)).toBe('30 Ramaḍān 1448 AH');
    expect(getDayRuling(noon('2027-03-10')).level).toBe('ramadan');
    expect(getRamadanWindow()).toMatchObject({ todayNumber: 30, possible30: null });
  });
});

it('a country without records: 9 March is open, not Eid', () => {
  on('2027-03-09', []);
  localStorage.setItem('bustandeen_hijri_country', 'GB');
  expect(getDayRuling(noon('2027-03-09')).open).toBe('thirtieth');
  expect(specials()).toEqual([]);
});

it('a day long gone by is written as it was, and a day that may have been Eid can be logged after it', () => {
  on('2027-04-20', [RAMADAN]);
  expect(formatHijriDate(getHijriOfDay('2027-03-10')!)).toBe('1 Shawwāl 1448 AH');
  expect(getDayRuling(noon('2027-03-11'))).toMatchObject({ level: 'normal', recommended: [] });
});

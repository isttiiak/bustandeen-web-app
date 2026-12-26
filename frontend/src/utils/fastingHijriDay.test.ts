import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import { hijriDayOf, isHaramDayRefusal } from './fastingHijriDay.js';
import { HIJRI_COUNTRY_KEY, MOON_SIGHTING_KEY } from './islamicCalendar.js';
import { MemoryStorage } from '../test/memoryStorage.js';

// P7-02: every logged fast carries the person's own Hijri date and whether it is certain; the server refuses a fast
// only on a day that is ḥarām by a certain date.
const rec = (hijriMonth: number, startDate: string) => ({
  id: `BD-1448-${hijriMonth}`,
  country: 'BD',
  hijriYear: 1448,
  hijriMonth,
  startDate,
  effectiveFrom: startDate,
  offset: 0,
  note: 'fixture',
});

let store: MemoryStorage;
beforeEach(() => {
  store = new MemoryStorage();
  vi.stubGlobal('localStorage', store);
  store.setItem('bustandeen_hijri_manual', '0');
  store.setItem(HIJRI_COUNTRY_KEY, 'BD');
});
afterEach(() => vi.unstubAllGlobals());

describe('hijriDayOf', () => {
  it('Umm al-Qura alone is a forecast: 9 March 2027 is 1 Shawwāl, not certain', () => {
    expect(hijriDayOf('2027-03-09')).toEqual({ year: 1448, month: 10, day: 1, certain: false });
  });

  it('Ramaḍān announced a day late in Bangladesh, no Shawwāl record: 10 March is a forecast Eid', () => {
    store.setItem(MOON_SIGHTING_KEY, JSON.stringify([rec(9, '2027-02-09')]));
    expect(hijriDayOf('2027-03-09')).toEqual({ year: 1448, month: 9, day: 29, certain: true });
    expect(hijriDayOf('2027-03-10')).toEqual({ year: 1448, month: 10, day: 1, certain: false });
  });

  it('with Shawwāl announced for 11 March, 10 March is the certain 30th fast and 11 March a certain Eid', () => {
    store.setItem(MOON_SIGHTING_KEY, JSON.stringify([rec(9, '2027-02-09'), rec(10, '2027-03-11')]));
    expect(hijriDayOf('2027-03-10')).toEqual({ year: 1448, month: 9, day: 30, certain: true });
    expect(hijriDayOf('2027-03-11')).toEqual({ year: 1448, month: 10, day: 1, certain: true });
  });

  it("the person's own offset is certain, but not for the 30th fast or Eid until it is announced", () => {
    store.setItem('bustandeen_hijri_manual', '1');
    store.setItem('bustandeen_hijri_offset', '-1');
    expect(hijriDayOf('2027-05-17')).toEqual({ year: 1448, month: 12, day: 10, certain: true });
    expect(hijriDayOf('2027-03-10')).toEqual({ year: 1448, month: 10, day: 1, certain: false });
    store.setItem(MOON_SIGHTING_KEY, JSON.stringify([rec(9, '2027-02-09'), rec(10, '2027-03-10')]));
    expect(hijriDayOf('2027-03-10')).toEqual({ year: 1448, month: 10, day: 1, certain: true });
  });
});

describe('isHaramDayRefusal', () => {
  const refusal = (status: number, data: unknown) =>
    new AxiosError('x', 'ERR_BAD_REQUEST', undefined, undefined, {
      status,
      statusText: '',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data,
    });

  it('is the 400 with code fast_day_haram, nothing else', () => {
    expect(isHaramDayRefusal(refusal(400, { code: 'fast_day_haram' }))).toBe(true);
    expect(isHaramDayRefusal(refusal(400, { code: 'client_day_mismatch' }))).toBe(false);
    expect(isHaramDayRefusal(refusal(400, { error: 'Validation failed' }))).toBe(false);
    expect(isHaramDayRefusal(refusal(500, { code: 'fast_day_haram' }))).toBe(false);
    expect(isHaramDayRefusal(new Error('offline'))).toBe(false);
  });
});

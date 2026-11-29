import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryStorage } from '../test/memoryStorage.js';
import { openPrayerDate, prayerDate } from './dayModel.js';
import { salatDayQuery, salatOpenDay, salatToday } from './salatDay.js';
import { calcPrayerTimesForDay } from './prayerTimes.js';
import { loadZoneLookup } from './placeClock.js';
import { getTrackingDay, setDayStartModeLocal, type DayStartMode } from './trackingDay.js';

// The day model (time audit). The prayer date is the date, at the saved place, of the
// latest Fajr: Isha keeps the date of its evening even after midnight, whatever the
// day setting says. Nothing is "missed" before the next Fajr.

const PLACES = {
  Dhaka: { latitude: 23.81, longitude: 90.41 },
  London: { latitude: 51.5, longitude: -0.12 },
  NewYork: { latitude: 40.71, longitude: -74 },
  Auckland: { latitude: -36.85, longitude: 174.76 },
  Glasgow: { latitude: 55.86, longitude: -4.25 },
  Tromso: { latitude: 69.65, longitude: 18.96 },
};
const MODES: DayStartMode[] = ['fajr', 'midnight', 'maghrib'];

let store: MemoryStorage;
beforeEach(async () => {
  store = new MemoryStorage();
  vi.stubGlobal('localStorage', store);
  await loadZoneLookup();
});
afterEach(() => vi.unstubAllGlobals());

const at = (iso: string) => new Date(iso);
const place = (p: keyof typeof PLACES) =>
  store.setItem('bustandeen_location', JSON.stringify(PLACES[p]));
const fajr = (p: keyof typeof PLACES, day: string) =>
  calcPrayerTimesForDay(PLACES[p].latitude, PLACES[p].longitude, day).fajr.getTime();
const maghrib = (p: keyof typeof PLACES, day: string) =>
  calcPrayerTimesForDay(PLACES[p].latitude, PLACES[p].longitude, day).maghrib.getTime();

describe.each(MODES)('prayer date, %s mode (the setting never moves it)', (mode) => {
  beforeEach(() => {
    place('Dhaka');
    setDayStartModeLocal(mode);
  });

  it.each([
    ['Thu 20:00, Isha', '2026-12-03T20:00:00+06:00', '2026-12-03'],
    ['Fri 00:30, Isha still open', '2026-12-04T00:30:00+06:00', '2026-12-03'],
    ['Fri 03:30', '2026-12-04T03:30:00+06:00', '2026-12-03'],
    ['Fri 05:30, Fajr', '2026-12-04T05:30:00+06:00', '2026-12-04'],
    ["Fri 13:00, Jumu'ah", '2026-12-04T13:00:00+06:00', '2026-12-04'],
    ['Fri 17:45, Maghrib', '2026-12-04T17:45:00+06:00', '2026-12-04'],
    ['first night of Ramadan, 00:30', '2027-02-08T00:30:00+06:00', '2027-02-07'],
    ['last night of Ramadan, 23:30', '2027-03-08T23:30:00+06:00', '2027-03-08'],
    ['Eid, 05:30', '2027-03-10T05:30:00+06:00', '2027-03-10'],
    ['new year, 02:00', '2027-01-01T02:00:00+06:00', '2026-12-31'],
  ])('%s', (_label, iso, expected) => {
    expect(prayerDate(at(iso))).toBe(expected);
    expect(openPrayerDate(at(iso))).toBe(expected);
  });

  it('changes at Fajr and not at Maghrib, to the minute', () => {
    const f = fajr('Dhaka', '2026-12-04');
    expect(prayerDate(new Date(f - 60_000))).toBe('2026-12-03');
    expect(prayerDate(new Date(f + 60_000))).toBe('2026-12-04');
    const m = maghrib('Dhaka', '2026-12-04');
    expect(prayerDate(new Date(m - 60_000))).toBe('2026-12-04');
    expect(prayerDate(new Date(m + 60_000))).toBe('2026-12-04');
  });
});

describe('prayer date elsewhere', () => {
  it.each<[keyof typeof PLACES, string]>([
    ['NewYork', '2026-03-07T05:00:00Z'],
    ['NewYork', '2026-10-31T04:00:00Z'],
    ['London', '2026-03-28T00:00:00Z'],
    ['London', '2026-10-24T00:00:00Z'],
    ['Auckland', '2026-04-04T00:00:00Z'],
    ['Auckland', '2026-09-26T00:00:00Z'],
  ])('%s around a DST change: one day at a time', (p, start) => {
    place(p);
    let prev = prayerDate(at(start));
    for (let i = 1; i < 72 * 4; i++) {
      const day = prayerDate(new Date(at(start).getTime() + i * 900_000));
      if (day !== prev) expect(Date.parse(day) - Date.parse(prev)).toBe(86_400_000);
      prev = day;
    }
  });

  it('a place far from the phone (the test phone is on Dhaka time)', () => {
    place('NewYork');
    // Fri 4 Dec 00:30 in New York is 11:30 in Dhaka.
    expect(prayerDate(at('2026-12-04T00:30:00-05:00'))).toBe('2026-12-03');
  });

  it('high latitude: Isha after civil midnight keeps its evening', () => {
    place('Glasgow');
    store.setItem('bustandeen_calc_method', 'MuslimWorldLeague');
    expect(prayerDate(at('2026-05-04T00:30:00+01:00'))).toBe('2026-05-03');
  });

  it('polar summer, no Fajr: the calendar date at the place', () => {
    place('Tromso');
    expect(prayerDate(at('2026-06-21T10:00:00Z'))).toBe('2026-06-21');
  });
});

describe('no saved place', () => {
  it('rows are civil dates, and yesterday stays open until noon', () => {
    expect(prayerDate(at('2026-12-04T00:30:00+06:00'))).toBe('2026-12-04');
    expect(openPrayerDate(at('2026-12-04T00:30:00+06:00'))).toBe('2026-12-03');
    expect(openPrayerDate(at('2026-12-04T11:59:00+06:00'))).toBe('2026-12-03');
    expect(openPrayerDate(at('2026-12-04T12:00:00+06:00'))).toBe('2026-12-04');
  });
});

describe('what salat calls send', () => {
  it('midnight mode at 00:30 sends the evening whose Isha is still open', () => {
    place('Dhaka');
    setDayStartModeLocal('midnight');
    const now = at('2026-12-04T00:30:00+06:00');
    expect(getTrackingDay(now)).toBe('2026-12-04'); // the counter day is unchanged
    expect(salatToday(now)).toBe('2026-12-03');
    expect(salatDayQuery(now)).toBe('today=2026-12-03');
  });

  it('no place, before noon: the civil day, and the earlier day that is still open', () => {
    const now = at('2026-12-04T08:00:00+06:00');
    expect(salatDayQuery(now)).toBe('today=2026-12-04&openDay=2026-12-03');
  });

  it('a switch between Fajr and midnight mode moves nothing', () => {
    place('Dhaka');
    for (const iso of ['2026-12-04T00:30:00+06:00', '2026-12-04T13:00:00+06:00']) {
      setDayStartModeLocal('fajr');
      const before = [salatToday(at(iso)), salatOpenDay(at(iso))];
      setDayStartModeLocal('midnight');
      expect([salatToday(at(iso)), salatOpenDay(at(iso))]).toEqual(before);
    }
  });

  // Maghrib mode keeps its stored rows until its own fix: changing them here would
  // split one person's day over two rows.
  it('Maghrib mode with a place is unchanged for now', () => {
    place('Dhaka');
    setDayStartModeLocal('maghrib');
    for (const iso of ['2026-12-04T00:30:00+06:00', '2026-12-04T13:00:00+06:00']) {
      expect(salatToday(at(iso))).toBe(getTrackingDay(at(iso)));
      expect(salatOpenDay(at(iso))).toBe(getTrackingDay(at(iso)));
    }
  });
});

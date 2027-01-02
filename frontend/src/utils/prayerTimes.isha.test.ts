import { describe, expect, it } from 'vitest';
import { getIshaPhase, getMandatoryWidget, type PrayerTimesResult } from '@bustandeen/core';

// ʿIshāʾ's preferred time ends at the middle of the night (Sahih Muslim
// 612a/612d); after that the arch counts down to Fajr.
// The night is counted from sunset (owner, 2027-01-02).
// Fixed times (Dhaka-like day, UTC+6 pinned by the test env).
const at = (hhmm: string, day = '2026-10-09') => new Date(`${day}T${hhmm}:00+06:00`);
const TIMES: PrayerTimesResult = {
  fajr: at('04:30'),
  sehri: at('04:30'),
  sunrise: at('05:45'),
  dhuhr: at('11:45'),
  asr: at('15:10'),
  sunset: at('17:35'),
  maghrib: at('17:35'),
  isha: at('18:50'),
};
// Night 17:35 → 04:30 (next day) = 10h55m; middle = 23:02:30.
const MIDDLE = new Date(at('23:02').getTime() + 30_000);

describe('getIshaPhase', () => {
  it('runs from ʿIshāʾ to the middle of the night, counted from sunset', () => {
    const before = { best: true, end: MIDDLE, middle: MIDDLE };
    expect(getIshaPhase(TIMES, at('19:00'))).toEqual(before);
    expect(getIshaPhase(TIMES, at('23:02'))).toEqual(before);
  });

  it('counts down to the next Fajr after the middle', () => {
    expect(getIshaPhase(TIMES, MIDDLE)).toEqual({
      best: false,
      end: at('04:30', '2026-10-10'),
      middle: MIDDLE,
    });
  });

  it('after civil midnight uses last night (yesterday sunset to today Fajr)', () => {
    expect(getIshaPhase(TIMES, at('01:00'))).toEqual({
      best: false,
      end: at('04:30'),
      middle: new Date(MIDDLE.getTime() - 86_400_000),
    });
  });

  it('is still before the middle past civil midnight when the middle is later', () => {
    const late: PrayerTimesResult = { ...TIMES, sunset: at('20:30'), isha: at('21:45') };
    // Night 20:30 → 04:30 = 8h; middle = 00:30.
    expect(getIshaPhase(late, at('00:25'))).toMatchObject({ best: true, end: at('00:30') });
    expect(getIshaPhase(late, at('00:35'))).toMatchObject({ best: false, end: at('04:30') });
  });
});

describe('getMandatoryWidget ʿIshāʾ end', () => {
  it('reports the phase and a future end on both sides of the middle', () => {
    const before = getMandatoryWidget(TIMES, at('20:00'));
    expect(before.currentMandatory).toBe('isha');
    expect(before.ishaBest).toBe(true);
    expect(before.currentMandatoryEnd).toEqual(MIDDLE);

    // Used to report the past midpoint here (countdown hidden).
    const after = getMandatoryWidget(TIMES, at('23:50'));
    expect(after.ishaBest).toBe(false);
    expect(after.currentMandatoryEnd).toEqual(at('04:30', '2026-10-10'));
  });

  it('is null for other prayers', () => {
    expect(getMandatoryWidget(TIMES, at('12:00')).ishaBest).toBeNull();
  });
});

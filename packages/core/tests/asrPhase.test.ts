import { describe, expect, it } from 'vitest';
import {
  getAsrPhase,
  getCurrentAndNextPrayer,
  getMandatoryWidget,
  getNight,
  getPrayerEndTime,
  getPrayerFinalEndTime,
  type PrayerKey,
  type PrayerTimesResult,
} from '../src/prayerTimes.js';

// ʿAṣr is on time until sunset (Sahih al-Bukhari 579) and best before the sun turns pale (Sahih Muslim 612d), which
// we estimate at 17 minutes before sunset. The older answers must stay as they were: released apps read them.

const at = (hm: string, day = '2026-10-15') => new Date(`${day}T${hm}:00+06:00`);
const T: PrayerTimesResult = {
  fajr: at('04:43'),
  sehri: at('04:40'),
  sunrise: at('05:55'),
  dhuhr: at('11:48'),
  asr: at('15:50'),
  sunset: at('17:30'),
  maghrib: at('17:33'),
  isha: at('18:50'),
} as PrayerTimesResult;
const MIN = 60_000;
const beforeSunset = (min: number) => new Date(T.sunset.getTime() - min * MIN);

describe('ʿAṣr until sunset', () => {
  it.each([
    ['as it begins', T.asr, true],
    ['18 minutes before sunset', beforeSunset(18), true],
    ['17 minutes before sunset', beforeSunset(17), false],
    ['1 minute before sunset', beforeSunset(1), false],
  ])('%s it is still ʿAṣr', (_name, now, best) => {
    const phase = { best, bestEnd: beforeSunset(17), end: T.sunset };
    expect(getAsrPhase(T, now)).toEqual(phase);
    expect(getMandatoryWidget(T, now).asr).toEqual(phase);
    expect(getCurrentAndNextPrayer(T, now)).toMatchObject({ current: 'asr', currentEnded: false });
  });

  it('is over at sunset, also while Maghrib has not begun yet', () => {
    for (const now of [T.sunset, at('17:32')]) {
      expect(getAsrPhase(T, now)).toBeNull();
      expect(getMandatoryWidget(T, now).asr).toBeNull();
      expect(getCurrentAndNextPrayer(T, now)).toMatchObject({ current: 'asr', currentEnded: true });
    }
    expect(getCurrentAndNextPrayer(T, T.maghrib)).toMatchObject({
      current: 'maghrib',
      currentEnded: false,
    });
  });

  it('is null outside ʿAṣr, and where the sun does not set', () => {
    for (const hm of ['03:00', '10:00', '15:49', '20:00'])
      expect(getAsrPhase(T, at(hm))).toBeNull();
    expect(getAsrPhase({ ...T, sunset: new Date(NaN) }, at('16:30'))).toBeNull();
  });

  it('keeps the older answers for released apps', () => {
    expect(getPrayerEndTime('asr', T)).toEqual(beforeSunset(17));
    expect(getMandatoryWidget(T, beforeSunset(18))).toMatchObject({
      currentMandatory: 'asr',
      currentMandatoryEnd: beforeSunset(17),
    });
    expect(getCurrentAndNextPrayer(T, beforeSunset(18)).inForbiddenGap).toBe(false);
    for (const min of [17, 1]) {
      expect(getMandatoryWidget(T, beforeSunset(min)).currentMandatory).toBeNull();
      expect(getCurrentAndNextPrayer(T, beforeSunset(min)).inForbiddenGap).toBe(true);
    }
  });
});

describe('getPrayerFinalEndTime', () => {
  it('closes ʿAṣr at sunset, ʿIshāʾ at the next Fajr and the others where they already ended', () => {
    expect(getPrayerFinalEndTime('asr', T)).toEqual(T.sunset);
    expect(getPrayerFinalEndTime('isha', T)).toEqual(getNight(T).end);
    for (const p of ['fajr', 'dhuhr', 'maghrib'] as PrayerKey[])
      expect(getPrayerFinalEndTime(p, T)).toEqual(getPrayerEndTime(p, T));
  });
});

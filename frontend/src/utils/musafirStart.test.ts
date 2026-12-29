// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { calcPrayerTimesForDay } from '@bustandeen/core';
import type { PrayerId, PrayerStatus } from '../hooks/useSalatLog.js';
import {
  defaultSchool,
  getMusafir,
  getMusafirHistory,
  musafirAppliesTo,
  setMusafirSchool,
  startMusafir,
} from './musafir.js';
import { planStart, type RunningAnswer } from './musafirStart.js';

const DAY = '2026-10-15';
const DHAKA = { latitude: 23.8103, longitude: 90.4125 };
const times = calcPrayerTimesForDay(DHAKA.latitude, DHAKA.longitude, DAY);
const after = (p: PrayerId | 'sunrise', minutes = 10) => new Date(+times[p] + minutes * 60_000);

type Marks = Partial<Record<PrayerId, PrayerStatus | 'excused'>>;
const plan = (now: Date, marks: Marks = {}, answer?: RunningAnswer) =>
  planStart(DAY, (p) => marks[p] ?? 'pending', answer, now)!;

const HOME: Marks = { fajr: 'completed', dhuhr: 'completed' };

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('bustandeen_location', JSON.stringify(DHAKA));
});

describe('setting out while ʿAṣr is running', () => {
  it('marked Done: travel starts with Maghrib and nothing is asked', () => {
    expect(plan(after('asr'), { ...HOME, asr: 'completed' })).toEqual({
      done: ['fajr', 'dhuhr', 'asr'],
      unmarked: [],
      running: null,
      startAfter: 'asr',
      first: 'maghrib',
      firstShort: 'isha',
    });
  });

  it('not marked: it is asked about, and suggested as the first travel prayer', () => {
    expect(plan(after('asr'), HOME)).toEqual({
      done: ['fajr', 'dhuhr'],
      unmarked: [],
      running: 'asr',
      startAfter: 'dhuhr',
      first: 'asr',
      firstShort: 'asr',
    });
  });

  it('prayed at home, or on the road in full: travel starts after it', () => {
    for (const answer of ['home', 'road-full'] as const)
      expect(plan(after('asr'), HOME, answer)).toMatchObject({
        running: 'asr',
        startAfter: 'asr',
        first: 'maghrib',
      });
  });

  it('an earlier prayer left unmarked stays a prayer of home', () => {
    const p = plan(after('asr'), { fajr: 'completed' });
    expect(p).toMatchObject({ unmarked: ['dhuhr'], startAfter: 'dhuhr' });
    startMusafir({ today: DAY, startAfter: p.startAfter, school: 'majority' });
    expect(musafirAppliesTo(getMusafir(), DAY, 'dhuhr')).toBe(false);
    expect(musafirAppliesTo(getMusafir(), DAY, 'asr')).toBe(true);
  });

  it('a Miss or an excused prayer is not asked about', () => {
    for (const asr of ['missed', 'excused'] as const)
      expect(plan(after('asr'), { ...HOME, asr })).toMatchObject({
        running: null,
        unmarked: [],
        startAfter: 'asr',
        done: ['fajr', 'dhuhr'],
      });
  });
});

describe('setting out at other times of the day', () => {
  it('between sunrise and Ẓuhr no prayer is running', () => {
    expect(plan(after('sunrise'), { fajr: 'completed' })).toMatchObject({
      running: null,
      startAfter: 'fajr',
      first: 'dhuhr',
    });
  });

  it('in Fajr, not marked: every prayer of the day is a travel prayer', () => {
    expect(plan(after('fajr'))).toMatchObject({
      running: 'fajr',
      startAfter: undefined,
      first: 'fajr',
      firstShort: 'dhuhr',
    });
  });

  it('after ʿIshāʾ is prayed, travel starts with the next Fajr', () => {
    expect(plan(after('isha'), { ...HOME, isha: 'completed' })).toMatchObject({
      startAfter: 'isha',
      first: null,
      firstShort: null,
      unmarked: ['asr', 'maghrib'],
    });
  });

  it('without a saved place it does not guess', () => {
    localStorage.removeItem('bustandeen_location');
    expect(planStart(DAY, () => 'pending', 'road', after('asr'))).toBeNull();
  });
});

describe('the view chosen in Musafir settings', () => {
  it('wins over the ʿAṣr setting, and follows a journey that is on', () => {
    localStorage.setItem('bustandeen_asr_madhab', 'hanafi');
    expect(defaultSchool()).toBe('hanafi');
    startMusafir({ today: DAY, startAfter: 'dhuhr', destination: 'Sylhet', school: 'hanafi' });
    setMusafirSchool('majority');
    expect(defaultSchool()).toBe('majority');
    expect(getMusafir()).toMatchObject({
      school: 'majority',
      startAfter: 'dhuhr',
      destination: 'Sylhet',
    });
  });

  it('turns nothing on, and leaves past journeys with their own view', () => {
    const past = [{ from: '2026-09-02', to: '2026-09-05', days: 4, school: 'hanafi' }];
    localStorage.setItem('bustandeen_musafir_history', JSON.stringify(past));
    setMusafirSchool('majority');
    expect(getMusafir()).toBeNull();
    expect(getMusafirHistory()[0]?.school).toBe('hanafi');
  });
});

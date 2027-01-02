import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  PRAYER_META,
  asrBySchool,
  calcPrayerTimes,
  calcPrayerTimesForDay,
  formatTime,
  getCurrentAndNextPrayer,
  getCurrentNaflWindow,
  getForbiddenWindows,
  getIshaPhase,
  getIstiwaStart,
  getMandatoryWidget,
  getPrayerEndTime,
  translateSalatName,
  type PrayerKey,
  type PrayerTimesResult,
} from '../src/prayerTimes.js';
import { CALC_METHODS } from '../src/prayerSettings.js';
import { loadZoneLookup, resetZoneLookupForTests } from '../src/placeClock.js';
import { configureCore, resetCoreForTests } from '../src/env.js';
import { prayerTimesFromSunset } from './nightFromSunset.js';

// Every answer of v5.199.6 for prayer times and the logic around them, recorded before the file moves to
// packages/core, on a phone in Asia/Dhaka (the tests' zone): 12 places x 6 days with the country default, every
// method and both ʿAṣr schools; the current/next prayer, nafl window, ʿIshāʾ phase and widget every 20 minutes over
// two days for 4 places; formatTime in English and Bangla, at home and abroad. Core has no zone map of its own, so
// here the map knows the recorded places only; the website replays the same record with the real map
// (frontend/src/utils/prayerTimes.recorded.test.ts, which also rewrites it with RECORD=1).
const FILE = new URL('./prayerTimes.recorded.json', import.meta.url);

const PLACES: Record<string, [number, number]> = {
  dhaka: [23.8103, 90.4125],
  london: [51.5074, -0.1278],
  makkah: [21.4225, 39.8262],
  newYork: [40.7128, -74.006],
  apia: [-13.8333, -171.7667],
  reykjavik: [64.1466, -21.9426],
  tromso: [69.6492, 18.9553],
  jakarta: [-6.2088, 106.8456],
  auckland: [-36.8485, 174.7633],
  cairo: [30.0444, 31.2357],
  karachi: [24.8607, 67.0011],
  istanbul: [41.0082, 28.9784],
};
const DAYS = ['2026-01-15', '2026-03-08', '2026-03-20', '2026-06-21', '2026-10-25', '2026-12-21'];
const WIDGET_PLACES = ['dhaka', 'london', 'apia', 'reykjavik'];
const WIDGET_DAYS = ['2026-06-21', '2026-12-21'];
const KEYS: (keyof PrayerTimesResult)[] = [
  'fajr',
  'sehri',
  'sunrise',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
  'sunset',
];

const ms = (d: Date | null | undefined) =>
  d ? (Number.isNaN(d.getTime()) ? 'NaN' : d.getTime()) : null;
const times = (t: PrayerTimesResult) => KEYS.map((k) => ms(t[k]));

const ZONES: Record<string, string> = {
  '23.8103,90.4125': 'Asia/Dhaka',
  '51.5074,-0.1278': 'Europe/London',
  '21.4225,39.8262': 'Asia/Riyadh',
  '40.7128,-74.006': 'America/New_York',
  '-13.8333,-171.7667': 'Pacific/Apia',
  '64.1466,-21.9426': 'Atlantic/Reykjavik',
  '69.6492,18.9553': 'Europe/Oslo',
  '-6.2088,106.8456': 'Asia/Jakarta',
  '-36.8485,174.7633': 'Pacific/Auckland',
  '30.0444,31.2357': 'Africa/Cairo',
  '24.8607,67.0011': 'Asia/Karachi',
  '41.0082,28.9784': 'Europe/Istanbul',
};
const recordedMap = (lat: number, lng: number): string => {
  const zone = ZONES[`${lat},${lng}`];
  if (!zone) throw new Error(`no recorded zone for ${lat},${lng}`);
  return zone;
};

class MemoryKv {
  private data = new Map<string, string>();
  getItem = (k: string) => this.data.get(k) ?? null;
  setItem = (k: string, v: string) => void this.data.set(k, v);
  removeItem = (k: string) => void this.data.delete(k);
  clear = () => this.data.clear();
}

/** The host's language, as the website's i18next would report it. */
const i18n = { language: 'en' };
let store: MemoryKv;
beforeEach(() => {
  store = new MemoryKv();
  configureCore({
    kv: store,
    t: (_key, defaultValue) => defaultValue,
    language: () => i18n.language,
    now: () => new Date(),
    loadZoneLookup: () => Promise.resolve(recordedMap),
  });
  resetZoneLookupForTests();
});
afterEach(() => {
  resetZoneLookupForTests();
  resetCoreForTests();
  i18n.language = 'en';
});

const place = (key: string) => {
  const [latitude, longitude] = PLACES[key]!;
  store.setItem('bustandeen_location', JSON.stringify({ latitude, longitude }));
};

async function record() {
  await loadZoneLookup();
  const out: Record<string, unknown> = {};

  for (const [key, [lat, lng]] of Object.entries(PLACES)) {
    for (const day of DAYS) {
      store.clear();
      const row: Record<string, unknown> = { default: times(calcPrayerTimesForDay(lat, lng, day)) };
      store.setItem('bustandeen_asr_madhab', 'hanafi');
      row.hanafi = times(calcPrayerTimesForDay(lat, lng, day));
      store.setItem('bustandeen_asr_madhab', 'standard');
      for (const m of CALC_METHODS) {
        store.setItem('bustandeen_calc_method', m.id);
        row[m.id] = times(calcPrayerTimesForDay(lat, lng, day));
      }
      store.clear();
      const noon = new Date(`${day}T12:00:00Z`);
      const a = asrBySchool(lat, lng, noon, 'Karachi');
      row.asrBySchool = [ms(a.standard), ms(a.hanafi)];
      row.calcPrayerTimes = times(calcPrayerTimes(lat, lng, noon));
      out[`times|${key}|${day}`] = row;
    }
  }

  for (const key of WIDGET_PLACES) {
    const [lat, lng] = PLACES[key]!;
    for (const day of WIDGET_DAYS) {
      store.clear();
      const t = calcPrayerTimesForDay(lat, lng, day);
      const derived = {
        istiwa: ms(getIstiwaStart(t)),
        forbidden: getForbiddenWindows(t).map((w) => [w.label, w.note, ms(w.start), ms(w.end)]),
        ends: (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'sunrise'] as PrayerKey[]).map((p) =>
          ms(getPrayerEndTime(p, t))
        ),
      };
      const start = t.fajr.getTime() - 12 * 3_600_000;
      const rows: unknown[] = [];
      for (let at = start; at < start + 48 * 3_600_000; at += 20 * 60_000) {
        const now = new Date(at);
        const w = getMandatoryWidget(t, now);
        const n = getCurrentNaflWindow(t, now);
        const c = getCurrentAndNextPrayer(t, now);
        const i = getIshaPhase(t, now);
        rows.push([
          at,
          w.forbiddenWindow?.label ?? null,
          w.currentMandatory,
          ms(w.currentMandatoryEnd),
          w.ishaBest,
          w.naflWindow?.id ?? null,
          w.nextMandatory,
          ms(w.nextMandatoryTime),
          w.nextHh,
          w.nextMm,
          w.nextSs,
          n ? [n.id, n.name, n.icon, ms(n.start), ms(n.end)] : null,
          [c.current, c.next, ms(c.nextTime), c.hh, c.mm, c.ss, c.inForbiddenGap],
          [i.best, ms(i.end)],
        ]);
      }
      out[`widget|${key}|${day}`] = { derived, rows };
    }
  }

  const instants = [
    '2026-01-15T00:00:00Z',
    '2026-03-08T06:59:00Z',
    '2026-06-21T13:45:30Z',
    '2026-10-25T00:30:00Z',
    '2026-12-21T23:59:00Z',
  ].map((s) => new Date(s));
  const fmt: Record<string, string[]> = {};
  for (const lang of ['en', 'bn', 'en-GB', 'bn-BD', '']) {
    i18n.language = lang;
    for (const saved of ['none', 'dhaka', 'london', 'apia']) {
      store.clear();
      if (saved !== 'none') place(saved);
      fmt[`${lang}|${saved}`] = instants.map((d) => formatTime(d));
    }
  }
  i18n.language = 'en';
  out.formatTime = fmt;

  const tr = (key: string, fallback: string) => `[${key}|${fallback}]`;
  out.translate = [
    'Fajr',
    'Sunrise',
    'Dhuhr',
    'Asr',
    'Maghrib',
    'Isha',
    'Tahajjud',
    'Ishraq',
    'Dhuha',
    'Awabeen',
    'duha',
    'witr',
  ].map((n) => translateSalatName(n, n + '!', tr));
  out.meta = PRAYER_META;
  return out;
}

describe('prayer times, as recorded', () => {
  it('give every recorded answer', async () => {
    const now = await record();
    const recorded = prayerTimesFromSunset(
      JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, unknown>
    );
    expect(Object.keys(recorded)).toHaveLength(12 * 6 + 4 * 2 + 3);
    for (const [key, value] of Object.entries(recorded)) expect(now[key], key).toEqual(value);
  });
});

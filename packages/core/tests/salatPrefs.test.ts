import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ASR_MADHABS,
  CALC_METHODS,
  DEFAULT_ASR_MADHAB,
  DEFAULT_CALC_METHOD,
  acceptPrayerDefaultsSuggestion,
  countryAt,
  dismissPrayerDefaultsSuggestion,
  getAsrMadhab,
  getCalcMethod,
  getPrayerDefaultsSuggestion,
  migratePrayerDefaultsOnce,
  regionCountry,
  regionPrayerDefaults,
  setAsrMadhab,
  setCalcMethod,
} from '../src/prayerSettings.js';
import { loadZoneLookup, resetZoneLookupForTests } from '../src/placeClock.js';
import { configureCore, resetCoreForTests, type KeyValueStore } from '../src/env.js';

// Every answer of v5.199.5 for the prayer method and ʿAṣr school settings, recorded before they move to
// packages/core: 6 phone zones x 6 saved places x zone map loaded or not x 3 stored methods x 3 stored schools,
// then the one-time migration, the suggestion, and accepting or dismissing it. Core has no zone map of its own, so
// here the map knows the recorded coordinates only; the website replays the same record with the real map
// (frontend/src/utils/salatPrefs.recorded.test.ts, which also rewrites it with RECORD=1).
const FILE = new URL('./salatPrefs.recorded.json', import.meta.url);

const DEVICES = [
  'Asia/Dhaka',
  'Europe/London',
  'America/New_York',
  'Asia/Riyadh',
  'Africa/Nairobi',
  'Pacific/Auckland',
];
const PLACES: Record<string, string | null> = {
  none: null,
  dhaka: JSON.stringify({ latitude: 23.81, longitude: 90.41, name: 'Dhaka' }),
  london: JSON.stringify({ latitude: 51.5074, longitude: -0.1278 }),
  garissa: JSON.stringify({ latitude: -0.4532, longitude: 39.6461, name: 'Garissa' }),
  riyadh: JSON.stringify({ latitude: 24.7136, longitude: 46.6753 }),
  broken: '{not json',
};
const STORED = [null, 'Karachi', 'Bogus'];
const STORED_ASR = [null, 'hanafi', 'bogus'];
const COORDS: [number, number][] = [
  [23.81, 90.41],
  [51.5074, -0.1278],
  [-0.4532, 39.6461],
  [24.7136, 46.6753],
  [40.7128, -74.006],
  [21.4225, 39.8262],
  [3.139, 101.6869],
  [-36.8485, 174.7633],
  [0, 0],
];
const KEYS = [
  'bustandeen_calc_method',
  'bustandeen_asr_madhab',
  'bustandeen_prayer_defaults_v1',
  'bustandeen_prayer_defaults_suggest',
];

const ZONES: Record<string, string> = {
  '23.81,90.41': 'Asia/Dhaka',
  '51.5074,-0.1278': 'Europe/London',
  '-0.4532,39.6461': 'Africa/Nairobi',
  '24.7136,46.6753': 'Asia/Riyadh',
  '40.7128,-74.006': 'America/New_York',
  '21.4225,39.8262': 'Asia/Riyadh',
  '3.139,101.6869': 'Asia/Kuala_Lumpur',
  '-36.8485,174.7633': 'Pacific/Auckland',
  '0,0': 'Etc/GMT',
};
const recordedMap = (lat: number, lng: number): string => {
  const zone = ZONES[`${lat},${lng}`];
  if (!zone) throw new Error(`no recorded zone for ${lat},${lng}`);
  return zone;
};

class MemoryKv implements KeyValueStore {
  private data = new Map<string, string>();
  getItem = (k: string) => this.data.get(k) ?? null;
  setItem = (k: string, v: string) => void this.data.set(k, v);
  removeItem = (k: string) => void this.data.delete(k);
  clear = () => this.data.clear();
}
const bind = (kv: KeyValueStore) =>
  configureCore({
    kv,
    t: (_key, defaultValue) => defaultValue,
    language: () => 'en',
    now: () => new Date(),
    loadZoneLookup: () => Promise.resolve(recordedMap),
  });

let store: MemoryKv;
const snapshot = () => KEYS.map((k) => store.getItem(k));
function deviceIn(timeZone: string) {
  vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
    timeZone,
  } as Intl.ResolvedDateTimeFormatOptions);
}

beforeEach(() => {
  store = new MemoryKv();
  bind(store);
  resetZoneLookupForTests();
});
afterEach(() => {
  vi.restoreAllMocks();
  resetZoneLookupForTests();
  resetCoreForTests();
});

function setUp(place: string | null, method: string | null, asr: string | null) {
  store.clear();
  if (place !== null) store.setItem('bustandeen_location', place);
  if (method !== null) store.setItem('bustandeen_calc_method', method);
  if (asr !== null) store.setItem('bustandeen_asr_madhab', asr);
}

async function record() {
  const rows: Record<string, unknown> = {};
  for (const map of [false, true]) {
    resetZoneLookupForTests();
    if (map) await loadZoneLookup();
    for (const device of DEVICES) {
      vi.restoreAllMocks();
      deviceIn(device);
      for (const [placeKey, place] of Object.entries(PLACES)) {
        for (const method of STORED) {
          for (const asr of STORED_ASR) {
            const key = [map ? 'map' : 'nomap', device, placeKey, method, asr].join('|');
            setUp(place, method, asr);
            const read = {
              method: getCalcMethod(),
              asr: getAsrMadhab(),
              country: regionCountry(),
              region: regionPrayerDefaults(),
            };
            migratePrayerDefaultsOnce();
            const migrated = snapshot();
            const suggestion = getPrayerDefaultsSuggestion();
            migratePrayerDefaultsOnce();
            const again = snapshot();
            dismissPrayerDefaultsSuggestion();
            const dismissed = [snapshot(), getPrayerDefaultsSuggestion()];
            setUp(place, method, asr);
            migratePrayerDefaultsOnce();
            acceptPrayerDefaultsSuggestion();
            const accepted = [snapshot(), getCalcMethod(), getAsrMadhab()];
            rows[key] = { read, migrated, suggestion, again, dismissed, accepted };
          }
        }
      }
      rows[`countryAt|${map ? 'map' : 'nomap'}|${device}`] = COORDS.map(([la, ln]) =>
        countryAt(la, ln)
      );
    }
  }
  vi.restoreAllMocks();
  const blocked = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('blocked');
    },
    removeItem: () => {
      throw new Error('blocked');
    },
  };
  bind(blocked);
  deviceIn('Asia/Dhaka');
  setCalcMethod('Turkey');
  setAsrMadhab('hanafi');
  migratePrayerDefaultsOnce();
  dismissPrayerDefaultsSuggestion();
  rows.blocked = {
    method: getCalcMethod(),
    asr: getAsrMadhab(),
    suggestion: getPrayerDefaultsSuggestion(),
  };
  rows.constants = { ASR_MADHABS, CALC_METHODS, DEFAULT_ASR_MADHAB, DEFAULT_CALC_METHOD };
  return rows;
}

describe('prayer method and ʿAṣr school settings, as recorded', () => {
  it('give every recorded answer', async () => {
    const now = await record();
    const recorded = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, unknown>;
    expect(Object.keys(recorded)).toHaveLength(2 * 6 * (6 * 9 + 1) + 2);
    for (const [key, value] of Object.entries(recorded)) expect(now[key], key).toEqual(value);
  });
});

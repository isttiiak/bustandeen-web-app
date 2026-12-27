import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { correctBorderZone } from '../src/bangladeshBorder.js';
import { BANGLADESH_RINGS } from '../src/bangladeshBorder.generated.js';
import {
  foreignPlaceZone,
  loadZoneLookup,
  placeZone,
  resetZoneLookupForTests,
} from '../src/placeClock.js';
import { countryAt, timetableCountryAt } from '../src/prayerSettings.js';
import { configureCore, resetCoreForTests } from '../src/env.js';

// The zone near the border of Bangladesh (WEB-12). Core has no zone map of its own, so the map here gives the
// wrong answer the real one gave; the website tests the real map (frontend/src/utils/borderZones.test.ts).
const KURIGRAM = [25.81158, 89.64284] as const;
const KHOWAI = [24.07964, 91.59972] as const;
const noPhone = () => {
  throw new Error('the phone must not be asked here');
};

const store = new Map<string, string>();
let mapSays = 'Asia/Kolkata';
const ownZone = process.env.TZ;
beforeEach(() => {
  process.env.TZ = 'Asia/Dhaka';
  store.clear();
  configureCore({
    kv: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => void store.set(k, v),
      removeItem: (k) => void store.delete(k),
    },
    t: (_key, defaultValue) => defaultValue,
    language: () => 'en',
    now: () => new Date(),
    loadZoneLookup: () => Promise.resolve(() => mapSays),
  });
  resetZoneLookupForTests();
});
afterEach(() => {
  resetZoneLookupForTests();
  resetCoreForTests();
});
afterAll(() => {
  process.env.TZ = ownZone;
});

describe('the outline', () => {
  it('is Bangladesh and Dahagram, as closed rings of whole steps', () => {
    expect(BANGLADESH_RINGS).toHaveLength(2);
    for (const ring of BANGLADESH_RINGS) expect(ring).toMatch(/^\d+,\d+( -?\d+,-?\d+){10,}$/);
  });
});

describe('correctBorderZone', () => {
  it('gives a place inside Bangladesh its own zone, whatever the map says and without the phone', () => {
    for (const zone of ['Asia/Dhaka', 'Asia/Kolkata', 'Asia/Yangon']) {
      expect(correctBorderZone(zone, ...KURIGRAM, noPhone)).toBe('Asia/Dhaka');
    }
  });

  it('gives a place outside its neighbour, not Bangladesh', () => {
    expect(correctBorderZone('Asia/Dhaka', ...KHOWAI, noPhone)).toBe('Asia/Kolkata');
    expect(correctBorderZone('Asia/Dhaka', 21.8, 92.75, noPhone)).toBe('Asia/Yangon');
    expect(correctBorderZone('Asia/Kolkata', 22.5726, 88.3639, noPhone)).toBe('Asia/Kolkata');
  });

  it('leaves the open sea and every other zone alone', () => {
    expect(correctBorderZone('Asia/Dhaka', 20.7, 91, noPhone)).toBe('Asia/Dhaka');
    for (const zone of ['Asia/Kathmandu', 'Asia/Thimphu', 'Etc/GMT-6', 'Europe/London']) {
      expect(correctBorderZone(zone, ...KURIGRAM, noPhone)).toBe(zone);
    }
    expect(correctBorderZone('Asia/Kolkata', 28.6139, 77.209, noPhone)).toBe('Asia/Kolkata');
    expect(correctBorderZone('Asia/Dhaka', NaN, NaN, noPhone)).toBe('Asia/Dhaka');
  });

  // Benapole's crossing: about 300 m inside Bangladesh.
  const CROSSING = [23.0402, 88.8875] as const;
  it.each([
    ['Asia/Dhaka', 'Asia/Dhaka'],
    ['Asia/Kolkata', 'Asia/Kolkata'],
    ['Asia/Calcutta', 'Asia/Kolkata'],
    ['Asia/Dacca', 'Asia/Dhaka'],
  ])('at the crossing a phone on %s decides: %s', (phone, zone) => {
    expect(correctBorderZone('Asia/Kolkata', ...CROSSING, () => phone)).toBe(zone);
    expect(correctBorderZone('Asia/Dhaka', ...CROSSING, () => phone)).toBe(zone);
  });

  it('at the crossing any other phone leaves it to the outline', () => {
    const answers = ['Europe/London', 'Asia/Yangon', ''].map((phone) =>
      correctBorderZone('Asia/Kolkata', ...CROSSING, () => phone)
    );
    expect(new Set(answers).size).toBe(1);
    expect(['Asia/Dhaka', 'Asia/Kolkata']).toContain(answers[0]);
  });
});

describe('the country whose suhoor and iftar minutes apply', () => {
  it.each(['Asia/Dhaka', 'Asia/Kolkata', 'Europe/London'])(
    'is Bangladesh within 500 m of the line, on both sides, on a phone on %s',
    async (phone) => {
      process.env.TZ = phone;
      for (const loaded of [false, true]) {
        if (loaded) await loadZoneLookup();
        expect(timetableCountryAt(23.0402, 88.8875)).toBe('BD'); // inside
        expect(timetableCountryAt(23.0402, 88.8815)).toBe('BD'); // outside
      }
    }
  );

  it("is the place's own further away", async () => {
    await loadZoneLookup();
    expect(timetableCountryAt(...KURIGRAM)).toBe('BD');
    expect(timetableCountryAt(...KHOWAI)).toBe('IN');
    expect(timetableCountryAt(23.057, 88.7814)).toBe('IN'); // Bongaon
  });
});

describe('through placeZone', () => {
  const cache = (zone: string, [lat, lng]: readonly [number, number]) =>
    store.set('bustandeen_place_zone', JSON.stringify({ lat, lng, zone }));

  it('an old wrong zone on the device does not survive, before and after the map loads', async () => {
    cache('Asia/Kolkata', KURIGRAM);
    store.set(
      'bustandeen_location',
      JSON.stringify({ latitude: KURIGRAM[0], longitude: KURIGRAM[1] })
    );
    expect(placeZone(...KURIGRAM)).toBe('Asia/Dhaka');
    expect(countryAt(...KURIGRAM)).toBe('BD');
    expect(foreignPlaceZone()).toBeNull();
    await loadZoneLookup();
    expect(placeZone(...KURIGRAM)).toBe('Asia/Dhaka');
    expect(JSON.parse(store.get('bustandeen_place_zone')!)).toMatchObject({ zone: 'Asia/Dhaka' });
  });

  it('nor does an old wrong Bangladesh across the border', async () => {
    process.env.TZ = 'Asia/Kolkata';
    mapSays = 'Asia/Dhaka';
    cache('Asia/Dhaka', KHOWAI);
    expect(countryAt(...KHOWAI)).toBe('IN');
    await loadZoneLookup();
    expect(countryAt(...KHOWAI)).toBe('IN');
    mapSays = 'Asia/Kolkata';
  });
});

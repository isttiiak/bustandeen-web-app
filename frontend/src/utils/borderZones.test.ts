import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as adhan from 'adhan';
import allCities from 'all-the-cities';
import { find } from 'geo-tz';
import coarse from '@photostructure/tz-lookup';
import {
  calcPrayerTimesForDay,
  countryAt,
  foreignPlaceZone,
  formatTime,
  loadZoneLookup,
  placeZone,
  regionPrayerDefaults,
  resetZoneLookupForTests,
  setAsrMadhab,
  setCalcMethod,
} from '@bustandeen/core';
import { BANGLADESH_RINGS } from '../../../packages/core/src/bangladeshBorder.generated.js';
import { BD_DISTRICTS } from '../seo/data/bdDistricts.js';
import { cityBySlug } from '../seo/data/cities.js';
import { MemoryStorage } from '../test/memoryStorage.js';

// The border of Bangladesh with the real zone map (WEB-12): the map alone gave India's clock and rules up to 59 km
// inside Bangladesh, and Bangladesh's in parts of India and Myanmar. geo-tz has the exact border, and is used only
// here and to build the outline.
type Place = readonly [name: string, lat: number, lng: number];
const exact = (lat: number, lng: number) => find(lat, lng)[0]!;

const DISTRICTS: Place[] = BD_DISTRICTS.map((d) => {
  const at = d.hq ?? cityBySlug(d.citySlug)!;
  return [d.en, at.lat, at.lng];
});

// Coordinates: GeoNames, else OpenStreetMap, read 2026-12-27.
const BD_BORDER: Place[] = [
  ['Benapole', 23.0446, 88.9041],
  ['Tetulia', 26.4921, 88.3433],
  ['Banglabandha', 26.6331, 88.4143],
  ['Zakiganj', 24.8775, 92.3699],
  ['Tamabil', 25.1806, 92.0327],
  ['Burimari', 26.3961, 88.9356],
  ['Bhurungamari', 26.1119, 89.6685],
  ['Dahagram', 26.3041, 88.9455],
  ['Ramgarh (the bank facing Sabroom)', 22.983, 91.7012],
  ['Nageswari', 25.96817, 89.69153],
  ['Chhagalnaiya', 23.02475, 91.51091],
  ['Raozan', 22.53511, 91.91919],
  ['Hili', 25.2814, 89.0404],
  ['Akhaura', 23.8681, 91.2089],
  ['Teknaf', 20.8685, 92.2987],
];
const INDIA_BORDER: Place[] = [
  ['Petrapole', 23.0367, 88.8687],
  ['Bongaon', 23.057, 88.7814],
  ['Kolkata', 22.5726, 88.3639],
  ['Changrabandha', 26.4128, 88.9199],
  ['Dhubri', 26.0228, 89.9779],
  ['Karimganj', 24.8604, 92.3726],
  ['Dawki', 25.1856, 92.0216],
  ['Sabroom', 23.0138, 91.7012],
  ['Agartala', 23.8312, 91.2824],
  ['Hili (India)', 25.2808, 89.0034],
  ['Mahendraganj', 25.3034, 89.8513],
  ['Mankachar', 25.53347, 89.86373],
  ['Khowai', 24.07964, 91.59972],
  ['Kamalpur', 24.19593, 91.83438],
];

const ownZone = process.env.TZ;
let store: MemoryStorage;
const save = ([name, latitude, longitude]: Place) =>
  store.setItem('bustandeen_location', JSON.stringify({ latitude, longitude, name }));
beforeEach(async () => {
  process.env.TZ = 'Asia/Dhaka';
  store = new MemoryStorage();
  vi.stubGlobal('localStorage', store);
  resetZoneLookupForTests();
  await loadZoneLookup();
});
afterEach(() => {
  vi.unstubAllGlobals();
  resetZoneLookupForTests();
});
afterAll(() => {
  process.env.TZ = ownZone;
});

describe('towns at the border of Bangladesh', () => {
  it('knows all 64 districts', () => {
    expect(DISTRICTS).toHaveLength(64);
  });

  it.each([...DISTRICTS, ...BD_BORDER])('%s is in Bangladesh', (_name, lat, lng) => {
    expect(placeZone(lat, lng)).toBe('Asia/Dhaka');
    expect(countryAt(lat, lng)).toBe('BD');
  });

  // Every district town is far enough from the line for the phone not to matter.
  it.each(DISTRICTS)('%s is, on a phone from London or Kolkata too', (_name, lat, lng) => {
    for (const phone of ['Europe/London', 'Asia/Kolkata']) {
      process.env.TZ = phone;
      expect(placeZone(lat, lng), phone).toBe('Asia/Dhaka');
    }
  });

  it.each(INDIA_BORDER)('%s is in India, on a phone from there', (_name, lat, lng) => {
    process.env.TZ = 'Asia/Kolkata';
    expect(placeZone(lat, lng)).toBe('Asia/Kolkata');
    expect(countryAt(lat, lng)).toBe('IN');
  });
});

describe('the whole area', () => {
  it('agrees with the exact border, except within 0.8 km of it', () => {
    process.env.TZ = 'Europe/London'; // the outline alone
    // In the sea each side keeps what the map said.
    const three = new Set(['Asia/Dhaka', 'Asia/Kolkata', 'Asia/Yangon']);
    let checked = 0;
    const wrong: string[] = [];
    for (let lat = 21.5; lat < 26.8; lat += 0.03) {
      for (let lng = 88; lng < 92.8; lng += 0.03) {
        const zone = exact(lat, lng);
        // Bangladesh's own error only: Bhutan and Nepal keep the map's answer.
        if (!three.has(zone) || !three.has(coarse(lat, lng))) continue;
        checked++;
        const got = placeZone(lat, lng);
        if (got === zone) continue;
        const d = 0.007;
        const nearLine = [-d, 0, d].some((a) =>
          [-d, 0, d].some((b) => exact(lat + a, lng + b) !== zone)
        );
        if (!nearLine) wrong.push(`${lat.toFixed(3)},${lng.toFixed(3)} ${zone} got ${got}`);
      }
    }
    expect(checked).toBeGreaterThan(20_000);
    expect(wrong).toEqual([]);
  }, 30_000);

  /** Every town of the world whose zone is no longer the map's own answer. */
  const changedTowns = () => {
    const changed: string[] = [];
    let kept = 0;
    for (const { name, country, loc } of allCities) {
      const [lng, lat] = loc.coordinates;
      const after = placeZone(lat, lng);
      if (after === coarse(lat, lng)) kept++;
      else changed.push(`${country} ${name}: ${after === exact(lat, lng) ? 'now right' : after}`);
    }
    expect(kept).toBeGreaterThan(100_000);
    return changed.sort();
  };
  const NOW_RIGHT = [
    'BD Chhāgalnāiya: now right',
    'BD Khagrachhari: now right',
    'BD Nageswari: now right',
    'BD Raojān: now right',
    'IN Ampati: now right',
    'IN Hatsingimari: now right',
    'IN Kamalpur: now right',
    'IN Khowai: now right',
    'IN Mankāchar: now right',
    'IN Āmbāsa: now right',
  ];

  it.each(['Europe/London', 'Asia/Kolkata'])(
    'corrects these towns and no other in the world, on a phone on %s',
    (phone) => {
      process.env.TZ = phone;
      expect(changedTowns()).toEqual(NOW_RIGHT);
    }
  );

  // The owner's choice (2026-12-27): within 500 m of the line the phone decides, so these three Indian towns follow
  // a phone from Bangladesh. The clock shown is then the phone's.
  it('on a phone from Bangladesh, three Indian towns on the line follow the phone', () => {
    const onTheLine = ['IN Belonia', 'IN Kailāshahar', 'IN Sabrūm'].map((t) => `${t}: Asia/Dhaka`);
    expect(changedTowns()).toEqual([...NOW_RIGHT, ...onTheLine].sort());
  });
});

describe('suhoor and iftar on 9 February 2027', () => {
  const DAY = '2027-02-09';
  const times = (p: Place) => {
    save(p);
    const { method, asr } = regionPrayerDefaults();
    setCalcMethod(method);
    setAsrMadhab(asr);
    const t = calcPrayerTimesForDay(p[1], p[2], DAY)!;
    return { t, shown: [formatTime(t.sehri), formatTime(t.fajr), formatTime(t.maghrib)] };
  };
  /** The method's own times, with nothing of any country added. */
  const plain = ([, lat, lng]: Place) =>
    new adhan.PrayerTimes(
      new adhan.Coordinates(lat, lng),
      new Date(2027, 1, 9),
      adhan.CalculationMethod.Karachi()
    );

  it.each([
    ['Rangpur', '05:22 AM', '05:55 PM'],
    ['Kurigram', '05:20 AM', '05:53 PM'],
    ['Khagrachhari', '05:09 AM', '05:47 PM'],
    ['Rangamati', '05:08 AM', '05:47 PM'],
  ])('%s: Bangladesh clock, 3 minutes of care each', (name, suhoor, iftar) => {
    const place = DISTRICTS.find((d) => d[0] === name)!;
    const { t, shown } = times(place);
    expect([shown[0], shown[2]]).toEqual([suhoor, iftar]);
    expect(foreignPlaceZone(t.fajr)).toBeNull();
    const p = plain(place);
    expect(t.sehri.getTime() - p.fajr.getTime()).toBe(-3 * 60_000);
    expect(t.maghrib.getTime() - p.maghrib.getTime()).toBe(3 * 60_000);
  });

  // Within 500 m of the line the phone decides the clock, never the 3 minutes (owner, 2026-12-27).
  it.each([
    ['Asia/Dhaka', '05:21 AM', '06:00 PM'],
    ['Asia/Kolkata', '04:51 AM', '05:30 PM'],
  ])('Benapole crossing on a phone on %s keeps the 3 minutes', (phone, suhoor, iftar) => {
    process.env.TZ = phone;
    const place: Place = ['Benapole crossing', 23.0402, 88.8875];
    const { t, shown } = times(place);
    expect([shown[0], shown[2]]).toEqual([suhoor, iftar]);
    const p = plain(place);
    expect(t.sehri.getTime() - p.fajr.getTime()).toBe(-3 * 60_000);
    expect(t.maghrib.getTime() - p.maghrib.getTime()).toBe(3 * 60_000);
  });

  // Myanmar has no usual method in the table, so on these phones the default there was not Bangladesh's, and suhoor
  // lost its 3 minutes. Nobody has chosen a method here.
  it.each(
    [
      ['20.6 N', 20.6, 92.404, '2027-02-08T23:06'],
      ['21.31 N', 21.31, 92.578, '2027-02-08T23:05'],
    ].flatMap(([name, lat, lng, suhoor]) =>
      ['Asia/Yangon', 'Asia/Dhaka', 'Asia/Kolkata', 'Europe/London'].map(
        (phone) => [name, phone, lat, lng, suhoor] as [string, string, number, number, string]
      )
    )
  )('at the Myanmar border, %s, a phone on %s keeps them too', (name, phone, lat, lng, suhoor) => {
    process.env.TZ = phone;
    const place: Place = [name, lat, lng];
    save(place);
    const t = calcPrayerTimesForDay(lat, lng, DAY);
    const p = plain(place);
    expect(t.sehri.toISOString().slice(0, 16)).toBe(suhoor);
    expect(t.sehri.getTime() - t.fajr.getTime()).toBe(-3 * 60_000);
    expect(t.fajr.getTime()).toBe(p.fajr.getTime());
    expect(t.maghrib.getTime() - p.maghrib.getTime()).toBe(3 * 60_000);
  });

  it.each(['Asia/Dhaka', 'Asia/Kolkata', 'Asia/Yangon', 'Europe/London'])(
    'the whole line, on both sides, with nothing chosen, on a phone on %s',
    (phone) => {
      process.env.TZ = phone;
      // About 330 m from a point of the outline, so always within the 500 m.
      const around = [
        [0, 0],
        [0.003, 0],
        [-0.003, 0],
        [0, 0.003],
        [0, -0.003],
      ] as const;
      let checked = 0;
      const wrong: string[] = [];
      for (const ring of BANGLADESH_RINGS) {
        let x = 0;
        let y = 0;
        for (const step of ring.split(' ')) {
          const [dx, dy] = step.split(',').map(Number);
          x += dx!;
          y += dy!;
          for (const [a, b] of around) {
            const place: Place = ['', y / 1000 + a, x / 1000 + b];
            save(place);
            const t = calcPrayerTimesForDay(place[1], place[2], DAY);
            const p = plain(place);
            checked++;
            const suhoor = (t.sehri.getTime() - p.fajr.getTime()) / 60_000;
            const iftar = (t.maghrib.getTime() - p.maghrib.getTime()) / 60_000;
            if (suhoor !== -3 || iftar !== 3 || t.fajr.getTime() !== p.fajr.getTime())
              wrong.push(`${place[1]},${place[2]} ${suhoor}/${iftar}`);
          }
        }
      }
      expect(checked).toBeGreaterThan(5000);
      expect(wrong).toEqual([]);
    },
    60_000
  );

  it('Khowai, India: India clock and none of Bangladesh minutes', () => {
    process.env.TZ = 'Asia/Kolkata';
    const place = INDIA_BORDER.find((d) => d[0] === 'Khowai')!;
    const { t } = times(place);
    const p = plain(place);
    expect(foreignPlaceZone(t.fajr)).toBeNull();
    expect(t.sehri.getTime()).toBe(p.fajr.getTime());
    expect(t.maghrib.getTime()).toBe(p.maghrib.getTime());
  });
});

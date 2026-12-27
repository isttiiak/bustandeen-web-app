import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import rows from '../data/placeIndex.generated.json';
import { loadZoneLookup, resetZoneLookupForTests } from '@bustandeen/core';
import cities from '../data/cities.generated.json';
import { BD_DISTRICTS } from '../seo/data/bdDistricts.js';
import { BD_SPELLINGS } from '../../scripts/bdSpellings.mjs';
import {
  getPlaceLookup,
  reverseGeocodeCity,
  searchPlaces,
  setPlaceLookup,
  suggestPlaces,
} from './geocode.js';
import { placeLabel, placeOf, placeShortLabel } from './placeLabel.js';
import {
  distanceKm,
  nearestPlaceIn as nearestIn,
  normalizeForSearch,
  searchPlacesIn,
  type PlaceRow,
} from './placeSearch.js';

// Audit PRIV-03: the app promised "your location never leaves this device"
// while every GPS fix was sent to OpenStreetMap. Now the default names the
// place on the device, and OpenStreetMap is an explicit, disclosed choice
// that only ever receives coordinates rounded to ~1 km.

const INDEX = rows as unknown as PlaceRow[];
const nearestPlaceIn = (r: PlaceRow[], lat: number, lon: number, country: string | null = 'BD') =>
  nearestIn(r, lat, lon, country);
const nameAt = (lat: number, lon: number, country: string | null = 'BD') =>
  nearestPlaceIn(INDEX, lat, lon, country)?.name;
const firstFor = (q: string) => searchPlacesIn(INDEX, q)[0]?.name;

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(k: string) {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, String(v));
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.stubGlobal('localStorage', new MemoryStorage());
  fetchMock = vi.fn(async () => ({
    ok: true,
    json: async () => ({ address: { city: 'Dhaka', country: 'Bangladesh' } }),
  }));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

describe('on-device place names', () => {
  it('names a GPS fix in the city as that city, not a neighbourhood', () => {
    // Paltan and Azimpur (Dhaka neighbourhoods) are in the list and closer.
    expect(nearestPlaceIn(INDEX, 23.7806, 90.4193)?.name).toBe('Dhaka, Bangladesh');
    expect(nearestPlaceIn(INDEX, 23.729, 90.385)?.name).toBe('Dhaka, Bangladesh');
    // A separate town 20+ km out keeps its own name.
    expect(nearestPlaceIn(INDEX, 24.2513, 89.9167)?.name).toBe('Tangail, Bangladesh');
  });

  it('says "Near" further out, and gives up beyond 200 km', () => {
    // Teknaf, ~70 km south of Cox's Bazar.
    const near = nearestPlaceIn(INDEX, 20.8685, 92.2987);
    expect(near?.km).toBeGreaterThan(40);
    expect(near?.name).toBe("Near Cox's Bazar, Bangladesh");
    // Middle of the Indian Ocean.
    expect(nearestPlaceIn(INDEX, -30, 80, null)).toBeNull();
  });

  it('searches without accents, commas or case getting in the way', () => {
    expect(normalizeForSearch('Rājshāhi')).toBe('rajshahi');
    expect(searchPlacesIn(INDEX, 'rajshahi')[0].name).toBe('Rajshahi, Bangladesh');
    expect(searchPlacesIn(INDEX, 'Dhaka, Bangladesh')[0].name).toBe('Dhaka, Bangladesh');
    expect(searchPlacesIn(INDEX, 'dha')[0].name).toBe('Dhaka, Bangladesh');
    expect(searchPlacesIn(INDEX, 'zzzz-not-a-city')).toEqual([]);
  });

  it('distance maths is sane (Dhaka → Chittagong ≈ 215 km)', () => {
    const km = distanceKm(23.8103, 90.4125, 22.3569, 91.7832);
    expect(km).toBeGreaterThan(200);
    expect(km).toBeLessThan(230);
  });

  it('is the default, and makes no network request at all', async () => {
    expect(getPlaceLookup()).toBe('device');
    expect(await reverseGeocodeCity(23.7806, 90.4193)).toBe('Dhaka, Bangladesh');
    expect((await searchPlaces('karachi'))[0].name).toBe('Karachi, Pakistan');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

const label = (en: string) => `${en}, Bangladesh`;

describe("Bangladesh's 64 district towns", () => {
  const towns = INDEX.filter((r) => r[4]);

  it('are all in the list once, in both scripts', () => {
    expect(towns.map((r) => r[0]).sort()).toEqual(BD_DISTRICTS.map((d) => d.en).sort());
    expect(new Set(towns.map((r) => r[4]!.bn)).size).toBe(64);
    const bd = INDEX.filter((r) => r[1] === 'BD');
    expect(new Set(bd.map((r) => normalizeForSearch(r[0]))).size).toBe(bd.length);
    expect(new Set(bd.map((r) => `${r[2]},${r[3]}`)).size).toBe(bd.length);
  });

  it.each(BD_DISTRICTS.map((d) => [d.id, d] as const))('%s is found by every name', (id, d) => {
    const alt = (BD_SPELLINGS as Record<string, string[]>)[id] ?? [];
    for (const q of [d.en, d.bn, d.bn.normalize('NFD'), ...alt]) {
      expect(searchPlacesIn(INDEX, q)[0], q).toMatchObject({ name: label(d.en), match: 'exact' });
    }
    expect(firstFor(`${d.en}, Bangladesh`)).toBe(label(d.en));
    expect(firstFor(`${d.bn}, বাংলাদেশ`)).toBe(label(d.en));
    expect(placeLabel(label(d.en), 'bn')).toBe(`${d.bn}, বাংলাদেশ`);
    expect(placeLabel(label(d.en), 'en')).toBe(label(d.en));
  });

  it('keeps every older place where it was, so its prayer times do not move', () => {
    const at = new Map(INDEX.map((r) => [`${r[1]}:${r[2]}:${r[3]}`, r]));
    const round = (n: number) => Math.round(n * 1000) / 1000;
    for (const c of cities) {
      const row = at.get(`${c.countryCode}:${round(c.lat)}:${round(c.lng)}`);
      expect(row, c.slug).toBeDefined();
      if (!row![4]) expect(row![0]).toBe(c.name);
      else {
        // The name it was saved under still gets its Bangla name.
        expect(placeLabel(label(c.name), 'bn')).toBe(`${row![4].bn}, বাংলাদেশ`);
        expect(placeLabel(label(c.name), 'en')).toBe(label(c.name));
      }
    }
    expect(INDEX).toHaveLength(cities.length + 34);
  });

  it('each names its own centre', () => {
    for (const r of towns) expect(nameAt(r[2], r[3])).toBe(label(r[0]));
  });
});

describe('names around the big cities of Bangladesh', () => {
  it.each([
    ['Motijheel', 23.733, 90.417, 'Dhaka'],
    ['Dhanmondi', 23.746, 90.376, 'Dhaka'],
    ['Mirpur 10', 23.807, 90.3687, 'Dhaka'],
    ['the airport', 23.8433, 90.3978, 'Dhaka'],
    ['Uttara', 23.8728, 90.3965, 'Dhaka'],
    ['Keraniganj', 23.7, 90.345, 'Dhaka'],
    ['Demra', 23.72, 90.49, 'Dhaka'],
    ['Tongi', 23.8915, 90.4023, 'Gazipur'],
    ['Gazipur Chowrasta', 23.99, 90.38, 'Gazipur'],
    ['Fatullah', 23.64, 90.483, 'Narayanganj'],
    ['Narayanganj', 23.6135, 90.503, 'Narayanganj'],
    ['Munshiganj', 23.5517, 90.5346, 'Munshiganj'],
    ['Manikganj', 23.8577, 90.0096, 'Manikganj'],
    ['Agrabad', 22.325, 91.812, 'Chattogram'],
    ['Patenga', 22.236, 91.797, 'Chattogram'],
    ['Hathazari', 22.505, 91.807, 'Chattogram'],
    ['Kandirpar', 23.461, 91.182, 'Cumilla'],
    ['Cumilla Cantonment', 23.48, 91.12, 'Cumilla'],
    ['Banglabandha, 9 km from Siliguri', 26.6331, 88.4143, 'Panchagarh'],
  ])('%s', (_where, lat, lon, name) => {
    expect(nameAt(lat, lon)).toBe(label(name));
  });

  it('a place in India keeps the name it had', () => {
    // Jalpaiguri, 35 km from Siliguri and nearer to Panchagarh.
    expect(nameAt(26.5167, 88.7333, 'IN')).toBe('Siliguri, India');
    expect(nameAt(22.5726, 88.3639, 'IN')).toBe('Kolkata, India');
  });

  it('reads the country from the real zone map, on the device', async () => {
    resetZoneLookupForTests();
    await loadZoneLookup();
    expect(await reverseGeocodeCity(26.5167, 88.7333)).toBe('Siliguri, India');
    expect(await reverseGeocodeCity(25.8116, 89.6428)).toBe('Kurigram, Bangladesh');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('search while typing', () => {
  it.each([
    ['Kurigarm', 'Kurigram'],
    ['Kurigrm', 'Kurigram'],
    ['Kuregram', 'Kurigram'],
    ['Laxmipur', 'Lakshmipur'],
    ['Kishorgonj', 'Kishoreganj'],
    ['Gopalgonj', 'Gopalganj'],
    ['Coxbazar', "Cox's Bazar"],
    ['Dahka', 'Dhaka'],
    ['Sylet', 'Sylhet'],
    ['Chittagang', 'Chattogram'],
    ['Moymensingh', 'Mymensingh'],
    ['Nilfamari', 'Nilphamari'],
    ['Brammanbaria', 'Brahmanbaria'],
    ['Kurigarm, Bangladesh', 'Kurigram'],
    ['কুড়ীগ্রাম', 'Kurigram'],
    ['কুরিগ্রাম', 'Kurigram'],
    ['মুন্সিগঞ্জ', 'Munshiganj'],
    ['নেত্রকোনা', 'Netrokona'],
    ['লক্ষীপুর', 'Lakshmipur'],
    ['রাঙামাটি', 'Rangamati'],
  ])('%s offers %s, and only offers it', (typed, name) => {
    const [first] = searchPlacesIn(INDEX, typed, { home: 'BD' });
    expect(first).toMatchObject({ name: label(name), match: 'close' });
  });

  it('suggests from the first letters, home country first', () => {
    const names = (q: string, home: string | null) =>
      searchPlacesIn(INDEX, q, { home }).map((p) => p.name);
    expect(names('kur', 'BD')[0]).toBe('Kurigram, Bangladesh');
    expect(names('কুড়ি', 'BD')).toEqual(['Kurigram, Bangladesh']);
    expect(names('ran', 'BD').slice(0, 2).sort()).toEqual([
      'Rangamati, Bangladesh',
      'Rangpur, Bangladesh',
    ]);
    // A whole name typed out wins over the home country.
    expect(names('Karachi', 'BD')[0]).toBe('Karachi, Pakistan');
    expect(names('a', 'BD').length).toBeLessThanOrEqual(5);
  });

  it('does not guess from very little, or when a name already begins that way', () => {
    expect(searchPlacesIn(INDEX, 'qz')).toEqual([]);
    expect(searchPlacesIn(INDEX, 'chand').every((p) => p.match !== 'close')).toBe(true);
  });

  it('sends nothing while typing, also with OpenStreetMap chosen', async () => {
    setPlaceLookup('osm');
    expect((await suggestPlaces('Kurig'))[0].name).toBe('Kurigram, Bangladesh');
    expect(await suggestPlaces('k')).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('a saved place in Bangla', () => {
  it('names district towns, and leaves every other name as it was saved', () => {
    expect(placeLabel('Near Mymensingh, Bangladesh', 'bn')).toBe('ময়মনসিংহের কাছে, বাংলাদেশ');
    expect(placeLabel('Dhaka, Bangladesh', 'bn-BD')).toBe('ঢাকা, বাংলাদেশ');
    for (const other of ['London, United Kingdom', 'Nawabganj, India', '23.81, 90.41', ''])
      expect(placeLabel(other, 'bn')).toBe(other);
  });

  it('gives the short name its Bangla ending in a sentence', () => {
    const place = { latitude: 25.812, longitude: 89.643, name: 'Kurigram, Bangladesh' };
    expect(placeShortLabel(place, 'Asia/Dhaka', 'bn')).toBe('কুড়িগ্রাম');
    expect(placeShortLabel(place, 'Asia/Dhaka', 'en')).toBe('Kurigram');
    expect(placeShortLabel(null, 'Asia/Dhaka', 'bn')).toBe('Dhaka');
    expect(placeOf('কুড়িগ্রাম', 'bn')).toBe('কুড়িগ্রামের');
    expect(placeOf('London', 'bn')).toBe('London-এর');
    expect(placeOf('Kurigram', 'en')).toBe('Kurigram');
  });
});

describe('OpenStreetMap place names (opt-in)', () => {
  it('sends only coordinates rounded to two decimals (~1 km)', async () => {
    setPlaceLookup('osm');
    expect(await reverseGeocodeCity(23.780612, 90.419345)).toBe('Dhaka, Bangladesh');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('lat=23.78&lon=90.42');
    expect(url).not.toContain('23.7806');
  });
});

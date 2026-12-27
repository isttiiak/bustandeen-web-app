// Naming a prayer-times location: turning a GPS fix into "Dhaka, Bangladesh",
// and finding a city typed by name. Prayer times themselves are always
// computed on the device; this module only finds a NAME for the place.
//
// Two ways, the user's choice (audit PRIV-03, decision Q14):
//   - 'device' (default): a bundled index of ~1,480 cities, searched on the
//     device (its rules: placeSearch.ts). Nothing about the location leaves the browser. Covers cities,
//     not every town; further than 200 km from any of them, the place is
//     simply shown as coordinates.
//   - 'osm': OpenStreetMap's free Nominatim service. Finds any town or
//     village, but the request reaches OpenStreetMap, so the coordinates are
//     ROUNDED to two decimals (about 1 km) before they are sent.

import { countryAt, deviceCountry, loadZoneLookup } from '@bustandeen/core';
import {
  nearestPlaceIn,
  normalizeForSearch,
  searchPlacesIn,
  type PlaceMatch,
  type PlaceRow,
} from './placeSearch.js';

export interface StoredLocation {
  latitude: number;
  longitude: number;
  name: string;
}

export type PlaceLookup = 'device' | 'osm';

const PLACE_LOOKUP_KEY = 'bustandeen_place_lookup';

export function getPlaceLookup(): PlaceLookup {
  try {
    return localStorage.getItem(PLACE_LOOKUP_KEY) === 'osm' ? 'osm' : 'device';
  } catch {
    return 'device';
  }
}

export function setPlaceLookup(mode: PlaceLookup): void {
  try {
    localStorage.setItem(PLACE_LOOKUP_KEY, mode);
  } catch {
    /* private mode */
  }
}

/** "23.81, 90.41" — the fallback name saved when reverse geocoding fails.
 * Used to detect an already-saved location that never got a real city name,
 * so it can be silently re-resolved later instead of staying stuck forever. */
const RAW_COORD_NAME_RE = /^-?\d{1,3}\.\d{1,4}, ?-?\d{1,3}\.\d{1,4}$/;
export function looksLikeRawCoordinates(name: string): boolean {
  return RAW_COORD_NAME_RE.test(name.trim());
}

export function coordinatesLabel(lat: number, lon: number): string {
  return `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
}

// ─── On the device ──────────────────────────────────────────────────────────

let indexPromise: Promise<PlaceRow[]> | null = null;

/** Lazy: the ~50 KB index loads only when someone actually sets a location. */
function loadPlaceIndex(): Promise<PlaceRow[]> {
  indexPromise ??= import('../data/placeIndex.generated.json')
    .then((m) => m.default as unknown as PlaceRow[])
    .catch((err: unknown) => {
      indexPromise = null; // offline before the chunk was cached: try again later
      throw err;
    });
  return indexPromise;
}

/** Cities for what is typed so far. Always from the list on the device, also
 * when place names come from OpenStreetMap: typing sends nothing anywhere. */
export async function suggestPlaces(query: string): Promise<PlaceMatch[]> {
  if (normalizeForSearch(query).length < 2) return [];
  return searchPlacesIn(await loadPlaceIndex(), query, { home: deviceCountry() });
}

// ─── OpenStreetMap ──────────────────────────────────────────────────────────

/** Two decimals ≈ 1 km: enough to name the town, not to find a house. */
const roundForOsm = (n: number) => Math.round(n * 100) / 100;

async function osmReverse(lat: number, lon: number): Promise<string | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${roundForOsm(lat)}&lon=${roundForOsm(lon)}&format=json&zoom=10`,
        { headers: { Accept: 'application/json' } }
      );
      if (!r.ok) throw new Error(String(r.status));
      const d = (await r.json()) as {
        address?: { city?: string; town?: string; village?: string; country?: string };
      };
      const city = d.address?.city ?? d.address?.town ?? d.address?.village;
      const country = d.address?.country;
      if (city || country) return [city, country].filter(Boolean).join(', ');
      return null;
    } catch {
      // Nominatim occasionally rate-limits or blips: retry once.
      if (attempt === 0) await new Promise((res) => setTimeout(res, 800));
    }
  }
  return null;
}

async function osmSearch(query: string): Promise<PlaceMatch[]> {
  const r = await fetch(
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5`
  );
  if (!r.ok) throw new Error(String(r.status));
  const results = (await r.json()) as Array<{ lat: string; lon: string; display_name: string }>;
  return results.map((s) => ({
    latitude: parseFloat(s.lat),
    longitude: parseFloat(s.lon),
    name: s.display_name.split(',').slice(0, 2).join(',').trim(),
    match: 'part',
  }));
}

// ─── Public API (follows the user's choice) ─────────────────────────────────

/** "City, Country" for a GPS fix, or null (callers fall back to coordinates). */
export async function reverseGeocodeCity(lat: number, lon: number): Promise<string | null> {
  if (getPlaceLookup() === 'osm') return osmReverse(lat, lon);
  try {
    // The country comes from the zone map, also on the device.
    const [rows] = await Promise.all([loadPlaceIndex(), loadZoneLookup()]);
    return nearestPlaceIn(rows, lat, lon, countryAt(lat, lon))?.name ?? null;
  } catch {
    return null;
  }
}

/** City search by name. Throws only on a network failure in 'osm' mode. */
export async function searchPlaces(query: string): Promise<PlaceMatch[]> {
  if (getPlaceLookup() === 'osm') return osmSearch(query);
  return searchPlacesIn(await loadPlaceIndex(), query, { home: deviceCountry() });
}

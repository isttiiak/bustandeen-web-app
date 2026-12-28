import { coordinatesLabel, type StoredLocation } from '../../utils/geocode.js';
import { loadZoneLookup } from '@bustandeen/core';

// The prayer times location, kept in this browser only (never sent to us).
const KEY = 'bustandeen_location';

export function readPlaceName(): string | null {
  try {
    const saved = localStorage.getItem(KEY);
    if (!saved) return null;
    const place = JSON.parse(saved) as StoredLocation;
    return place.name || coordinatesLabel(place.latitude, place.longitude);
  } catch {
    return null;
  }
}

export function savePlace(place: StoredLocation): void {
  localStorage.setItem(KEY, JSON.stringify(place));
  void loadZoneLookup();
}

export function clearPlace(): void {
  localStorage.removeItem(KEY);
}

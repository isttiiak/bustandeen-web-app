import { Coordinates, Qibla } from 'adhan';
import { describe, expect, it } from 'vitest';
import { calcQiblaBearing } from '../src/qibla.js';

// The outputs of v5.199.1, recorded before the file moved to packages/core. A bearing is degrees clockwise from
// true north.
const RECORDED: [place: string, lat: number, lng: number, bearing: number][] = [
  ['Dhaka', 23.8103, 90.4125, 277.5671313767],
  ['Chattogram', 22.3569, 91.7832, 279.2634285412],
  ['Madinah', 24.4672, 39.6111, 176.2353260275],
  ['Jeddah', 21.4858, 39.1925, 96.0099301675],
  ['London', 51.5074, -0.1278, 118.9872194963],
  ['New York', 40.7128, -74.006, 58.4817010379],
  ['Los Angeles', 34.0522, -118.2437, 23.8570759597],
  ['Anchorage', 61.2181, -149.9003, 350.8830571142],
  ['Tromsø', 69.6492, 18.9553, 154.2804865342],
  ['Jakarta', -6.2088, 106.8456, 295.1517362622],
  ['Sydney', -33.8688, 151.2093, 277.499589121],
  ['Auckland', -36.8485, 174.7633, 261.1973091076],
  ['Cape Town', -33.9249, 18.4241, 23.352542269],
  ['São Paulo', -23.5505, -46.6333, 68.939371094],
  ['Suva', -18.1248, 178.4501, 281.9124796494],
  ['Honolulu', 21.3069, -157.8583, 336.8863959715],
  ['0, 0', 0, 0, 58.508207113],
];

describe('Qibla bearing', () => {
  it.each(RECORDED)('%s', (_place, lat, lng, bearing) => {
    expect(calcQiblaBearing(lat, lng)).toBeCloseTo(bearing, 8);
  });

  // adhan's own formula, with the Kaaba's coordinates to more decimals.
  it.each(RECORDED)('%s agrees with adhan', (_place, lat, lng) => {
    expect(Math.abs(calcQiblaBearing(lat, lng) - Qibla(new Coordinates(lat, lng)))).toBeLessThan(
      0.05
    );
  });

  it('is due south from the same meridian in the north, due north from the south', () => {
    expect(calcQiblaBearing(60, 39.8262)).toBeCloseTo(180, 8);
    expect(calcQiblaBearing(-30, 39.8262)).toBeCloseTo(0, 8);
  });

  it('is the same on both sides of the date line', () => {
    expect(calcQiblaBearing(10, 180)).toBeCloseTo(309.0600991954, 8);
    expect(calcQiblaBearing(10, -180)).toBeCloseTo(309.0600991954, 8);
  });

  it('is 0 at the Kaaba itself, where there is no direction', () => {
    expect(calcQiblaBearing(21.4225, 39.8262)).toBe(0);
  });

  it('is at least 0 and below 360 everywhere', () => {
    for (let lat = -90; lat <= 90; lat += 5) {
      for (let lng = -180; lng <= 180; lng += 5) {
        const bearing = calcQiblaBearing(lat, lng);
        expect(bearing, `${lat},${lng}`).toBeGreaterThanOrEqual(0);
        expect(bearing, `${lat},${lng}`).toBeLessThan(360);
      }
    }
  });
});

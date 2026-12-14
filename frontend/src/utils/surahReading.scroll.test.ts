import { describe, expect, it } from 'vitest';
import { SurahReading } from './surahReading.js';

describe('a surah read by scrolling', () => {
  it('counts each āyah once, in any order', () => {
    const r = new SurahReading();
    expect([0, 1, 1, 5, 3].map((i) => r.read(i))).toEqual([true, true, false, true, true]);
    expect([r.has(5), r.has(4)]).toEqual([true, false]);
  });

  it('is whole only with no āyah left out', () => {
    const r = new SurahReading();
    [0, 1, 3].forEach((i) => r.read(i));
    expect(r.isWhole(3)).toBe(false);
    r.read(2);
    expect(r.isWhole(3)).toBe(true);
  });

  it('keeps the unbroken stretch around the place for "Continue"', () => {
    const r = new SurahReading();
    [0, 1, 2, 10, 11].forEach((i) => r.read(i));
    expect(r.reach()).toEqual([11, 13]);
    const later = new SurahReading();
    later.resume(11, r.reach());
    expect([later.has(10), later.has(11), later.has(12)]).toEqual([true, true, false]);
  });

  it('the one-āyah view goes on from it without counting anything twice', () => {
    const r = new SurahReading();
    [0, 1, 2].forEach((i) => r.read(i));
    expect([r.pass(1), r.pass(2), r.pass(3)]).toEqual([false, false, true]);
  });

  it('and the other way round', () => {
    const r = new SurahReading();
    [0, 1, 2].forEach((i) => r.pass(i));
    expect([r.read(2), r.read(3)]).toEqual([false, true]);
    expect(r.isWhole(3)).toBe(true);
  });
});

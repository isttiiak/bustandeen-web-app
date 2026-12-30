import { describe, expect, it } from 'vitest';
import { getForbiddenWindows, type PrayerTimesResult } from '@bustandeen/core';
import en from '../../locales/en/common.json';
import bn from '../../locales/bn/common.json';
import { forbiddenName } from './forbiddenName.js';

const at = (h: number) => new Date(2026, 11, 30, h);
const times = { sunrise: at(6), dhuhr: at(12), sunset: at(17) } as PrayerTimesResult;
const read = (file: unknown) => (key: string) =>
  key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], file) as string;

describe('the names of the forbidden times on Home', () => {
  it('has a Bangla and an English name for every time the shared core returns', () => {
    const labels = getForbiddenWindows(times).map((w) => w.label);
    expect(labels.map((l) => forbiddenName(l, read(bn)))).toEqual([
      'সূর্যোদয়ের সময়',
      'ইসতিওয়া (সূর্য মধ্যাকাশে)',
      'সূর্যাস্তের সময়',
    ]);
    expect(labels.map((l) => forbiddenName(l, read(en)))).toEqual([
      'Around Sunrise',
      'Solar Zenith (Istiwa)',
      'At Sunset',
    ]);
  });
});

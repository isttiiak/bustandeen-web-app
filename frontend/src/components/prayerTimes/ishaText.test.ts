import { describe, expect, it } from 'vitest';
import { type IshaPhase } from '@bustandeen/core';
import { ishaEndText } from './ishaText.js';

const t = (_key: string, fallback: string, values: Record<string, string>) =>
  fallback.replace(/{{(\w+)}}/g, (_m, k: string) => values[k] ?? '');
const middle = new Date('2027-01-02T23:22:00+06:00');
const fajr = new Date('2027-01-03T05:21:00+06:00');
const say = (p: IshaPhase) => ishaEndText(p, t as never);

describe('when ʿIshāʾ ends, in words', () => {
  it('before the middle of the night: better before it', () => {
    expect(say({ best: true, end: middle, middle })).toMatch(/^Better before 11.22/);
  });
  it('after it: still valid until Fajr', () => {
    expect(say({ best: false, end: fajr, middle })).toMatch(
      /^Better earlier, still valid until 0?5.21/
    );
  });
  it('far north, when ʿIshāʾ begins after the middle: only its end', () => {
    expect(say({ best: false, end: fajr, middle: null })).toMatch(/^Ends 0?5.21/);
  });
});

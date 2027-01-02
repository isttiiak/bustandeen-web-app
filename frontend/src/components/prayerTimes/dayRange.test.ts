import { describe, expect, it } from 'vitest';
import { FIRST_DAY, LAST_DAY, isShowableDay } from './dayRange.js';

describe('the days the Prayer Times page can show', () => {
  it('takes both ends and refuses the day outside each', () => {
    expect(isShowableDay(FIRST_DAY)).toBe(true);
    expect(isShowableDay(LAST_DAY)).toBe(true);
    expect(isShowableDay('1939-12-31')).toBe(false);
    expect(isShowableDay('2077-01-01')).toBe(false);
  });
  it('refuses a half-typed year and an empty field', () => {
    for (const v of ['', '0002-01-05', '0202-01-05', '12027-01-05'])
      expect(isShowableDay(v), v).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { dayStartIso, readFilters, writeFilters } from './listAddress.js';

const RULES = { show: ['all', 'disabled'], from: /^\d{4}-\d{2}-\d{2}$/ } as const;
const read = (query: string) => readFilters(new URLSearchParams(query), RULES);

describe('list filters in the address', () => {
  it('reads what is there and ignores what should not be', () => {
    expect(read('show=disabled&from=2026-12-01&page=3')).toEqual({
      filters: { show: 'disabled', from: '2026-12-01' },
      page: 3,
    });
    expect(read('show=hack&from=x&page=-1')).toEqual({
      filters: { show: 'all', from: '' },
      page: 1,
    });
  });

  it('a new filter starts at page 1, leaves defaults out and keeps the rest', () => {
    const now = new URLSearchParams('tab=x&show=disabled&page=4');
    expect(writeFilters(now, RULES, { from: '2026-12-01' }).toString()).toBe(
      'tab=x&show=disabled&from=2026-12-01'
    );
    expect(writeFilters(now, RULES, { show: 'all' }).toString()).toBe('tab=x');
    expect(writeFilters(now, RULES, {}, 5).toString()).toBe('tab=x&show=disabled&page=5');
  });

  it("a day begins at midnight on the admin's own clock", () => {
    // The tests run in Asia/Dhaka (+06:00).
    expect(dayStartIso('2026-12-31')).toBe('2026-12-30T18:00:00.000Z');
    expect(dayStartIso('2026-12-31', 1)).toBe('2026-12-31T18:00:00.000Z');
    expect(dayStartIso('')).toBeUndefined();
  });
});

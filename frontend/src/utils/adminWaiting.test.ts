import { describe, expect, it } from 'vitest';
import { howLongAgo, waitingTime } from './adminWaiting.js';

const now = Date.parse('2026-12-24T12:00:00Z');
const ago = (hours: number) => new Date(now - hours * 3_600_000).toISOString();

describe('how long something has waited', () => {
  it.each([
    [-1, 'under 1 h', 'new'],
    [0.5, 'under 1 h', 'new'],
    [1, '1 h', 'new'],
    [23.9, '23 h', 'new'],
    [24, '1 day', 'day'],
    [71.9, '2 days', 'day'],
    [72, '3 days', 'late'],
    [240, '10 days', 'late'],
  ])('%s hours', (hours, text, level) => {
    expect(waitingTime(ago(hours), now)).toEqual({ text, level });
  });

  it('says it of an action too', () => {
    expect(howLongAgo(ago(3), now)).toBe('3 h ago');
  });
});

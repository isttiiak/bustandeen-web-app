import { describe, expect, it } from 'vitest';
import { formatCountdown } from './useSecondsUntil.js';

describe('formatCountdown', () => {
  it('shows minutes and two-digit seconds', () => {
    expect(formatCountdown(295)).toBe('4:55');
    expect(formatCountdown(300)).toBe('5:00');
    expect(formatCountdown(61)).toBe('1:01');
    expect(formatCountdown(5)).toBe('0:05');
  });
});

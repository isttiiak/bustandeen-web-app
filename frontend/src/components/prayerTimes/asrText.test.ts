import { describe, expect, it } from 'vitest';
import { formatTime, type AsrPhase } from '@bustandeen/core';
import { asrEndText } from './asrText.js';
import en from '../../locales/en/common.json';
import bn from '../../locales/bn/common.json';

const bestEnd = new Date('2027-01-02T17:07:00+06:00');
const end = new Date('2027-01-02T17:24:00+06:00');
const phase = (best: boolean): AsrPhase => ({ best, bestEnd, end });

const say =
  (locale: typeof en | typeof bn) =>
  (key: string, _fallback: string, values: Record<string, string>) => {
    const text = (locale.home as unknown as Record<string, string>)[key.replace('home.', '')]!;
    return text.replace(/\{\{(\w+)\}\}/g, (_m, k: string) => values[k]!);
  };

describe('asrEndText', () => {
  const [best, sunset] = [formatTime(bestEnd), formatTime(end)];

  it('names both ends while the best time runs', () => {
    expect(asrEndText(phase(true), say(en))).toBe(`Best until ${best}, ends at sunset ${sunset}`);
    expect(asrEndText(phase(true), say(bn as typeof en))).toBe(
      `উত্তম সময় ${best} পর্যন্ত, শেষ সূর্যাস্তে ${sunset}`
    );
  });

  it('says it is still valid until sunset after that', () => {
    expect(asrEndText(phase(false), say(en))).toBe(
      `Best time has passed, still valid until ${sunset}`
    );
    expect(asrEndText(phase(false), say(bn as typeof en))).toBe(
      `উত্তম সময় পেরিয়ে গেছে, ${sunset} পর্যন্ত আদায় করা যায়`
    );
  });
});

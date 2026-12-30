// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from 'vitest';
import { fastDate } from '@bustandeen/core';
import i18n, { i18nReady } from '../../i18n.js';
import { fractionText, friendlyDate, offsetDate, relativeDay } from './fastingParts.js';
import bn from '../../locales/bn/common.json';

const today = fastDate();
const t = (key: string, fallback: string) => i18n.t(key, fallback);

describe('the Fasting page in Bangla', () => {
  beforeAll(async () => {
    await i18nReady;
    i18n.addResourceBundle('bn', 'common', bn, true, true);
    await i18n.changeLanguage('bn');
  });

  it('names yesterday, today and tomorrow in Bangla', () => {
    expect([-1, 0, 1].map((n) => relativeDay(offsetDate(today, n), t))).toEqual([
      'গতকাল',
      'আজ',
      'আগামীকাল',
    ]);
    expect(i18n.t('fasting.iFasted', { day: relativeDay(offsetDate(today, -1), t) })).toBe(
      'আমি গতকাল রোজা রেখেছি'
    );
  });

  it('has no name for an older day, and writes it without Latin letters or digits', () => {
    const day = offsetDate(today, -2);
    expect(relativeDay(day, t)).toBeNull();
    expect(friendlyDate(day, t)).not.toMatch(/[A-Za-z0-9]/);
  });

  it('writes progress in Bangla digits', () => {
    expect(fractionText(0, 3)).toBe('০/৩');
    expect(fractionText(12, 60)).toBe('১২/৬০');
  });

  it('calls a vow মানত everywhere', () => {
    expect(JSON.stringify(bn)).not.toContain('নযর');
  });
});

describe('the Fasting page in English', () => {
  it('keeps its words and digits', async () => {
    await i18n.changeLanguage('en');
    expect(relativeDay(offsetDate(today, -1), t)).toBe('Yesterday');
    expect(fractionText(0, 3)).toBe('0/3');
  });
});

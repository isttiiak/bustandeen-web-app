// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { ARABIC_FONTS, getArabicFont } from './quranPrefs.js';

describe('Arabic font of the Quran reader', () => {
  beforeEach(() => localStorage.clear());

  it('is the clean one until someone chooses', () => {
    expect(getArabicFont().id).toBe('clean');
    localStorage.setItem('bustandeen_arabic_font', 'no-such-font');
    expect(getArabicFont().id).toBe('clean');
  });

  it('shows the traditional one to people who had the removed Uthmani choice', () => {
    localStorage.setItem('bustandeen_arabic_font', 'uthmani');
    expect(getArabicFont().id).toBe('naskh');
  });

  it('uses only the corrected fonts first', () => {
    expect(ARABIC_FONTS.map((f) => f.stack.split(',')[0])).toEqual([
      "'Bustandeen Naskh'",
      "'Bustandeen Quran'",
    ]);
  });
});

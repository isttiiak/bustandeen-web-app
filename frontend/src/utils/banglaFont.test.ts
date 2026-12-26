// @vitest-environment jsdom
import { readFileSync } from 'fs';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  applyBanglaFont,
  BANGLA_FONT_KEY,
  BANGLA_FONTS,
  getBanglaFont,
  setBanglaFont,
} from './banglaFont.js';

const css = readFileSync('src/styles/banglaFonts.css', 'utf8');
const attr = () => document.documentElement.getAttribute('data-bangla-font');

describe('the Bangla font choice', () => {
  beforeEach(() => {
    localStorage.clear();
    applyBanglaFont();
  });

  it('is Noto Sans until someone picks another, and for an unknown saved value', () => {
    expect(getBanglaFont()).toBe('noto');
    localStorage.setItem(BANGLA_FONT_KEY, 'comic');
    expect(getBanglaFont()).toBe('noto');
    expect(attr()).toBeNull();
  });

  it('saves a choice and puts it on the page, and the default takes it off again', () => {
    setBanglaFont('tiro-bold');
    expect(localStorage.getItem(BANGLA_FONT_KEY)).toBe('tiro-bold');
    expect(attr()).toBe('tiro-bold');
    setBanglaFont('noto');
    expect(attr()).toBeNull();
  });

  it('has a self-hosted face for every choice, and a style rule for all but the default', () => {
    for (const { id, stack } of BANGLA_FONTS) {
      expect(css, id).toContain(`font-family: ${stack};`);
      if (id !== 'noto') expect(css, id).toContain(`[data-bangla-font='${id}']`);
    }
    expect(css).not.toMatch(/https?:/);
  });
});

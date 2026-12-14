import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { ayahWithoutBasmala } from './quranData.js';
import {
  getReaderView,
  setReaderView,
  setTranslitEnabled,
  translitChosen,
  translitEnabled,
} from './quranPrefs.js';
import prefsSync from './prefsSync.ts?raw';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('the reader view', () => {
  it('stays the āyah-by-āyah one until another is chosen', () => {
    expect(getReaderView()).toBe('one');
    setReaderView('page');
    expect(getReaderView()).toBe('page');
    localStorage.setItem('bustandeen_quran_view', 'other');
    expect(getReaderView()).toBe('one');
  });

  it('follows the account, so both sides know the key', () => {
    const server = readFileSync(
      new URL('../../../backend/src/services/userPrefs.service.ts', import.meta.url),
      'utf8'
    );
    expect(prefsSync).toContain("'bustandeen_quran_view'");
    expect(server).toContain("'bustandeen_quran_view'");
  });

  it('shows the pronunciation unless it was turned off; share cards only when chosen', () => {
    expect([translitEnabled(), translitChosen()]).toEqual([true, false]);
    setTranslitEnabled(false);
    expect([translitEnabled(), translitChosen()]).toEqual([false, false]);
    setTranslitEnabled(true);
    expect([translitEnabled(), translitChosen()]).toEqual([true, true]);
  });

  it('takes the basmala off a first āyah and nothing else', () => {
    const base = { number: 1, numberInSurah: 1, translations: [] };
    expect(ayahWithoutBasmala({ ...base, arabic: 'ب س م الم', bismillah: 'ب س م' })).toBe('الم');
    expect(ayahWithoutBasmala({ ...base, arabic: 'الم' })).toBe('الم');
  });
});

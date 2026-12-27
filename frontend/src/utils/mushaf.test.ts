import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { TAJWID_COLOURS } from '../components/quran/scroll/TajwidKey.js';
import { loadMushafPage, MUSHAF_PAGES, pageOf, type MushafIndex } from './mushaf.js';
import { fontFileFor, paletteFor } from './mushafFont.js';
import { getPageLook, setPageLook, setTajwidColours, tajwidColours } from './quranPrefs.js';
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

describe('the page of an āyah', () => {
  // Three pages at the front, then all the rest begin with 2:10. Page 3 begins in the middle of
  // 2:5, so the first āyah to begin there is 2:6.
  const index: MushafIndex = Array.from({ length: MUSHAF_PAGES }, (_, i) =>
    i === 0 ? [1, 1] : i === 1 ? [2, 1] : i === 2 ? [2, 6] : [2, 10]
  );
  it.each([
    [1, 1, 1],
    [1, 7, 1],
    [2, 1, 2],
    [2, 5, 2],
    [2, 6, 3],
    [2, 9, 3],
  ])('%i:%i begins on page %i', (surah, ayah, page) => {
    expect(pageOf(index, surah, ayah)).toBe(page);
  });
});

describe('a page from our server', () => {
  const answer = (status: number, body: unknown) =>
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify(body), { status }))
    );
  it('is given as it came', async () => {
    const lines = [{ surah: 1 }, { parts: [{ surah: 1, ayah: 1, begins: true, words: ['x'] }] }];
    answer(200, { ok: true, page: 1, lines });
    expect(await loadMushafPage(1)).toEqual(lines);
  });
  it.each([
    [503, { ok: false }],
    [200, { ok: true, lines: [] }],
    [200, { ok: true }],
  ])('fails when it is not there (%i)', async (status, body) => {
    answer(status, body);
    await expect(loadMushafPage(1)).rejects.toThrow();
  });
});

describe('the look', () => {
  it('one file for most browsers; Quran Foundation’s other files for Firefox', () => {
    const looks = [
      { colours: true, dark: false },
      { colours: true, dark: true },
      { colours: false, dark: false },
      { colours: false, dark: true },
    ];
    expect(looks.map((l) => fontFileFor(l, true))).toEqual(Array(4).fill('tajwid'));
    expect(looks.map((l) => fontFileFor(l, false))).toEqual([
      'tajwid',
      'tajwid-dark',
      'plain',
      'plain',
    ]);
    expect(looks.map(paletteFor)).toEqual([
      '--mushaf-light',
      '--mushaf-dark',
      '--mushaf-light-plain',
      '--mushaf-dark-plain',
    ]);
  });

  it('starts as our text, with the colours on for whoever opens the muṣḥaf', () => {
    expect([getPageLook(), tajwidColours()]).toEqual(['text', true]);
    setPageLook('mushaf');
    setTajwidColours(false);
    expect([getPageLook(), tajwidColours()]).toEqual(['mushaf', false]);
  });

  it('follows the account, so both sides know the keys', () => {
    const server = readFileSync(
      new URL('../../../backend/src/services/userPrefs.service.ts', import.meta.url),
      'utf8'
    );
    for (const key of ['bustandeen_quran_page_look', 'bustandeen_quran_tajwid']) {
      expect(prefsSync).toContain(`'${key}'`);
      expect(server).toContain(`'${key}'`);
    }
  });

  it('the key shows Quran Foundation’s colours', () => {
    // The palettes 0 and 1 of the font files themselves (16 of the 604 read, 2026-12-27)
    expect(TAJWID_COLOURS.map(({ light, dark }) => `${light} ${dark}`)).toEqual([
      '#A5A5A5 #999999',
      '#CE9E00 #FFC1E0',
      '#FF7B00 #FF8E3B',
      '#F40000 #FF5E8E',
      '#B50000 #E30000',
      '#09B000 #26B55D',
      '#2FADFF #00DEFF',
      '#3F48E6 #3C84D5',
    ]);
  });
});

import { describe, expect, it } from 'vitest';
import { entryOf, zikrEntryErrors } from './zikrEntry.js';

const full = entryOf({
  _id: '1',
  name: 'Name',
  arabic: 'سبحان الله',
  meaning: 'Meaning',
  source: 'Example source',
  sourceUrl: 'https://example.test/1',
  category: 'tasbih',
  createdAt: '2026-12-01T00:00:00.000Z',
});

describe('zikr library entry', () => {
  it('needs only the required fields; optional ones start as empty text', () => {
    expect(full).toMatchObject({ transliteration: '', grade: '', virtue: '' });
    expect(zikrEntryErrors(full)).toEqual({});
  });

  it('names every empty required field, in the order of the form', () => {
    const empty = { ...full, name: ' ', arabic: '', meaning: '', source: '', sourceUrl: '' };
    expect(Object.keys(zikrEntryErrors(empty))).toEqual([
      'name',
      'arabic',
      'meaning',
      'source',
      'sourceUrl',
    ]);
  });

  it('refuses a link the server would refuse', () => {
    for (const sourceUrl of ['sunnah.com/bukhari:1', 'http://example.test', 'javascript:alert(1)'])
      expect(zikrEntryErrors({ ...full, sourceUrl }).sourceUrl).toMatch(/https:\/\//);
  });
});

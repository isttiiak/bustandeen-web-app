import { describe, expect, it } from 'vitest';
import { REFERENCES } from './registry.js';
import { HADEETHENC_PATHS, hadeethEncUrl } from './hadeethEnc.js';

describe('HadeethEnc links for Bangla readers', () => {
  it('finds the record of a sunnah.com link, with or without a narration letter', () => {
    const record = 'https://hadeethenc.com/bn/browse/hadith/3128';
    expect(hadeethEncUrl('https://sunnah.com/bukhari:1000')).toBe(record);
    expect(hadeethEncUrl('https://sunnah.com/muslim:1164a')).toBe(
      hadeethEncUrl('https://sunnah.com/muslim:1164')
    );
    expect(hadeethEncUrl('https://sunnah.com/bulugh/2/220')).toMatch(/hadith\/10950$/);
  });

  it('gives nothing for other links', () => {
    for (const url of [
      undefined,
      null,
      '',
      'https://sunnah.com',
      'https://quran.com/2/255',
      'https://sunnah.com/virtues:36',
      'https://example.com/https://sunnah.com/bukhari:1000',
    ]) {
      expect(hadeethEncUrl(url), String(url)).toBeNull();
    }
  });

  it('leaves out the records whose Bangla does not match the Arabic', () => {
    for (const id of ['muslim:831', 'abudawud:1517', 'tirmidhi:3577', 'bukhari:1946']) {
      expect(hadeethEncUrl(`https://sunnah.com/${id}`), id).toBeNull();
    }
  });

  it('lists only hadith the app cites', () => {
    const cited = new Set(
      REFERENCES.map((r) => r.url?.replace('https://sunnah.com/', '').replace(/(\d)[a-z]$/, '$1'))
    );
    expect(HADEETHENC_PATHS.filter((p) => !cited.has(p))).toEqual([]);
  });
});

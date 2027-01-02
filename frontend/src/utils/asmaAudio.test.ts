import { describe, expect, it } from 'vitest';
import { ASMA_UL_HUSNA } from '../seo/content/asmaUlHusna.js';
import { getAsmaAudioUrl, hasAsmaAudio } from './asmaAudio.js';

const BASE = 'https://audio.test/asma';

describe('asmaAudio', () => {
  it('is off for every Name while there is no approved source', () => {
    expect(ASMA_UL_HUSNA.filter((n) => hasAsmaAudio(n.id))).toEqual([]);
    expect(getAsmaAudioUrl('ar-rahman')).toBeNull();
  });

  it('maps 98 of the 99 Names to their own file (excluding al-muhsin)', () => {
    const urls = ASMA_UL_HUSNA.map((n) => getAsmaAudioUrl(n.id, BASE));
    const without = ASMA_UL_HUSNA.filter((_, i) => urls[i] === null).map((n) => n.id);
    const found = urls.filter((u) => u !== null);

    expect(without).toEqual(['al-muhsin']);
    expect(new Set(found).size).toBe(98);
    for (const url of found) expect(url).toMatch(new RegExp(`^${BASE}/[a-z_]+\\.mp3$`));
  });

  it('distinguishes Al-Majid (#48) from Al-Majid (#65) and Al-Waliyy (#55) from Al-Wali (#76)', () => {
    expect(getAsmaAudioUrl('al-majid', BASE)).toBe(`${BASE}/majeed.mp3`);
    expect(getAsmaAudioUrl('al-majid-2', BASE)).toBe(`${BASE}/majid.mp3`);
    expect(getAsmaAudioUrl('al-waliyy', BASE)).toBe(`${BASE}/waliy.mp3`);
    expect(getAsmaAudioUrl('al-wali', BASE)).toBe(`${BASE}/wali.mp3`);
  });

  it('returns null for unknown ids', () => {
    expect(getAsmaAudioUrl('unknown-name', BASE)).toBeNull();
    expect(hasAsmaAudio('unknown-name')).toBe(false);
  });
});

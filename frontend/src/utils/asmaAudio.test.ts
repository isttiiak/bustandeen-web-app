import { describe, expect, it } from 'vitest';
import { ASMA_UL_HUSNA } from '../seo/content/asmaUlHusna.js';
import { ASMA_AUDIO_BASE, getAsmaAudioUrl, hasAsmaAudio } from './asmaAudio.js';

describe('asmaAudio', () => {
  it('maps 98 of the 99 Names to valid IslamicAPI mp3 URLs (excluding al-muhsin)', () => {
    const withAudio = ASMA_UL_HUSNA.filter((n) => hasAsmaAudio(n.id));
    const withoutAudio = ASMA_UL_HUSNA.filter((n) => !hasAsmaAudio(n.id)).map((n) => n.id);

    expect(withAudio).toHaveLength(98);
    expect(withoutAudio).toEqual(['al-muhsin']);

    for (const entry of withAudio) {
      const url = getAsmaAudioUrl(entry.id);
      expect(url).toMatch(new RegExp(`^${ASMA_AUDIO_BASE}/[a-z_]+\\.mp3$`));
    }
    expect(getAsmaAudioUrl('al-muhsin')).toBeNull();
  });

  it('distinguishes Al-Majid (#48) from Al-Majid (#65) and Al-Waliyy (#55) from Al-Wali (#76)', () => {
    expect(getAsmaAudioUrl('al-majid')).toBe(`${ASMA_AUDIO_BASE}/majeed.mp3`);
    expect(getAsmaAudioUrl('al-majid-2')).toBe(`${ASMA_AUDIO_BASE}/majid.mp3`);
    expect(getAsmaAudioUrl('al-waliyy')).toBe(`${ASMA_AUDIO_BASE}/waliy.mp3`);
    expect(getAsmaAudioUrl('al-wali')).toBe(`${ASMA_AUDIO_BASE}/wali.mp3`);
  });

  it('returns null for unknown ids', () => {
    expect(getAsmaAudioUrl('unknown-name')).toBeNull();
    expect(hasAsmaAudio('unknown-name')).toBe(false);
  });
});

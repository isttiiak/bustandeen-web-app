// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { TAFSIRS, getPreferredTafsir, setPreferredTafsir } from './tafsir.js';

describe('the tafsir shown first', () => {
  beforeEach(() => localStorage.clear());

  it("goes with the app's language until the user chooses, and is not stored", () => {
    expect(getPreferredTafsir('bn')).toBe(166);
    expect(getPreferredTafsir('bn-BD')).toBe(166);
    expect(getPreferredTafsir('en')).toBe(169);
    expect(localStorage).toHaveLength(0);
  });

  it('is the one the user chose, in either language', () => {
    for (const { id } of TAFSIRS) {
      setPreferredTafsir(id);
      expect([getPreferredTafsir('bn'), getPreferredTafsir('en')]).toEqual([id, id]);
    }
  });

  it('goes with the language when the saved one is not offered', () => {
    localStorage.setItem('bustandeen_tafsir_edition', '999');
    expect(getPreferredTafsir('bn')).toBe(166);
  });
});

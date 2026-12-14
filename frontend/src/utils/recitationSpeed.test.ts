import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyRecitationSpeed, getRecitationSpeed, setRecitationSpeed } from './quranPrefs.js';

describe('recitation speed', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    });
    vi.stubGlobal('window', new EventTarget());
  });
  afterEach(() => vi.unstubAllGlobals());

  it('is normal until chosen, and ignores a value it does not offer', () => {
    expect(getRecitationSpeed()).toBe(1);
    for (const bad of ['0', '16', '-1', 'fast', '']) {
      store.set('bustandeen_quran_speed', bad);
      expect(getRecitationSpeed()).toBe(1);
    }
  });

  it('survives loading another recording', () => {
    setRecitationSpeed(0.75);
    const audio = { playbackRate: 1, defaultPlaybackRate: 1 } as HTMLMediaElement;
    applyRecitationSpeed(audio);
    expect([audio.playbackRate, audio.defaultPlaybackRate]).toEqual([0.75, 0.75]);
  });
});

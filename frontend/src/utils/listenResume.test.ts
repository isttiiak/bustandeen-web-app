import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryStorage } from '../test/memoryStorage.js';
import { clearListenPos, saveListenPos, savedListenPos } from './listenResume.js';

describe('listenResume', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage());
  });

  it('offers the saved second back for the same surah and reciter', () => {
    saveListenPos(2, 'dossari', 222.44);
    expect(savedListenPos(2, 'dossari')).toBe(222.4);
  });

  it('does not offer a position to another reciter', () => {
    saveListenPos(2, 'dossari', 222);
    expect(savedListenPos(2, 'alafasy')).toBeNull();
  });

  it('ignores the first few seconds', () => {
    saveListenPos(36, 'dossari', 3);
    expect(savedListenPos(36, 'dossari')).toBeNull();
  });

  it('forgets a surah on clear and keeps the others', () => {
    saveListenPos(2, 'dossari', 100);
    saveListenPos(18, 'dossari', 60);
    clearListenPos(2);
    expect(savedListenPos(2, 'dossari')).toBeNull();
    expect(savedListenPos(18, 'dossari')).toBe(60);
  });

  it('survives a broken stored value', () => {
    localStorage.setItem('bustandeen_listen_pos', '{oops');
    expect(savedListenPos(2, 'dossari')).toBeNull();
    saveListenPos(2, 'dossari', 50);
    expect(savedListenPos(2, 'dossari')).toBe(50);
  });
});

// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Audio is off in the app until a source is approved; here it is on.
vi.mock('../utils/asmaAudio.js', () => ({
  getAsmaAudioUrl: (id: string) => `https://audio.test/${id}.mp3`,
}));
import { useAsmaAudio } from './useAsmaAudio.js';

class FakeAudio {
  static last: FakeAudio;
  src = '';
  currentTime = 0;
  onplaying: (() => void) | null = null;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  pause = vi.fn();
  fail: (e: Error) => void = () => {};
  play = vi.fn(() => new Promise<void>((_, reject) => (this.fail = reject)));
  constructor() {
    FakeAudio.last = this;
  }
}

beforeEach(() => vi.stubGlobal('Audio', FakeAudio));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('useAsmaAudio', () => {
  it('loads, plays and ends', () => {
    const { result } = renderHook(() => useAsmaAudio());
    act(() => result.current.play('a'));
    expect(result.current).toMatchObject({ loadingId: 'a', playingId: null });
    act(() => FakeAudio.last.onplaying?.());
    expect(result.current).toMatchObject({ loadingId: null, playingId: 'a' });
    act(() => FakeAudio.last.onended?.());
    expect(result.current.playingId).toBeNull();
  });

  it('stops when the same Name is tapped again', () => {
    const { result } = renderHook(() => useAsmaAudio());
    act(() => result.current.play('a'));
    act(() => FakeAudio.last.onplaying?.());
    FakeAudio.last.pause.mockClear();
    act(() => result.current.play('a'));
    expect(FakeAudio.last.pause).toHaveBeenCalled();
    expect(result.current).toMatchObject({ loadingId: null, playingId: null });
  });

  it('switches to another Name, and the first one failing late says nothing', async () => {
    const onError = vi.fn();
    const { result } = renderHook(() => useAsmaAudio());
    act(() => result.current.play('a', onError));
    const failFirst = FakeAudio.last.fail;
    act(() => result.current.play('b'));
    await act(async () => failFirst(new Error('aborted')));
    expect(FakeAudio.last.src).toContain('/b.mp3');
    expect(result.current.loadingId).toBe('b');
    expect(onError).not.toHaveBeenCalled();
  });

  it('reports a clip that cannot be played', async () => {
    const onError = vi.fn();
    const { result } = renderHook(() => useAsmaAudio());
    act(() => result.current.play('a', onError));
    await act(async () => FakeAudio.last.fail(new Error('offline')));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(result.current.loadingId).toBeNull();
  });

  it('says nothing when the page is left while a clip loads', async () => {
    const onError = vi.fn();
    const { result, unmount } = renderHook(() => useAsmaAudio());
    act(() => result.current.play('a', onError));
    unmount();
    await act(async () => FakeAudio.last.fail(new Error('aborted')));
    expect(onError).not.toHaveBeenCalled();
  });
});

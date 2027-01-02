import { useCallback, useEffect, useRef, useState } from 'react';
import { getAsmaAudioUrl } from '../utils/asmaAudio.js';

export interface AsmaAudioState {
  playingId: string | null;
  loadingId: string | null;
  play: (id: string, onError?: () => void) => void;
  stop: () => void;
}

/**
 * Plays a single Asma ul-Husna pronunciation clip at a time via a shared
 * HTMLAudioElement. Tapping the currently active card stops playback; tapping
 * another card switches cleanly to the new pronunciation.
 */
export function useAsmaAudio(): AsmaAudioState {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const requestSeqRef = useRef(0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const clearListeners = useCallback((audio: HTMLAudioElement) => {
    audio.onplaying = null;
    audio.onended = null;
    audio.onerror = null;
  }, []);

  const stop = useCallback(() => {
    requestSeqRef.current += 1;
    const audio = audioRef.current;
    if (audio) {
      clearListeners(audio);
      audio.pause();
      audio.currentTime = 0;
    }
    setPlayingId(null);
    setLoadingId(null);
  }, [clearListeners]);

  useEffect(() => {
    return () => {
      // A clip still loading must not report an error on the next page.
      requestSeqRef.current += 1;
      const audio = audioRef.current;
      if (audio) {
        clearListeners(audio);
        audio.pause();
        audio.src = '';
        audioRef.current = null;
      }
    };
  }, [clearListeners]);

  const play = useCallback(
    (id: string, onError?: () => void) => {
      const url = getAsmaAudioUrl(id);
      if (!url) return;

      if (playingId === id || loadingId === id) {
        stop();
        return;
      }

      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      clearListeners(audio);
      audio.pause();

      const seq = ++requestSeqRef.current;
      setLoadingId(id);
      setPlayingId(null);

      audio.src = url;
      audio.currentTime = 0;

      audio.onplaying = () => {
        if (requestSeqRef.current !== seq) return;
        setLoadingId(null);
        setPlayingId(id);
      };

      audio.onended = () => {
        if (requestSeqRef.current !== seq) return;
        setPlayingId(null);
        setLoadingId(null);
      };

      audio.onerror = () => {
        if (requestSeqRef.current !== seq) return;
        setPlayingId(null);
        setLoadingId(null);
        onError?.();
      };

      audio.play().catch(() => {
        if (requestSeqRef.current !== seq) return;
        setPlayingId(null);
        setLoadingId(null);
        onError?.();
      });
    },
    [playingId, loadingId, stop, clearListeners]
  );

  return { playingId, loadingId, play, stop };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import type { TFunction } from 'i18next';
import { ayahAudioUrl, type AyahText } from '../../utils/quranData.js';
import { applyRecitationSpeed, getAyahReciterId } from '../../utils/quranPrefs.js';
import { useRecitationSpeed } from './useRecitationSpeed.js';

/** How often the highlighted word is looked up while reciting. */
const WORD_TICK_MS = 100;

/** Recites one āyah at a time, for every view of the reader: the sound, the
 * word being recited, the volume and the speed. What plays next is the view's. */
export function useAyahPlayer(t: TFunction) {
  const [playing, setPlaying] = useState(false);
  const [wordIdx, setWordIdx] = useState(-1);
  const [volume, setVolume] = useState<number>(() => {
    const raw = localStorage.getItem('bustandeen_quran_volume');
    const v = Number(raw);
    return raw !== null && Number.isFinite(v) && v >= 0 && v <= 1 ? v : 0.4; // 40% default
  });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const wordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const volumeRef = useRef(volume);
  const tRef = useRef(t); // keeps `start` stable across a language switch
  tRef.current = t;

  const stop = useCallback(() => {
    const a = audioRef.current;
    audioRef.current = null;
    if (a) {
      a.pause();
      a.currentTime = 0;
    }
    if (wordTimerRef.current) clearInterval(wordTimerRef.current);
    setPlaying(false);
    setWordIdx(-1);
  }, []);

  const start = useCallback(
    (surahNo: number, ayah: AyahText, on: { ended: () => void; failed: () => void }) => {
      stop();
      // The reciter is read at play time, so a change in settings applies to
      // the next āyah recited.
      const a = new Audio(ayahAudioUrl(surahNo, ayah, getAyahReciterId()));
      a.volume = volumeRef.current;
      applyRecitationSpeed(a);
      audioRef.current = a;
      const words = ayah.arabic.split(' ').length;
      const fail = (key: string) => {
        if (audioRef.current !== a) return; // a newer ayah took over
        on.failed();
        stop();
        toast.error(tRef.current(key), { id: 'ayah-audio' });
      };
      a.addEventListener('loadedmetadata', () => {
        if (audioRef.current !== a) return; // stopped while it was loading
        // Even word pacing across the recitation: simple, calm, good enough.
        // Read from the position, so it holds at any speed and through a wait.
        setWordIdx(0);
        if (wordTimerRef.current) clearInterval(wordTimerRef.current);
        wordTimerRef.current = setInterval(() => {
          setWordIdx(Math.min(words - 1, Math.floor((a.currentTime / a.duration) * words)));
        }, WORD_TICK_MS);
      });
      a.addEventListener('ended', () => {
        if (audioRef.current !== a) return;
        stop();
        on.ended();
      });
      a.addEventListener('error', () => fail('quranReader.audioError'));
      void a
        .play()
        .then(() => {
          if (audioRef.current === a) setPlaying(true);
        })
        .catch(() => fail('quranReader.audioTapAgain'));
    },
    [stop]
  );

  /** Pause, or go on from the same word. */
  const togglePause = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused)
      void a.play().then(
        () => setPlaying(true),
        () => {}
      );
    else {
      a.pause();
      setPlaying(false);
    }
  }, []);

  const changeVolume = useCallback((v: number) => {
    setVolume(v);
    volumeRef.current = v;
    if (audioRef.current) audioRef.current.volume = v;
    localStorage.setItem('bustandeen_quran_volume', String(v));
  }, []);

  /** Something is loaded: playing, paused or still on its way. */
  const isActive = useCallback(() => audioRef.current !== null, []);

  useRecitationSpeed(audioRef);
  useEffect(() => stop, [stop]); // leaving the reader

  return { playing, wordIdx, volume, start, stop, togglePause, changeVolume, isActive };
}

export type AyahPlayer = ReturnType<typeof useAyahPlayer>;

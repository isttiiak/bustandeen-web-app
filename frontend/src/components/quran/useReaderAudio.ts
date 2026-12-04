import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import type { TFunction } from 'i18next';
import { ayahAudioUrl, type AyahText } from '../../utils/quranData.js';
import { autoNextAyah, autoPlayAyat, getAyahReciterId } from '../../utils/quranPrefs.js';

/**
 * Recite the current ayah, highlight its words, and the volume.
 *
 * By default one tap recites one ayah. With "Auto-play āyāt" on (Quran
 * settings), every ayah that comes on screen is recited, until the user
 * pauses. With "Move to the next āyah" on too (the default), the end of an
 * ayah moves the reader on by itself, until the last ayah in view ends; off,
 * the reader stays put and the next ayah plays when the user opens it.
 * `onAyahEnded` returns true when it moved on (false at the end of the view).
 */
export function useReaderAudio(
  surahNo: number,
  current: AyahText | null,
  idx: number,
  t: TFunction,
  onAyahEnded: () => boolean
) {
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
  // A listening run: started by the play button, ended by pause, an error or
  // the end of the view. While it lasts (and auto-play is on), every ayah
  // that comes on screen is recited.
  const runningRef = useRef(false);
  const onEndedRef = useRef(onAyahEnded);
  onEndedRef.current = onAyahEnded;
  const tRef = useRef(t); // keeps `start` stable across a language switch
  tRef.current = t;

  // ── audio: stop the sound (the run itself is ended by the caller) ──
  const stopAudio = useCallback(() => {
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
    (ayah: AyahText) => {
      stopAudio();
      // The reciter is read at play time, so a change in settings applies to
      // the next āyah recited.
      const a = new Audio(ayahAudioUrl(surahNo, ayah, getAyahReciterId()));
      a.volume = volumeRef.current;
      audioRef.current = a;
      const words = ayah.arabic.split(' ').length;
      a.addEventListener('loadedmetadata', () => {
        // Even word pacing across the recitation: simple, calm, good enough
        const per = (a.duration * 1000) / Math.max(1, words);
        let w = 0;
        setWordIdx(0);
        if (wordTimerRef.current) clearInterval(wordTimerRef.current);
        wordTimerRef.current = setInterval(() => {
          w += 1;
          if (w >= words) {
            if (wordTimerRef.current) clearInterval(wordTimerRef.current);
            return;
          }
          setWordIdx(w);
        }, per);
      });
      a.addEventListener('ended', () => {
        if (audioRef.current !== a) return; // a newer ayah took over
        stopAudio();
        // The settings are read at this moment, so a change applies to the
        // very next ayah.
        if (!runningRef.current || !autoPlayAyat()) {
          runningRef.current = false;
          return;
        }
        // Auto next off: stay on this ayah. The run goes on, so the next
        // ayah the reader opens is recited by itself.
        if (!autoNextAyah()) return;
        if (!onEndedRef.current()) runningRef.current = false;
      });
      a.addEventListener('error', () => {
        if (audioRef.current !== a) return;
        runningRef.current = false;
        stopAudio();
        toast.error(tRef.current('quranReader.audioError', 'Audio unavailable. Try again.'), {
          id: 'ayah-audio',
        });
      });
      void a
        .play()
        .then(() => {
          if (audioRef.current === a) setPlaying(true);
        })
        .catch(() => {
          if (audioRef.current !== a) return;
          runningRef.current = false;
          stopAudio();
          toast.error(tRef.current('quranReader.audioTapAgain', 'Tap again to allow audio.'), {
            id: 'ayah-audio',
          });
        });
    },
    [stopAudio, surahNo]
  );

  const playAyah = useCallback(() => {
    if (!current) return;
    if (playing || audioRef.current) {
      runningRef.current = false;
      stopAudio();
      return;
    }
    runningRef.current = true;
    start(current);
  }, [current, playing, stopAudio, start]);

  const changeVolume = useCallback((v: number) => {
    setVolume(v);
    volumeRef.current = v;
    if (audioRef.current) audioRef.current.volume = v;
    localStorage.setItem('bustandeen_quran_volume', String(v));
  }, []);

  // A new ayah on screen: stop the old recitation; during a run with
  // auto-play on, recite the new one (also after a manual next/prev).
  // Keyed on the ayah number, so swapping translations in place does not
  // restart the sound.
  const currentRef = useRef(current);
  currentRef.current = current;
  const currentNumber = current?.number;
  useEffect(() => {
    stopAudio();
    const ayah = currentRef.current;
    if (!ayah) return;
    if (runningRef.current && autoPlayAyat()) start(ayah);
    else runningRef.current = false;
  }, [idx, currentNumber, start, stopAudio]);

  // Leaving the reader ends the run.
  useEffect(
    () => () => {
      runningRef.current = false;
      stopAudio();
    },
    [stopAudio]
  );

  return { playing, wordIdx, volume, stopAudio, playAyah, changeVolume };
}

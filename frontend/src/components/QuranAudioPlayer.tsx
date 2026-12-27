import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { m as motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { PlayIcon, PauseIcon, ForwardIcon, BackwardIcon } from '@heroicons/react/24/solid';
import { SpeakerWaveIcon, SpeakerXMarkIcon } from '@heroicons/react/24/outline';
import { CARD } from './bustanStyles.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useReadAyat } from '../hooks/useQuran.js';
import { useQuranReadingSession } from '../hooks/useQuranReadingSession.js';
import {
  loadSurahList,
  surahDisplayName,
  surahMeaningDisplay,
  type SurahMeta,
} from '../utils/quranData.js';
import { LISTEN_RESUME_MIN_SEC } from '../utils/listenResume.js';
import { applyRecitationSpeed, listenCountsAsAyat } from '../utils/quranPrefs.js';
import { useRecitationSpeed } from './quran/useRecitationSpeed.js';
import { ListenMeter } from '../utils/listenMeter.js';
import { RECITERS } from './quran/audioReciters.js';
import { fmtClock } from './quran/fmtClock.js';
import { ListenedToday } from './quran/ListenedToday.js';
import { REWIND_SEC, useListenResume } from './quran/useListenResume.js';
import { ListenResumePrompt } from './quran/ListenResumePrompt.js';
import { useDiscreet } from '../hooks/useDiscreet.js';

/** Āyāt are sent in small batches (and on every pause), not one request each. */
const SEND_EVERY_AYAT = 5;

/**
 * Audio Quran: all 114 surahs, streamed from the free Islamic Network CDN
 * (the audio backend of alquran.cloud; no storage cost on our side).
 *
 * LISTENING AUTO-LOG (v4.3, ayah units): listening feeds the SAME āyah goal
 * as reading. As you listen, the part really heard becomes āyāt using the
 * surah's own length (numberOfAyahs ÷ track duration), so a full listen logs
 * the surah's āyah count. Seeks are ignored, and a passage heard again the same
 * day adds time but no āyāt. This is also how Rayhanah users keep their
 * Quran connection — and their Noor — alive.
 */

export default function QuranAudioPlayer() {
  const { t, i18n } = useTranslation();
  const discreet = useDiscreet();
  const user = useAuthStore((s) => s.user);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const readAyat = useReadAyat();

  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [surahNo, setSurahNo] = useState<number>(
    () => Number(localStorage.getItem('bustandeen_last_surah')) || 1
  );
  const [reciter, setReciter] = useState<string>(() => {
    const stored = localStorage.getItem('bustandeen_reciter') || 'dossari';
    return RECITERS.some((r) => r.id === stored) ? stored : 'dossari';
  });
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const [volume, setVolume] = useState<number>(() => {
    const raw = localStorage.getItem('bustandeen_quran_volume');
    const v = Number(raw);
    // Default 40% (Istiak's spec) when nothing is stored yet
    return raw !== null && Number.isFinite(v) && v >= 0 && v <= 1 ? v : 0.4;
  });
  const [muted, setMuted] = useState(false);

  // Time is what the recitation really played, read from its position
  // (utils/listenMeter.ts), so it is right with the screen off too.
  const session = useQuranReadingSession({ source: 'listen', enabled: !!user && !isDemoMode });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const meterRef = useRef(new ListenMeter());
  // Āyāt already taken in this listening of the surah; hearing it again from its
  // start is a new listening and counts again.
  const heardAyatRef = useRef(new Set<number>());
  const fromStartRef = useRef(false); // sent back to the start, not heard yet
  const unsentRef = useRef<{ surah: number; ayat: number[] }>({ surah: 0, ayat: [] });

  useEffect(() => {
    let alive = true;
    loadSurahList()
      .then((list) => {
        if (alive) setSurahs(list);
      })
      .catch(() => {
        if (alive) setLoadError(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const surah = useMemo(() => surahs.find((s) => s.number === surahNo) ?? null, [surahs, surahNo]);
  const src = (RECITERS.find((r) => r.id === reciter) ?? RECITERS[0]!).url(surahNo);
  // Where the listener stopped in this surah: continue or start over.
  const resume = useListenResume(audioRef, surahNo, reciter, src);

  /** Sends the āyāt heard so far to the day's count. */
  const sendAyat = () => {
    const { surah: heardSurah, ayat } = unsentRef.current;
    if (!ayat.length) return;
    unsentRef.current = { surah: heardSurah, ayat: [] };
    readAyat.mutate({ surah: heardSurah, track: 'listen', ayat });
    toast.success(
      t('quranAudioPlayer.ayahLogged', {
        count: ayat.length,
        defaultValue: '+{{count}} āyah(s) logged toward your goal',
      }),
      { id: 'quran-listen', duration: 2000 }
    );
  };
  const sendAyatRef = useRef(sendAyat);
  sendAyatRef.current = sendAyat;
  // Leaving the page, or a phone about to freeze it: send what is waiting.
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) sendAyatRef.current();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      sendAyatRef.current();
    };
  }, []);

  /** The next thing heard begins a new listening of the surah. */
  const newListening = () => {
    meterRef.current.reset();
    heardAyatRef.current.clear();
    fromStartRef.current = false;
  };

  /** "Continue": the āyāt before this place were counted when they were heard. */
  const goOnFrom = (sec: number, length: number) => {
    const stoppedAt = Math.min(length, sec + REWIND_SEC); // "Continue" goes back a little
    const done = meterRef.current.continueFrom(stoppedAt, length, surah?.numberOfAyahs ?? 0);
    for (const n of done) heardAyatRef.current.add(n);
    onMoved(); // the jump is not listening
    setProgress(sec);
  };

  /** Takes in what was heard since the last look. Safe to call at any moment. */
  const takeIn = () => {
    const a = audioRef.current;
    if (!a || a.getAttribute('src') !== src) return;
    const afresh = fromStartRef.current;
    const at = a.currentTime;
    const { sec, until } = meterRef.current.advance(at, Date.now(), afresh, a.playbackRate);
    if (sec <= 0) return;
    if (afresh) heardAyatRef.current.clear();
    fromStartRef.current = false;
    setBuffering(false); // it moves, so it is playing
    session.addHeard({ surah: surahNo, sec, until });
    // Every āyah is taken as an equal share of the surah's recording.
    const total = surah?.numberOfAyahs ?? 0;
    const fresh = meterRef.current
      .ayatHeard(a.duration, total)
      .filter((n) => !heardAyatRef.current.has(n));
    if (!fresh.length) return;
    for (const n of fresh) heardAyatRef.current.add(n);
    session.addAyat(surahNo, fresh);
    if (!user || !listenCountsAsAyat()) return;
    unsentRef.current = { surah: surahNo, ayat: [...unsentRef.current.ayat, ...fresh] };
    if (unsentRef.current.ayat.length >= SEND_EVERY_AYAT) sendAyat();
  };

  const onTimeUpdate = () => {
    const a = audioRef.current;
    if (!a) return;
    setProgress(a.currentTime);
    takeIn();
    resume.record(false);
  };

  /** The position was moved, not listened to: measure from the new place. */
  const onMoved = () => {
    const a = audioRef.current;
    if (a) meterRef.current.markAt(a.currentTime, Date.now());
  };

  useEffect(() => {
    const a = audioRef.current;
    if (a) {
      a.volume = volume;
      a.muted = muted;
    }
  }, [volume, muted]);

  useRecitationSpeed(audioRef, takeIn);

  const startPlayback = () => {
    const a = audioRef.current;
    if (!a) return;
    applyRecitationSpeed(a);
    a.volume = volume;
    a.muted = muted;
    // Offline / blocked: play() rejects and no 'play' progress follows, so
    // make sure we don't stay in a "playing" state that would run the timer.
    a.play().catch(() => {
      setPlaying(false);
      setBuffering(false);
    });
  };

  const togglePlay = () => {
    if (playing) audioRef.current?.pause();
    else startPlayback();
  };

  const onSurahEnded = () => {
    setPlaying(false); // one surah at a time — no autoplay (Istiak's spec)
    takeIn();
    sendAyat();
    session.saveNow();
    // Listening to a surah from start to finish counts as one completion toward
    // "top surahs", like reading it to the end does. Needs real listening
    // (seeking to the end does not add up to it).
    const a = audioRef.current;
    if (
      user &&
      !isDemoMode &&
      a &&
      a.duration > 0 &&
      meterRef.current.heardSec() >= a.duration * 0.9
    ) {
      readAyat.mutate({ surah: surahNo, track: 'listen', ayat: [], completedSurah: true });
    }
    newListening(); // a replay needs a whole new listen
    resume.onEnded();
  };

  const changeSurah = (n: number) => {
    const clamped = Math.min(114, Math.max(1, n));
    takeIn();
    sendAyat();
    resume.record(true); // keep where the surah being left was stopped
    setSurahNo(clamped);
    localStorage.setItem('bustandeen_last_surah', String(clamped));
    setProgress(0);
    newListening();
  };

  const seek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const a = audioRef.current;
    if (!a || !duration) return;
    const t = (Number(e.target.value) / 100) * duration;
    takeIn();
    a.currentTime = t;
    onMoved(); // don't count the jump as listening
    setProgress(t);
    resume.onSeek(t);
    fromStartRef.current = t < LISTEN_RESUME_MIN_SEC;
  };

  return (
    <div className={CARD}>
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-white font-bold text-base flex items-center gap-2">
            <SpeakerWaveIcon className="w-4 h-4 text-brand-emerald" aria-hidden="true" />
            {t('quranAudioPlayer.title', 'Listen to the Quran')}
          </h2>
          <select
            aria-label={t('quranAudioPlayer.reciterLabel', 'Reciter')}
            className="select select-xs bg-brand-surface/60 border-brand-border text-white/80 rounded-control max-w-[45%]"
            value={reciter}
            onChange={(e) => {
              takeIn();
              meterRef.current.reset(); // another recording, at another pace
              resume.record(true);
              setReciter(e.target.value);
              localStorage.setItem('bustandeen_reciter', e.target.value);
            }}
          >
            {RECITERS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        {loadError ? (
          <p className="text-white/60 text-xs">
            {t(
              'quranAudioPlayer.loadError',
              "Couldn't load the surah list. Check your connection and reload."
            )}
          </p>
        ) : (
          <>
            <select
              aria-label={t('quranAudioPlayer.surahLabel', 'Surah')}
              className="select select-sm w-full bg-brand-surface/60 border-brand-border text-white rounded-control"
              value={surahNo}
              onChange={(e) => changeSurah(Number(e.target.value))}
            >
              {(surahs.length
                ? surahs
                : [
                    {
                      number: 1,
                      name: '',
                      englishName: 'Al-Fatihah',
                      englishNameTranslation: 'The Opener',
                      numberOfAyahs: 7,
                    },
                  ]
              ).map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {surahDisplayName(s, i18n.language)}:{' '}
                  {surahMeaningDisplay(s, i18n.language)} ({s.numberOfAyahs} āyāt)
                </option>
              ))}
            </select>

            {surah && (
              <p
                className="text-center text-3xl text-brand-gold font-serif py-1"
                dir="rtl"
                lang="ar"
              >
                {surah.name}
              </p>
            )}

            {!!user && !isDemoMode && (
              <ListenedToday
                playing={playing}
                thisVisitSec={session.activeSec}
                isOwnSession={session.isOwnSession}
              />
            )}

            {/* transport */}
            <div className="flex items-center justify-center gap-4">
              <button
                aria-label={t('quranAudioPlayer.previousSurah', 'Previous surah')}
                className="p-2.5 rounded-control border border-brand-border bg-brand-deep shadow-elev-1 text-white/70 hover:text-white disabled:opacity-30"
                disabled={surahNo <= 1}
                onClick={() => changeSurah(surahNo - 1)}
              >
                <BackwardIcon className="w-5 h-5" />
              </button>
              <motion.button
                whileTap={{ scale: 0.9 }}
                aria-label={
                  playing
                    ? t('quranAudioPlayer.pause', 'Pause')
                    : t('quranAudioPlayer.play', 'Play')
                }
                className="w-16 h-16 rounded-full grid place-items-center text-on-color shadow-elev-2 bg-brand-emerald-dim hover:brightness-110 transition"
                onClick={togglePlay}
              >
                {buffering ? (
                  <span className="loading loading-spinner loading-sm" />
                ) : playing ? (
                  <PauseIcon className="w-6 h-6" />
                ) : (
                  <PlayIcon className="w-6 h-6 ml-0.5" />
                )}
              </motion.button>
              <button
                aria-label={t('quranAudioPlayer.nextSurah', 'Next surah')}
                className="p-2.5 rounded-control border border-brand-border bg-brand-deep shadow-elev-1 text-white/70 hover:text-white disabled:opacity-30"
                disabled={surahNo >= 114}
                onClick={() => changeSurah(surahNo + 1)}
              >
                <ForwardIcon className="w-5 h-5" />
              </button>
            </div>

            {/* progress */}
            <div className="flex items-center gap-2 text-[10px] text-white/60 tabular-nums">
              <span className="w-9 text-right">{fmtClock(progress)}</span>
              <input
                type="range"
                min={0}
                max={100}
                step={0.1}
                aria-label={t('quranAudioPlayer.seek', 'Seek')}
                value={duration ? (progress / duration) * 100 : 0}
                onChange={seek}
                className="range range-xs flex-1 [--range-shdw:theme(colors.brand.emerald-dim)]"
              />
              <span className="w-9">{fmtClock(duration)}</span>
            </div>

            {/* sound control */}
            <div className="flex items-center gap-2 text-white/60">
              <button
                aria-label={
                  muted
                    ? t('quranAudioPlayer.unmute', 'Unmute')
                    : t('quranAudioPlayer.mute', 'Mute')
                }
                className="w-6 hover:text-white"
                onClick={() => setMuted((m) => !m)}
              >
                {muted || volume === 0 ? (
                  <SpeakerXMarkIcon className="w-5 h-5" />
                ) : (
                  <SpeakerWaveIcon className="w-5 h-5" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={muted ? 0 : Math.round(volume * 100)}
                aria-label={t('quranAudioPlayer.volume', 'Volume')}
                onChange={(e) => {
                  const v = Number(e.target.value) / 100;
                  setVolume(v);
                  setMuted(v === 0);
                  localStorage.setItem('bustandeen_quran_volume', String(v));
                }}
                className="range range-xs w-32 [--range-shdw:theme(colors.brand.emerald-dim)]"
              />
            </div>

            {/* eslint-disable-next-line jsx-a11y-x/media-has-caption -- Quran recitation; the āyah being recited is shown as text on screen, which serves as its transcript */}
            <audio
              ref={audioRef}
              src={src}
              preload="none"
              onPlay={(e) => {
                setPlaying(true);
                onMoved(); // the wait before this was not listening
                // 'play' fires when playback is requested, before any data has
                // arrived; only 'playing' below confirms audio is running.
                setBuffering((e.target as HTMLAudioElement).readyState < 3);
              }}
              onPause={() => {
                takeIn();
                setPlaying(false);
                setBuffering(false);
                sendAyat();
                session.saveNow();
                resume.record(true);
              }}
              onSeeking={onMoved}
              onEmptied={() => {
                // Another surah or reciter was loaded: it waits for play
                setPlaying(false);
                setBuffering(false);
              }}
              // Not 'stalled': the download can rest while what is already
              // loaded plays on, and that used to stop the timer.
              onWaiting={() => setBuffering(true)}
              onError={() => {
                setPlaying(false);
                setBuffering(false);
              }}
              onPlaying={() => setBuffering(false)}
              onTimeUpdate={onTimeUpdate}
              onLoadedMetadata={(e) => {
                setDuration((e.target as HTMLAudioElement).duration);
                const at = resume.applyPendingSeek(); // a "Continue" waiting to seek
                if (at !== null) goOnFrom(at, (e.target as HTMLAudioElement).duration);
              }}
              onEnded={onSurahEnded}
            />

            <ListenResumePrompt
              offer={resume.offer}
              surahName={
                surah ? surahDisplayName(surah, i18n.language) : t('quranReader.thisSurah')
              }
              onContinue={() => {
                resume.continueListening(startPlayback);
                const a = audioRef.current; // already loaded: it has moved now
                if (a && a.readyState >= 1) goOnFrom(a.currentTime, a.duration);
              }}
              onStartOver={resume.startOver}
            />

            <p className="text-white/60 text-[11px] leading-relaxed">
              {t('quranAudioPlayer.loggedIntro', 'As you listen, āyāt are logged toward your')}{' '}
              <b className="text-white/80">{t('quranAudioPlayer.dailyGoal', 'daily goal')}</b>{' '}
              {t('quranAudioPlayer.andStreak', 'and streak')}
              {!user && ` ${t('quranAudioPlayer.signInToSave', '(sign in to save it)')}`}
              {t(
                'quranAudioPlayer.loggedTail',
                ", counted from each surah's own length. Recitation streamed free from mp3quran.net and Islamic Network."
              )}
              {user?.gender === 'female' &&
                !discreet &&
                ` ${t(
                  'quranAudioPlayer.rayhanahNote',
                  'On Rayhanah days, listening is a gentle way to stay close to the Quran, and your Noor keeps shining.'
                )}`}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

import { useTranslation } from 'react-i18next';
import { ClockIcon, PauseCircleIcon } from '@heroicons/react/24/outline';
import { getTrackingDay } from '@bustandeen/core';
import { useQuranSessions } from '../../hooks/useQuran.js';
import { useLiveDay } from '../../hooks/useLiveDay.js';

function formatListeningTime(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** The whole day's listening over every surah: earlier sessions, this device or
 * another, plus this visit. Each surah's own time is on the player's bar. */
export function ListenedToday({
  playing,
  thisVisitSec,
  isOwnSession,
}: {
  playing: boolean;
  thisVisitSec: number;
  isOwnSession: (id: string) => boolean;
}) {
  const { t } = useTranslation();
  const today = useLiveDay(getTrackingDay);
  const { data: sessions } = useQuranSessions(today);
  const totalSec =
    thisVisitSec +
    (sessions ?? [])
      .filter((s) => s.source === 'listen' && !(s.id && isOwnSession(s.id)))
      .reduce((sum, s) => sum + s.activeDurationSec, 0);
  return (
    <p className="text-center">
      <span
        title={playing ? t('quranAudioPlayer.timerActive') : t('quranAudioPlayer.timerPaused')}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-brand-border bg-brand-surface/60 text-white/70 text-[11px] font-bold tabular-nums"
      >
        {playing ? (
          <ClockIcon className="w-3.5 h-3.5" aria-hidden="true" />
        ) : (
          <PauseCircleIcon className="w-3.5 h-3.5" aria-hidden="true" />
        )}
        <span className="font-semibold text-white/60">{t('quranAudioPlayer.listenedToday')}</span>
        {formatListeningTime(totalSec)}
      </span>
    </p>
  );
}

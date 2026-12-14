import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PauseIcon, PlayIcon, XMarkIcon } from '@heroicons/react/24/solid';
import {
  getRecitationSpeed,
  RECITATION_SPEEDS,
  setRecitationSpeed,
  SPEED_EVENT,
} from '../../../utils/quranPrefs.js';
import { formatLocaleNumber } from '../../../utils/localeDate.js';
import type { AyahPlayer } from '../useAyahPlayer.js';

/** The bar under the text while an āyah is recited: pause, speed, volume, stop. */
export function RecitationBar({
  player,
  title,
  onStop,
}: {
  player: AyahPlayer;
  title: string;
  onStop: () => void;
}) {
  const { t } = useTranslation();
  const [speed, setSpeed] = useState(getRecitationSpeed);
  useEffect(() => {
    const onSpeed = () => setSpeed(getRecitationSpeed());
    window.addEventListener(SPEED_EVENT, onSpeed);
    return () => window.removeEventListener(SPEED_EVENT, onSpeed);
  }, []);
  const nextSpeed =
    RECITATION_SPEEDS[
      (RECITATION_SPEEDS.findIndex((s) => s === speed) + 1) % RECITATION_SPEEDS.length
    ] ?? 1;
  const { playing, togglePause, volume, changeVolume } = player;
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={playing ? t('quranReader.pause') : t('quranReader.resume')}
        onClick={togglePause}
        className="w-11 h-11 shrink-0 grid place-items-center rounded-full bg-brand-emerald-dim text-on-color hover:brightness-110"
      >
        {playing ? <PauseIcon className="w-5 h-5" /> : <PlayIcon className="w-5 h-5 ml-0.5" />}
      </button>
      <p className="flex-1 min-w-0 truncate text-[13px] font-bold text-white">{title}</p>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(volume * 100)}
        aria-label={t('quranReader.recitationVolume')}
        onChange={(e) => changeVolume(Number(e.target.value) / 100)}
        className="range range-xs w-16 sm:w-28 [--range-shdw:theme(colors.brand.emerald-dim)]"
      />
      <button
        type="button"
        aria-label={`${t('quranSettings.speedTitle')}: ${t('quranSettings.speedValue', { speed: formatLocaleNumber(speed) })}`}
        onClick={() => setRecitationSpeed(nextSpeed)}
        className="min-w-[3.25rem] min-h-[44px] rounded-control border border-brand-border bg-brand-surface text-xs font-bold tabular-nums text-white"
      >
        {t('quranSettings.speedValue', { speed: formatLocaleNumber(speed) })}
      </button>
      <button
        type="button"
        aria-label={t('quranReader.stopRecitation')}
        onClick={onStop}
        className="w-11 h-11 shrink-0 grid place-items-center rounded-control text-white/75 hover:text-white hover:bg-brand-surface"
      >
        <XMarkIcon className="w-5 h-5" />
      </button>
    </div>
  );
}

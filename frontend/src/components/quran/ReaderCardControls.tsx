import { useTranslation } from 'react-i18next';
import { ArrowsPointingInIcon, ArrowsPointingOutIcon } from '@heroicons/react/24/outline';
import { formatLocaleNumber } from '../../utils/localeDate.js';
import type { QuranReaderState } from './useQuranReader.js';

/**
 * Fullscreen, and the zoom that belongs to it (UX audit 2026-12-27: on the card
 * the text sizes are in Quran settings), and only on a wide screen: a phone
 * keeps the reading area clean (owner, 2026-12-28). Someone who left a zoom on still sees
 * it here, to take it off. What is done WITH the āyah sits under it.
 */
export function ReaderCardControls({ reader }: { reader: QuranReaderState }) {
  const { t } = useTranslation();
  const { canZoom, zoom, changeZoom, fullscreen, toggleFullscreen } = reader;
  const showZoom = canZoom && (fullscreen || zoom !== 1);
  return (
    <div
      className={`flex items-center justify-end gap-2 z-20 absolute ${fullscreen ? 'top-[max(0.75rem,env(safe-area-inset-top))] right-3 sm:right-4' : 'top-2 right-2 sm:top-4 sm:right-4'}`}
    >
      {showZoom && (
        <div className="flex items-center rounded-full bg-brand-deep/80 backdrop-blur-md border border-brand-border shadow-elev-1 overflow-hidden">
          <button
            aria-label={t('quranReader.zoomOut', 'Zoom out')}
            onClick={() => changeZoom(-0.1)}
            disabled={zoom <= 0.8}
            className="w-11 h-11 grid place-items-center text-white/70 hover:text-white disabled:opacity-25 text-base font-black"
          >
            −
          </button>
          <button
            aria-label={t('quranReader.resetZoom', 'Reset zoom')}
            title={t('quranReader.resetZoom', 'Reset zoom')}
            onClick={() => changeZoom(0)}
            className={`px-1 text-[10px] font-bold tabular-nums ${zoom === 1 ? 'text-white/70' : 'text-brand-emerald'}`}
          >
            {formatLocaleNumber(Math.round(zoom * 100))}%
          </button>
          <button
            aria-label={t('quranReader.zoomIn', 'Zoom in')}
            onClick={() => changeZoom(0.1)}
            disabled={zoom >= 1.8}
            className="w-11 h-11 grid place-items-center text-white/70 hover:text-white disabled:opacity-25 text-base font-black"
          >
            ＋
          </button>
        </div>
      )}
      <button
        aria-label={
          fullscreen
            ? t('quranReader.exitFullscreen', 'Exit fullscreen')
            : t('quranReader.fullscreen', 'Fullscreen')
        }
        onClick={toggleFullscreen}
        className="w-11 h-11 rounded-full grid place-items-center border bg-brand-deep/80 backdrop-blur-md border-brand-border shadow-elev-1 text-white/70 hover:text-white"
      >
        {fullscreen ? (
          <ArrowsPointingInIcon className="w-4 h-4" />
        ) : (
          <ArrowsPointingOutIcon className="w-4 h-4" />
        )}
      </button>
    </div>
  );
}

import { useTranslation } from 'react-i18next';
import { ArrowsPointingInIcon, ArrowsPointingOutIcon } from '@heroicons/react/24/outline';
import type { QuranReaderState } from './useQuranReader.js';

/**
 * Zoom and fullscreen (what is done WITH the āyah sits under it, in
 * AyahActions). In-flow row on phones, floating top-right from sm up.
 */
export function ReaderCardControls({ reader }: { reader: QuranReaderState }) {
  const { t } = useTranslation();
  const { zoom, changeZoom, fullscreen, toggleFullscreen } = reader;
  return (
    <div
      className={`flex items-center justify-end gap-2 z-20 ${fullscreen ? 'absolute top-3 right-3 sm:top-4 sm:right-4' : 'sm:absolute sm:top-4 sm:right-4 mb-2 sm:mb-0'}`}
    >
      {/* in-app zoom — works in the card AND fullscreen (Istiak's spec) */}
      <div className="flex items-center rounded-full bg-brand-deep border border-brand-border overflow-hidden">
        <button
          aria-label={t('quranReader.zoomOut', 'Zoom out')}
          onClick={() => changeZoom(-0.1)}
          disabled={zoom <= 0.8}
          className="w-8 h-9 sm:h-10 grid place-items-center text-white/50 hover:text-white disabled:opacity-25 text-base font-black"
        >
          −
        </button>
        <button
          aria-label={t('quranReader.resetZoom', 'Reset zoom')}
          title={t('quranReader.resetZoom', 'Reset zoom')}
          onClick={() => changeZoom(0)}
          className={`px-1 text-[10px] font-bold tabular-nums ${zoom === 1 ? 'text-white/50' : 'text-brand-emerald'}`}
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          aria-label={t('quranReader.zoomIn', 'Zoom in')}
          onClick={() => changeZoom(0.1)}
          disabled={zoom >= 1.8}
          className="w-8 h-9 sm:h-10 grid place-items-center text-white/50 hover:text-white disabled:opacity-25 text-base font-black"
        >
          ＋
        </button>
      </div>
      <button
        aria-label={
          fullscreen
            ? t('quranReader.exitFullscreen', 'Exit fullscreen')
            : t('quranReader.fullscreen', 'Fullscreen')
        }
        onClick={toggleFullscreen}
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full grid place-items-center border bg-brand-deep border-brand-border shadow-elev-1 text-white/50 hover:text-white"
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

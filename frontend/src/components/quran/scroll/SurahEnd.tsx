import { useTranslation } from 'react-i18next';
import { CheckCircleIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { BTN_PRIMARY, BTN_SECONDARY } from '../../bustanStyles.js';
import { surahDisplayName } from '../../../utils/quranData.js';
import { formatLocaleNumber } from '../../../utils/localeDate.js';
import type { QuranReaderState } from '../useQuranReader.js';

/** The end of what is laid out. List: on to the next surah, or the one before;
 * Page, which flows on by itself, only ends with the Quran. */
export function SurahEnd({
  reader,
  whole,
  onNext,
}: {
  reader: QuranReaderState;
  /** Every āyāt of it was counted in this reading */
  whole: boolean;
  onNext: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { surahs, surahNo, mode, view, navigation } = reader;
  const goesOn = (mode === 'free' || mode === 'khatam') && surahNo < 114;
  const nameOf = (n: number) => {
    const meta = surahs.find((s) => s.number === n);
    // The names come from the network: before they are kept, its number
    return meta
      ? surahDisplayName(meta, i18n.language)
      : `${t('quranReader.surah')} ${formatLocaleNumber(n)}`;
  };
  return (
    <footer className="mx-5 mt-8 pt-6 border-t border-brand-border text-center space-y-4">
      {whole && (
        <p className="inline-flex items-center gap-2 text-brand-emerald text-sm font-bold">
          <CheckCircleIcon className="w-5 h-5" aria-hidden="true" />
          {t('quranReader.surahRead', { name: nameOf(surahNo) })}
        </p>
      )}
      <div className="flex gap-2.5">
        {view === 'list' && navigation.hasPrevSurah && (
          <button
            type="button"
            onClick={navigation.goPrevSurah}
            className={`${BTN_SECONDARY} flex-1 min-w-0 min-h-[56px] !px-3`}
          >
            <ChevronLeftIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 text-left">
              <span className="block text-[11px] font-normal">{t('quranReader.prevSurah')}</span>
              <span className="block truncate">{nameOf(surahNo - 1)}</span>
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={onNext}
          className={`${BTN_PRIMARY} flex-1 min-w-0 min-h-[56px] !px-3`}
        >
          {goesOn ? (
            <>
              <span className="min-w-0 text-right">
                <span className="block text-[11px] font-normal">{t('quranReader.nextSurah')}</span>
                <span className="block truncate">{nameOf(surahNo + 1)}</span>
              </span>
              <ChevronRightIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            </>
          ) : (
            t('quranReader.finish')
          )}
        </button>
      </div>
    </footer>
  );
}

import { useTranslation } from 'react-i18next';
import { BookOpenIcon } from '@heroicons/react/24/outline';
import { TAFSIRS } from '../../utils/tafsir.js';
import { TafsirText } from './TafsirText.js';
import type { QuranReaderState } from './useQuranReader.js';

/** The edition, its text and its source. Calm reading surface: warm dark ground
 * + warm ink, never pure white. In a sheet the sheet itself scrolls. */
export function TafsirPanel({
  reader,
  onClose,
  sheet = false,
}: {
  reader: QuranReaderState;
  onClose: () => void;
  sheet?: boolean;
}) {
  const { t } = useTranslation();
  const { tafsirEdition, changeTafsirEdition, tafsir, tafsirTextStyle } = reader;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <select
          aria-label={t('quranReader.tafsirEdition', 'Tafsir edition')}
          className="select select-xs flex-1 bg-brand-surface/60 border-brand-border text-white/80 rounded-lg"
          value={tafsirEdition}
          onChange={(e) => changeTafsirEdition(Number(e.target.value))}
        >
          <optgroup label={t('quranReader.tafsirEnglish', 'English')}>
            {TAFSIRS.filter((tf) => tf.language === 'en').map((tf) => (
              <option key={tf.id} value={tf.id}>
                {tf.name}
              </option>
            ))}
          </optgroup>
          <optgroup label={t('quranReader.tafsirBengali', 'বাংলা (Bengali)')}>
            {TAFSIRS.filter((tf) => tf.language === 'bn').map((tf) => (
              <option key={tf.id} value={tf.id}>
                {tf.name}
              </option>
            ))}
          </optgroup>
        </select>
        <button className="text-white/60 hover:text-white text-xs shrink-0" onClick={onClose}>
          {t('quranReader.close', 'Close')}
        </button>
      </div>

      {tafsir.isLoading ? (
        <div className="py-6 grid place-items-center">
          <span className="loading loading-spinner text-brand-emerald" />
        </div>
      ) : tafsir.isError ? (
        <p className="text-white/50 text-sm py-2">
          {t(
            'quranReader.tafsirLoadErrorLong',
            "Couldn't load this tafsir. Check your connection or try another edition."
          )}
        </p>
      ) : (
        <>
          <TafsirText
            tafsir={tafsir.data}
            style={tafsirTextStyle}
            className={sheet ? '' : 'max-h-96 overflow-y-auto pr-2'}
          />
          <p className="text-white/60 text-[11px]">
            <BookOpenIcon className="w-3.5 h-3.5 inline -mt-0.5 mr-1" aria-hidden="true" />
            {tafsir.data?.resourceName} · {t('quranReader.sourcedFromLower', 'sourced from')}{' '}
            <a className="underline" href={tafsir.data?.url} target="_blank" rel="noreferrer">
              quran.com
            </a>
            , {t('quranReader.authenticUnedited', 'authentic, unedited.')}
            <span className="mx-1.5">·</span>
            <a className="underline text-white/60 hover:text-brand-emerald" href="/feedback">
              {t('quranReader.reportReferenceIssue', 'Report a reference issue')}
            </a>
          </p>
        </>
      )}
    </div>
  );
}

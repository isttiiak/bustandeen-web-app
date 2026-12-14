import { memo, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckIcon } from '@heroicons/react/24/solid';
import { ayahWithoutBasmala, type AyahText } from '../../../utils/quranData.js';
import { formatLocaleNumber } from '../../../utils/localeDate.js';
import { AyahActions, type AyahAction } from '../AyahActions.js';
import type { ScrollSpot } from './useScrollPlace.js';

export interface ReaderTextStyle {
  arabic: CSSProperties;
  translit: CSSProperties;
  translation: CSSProperties;
}

/** The āyah's number in its ring; green once it has been counted. */
function AyahNumber({ n, counted = false }: { n: number; counted?: boolean }) {
  return (
    <span
      className={`inline-grid place-items-center align-middle min-w-7 h-7 px-1.5 mx-1.5 rounded-full border-[1.5px] font-sans text-[11px] font-bold leading-none tabular-nums transition-colors duration-500 ${
        counted
          ? 'bg-brand-emerald/20 border-brand-emerald text-brand-emerald'
          : 'border-brand-gold/60 text-brand-gold'
      }`}
    >
      {formatLocaleNumber(n)}
    </span>
  );
}

/** The āyah's words and its number, which stays on the line of the last word. */
export function AyahWords({ ayah, counted }: { ayah: AyahText; counted?: boolean }) {
  const text = ayahWithoutBasmala(ayah);
  const last = text.lastIndexOf(' ') + 1;
  return (
    <>
      {text.slice(0, last)}
      <span className="whitespace-nowrap">
        {text.slice(last)}
        <AyahNumber n={ayah.numberInSurah} counted={counted} />
      </span>
    </>
  );
}

/** One āyah of the List view: the Arabic, how it is said, what it means, and
 * its five actions. Memoised: a long surah has hundreds. */
export const AyahRow = memo(function AyahRow({
  surah,
  idx,
  ayah,
  style,
  showTranslit,
  counted,
  reciting,
  saved,
  noted,
  withTafsir,
  onAction,
}: {
  surah: number;
  idx: number;
  ayah: AyahText;
  style: ReaderTextStyle;
  showTranslit: boolean;
  counted: boolean;
  reciting: boolean;
  saved: boolean;
  noted: boolean;
  withTafsir: boolean;
  onAction: (action: AyahAction, spot: ScrollSpot) => void;
}) {
  const { t } = useTranslation();
  const n = ayah.numberInSurah;
  return (
    <article
      data-ayah={`${surah}:${idx}`}
      className={`px-5 sm:px-6 pt-5 pb-2 border-t border-brand-border/60 first:border-t-0 transition-colors duration-300 ${reciting ? 'bg-brand-emerald/15' : ''}`}
    >
      <p dir="rtl" lang="ar" className="leading-[2.1] text-reader-text" style={style.arabic}>
        <AyahWords ayah={ayah} counted={counted} />
      </p>
      {showTranslit && ayah.transliteration && (
        <p className="mt-2.5 italic leading-relaxed text-brand-gold/90" style={style.translit}>
          {ayah.transliteration}
        </p>
      )}
      {ayah.translations.map(
        (text, i) =>
          text && (
            <p
              key={i}
              className={`mt-2 leading-relaxed ${i === 0 ? 'text-white/75' : 'text-brand-info/90'}`}
              style={style.translation}
            >
              {text}
            </p>
          )
      )}
      <div className="flex items-center justify-between mt-1.5">
        <AyahActions
          reciting={reciting}
          saved={saved}
          noted={noted}
          withTafsir={withTafsir}
          onAction={(action) => onAction(action, { surah, idx })}
          ofAyah={t('quranReader.ayahN', { n: formatLocaleNumber(n) })}
        />
        {counted && (
          <span className="text-brand-emerald" title={t('quranReader.counted')}>
            <CheckIcon className="w-4 h-4" aria-hidden="true" />
            <span className="sr-only">{t('quranReader.counted')}</span>
          </span>
        )}
      </div>
    </article>
  );
});

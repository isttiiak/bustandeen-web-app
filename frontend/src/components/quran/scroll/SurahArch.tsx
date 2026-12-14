import { useTranslation } from 'react-i18next';
import { surahDisplayName, surahMeaningDisplay, type SurahMeta } from '../../../utils/quranData.js';
import { formatLocaleNumber } from '../../../utils/localeDate.js';

/** The arch a surah opens with. */
export function SurahArch({
  surah,
  meta,
  next = false,
}: {
  surah: number;
  meta: SurahMeta | undefined;
  next?: boolean;
}) {
  const { t, i18n } = useTranslation();
  return (
    <div
      className={`mx-5 rounded-arch border border-brand-border bg-hero px-4 pt-9 pb-5 text-center ${next ? 'mt-14' : 'mt-3'}`}
    >
      {meta && (
        <p dir="rtl" lang="ar" className="font-serif text-3xl leading-[1.6] text-brand-gold">
          {meta.name}
        </p>
      )}
      <h2 className="font-display text-lg font-bold text-white">
        {meta
          ? surahDisplayName(meta, i18n.language)
          : `${t('quranReader.surah')} ${formatLocaleNumber(surah)}`}
      </h2>
      {meta && (
        <p className="text-white/75 text-xs mt-0.5">
          {surahMeaningDisplay(meta, i18n.language)} · {formatLocaleNumber(meta.numberOfAyahs)}{' '}
          {t('quranReader.ayahWord')}
        </p>
      )}
    </div>
  );
}

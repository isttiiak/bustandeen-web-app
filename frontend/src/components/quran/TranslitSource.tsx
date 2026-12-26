import { useTranslation } from 'react-i18next';

/** Whose transliteration it is; shown wherever the line itself is. */
export function TranslitSource() {
  const { t } = useTranslation();
  return (
    <a className="underline" href="https://quran.com" target="_blank" rel="noreferrer">
      {t('quranReader.translitSource', 'Transliteration: Quran Foundation')}
    </a>
  );
}

import { useTranslation } from 'react-i18next';
import { isQfTranslation } from '../../utils/quranTranslationQf.js';

function QfLink({ children }: { children: string }) {
  return (
    <a className="underline" href="https://quran.com" target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

/** Whose transliteration it is; shown wherever the line itself is. */
export function TranslitSource() {
  const { t } = useTranslation();
  return <QfLink>{t('quranReader.translitSource', 'Transliteration: Quran Foundation')}</QfLink>;
}

/** Where a translation comes from, beside its translator's name. Nothing for the others:
 *  those are credited as before. */
export function TranslationSource({ editions, before }: { editions: string[]; before?: string }) {
  const { t } = useTranslation();
  if (!editions.some(isQfTranslation)) return null;
  return (
    <>
      {before}
      <QfLink>{t('quranReader.translationSource', 'Translation: Quran Foundation')}</QfLink>
    </>
  );
}

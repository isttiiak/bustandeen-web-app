import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { TafsirResult } from '../../hooks/useQuran.js';

/** A quote that is all Arabic: read from the right, also inside an English or Bangla tafsir. */
const isArabic = (text: string): boolean =>
  /\p{Script=Arabic}/u.test(text) && !/[\p{Script=Latin}\p{Script=Bengali}]/u.test(text);

/** The words of a tafsir, whole and unchanged: its paragraphs, with its headings in bold. */
export function TafsirText({
  tafsir,
  style,
  className = '',
}: {
  tafsir: TafsirResult | undefined;
  style: CSSProperties;
  className?: string;
}) {
  const { t } = useTranslation();
  if (tafsir?.available === false)
    return <p className="text-white/70 text-sm py-2">{t('quranReader.tafsirNone')}</p>;
  if (!tafsir?.text) return null;
  const headings = new Set(tafsir.headings);
  return (
    <div className={`space-y-[1em] whitespace-pre-line ${className}`} style={style}>
      {tafsir.text.split('\n\n').map((text, i) => {
        const arabic = isArabic(text) ? ({ dir: 'rtl', lang: 'ar' } as const) : {};
        return headings.has(i) ? (
          <h3 key={i} className="font-bold" {...arabic}>
            {text}
          </h3>
        ) : (
          <p key={i} {...arabic}>
            {text}
          </p>
        );
      })}
    </div>
  );
}

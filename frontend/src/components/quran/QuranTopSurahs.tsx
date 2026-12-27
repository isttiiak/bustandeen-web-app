import { useTranslation } from 'react-i18next';
import type { QuranSummary } from '../../hooks/useQuran.js';
import { formatLocaleNumber } from '../../utils/localeDate.js';
import { CARD, SECTION_TITLE } from '../bustanStyles.js';
import { Star8Icon } from '../icons/IslamicIcons.js';

/** The surahs completed most often. `topSurahs` is missing until the answer comes. */
export default function QuranTopSurahs({
  topSurahs,
  nameOf,
}: {
  topSurahs: QuranSummary['topSurahs'] | undefined;
  nameOf: (surah: number) => string;
}) {
  const { t } = useTranslation();
  const maxTop = Math.max(1, ...(topSurahs ?? []).map((t) => t.completions));
  return (
    <div className={`${CARD} p-5`}>
      <h2 className={`${SECTION_TITLE} mb-3`}>
        <Star8Icon className="w-4 h-4 text-brand-gold" aria-hidden="true" />
        {t('quranAnalytics.topSurahsTitle')}
      </h2>
      {!topSurahs ? null : topSurahs.length === 0 ? (
        <p className="text-white/60 text-xs">{t('quranAnalytics.topSurahsEmpty')}</p>
      ) : (
        <div className="space-y-1.5">
          {topSurahs.map((s, i) => (
            <div key={s.surah} className="flex items-center gap-2 text-xs">
              <span className="w-5 text-white/60 font-bold tabular-nums">{i + 1}</span>
              <span className="text-white/80 font-bold w-32 truncate">{nameOf(s.surah)}</span>
              <div className="flex-1 h-4 rounded-full bg-track overflow-hidden">
                <div
                  className="h-full rounded-full bg-data-good"
                  style={{ width: `${(s.completions / maxTop) * 100}%` }}
                />
              </div>
              <span className="text-brand-emerald font-bold w-16 text-right">
                ×{formatLocaleNumber(s.completions)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

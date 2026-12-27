import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { FlowerIcon } from '../icons/IslamicIcons.js';
import type { HomeState } from './useHomeData.js';

const ROW =
  'flex items-center gap-3 rounded-card border border-brand-pink/25 bg-brand-pink/10 hover:border-brand-pink/40 px-4 shadow-elev-1 transition-colors';

/** The pre-period heads-up and the Rayhanah days banner. In discreet mode there is neither: a
 * row that is there on some days only says as much as its words. The menu still opens the page. */
export function HomeCycleBanners({
  upcomingCycleDays,
  discreetMode,
  cycleActive,
  cycleQuestion,
}: Pick<HomeState, 'upcomingCycleDays' | 'discreetMode' | 'cycleActive' | 'cycleQuestion'>) {
  const { t } = useTranslation();
  if (discreetMode) return null;
  return (
    <>
      {/* Pre-period heads-up: predicted start within 3 days */}
      {upcomingCycleDays !== null && (
        <Link to="/cycle" className="block mb-4">
          <div className={`${ROW} py-3`}>
            <FlowerIcon className="w-6 h-6 shrink-0 text-brand-pink" />
            <div className="min-w-0">
              <p className="font-bold text-sm text-brand-pink">
                {upcomingCycleDays === 0
                  ? t('home.periodMayBegin')
                  : upcomingCycleDays > 1
                    ? t('home.periodMayBeginInPlural', { days: upcomingCycleDays })
                    : t('home.periodMayBeginIn', { days: upcomingCycleDays })}
              </p>
              <p className="text-white/50 text-xs mt-0.5">{t('home.openRayhanah')}</p>
            </div>
          </div>
        </Link>
      )}

      {/* Rayhanah days banner: female users with an active cycle */}
      {cycleActive && (
        <Link to="/cycle" className="block mb-4">
          <div className={`${ROW} py-3.5`}>
            <FlowerIcon className="w-6 h-6 shrink-0 text-brand-pink" />
            <div className="min-w-0">
              <p className="font-bold text-sm text-brand-pink">
                {t('home.rayhanahDay', { day: cycleActive.dayCount })}
              </p>
              {cycleQuestion ? (
                <p className="text-white/80 text-xs font-bold mt-1">
                  {cycleQuestion === 'lastDay'
                    ? t('home.rayhanahLastDay')
                    : t('home.rayhanahStillGoing')}
                </p>
              ) : (
                <p className="text-white/50 text-xs mt-1">{t('home.rayhanahDetail')}</p>
              )}
            </div>
          </div>
        </Link>
      )}
    </>
  );
}

import { useTranslation } from 'react-i18next';
import {
  BookOpenIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ClockIcon,
  Cog6ToothIcon,
  PauseCircleIcon,
} from '@heroicons/react/24/outline';
import { juzOf, surahDisplayName } from '../../../utils/quranData.js';
import { formatLocaleNumber } from '../../../utils/localeDate.js';
import { formatReadingTime } from '../ReaderChips.js';
import { ReaderViewSwitch } from '../ReaderViewSwitch.js';
import { useReaderBack } from '../ReaderTopBar.js';
import type { QuranReaderState } from '../useQuranReader.js';
import { PageLookBar } from './PageLookBar.js';
import type { PageLookState } from './usePageLook.js';

const ICON_BTN =
  'w-11 h-11 shrink-0 grid place-items-center rounded-control text-white/80 hover:text-white hover:bg-brand-surface';

/** Back, the surah, the views and settings; under them the place, the juz,
 * today's count and the timer. It slides away while reading on (and out of the
 * tab order with it). */
export function ScrollHeader({
  reader,
  away,
  page,
}: {
  reader: QuranReaderState;
  away: boolean;
  /** In the Page view: how it looks */
  page: PageLookState | null;
}) {
  const { t, i18n } = useTranslation();
  const {
    surahNo,
    surahMeta,
    current,
    ayat,
    idx,
    mode,
    view,
    changeView,
    jumpTo,
    openSettings,
    user,
    isDemoMode,
    countsGoal,
    todayCount,
    summary,
    readingSession,
  } = reader;
  const back = useReaderBack(mode);
  const goal = summary?.profile.dailyGoalAyat ?? 0;
  const total = formatLocaleNumber(surahMeta?.numberOfAyahs ?? ayat.length);
  const n = current?.numberInSurah ?? 0;
  const badge =
    mode === 'khatam'
      ? t('quranReader.khatamJourney')
      : mode === 'free'
        ? null
        : t('quranReader.specialSelection');
  return (
    <header
      className={`absolute inset-x-0 top-0 z-20 border-b border-brand-border/70 bg-reader-via transition-[transform,visibility] duration-300 ease-out motion-reduce:transition-none ${away ? '-translate-y-full invisible' : ''}`}
    >
      <div className="max-w-3xl mx-auto px-2">
        <div className="flex items-center gap-1 pt-1.5">
          <button
            type="button"
            aria-label={t('quranReader.goBack')}
            onClick={back}
            className={ICON_BTN}
          >
            <ChevronLeftIcon className="w-5 h-5" aria-hidden="true" />
          </button>
          <div className="flex-1 min-w-0">
            <p className="font-display font-bold text-white text-base leading-tight truncate">
              {surahMeta
                ? surahDisplayName(surahMeta, i18n.language)
                : `${t('quranReader.surah')} ${formatLocaleNumber(surahNo)}`}
            </p>
            {badge && <p className="text-brand-emerald text-[11px] font-bold truncate">{badge}</p>}
          </div>
          <ReaderViewSwitch view={view} onChange={changeView} />
          <button
            type="button"
            aria-label={t('quranSettings.title')}
            title={t('quranSettings.title')}
            onClick={openSettings}
            className={ICON_BTN}
          >
            <Cog6ToothIcon className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex items-center justify-between gap-3 px-2 text-xs text-white/75 tabular-nums whitespace-nowrap">
          <span className="flex items-center gap-2 min-w-0">
            {/* A khatam is read in order and a selection is short: no jumping there */}
            {mode === 'khatam' || mode === 'bundle' || !ayat.length ? (
              <span className="min-h-[44px] flex items-center">
                {t('quranReader.placeOf', { n: formatLocaleNumber(n), total })}
              </span>
            ) : (
              <span className="relative min-h-[44px] flex items-center gap-1 rounded-control focus-within:outline focus-within:outline-2 focus-within:outline-brand-gold">
                <span aria-hidden="true" className="font-bold text-white">
                  {t('quranReader.placeOf', { n: formatLocaleNumber(n), total })}
                </span>
                <ChevronDownIcon className="w-3 h-3" aria-hidden="true" />
                <select
                  aria-label={t('quranReader.jumpToAyah')}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  value={idx}
                  onChange={(e) => jumpTo(Number(e.target.value))}
                >
                  {ayat.map((a, i) => (
                    <option key={a.number} value={i}>
                      {formatLocaleNumber(a.numberInSurah)}
                    </option>
                  ))}
                </select>
              </span>
            )}
            <span>
              {t('quranReader.juz')} {n ? formatLocaleNumber(juzOf(surahNo, n)) : '–'}
            </span>
          </span>
          <span className="flex items-center gap-3 shrink-0">
            {!!user && countsGoal && (
              <span
                className="inline-flex items-center gap-1 font-bold text-brand-emerald"
                title={t('quranReader.todayCount', { count: todayCount })}
              >
                <BookOpenIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="sr-only">
                  {t('quranReader.todayCount', { count: todayCount })}
                </span>
                <span aria-hidden="true">
                  {formatLocaleNumber(todayCount)}
                  {goal > 0 && ` / ${formatLocaleNumber(goal)}`}
                </span>
              </span>
            )}
            {!!user && !isDemoMode && (
              <span
                className="inline-flex items-center gap-1 font-bold"
                title={
                  readingSession.isPaused
                    ? t('quranReader.timerPaused')
                    : t('quranReader.timerActive')
                }
              >
                {readingSession.isPaused ? (
                  <PauseCircleIcon className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ClockIcon className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {formatReadingTime(readingSession.activeSec)}
              </span>
            )}
          </span>
        </div>
        {page && <PageLookBar page={page} />}
      </div>
    </header>
  );
}

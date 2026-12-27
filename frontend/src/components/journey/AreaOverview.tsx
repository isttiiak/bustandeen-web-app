import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import { BookOpenIcon } from '@heroicons/react/24/outline';
import { CrescentIcon, MosqueIcon, TasbihIcon } from '../icons/IslamicIcons.js';
import { useSalatDebt, useSalatJourney } from '../../hooks/useSalatLog.js';
import { useAnalytics } from '../../hooks/useAnalytics.js';
import { useQuranSummary } from '../../hooks/useQuran.js';
import { useFastsToMakeUp } from '../../hooks/useFastsToMakeUp.js';
import { useFastingSummary } from '../../hooks/useFasting.js';
import LoadFailed from '../LoadFailed.js';
import { loadFailed, UNKNOWN, type LoadQuery } from '../../utils/loadFailed.js';
import type { StatsArea } from '../../hooks/useStatsResets.js';
import { formatDayLabel, formatLocaleNumber } from '../../utils/localeDate.js';

// One overview card per area (Journey page, and the top of each analytics
// Journey tab): the current phase since the last fresh start, like the
// Salat Journey's current-phase card.

const n = (v: number | undefined) => formatLocaleNumber(v ?? 0);

function Shell({
  area,
  Icon,
  since,
  big,
  bigLabel,
  stats,
  link,
  queries,
  failText,
}: {
  area: StatsArea;
  Icon: (p: { className?: string }) => ReactNode;
  since: string | null | undefined;
  big: string;
  bigLabel: string;
  stats: { label: string; value: string; tone?: string }[];
  /** Where the full analytics live (left out on that page's own tab). */
  link?: string;
  /** What the numbers come from, and what to say when it could not be loaded. */
  queries: readonly (LoadQuery & { isLoading: boolean })[];
  failText: string;
}) {
  const { t } = useTranslation();
  if (queries.some(loadFailed)) {
    // Four of these can stand in a row, so each names its area.
    const message = `${t(`freshStart.area.${area}`)}: ${failText}`;
    return <LoadFailed message={message} queries={queries} />;
  }
  const loading = queries.some((q) => q.isLoading);
  const body = (
    <div className="rounded-card border border-brand-emerald/30 bg-brand-emerald/10 shadow-elev-2 p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon className="w-6 h-6 shrink-0 text-brand-emerald" />
          <div className="min-w-0">
            <p className="font-display text-white font-bold text-base leading-tight">
              {t(`freshStart.area.${area}`)}
            </p>
            <p className="text-white/70 text-xs">
              {loading
                ? t('common.loading')
                : since
                  ? t('freshStart.since', { date: formatDayLabel(since) })
                  : t('freshStart.never')}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-2xl font-black text-brand-emerald tabular-nums leading-none">
            {loading ? UNKNOWN : big}
          </p>
          <p className="text-white/70 text-[10px] mt-1">{bigLabel}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {stats.map((s) => (
          <span key={s.label} className={`font-bold tabular-nums ${s.tone ?? 'text-white'}`}>
            {loading ? UNKNOWN : s.value}{' '}
            <span className="font-normal text-white/70">{s.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
  if (!link) return <section data-testid={`overview-${area}`}>{body}</section>;
  return (
    <Link to={link} className="relative block group" data-testid={`overview-${area}`}>
      {/* Not an aria-label: that would replace the card's visible text in the
          link's name. This keeps the visible text and adds the purpose first. */}
      <span className="sr-only">
        {t('journey.openAnalytics', { area: t(`freshStart.area.${area}`) })}.{' '}
      </span>
      {body}
      <ChevronRightIcon
        className="absolute right-3 bottom-3 w-4 h-4 text-white/50 group-hover:text-white"
        aria-hidden="true"
      />
    </Link>
  );
}

function SalatOverview({ link }: { link?: string }) {
  const { t } = useTranslation();
  const journey = useSalatJourney();
  const { data: phases } = journey;
  const debtQuery = useSalatDebt();
  const { data: debt } = debtQuery;
  const now = phases?.find((p) => p.to === null) ?? phases?.[0];
  return (
    <Shell
      area="salat"
      queries={[journey, debtQuery]}
      failText={t('salatAnalytics.loadError')}
      Icon={MosqueIcon}
      since={now && now.index > 0 ? now.from : null}
      big={`${n(now?.completionRate)}%`}
      bigLabel={t('journey.days', { count: now?.days ?? 0, n: n(now?.days) })}
      stats={[
        {
          label: t('salatAnalytics.onTime'),
          value: n((now?.done ?? 0) - (now?.kaza ?? 0)),
          tone: 'text-brand-emerald',
        },
        { label: t('salatAnalytics.kaza'), value: n(now?.kaza), tone: 'text-brand-gold' },
        { label: t('salatAnalytics.missed'), value: n(now?.missed), tone: 'text-data-none' },
        { label: t('journey.kazaOwed'), value: n(debt?.totalOwed), tone: 'text-brand-gold' },
      ]}
      link={link}
    />
  );
}

function ZikrOverview({ link }: { link?: string }) {
  const { t } = useTranslation();
  const query = useAnalytics(7);
  const { data } = query;
  return (
    <Shell
      area="zikr"
      queries={[query]}
      failText={t('zikrAnalytics.couldNotLoad')}
      Icon={TasbihIcon}
      since={data?.allTime.since}
      big={n(data?.allTime.totalCount)}
      bigLabel={t('journey.zikrTotal')}
      stats={[
        { label: t('journey.streak'), value: n(data?.streak.currentStreak) },
        { label: t('journey.bestStreak'), value: n(data?.streak.longestStreak) },
        { label: t('journey.bestDay'), value: n(data?.allTime.bestDay.count) },
      ]}
      link={link}
    />
  );
}

function QuranOverview({ link }: { link?: string }) {
  const { t } = useTranslation();
  const query = useQuranSummary();
  const { data } = query;
  return (
    <Shell
      area="quran"
      queries={[query]}
      failText={t('quranHabit.loadFailed')}
      Icon={BookOpenIcon}
      since={data?.since}
      big={n(data?.stats.allTimeUnits)}
      bigLabel={t('journey.ayat')}
      stats={[
        { label: t('journey.streak'), value: n(data?.streak) },
        { label: t('journey.bestStreak'), value: n(data?.bestStreak) },
        { label: t('journey.khatm'), value: n(data?.profile.khatmCount) },
      ]}
      link={link}
    />
  );
}

function FastingOverview({ link }: { link?: string }) {
  const { t } = useTranslation();
  const query = useFastingSummary();
  const { data } = query;
  const fasts = useFastsToMakeUp();
  return (
    <Shell
      area="fasting"
      queries={[query]}
      failText={t('fasting.loadFailed')}
      Icon={CrescentIcon}
      since={data?.stats.since}
      big={n(data?.stats.total)}
      bigLabel={t('journey.fasts')}
      stats={[
        { label: t('journey.voluntary'), value: n(data?.stats.voluntaryTotal) },
        { label: t('journey.monThuStreak'), value: n(data?.stats.monThuStreak) },
        { label: t('journey.qadaOwed'), value: n(fasts.owed), tone: 'text-brand-gold' },
      ]}
      link={link}
    />
  );
}

const CARDS: Record<StatsArea, (p: { link?: string }) => ReactNode> = {
  salat: SalatOverview,
  zikr: ZikrOverview,
  quran: QuranOverview,
  fasting: FastingOverview,
};

const ANALYTICS_PATH: Record<StatsArea, string> = {
  salat: '/salat/analytics',
  zikr: '/zikr/analytics',
  quran: '/quran/analytics',
  fasting: '/fasting/analytics',
};

/** The overview card of one area; `linked` adds a link to its analytics. */
export default function AreaOverview({
  area,
  linked = false,
}: {
  area: StatsArea;
  linked?: boolean;
}) {
  const Card = CARDS[area];
  return <Card link={linked ? ANALYTICS_PATH[area] : undefined} />;
}

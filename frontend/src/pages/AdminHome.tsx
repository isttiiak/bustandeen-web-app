import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  BanknotesIcon,
  ClipboardDocumentListIcon,
  EnvelopeIcon,
  InboxStackIcon,
  MoonIcon,
} from '@heroicons/react/24/outline';
import Seo from '../components/Seo.js';
import { AdminHero, OPTION_CHIP } from '../components/admin/adminParts.js';
import { CARD, OPTION_OFF, OPTION_ON } from '../components/bustanStyles.js';
import { useAdminStore } from '../store/useAdminStore.js';
import {
  useAdminQueue,
  useAdminStats,
  useDailyActivity,
  type AdminOverviewStats,
  type AdminQueueKind,
} from '../hooks/useAdminStats.js';
import { AccountDeletions } from '../components/admin/AccountDeletions.js';
import DailyActivityPanel from '../components/admin/DailyActivityPanel.js';
import { cameBackPercent, weekLabel } from '../utils/adminActivity.js';
import { auditActionLabel } from '../utils/adminAuditLabels.js';
import { howLongAgo, waitingTime } from '../utils/adminWaiting.js';
import { QueryState } from '../components/admin/QueryState.js';

function StatTile({ label, value, to }: { label: string; value: string | number; to?: string }) {
  const content = (
    <>
      <span className="block text-2xl font-bold font-display text-white">{value}</span>
      <span className="block text-xs text-white/80 mt-0.5">{label}</span>
    </>
  );
  return to ? (
    <Link to={to} className={`${CARD} block p-4 hover:border-brand-emerald/40 transition-colors`}>
      {content}
    </Link>
  ) : (
    <div className={`${CARD} p-4`}>{content}</div>
  );
}

const KINDS: Record<AdminQueueKind, { label: string; to: string; icon: typeof BanknotesIcon }> = {
  sadaqah: { label: 'Sadaqah', to: '/admin/sadaqah', icon: BanknotesIcon },
  zikr: { label: 'Zikr requests', to: '/admin/zikr-requests', icon: InboxStackIcon },
  feedback: { label: 'Feedback', to: '/admin/feedback', icon: EnvelopeIcon },
};
const WAIT = {
  new: 'bg-brand-surface text-white',
  day: 'bg-brand-gold/15 text-brand-gold',
  late: 'bg-red-400/15 text-red-400',
};
const ROW = 'grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 text-sm';
const SHOWN = 8;

/** Everything waiting for this admin, oldest first (N1). The server sends
 *  only what their role may see. */
function WaitingList({ queue }: { queue: NonNullable<ReturnType<typeof useAdminQueue>['data']> }) {
  const [only, setOnly] = useState<AdminQueueKind | 'all'>('all');
  const counts = (Object.keys(KINDS) as AdminQueueKind[]).flatMap((kind) => {
    const n = queue.counts[kind] ?? 0;
    return n > 0 ? [{ kind, n }] : [];
  });
  const total = counts.reduce((sum, c) => sum + c.n, 0);
  // The last one of the chosen kind may just have been handled.
  const picked = counts.find((c) => c.kind === only);
  const of = picked?.n ?? total;
  const rows = queue.items.filter((i) => !picked || i.kind === picked.kind).slice(0, SHOWN);

  return (
    <section className={`${CARD} overflow-hidden`} aria-labelledby="admin-waiting-title">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-4 pt-4 pb-3">
        <h2 id="admin-waiting-title" className="font-display text-lg font-bold text-white">
          Waiting for you
        </h2>
        {total > 0 && (
          <p className="text-xs text-white/80">
            {of > rows.length ? `The ${rows.length} oldest of ${of}` : 'Oldest first'}
          </p>
        )}
      </div>
      {counts.length > 1 && (
        <div className="flex flex-wrap gap-2 px-4 pb-3" role="group" aria-label="Show">
          {[{ kind: 'all' as const, n: total }, ...counts].map(({ kind, n }) => {
            const on = kind === (picked?.kind ?? 'all');
            return (
              <button
                key={kind}
                type="button"
                aria-pressed={on}
                onClick={() => setOnly(kind)}
                className={`${OPTION_CHIP} min-h-[44px] lg:min-h-0 ${on ? OPTION_ON : OPTION_OFF}`}
              >
                {kind === 'all' ? 'All' : KINDS[kind].label} {n}
              </button>
            );
          })}
        </div>
      )}
      {total === 0 ? (
        <p className="border-t border-brand-border px-4 py-5 text-sm text-white/80">
          Nothing is waiting. All caught up.
        </p>
      ) : (
        <ul>
          {rows.map((item) => {
            const { to, icon: Icon } = KINDS[item.kind];
            const wait = waitingTime(item.createdAt);
            return (
              <li key={item.id} className="border-t border-brand-border">
                <Link to={to} className={`${ROW} hover:bg-brand-surface transition-colors`}>
                  <Icon className="w-5 h-5 text-white/80" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block truncate font-bold text-white">{item.title}</span>
                    <span className="block truncate text-xs text-white/80">{item.detail}</span>
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${WAIT[wait.level]}`}
                  >
                    <span className="sr-only">Waiting for </span>
                    {wait.text}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** From the 29th of the month in Bangladesh until the record is entered (N14).
 *  Nothing is ever set by itself. */
function MoonNotice({ moon }: { moon: { hijriYear: number; monthName: string } }) {
  return (
    <Link
      to="/admin/moon-sighting"
      className={`${CARD} flex items-center gap-3 p-4 hover:border-brand-emerald/40 transition-colors`}
    >
      <MoonIcon className="w-6 h-6 shrink-0 text-brand-gold" aria-hidden="true" />
      <span className="min-w-0">
        <span className="block font-bold text-white">
          {moon.monthName} {moon.hijriYear}: enter the committee's announcement
        </span>
        <span className="block text-xs text-white/80">
          When Bangladesh's moon-sighting committee has said which day it begins.
        </span>
      </span>
    </Link>
  );
}

type RecentAction = NonNullable<AdminOverviewStats['servant']>['recentAuditLog'][number];

/** The last 5 things an admin did (E8). */
function RecentActivity({ log }: { log: RecentAction[] }) {
  return (
    <section className={`${CARD} overflow-hidden`} aria-labelledby="admin-recent-title">
      <div className="flex flex-wrap items-center justify-between gap-x-3 px-4 pt-2 pb-1">
        <h2 id="admin-recent-title" className="font-display text-lg font-bold text-white">
          Recent admin activity
        </h2>
        <Link
          to="/admin/audit-log"
          className="flex min-h-[44px] items-center text-sm font-bold text-brand-emerald hover:underline"
        >
          Open audit log
        </Link>
      </div>
      {log.length === 0 && (
        <p className="border-t border-brand-border px-4 py-5 text-sm text-white/80">Nothing yet.</p>
      )}
      <ul>
        {log.map((entry) => (
          <li
            key={`${entry.createdAt} ${entry.action}`}
            className={`${ROW} border-t border-brand-border`}
          >
            <ClipboardDocumentListIcon className="w-5 h-5 text-white/80" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block font-bold text-white">{auditActionLabel(entry.action)}</span>
              <span className="block truncate text-xs text-white/80">{entry.actorEmail}</span>
            </span>
            <span className="text-xs text-white/80 whitespace-nowrap">
              {howLongAgo(entry.createdAt)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Activity = NonNullable<AdminOverviewStats['servant']>['activity'];

/** Who uses the app (Servant only): opened it lately, came back after week
 *  one, and sign-ups per week as a bar list that also reads as a table. */
function ActivityPanel({ activity }: { activity: Activity }) {
  const { t } = useTranslation();
  const { week, month, signupsByWeek, cameBack } = activity;
  const max = Math.max(1, ...signupsByWeek);
  const percent = cameBackPercent(cameBack);
  return (
    <section className="space-y-3" aria-labelledby="admin-activity-title">
      <h2 id="admin-activity-title" className="font-display font-bold text-white">
        {t('adminHome.activityTitle', 'Who uses the app')}
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-sm:[&>:last-child]:col-span-2">
        <StatTile label={t('adminHome.activeWeek', 'In the last 7 days')} value={week} />
        <StatTile label={t('adminHome.activeMonth', 'In the last 30 days')} value={month} />
        <StatTile
          label={t(
            'adminHome.cameBack',
            'Came back after week 1 ({{returned}} of {{cohort}} who joined 8 to 35 days ago)',
            cameBack
          )}
          value={percent === null ? '–' : `${percent}%`}
        />
      </div>
      <div className={`${CARD} p-4`}>
        <h3 className="text-sm font-bold text-white mb-3">
          {t('adminHome.signupsTitle', 'Sign-ups per week')}
        </h3>
        <ul className="space-y-1.5">
          {signupsByWeek.map((n, i) => (
            <li
              key={i}
              className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-2 text-xs"
              title={`${weekLabel(i)}: ${n}`}
            >
              <span className="text-white/70">{weekLabel(i)}</span>
              <span className="h-3 rounded-full bg-brand-surface" aria-hidden="true">
                <span
                  className="block h-3 rounded-full bg-brand-emerald"
                  style={{ width: `${(n / max) * 100}%`, minWidth: n > 0 ? 4 : 0 }}
                />
              </span>
              <span className="text-white text-right tabular-nums">{n}</span>
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-white/70 mt-3">
          {t(
            'adminHome.activityNote',
            'Active means the app was opened (or zikr was logged) in that time. Staff, disabled and closed accounts are not counted.'
          )}
        </p>
      </div>
    </section>
  );
}

const summary = (queue: ReturnType<typeof useAdminQueue>['data']) => {
  const oldest = queue?.items[0];
  if (!queue) return null;
  if (!oldest) return 'Nothing is waiting.';
  const total = Object.values(queue.counts).reduce((sum, n) => sum + n, 0);
  return `${total} waiting, the oldest for ${waitingTime(oldest.createdAt).text}.`;
};

export default function AdminHome() {
  const { t } = useTranslation();
  const isServant = useAdminStore((s) => s.role === 'servant');
  const queueQuery = useAdminQueue();
  const statsQuery = useAdminStats(isServant);
  const dailyQuery = useDailyActivity(isServant);
  const numbers = statsQuery.data?.servant;
  const daily = dailyQuery.data;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <Seo
        title={t('adminHome.seoTitle', 'Admin Overview')}
        description="Internal dashboard."
        path="/admin"
        index={false}
      />
      <AdminHero
        title={t('adminHome.title', 'Admin overview')}
        subtitle={summary(queueQuery.data)}
      />

      {queueQuery.data?.moon && <MoonNotice moon={queueQuery.data.moon} />}
      <QueryState query={queueQuery} what="what is waiting" />
      {queueQuery.data && <WaitingList queue={queueQuery.data} />}

      {isServant && <QueryState query={statsQuery} what="the numbers" />}
      {isServant && numbers && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatTile
              label={t('adminHome.totalUsers', 'Total users')}
              value={numbers.totalUsers.toLocaleString()}
              to="/admin/users"
            />
            <StatTile
              label={t('adminHome.newUsers', 'New users this week')}
              value={numbers.newUsersThisWeek}
              to="/admin/users"
            />
            <StatTile
              label={t('adminHome.verifiedTotal', 'Verified donations (৳)')}
              value={numbers.totalVerifiedAmount.toLocaleString()}
              to="/admin/sadaqah"
            />
            <StatTile
              label={t('adminHome.activeToday', 'Opened the app today')}
              value={numbers.activity.today}
            />
          </div>
          <RecentActivity log={numbers.recentAuditLog} />
          <ActivityPanel activity={numbers.activity} />
          <AccountDeletions numbers={numbers.deletions} />
        </>
      )}
      {isServant && <QueryState query={dailyQuery} what="the daily activity" />}
      {isServant && daily?.days?.length ? <DailyActivityPanel series={daily} /> : null}
    </div>
  );
}

import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import AnimatedBackground from '../components/AnimatedBackground.js';
import { Copyable } from '../components/admin/CopyButton.js';
import { ArrowLeftIcon, UserCircleIcon } from '@heroicons/react/24/outline';
import Seo from '../components/Seo.js';
import { UserTimeline } from '../components/admin/UserTimeline.js';
import { AdminTitle, PILL_GOLD, PILL_RED } from '../components/admin/adminParts.js';
import { CARD } from '../components/bustanStyles.js';
import { useAdminUserDetail } from '../hooks/useAdminUsers.js';
import { QueryState } from '../components/admin/QueryState.js';
import { UserAccess } from '../components/admin/UserAccess.js';
import { daysInactive } from '../utils/adminActivity.js';
import { UserEmails } from '../components/admin/UserEmails.js';

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-white/80 text-[11px] uppercase tracking-wide">{label}</p>
      <p className="text-white text-sm font-bold mt-0.5">{value}</p>
    </div>
  );
}

export default function AdminUserDetail() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { uid = '' } = useParams<{ uid: string }>();
  // The list as it was left, with its filters.
  const { state } = useLocation() as { state: { list?: string } | null };
  const listAddress = `/admin/users${state?.list ?? ''}`;
  const query = useAdminUserDetail(uid);
  const user = query.data;
  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('adminUserDetail.seoTitle', 'User Detail')}
        description="Internal dashboard."
        path="/admin/users"
        index={false}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <Link
          to={listAddress}
          className="inline-flex items-center gap-1.5 text-white/80 text-sm hover:text-white"
        >
          <ArrowLeftIcon className="w-4 h-4" aria-hidden="true" />
          {t('adminUserDetail.back', 'Back to users')}
        </Link>

        <QueryState query={query} what="this person" />

        {user && (
          <>
            <AdminTitle
              icon={UserCircleIcon}
              title={
                user.displayName ||
                [user.firstName, user.lastName].filter(Boolean).join(' ') ||
                user.email
              }
              subtitle={user.email && <Copyable text={user.email} what="email address" />}
            >
              {(user.admin || user.disabled || user.deleteAfter) && (
                <div className="flex gap-2 mt-2">
                  {user.admin && (
                    <span
                      title={`${user.admin.role}${user.admin.active ? '' : ', inactive'}`}
                      className={`${PILL_GOLD} uppercase tracking-wide`}
                    >
                      {t('adminUserDetail.adminBadge', 'Admin')}
                    </span>
                  )}
                  {user.disabled && (
                    <span className={`${PILL_RED} uppercase tracking-wide`}>
                      {t('adminUserDetail.disabledBadge', 'Disabled')}
                    </span>
                  )}
                  {user.deleteAfter && (
                    <span className={`${PILL_RED} uppercase tracking-wide`}>Closed</span>
                  )}
                </div>
              )}
            </AdminTitle>

            <div className={`${CARD} p-4 grid grid-cols-2 sm:grid-cols-4 gap-4`}>
              <Field
                label={t('adminUserDetail.location', 'Location')}
                value={[user.city, user.country].filter(Boolean).join(', ') || '-'}
              />
              <Field
                label={t('adminUserDetail.joined', 'Joined')}
                value={new Date(user.createdAt).toLocaleDateString()}
              />
              <Field
                label={t('adminUserDetail.lastActive', 'Last active (approx.)')}
                value={`${new Date(user.lastActiveAt || user.createdAt).toLocaleDateString()} · ${t(
                  'adminUserDetail.daysAgo',
                  '{{count}} days ago',
                  { count: daysInactive(user.lastActiveAt, user.createdAt) }
                )}`}
              />
              <Field
                label={t('adminUserDetail.totalZikr', 'Lifetime zikr count')}
                value={user.totalCount.toLocaleString()}
              />
              <Field
                label={t('adminUserDetail.welcomeEmail', 'Welcome email sent')}
                value={
                  user.welcomeEmailSentAt
                    ? new Date(user.welcomeEmailSentAt).toLocaleDateString()
                    : '-'
                }
              />
              <Field
                label={t('adminUserDetail.reengagementSent', 'Re-engagement emails sent')}
                value={
                  user.reengagementEmailCount > 0
                    ? t('adminUserDetail.reengagementSentValue', '{{count}} times, last {{date}}', {
                        count: user.reengagementEmailCount,
                        date: new Date(user.reengagementEmailSentAt!).toLocaleDateString(),
                      })
                    : '-'
                }
              />
              <Field
                label="Update emails"
                value={
                  user.emailOptOutAt
                    ? `Turned off ${new Date(user.emailOptOutAt).toLocaleDateString()}`
                    : 'On'
                }
              />
              <Field
                label={t('adminUserDetail.uid', 'UID')}
                value={
                  <span className="font-mono text-xs">
                    <Copyable text={user.uid} what="user ID" />
                  </span>
                }
              />
            </div>

            <UserTimeline uid={uid} />

            <section className="space-y-3">
              <h2 className="font-bold text-sm uppercase tracking-widest text-white/80">
                {t('adminUserDetail.actions', 'Actions')}
              </h2>
              <UserEmails user={user} />
              <UserAccess user={user} onDeleted={() => navigate(listAddress)} />
            </section>
          </>
        )}
      </div>
    </AnimatedBackground>
  );
}

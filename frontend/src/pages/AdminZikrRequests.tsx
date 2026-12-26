import { useTranslation } from 'react-i18next';
import AnimatedBackground from '../components/AnimatedBackground.js';
import { OPTION_OFF, OPTION_ON } from '../components/bustanStyles.js';
import { AdminTitle, OPTION_CHIP } from '../components/admin/adminParts.js';
import { InboxStackIcon } from '@heroicons/react/24/outline';
import Seo from '../components/Seo.js';
import { useAdminStore } from '../store/useAdminStore.js';
import { useAdminZikrRequests } from '../hooks/useAdminZikr.js';
import { QueryState } from '../components/admin/QueryState.js';
import { OneEntryNote } from '../components/admin/OneEntryNote.js';
import { useListFilters } from '../hooks/useListFilters.js';
import { AdminPager } from '../components/admin/AdminPager.js';
import { ZikrLibrary } from '../components/admin/ZikrLibrary.js';
import { ZikrRequestCard } from '../components/admin/ZikrRequestCard.js';

const FILTERS = {
  status: ['pending', 'approved', 'rejected', 'all'],
  // One request, from a link in the audit log.
  id: /^[a-f0-9]{24}$/,
} as const;

export default function AdminZikrRequests() {
  const { t } = useTranslation();
  const isServant = useAdminStore((s) => s.role) === 'servant';
  const { filters, page, setFilters, setPage } = useListFilters(FILTERS);
  const { id } = filters;
  const filter = id ? 'all' : filters.status;
  const query = useAdminZikrRequests(filter === 'all' ? undefined : filter, page, id);
  const data = query.data;

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('adminZikr.seoTitle', 'Zikr Requests Admin')}
        description="Internal dashboard."
        path="/admin/zikr-requests"
        index={false}
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <AdminTitle
          icon={InboxStackIcon}
          title={t('adminZikr.title', 'Zikr requests')}
          subtitle={t('adminZikr.subtitle', 'Approve or reject what people suggest.')}
        />

        {id ? (
          <OneEntryNote what="request" onShowAll={() => setFilters({ id: '' })} />
        ) : (
          <div className="flex flex-wrap gap-2">
            {FILTERS.status.map((s) => (
              <button
                key={s}
                onClick={() => setFilters({ status: s })}
                aria-pressed={filter === s}
                className={`${OPTION_CHIP} ${filter === s ? OPTION_ON : OPTION_OFF}`}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-3">
          <QueryState
            query={query}
            what="the requests"
            empty={data?.requests.length === 0 && t('adminZikr.empty', 'Nothing here.')}
          />
          {data?.requests.map((r) => (
            <ZikrRequestCard key={r._id} request={r} />
          ))}
        </div>

        <AdminPager page={page} total={data?.total} limit={data?.limit ?? 50} onPage={setPage} />

        {isServant && <ZikrLibrary />}
      </div>
    </AnimatedBackground>
  );
}

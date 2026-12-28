import { EnvelopeIcon } from '@heroicons/react/24/outline';
import { useTranslation } from 'react-i18next';
import AnimatedBackground from '../components/AnimatedBackground.js';
import { OPTION_OFF, OPTION_ON } from '../components/bustanStyles.js';
import { ADMIN_INPUT_SM, AdminTitle, OPTION_CHIP } from '../components/admin/adminParts.js';
import Seo from '../components/Seo.js';
import { useAdminDraft } from '../store/useAdminDraftStore.js';
import { defaultFeedbackSort, useAdminFeedback } from '../hooks/useAdminFeedback.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import { useListFilters } from '../hooks/useListFilters.js';
import { AdminPager } from '../components/admin/AdminPager.js';
import { Choice } from '../components/admin/Choice.js';
import { FeedbackCard } from '../components/admin/FeedbackCard.js';
import { OneEntryNote } from '../components/admin/OneEntryNote.js';
import { QueryState } from '../components/admin/QueryState.js';

const PAGE_SIZE = 50;
const FILTERS = {
  status: ['open', 'replied', 'archived', 'all'],
  // Left out: the order that suits the status.
  sort: ['', 'newest', 'oldest'],
  type: ['', 'feedback', 'contact', 'language', 'calendar'],
  // One message, from a link in the audit log.
  id: /^[a-f0-9]{24}$/,
} as const;
const TYPES = [
  ['', 'Every type'],
  ['feedback', 'Feedback'],
  ['contact', 'Contact'],
  ['language', 'Language request'],
  ['calendar', 'Calendar request'],
] as const;

export default function AdminFeedback() {
  const { t } = useTranslation();
  const { filters, page, setFilters, setPage } = useListFilters(FILTERS);
  // Often a name or an address, so it stays in memory.
  const [search, setSearch] = useAdminDraft('feedback-search', '');
  const settled = useDebouncedValue(search.trim());
  const { id } = filters;
  const status = id ? 'all' : filters.status;
  const sort = filters.sort || defaultFeedbackSort(status);
  const query = useAdminFeedback(
    id ? { status, id } : { status, sort, type: filters.type, search: settled },
    page,
    PAGE_SIZE
  );
  const data = query.data;

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('adminFeedback.seoTitle', 'Feedback Inbox')}
        description="Internal dashboard."
        path="/admin/feedback"
        index={false}
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <AdminTitle
          icon={EnvelopeIcon}
          title={t('adminFeedback.title', 'Feedback')}
          subtitle={t('adminFeedback.subtitle', 'Read and answer messages.')}
        />

        {id ? (
          <OneEntryNote what="message" onShowAll={() => setFilters({ id: '' })} />
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {FILTERS.status.map((s) => (
                <button
                  key={s}
                  onClick={() => setFilters({ status: s, sort: '' })}
                  aria-pressed={status === s}
                  className={`${OPTION_CHIP} capitalize ${status === s ? OPTION_ON : OPTION_OFF}`}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  if (page > 1) setPage(1);
                }}
                placeholder="Name, email or words…"
                aria-label="Search the messages"
                className={`${ADMIN_INPUT_SM} w-full max-w-xs`}
              />
              <Choice
                label="Type"
                value={filters.type}
                options={TYPES}
                onChange={(type) => setFilters({ type })}
              />
              <button
                onClick={() => setFilters({ sort: sort === 'oldest' ? 'newest' : 'oldest' })}
                aria-pressed={sort === 'oldest'}
                className={`${OPTION_CHIP} ${sort === 'oldest' ? OPTION_ON : OPTION_OFF}`}
              >
                {t('adminFeedback.oldestFirst', 'Oldest first')}
              </button>
            </div>
            <p role="status" className="text-white/70 text-xs">
              {query.isPlaceholderData
                ? 'Searching…'
                : data && `${data.total} message${data.total === 1 ? '' : 's'}`}
            </p>
          </div>
        )}

        <div className="space-y-3">
          <QueryState
            query={query}
            what="the messages"
            empty={data?.messages.length === 0 && t('adminZikr.empty', 'Nothing here.')}
          />
          {data?.messages.map((m) => (
            <FeedbackCard key={m._id} message={m} moreOpen={data?.moreOpen?.[m._id]} />
          ))}
        </div>

        <AdminPager page={page} total={data?.total} limit={PAGE_SIZE} onPage={setPage} />
      </div>
    </AnimatedBackground>
  );
}

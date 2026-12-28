import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import AnimatedBackground from '../components/AnimatedBackground.js';
import { Copyable } from '../components/admin/CopyButton.js';
import { ClipboardDocumentListIcon } from '@heroicons/react/24/outline';
import Seo from '../components/Seo.js';
import { ADMIN_INPUT_SM, AdminTitle, BTN_SMALL } from '../components/admin/adminParts.js';
import { AdminTable } from '../components/admin/AdminTable.js';
import { useAdminDraft } from '../store/useAdminDraftStore.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import { useListFilters } from '../hooks/useListFilters.js';
import { useAdminAuditLog, type AdminAuditLogEntry } from '../hooks/useAdminAudit.js';
import { dayStartIso } from '../utils/listAddress.js';
import { Choice, FILTER_LABEL } from '../components/admin/Choice.js';
import { auditActionLabel, auditActions, auditTargetLink } from '../utils/adminAuditLabels.js';
import { auditDetails } from '../utils/adminAuditDetails.js';
import { ExportButton } from '../components/admin/ExportButton.js';
import { QueryState } from '../components/admin/QueryState.js';
import { AdminPager } from '../components/admin/AdminPager.js';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const FILTERS = {
  area: ['', 'sadaqah', 'zikr', 'users', 'accounts', 'messages', 'broadcast', 'references'],
  action: /^[a-zA-Z]+\.[a-zA-Z]+$/,
  from: DAY,
  to: DAY,
} as const;

const AREAS = [
  ['', 'All areas'],
  ['sadaqah', 'Sadaqah'],
  ['zikr', 'Zikr requests and library'],
  ['users', 'Users'],
  ['accounts', 'Admin accounts'],
  ['messages', 'Feedback, mailbox and emails'],
  ['broadcast', 'Announcements and moon sighting'],
  ['references', 'Reference checks'],
] as const;

const COLUMNS = ['When', 'Actor', 'Action', 'Target', 'Details'].map((label) => ({ label }));

/** What was acted on, as a link when it can still be opened. */
function Target({ entry }: { entry: AdminAuditLogEntry }) {
  const kind = entry.targetType.replace(/([a-z])([A-Z])/g, '$1 $2');
  const text = `${kind} #${entry.targetId.slice(-6)}`;
  const to = auditTargetLink(entry);
  if (!to) return text;
  return (
    <Link to={to} className="underline underline-offset-2 hover:text-white">
      {text}
    </Link>
  );
}

function Details({ lines }: { lines: string[] }) {
  if (lines.length === 0) return '-';
  return lines.map((line, i) => (
    <span key={i} className="block">
      {line}
    </span>
  ));
}

export default function AdminAuditLog() {
  const { t } = useTranslation();
  // Part of someone's email address, so it stays in memory.
  const [actor, setActor] = useAdminDraft('audit-actor', '');
  const { filters, page, setFilters, setPage } = useListFilters(FILTERS);
  const { area } = filters;
  const limit = 50;
  const actions = auditActions(area);
  const shown = {
    actor: useDebouncedValue(actor.trim()),
    area,
    action: filters.action,
    from: dayStartIso(filters.from),
    before: dayStartIso(filters.to, 1),
  };
  const query = useAdminAuditLog(shown, page, limit);
  const data = query.data;

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('adminAuditLog.seoTitle', 'Audit Log')}
        description="Internal dashboard."
        path="/admin/audit-log"
        index={false}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <AdminTitle
          icon={ClipboardDocumentListIcon}
          title={t('adminAuditLog.title', 'Audit log')}
          subtitle={t(
            'adminAuditLog.subtitle',
            'What every admin did, and when. Sign-ins are kept for 90 days.'
          )}
        />

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-end gap-2">
          <input
            value={actor}
            onChange={(e) => {
              setActor(e.target.value);
              if (page > 1) setPage(1);
            }}
            placeholder={t('adminAuditLog.filterPlaceholder', 'Filter by admin email…')}
            aria-label={t('adminAuditLog.filterPlaceholder', 'Filter by admin email…')}
            className={`${ADMIN_INPUT_SM} col-span-2 w-full sm:max-w-xs`}
          />
          <Choice
            label="Area"
            value={area}
            options={AREAS}
            onChange={(next) =>
              setFilters({
                area: next,
                // Keep the action only if this area has it.
                action: auditActions(next).some(([a]) => a === filters.action)
                  ? filters.action
                  : '',
              })
            }
          />
          <Choice
            label="Action"
            value={filters.action}
            options={[['', 'Every action'], ...actions]}
            onChange={(action) => setFilters({ action })}
          />
          <label className={FILTER_LABEL}>
            From
            <input
              type="date"
              value={filters.from}
              max={filters.to || undefined}
              onChange={(e) => setFilters({ from: e.target.value })}
              className={`${ADMIN_INPUT_SM} w-full`}
            />
          </label>
          <label className={FILTER_LABEL}>
            Until
            <input
              type="date"
              value={filters.to}
              min={filters.from || undefined}
              onChange={(e) => setFilters({ to: e.target.value })}
              className={`${ADMIN_INPUT_SM} w-full`}
            />
          </label>
          {(actor || area || filters.action || filters.from || filters.to) && (
            <button
              type="button"
              onClick={() => {
                setActor('');
                setFilters({ area: '', action: '', from: '', to: '' });
              }}
              className={BTN_SMALL}
            >
              Clear filters
            </button>
          )}
          <ExportButton what="audit-log" filters={shown} search={shown.actor} />
        </div>

        <div className="rounded-card border border-brand-border bg-brand-deep shadow-elev-2 overflow-hidden">
          <AdminTable label="Audit log" columns={COLUMNS}>
            <QueryState
              query={query}
              what="the audit log"
              colSpan={5}
              empty={
                data?.entries.length === 0 &&
                t('adminAuditLog.empty', 'No admin actions recorded yet.')
              }
            />
            {data?.entries.map((e) => (
              <tr key={e._id} className="border-b border-brand-border/60 last:border-0">
                <td className="px-3 py-2 text-white/70 whitespace-nowrap">
                  {new Date(e.createdAt).toLocaleString()}
                </td>
                <td data-label="Actor" className="px-3 py-2 text-white/80">
                  <Copyable text={e.actorEmail} what="email address" />
                  <span
                    className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                      e.actorRole === 'servant'
                        ? 'bg-brand-gold/15 text-brand-gold'
                        : 'bg-brand-emerald/15 text-brand-emerald'
                    }`}
                  >
                    {e.actorRole}
                  </span>
                </td>
                <td data-label="Action" className="px-3 py-2 text-white/70">
                  {auditActionLabel(e.action)}
                </td>
                <td
                  data-label="Target"
                  className="px-3 py-2 text-white/70 font-mono text-xs"
                  title={`${e.targetType}#${e.targetId}`}
                >
                  <Copyable text={e.targetId} what="full ID">
                    <Target entry={e} />
                  </Copyable>
                </td>
                <td
                  data-label="Details"
                  className="px-3 py-2 text-white/70 text-xs max-w-xs break-words"
                >
                  <Details lines={auditDetails(e.metadata)} />
                </td>
              </tr>
            ))}
          </AdminTable>
        </div>

        <AdminPager page={page} total={data?.total} limit={limit} onPage={setPage} />
      </div>
    </AnimatedBackground>
  );
}

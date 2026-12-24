import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import AnimatedBackground from '../components/AnimatedBackground.js';
import { ClipboardDocumentListIcon } from '@heroicons/react/24/outline';
import Seo from '../components/Seo.js';
import { ADMIN_INPUT_SM, AdminTitle, TableScroll } from '../components/admin/adminParts.js';
import { useAdminAuditLog, type AuditArea } from '../hooks/useAdminAudit.js';
import { auditActionLabel } from '../utils/adminAuditLabels.js';
import { auditDetails } from '../utils/adminAuditDetails.js';
import { QueryState } from '../components/admin/QueryState.js';
import { AdminPager } from '../components/admin/AdminPager.js';

const AREAS: { value: AuditArea; label: string }[] = [
  { value: '', label: 'All areas' },
  { value: 'sadaqah', label: 'Sadaqah' },
  { value: 'zikr', label: 'Zikr requests and library' },
  { value: 'users', label: 'Users' },
  { value: 'accounts', label: 'Admin accounts' },
  { value: 'messages', label: 'Feedback, mailbox and emails' },
  { value: 'broadcast', label: 'Announcements and moon sighting' },
  { value: 'references', label: 'Reference checks' },
];

export default function AdminAuditLog() {
  const { t } = useTranslation();
  const [actor, setActor] = useState('');
  const [area, setArea] = useState<AuditArea>('');
  const [page, setPage] = useState(1);
  const limit = 50;
  const query = useAdminAuditLog(actor, page, limit, area);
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

        <div className="flex flex-wrap gap-2">
          <input
            value={actor}
            onChange={(e) => {
              setActor(e.target.value);
              setPage(1);
            }}
            placeholder={t('adminAuditLog.filterPlaceholder', 'Filter by admin email…')}
            aria-label={t('adminAuditLog.filterPlaceholder', 'Filter by admin email…')}
            className={`${ADMIN_INPUT_SM} w-full max-w-xs`}
          />
          <select
            value={area}
            onChange={(e) => {
              setArea(e.target.value as AuditArea);
              setPage(1);
            }}
            aria-label={t('adminAuditLog.areaFilter', 'Filter by area')}
            className={ADMIN_INPUT_SM}
          >
            {AREAS.map((a) => (
              <option key={a.value} value={a.value}>
                {t(`adminAuditLog.area_${a.value || 'all'}`, a.label)}
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-card border border-brand-border bg-brand-deep shadow-elev-2 overflow-hidden">
          <TableScroll label="Audit log">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-white/70 text-xs uppercase tracking-wide border-b border-brand-border">
                  <th className="px-3 py-2">{t('adminAuditLog.colWhen', 'When')}</th>
                  <th className="px-3 py-2">{t('adminAuditLog.colActor', 'Actor')}</th>
                  <th className="px-3 py-2">{t('adminAuditLog.colAction', 'Action')}</th>
                  <th className="px-3 py-2">{t('adminAuditLog.colTarget', 'Target')}</th>
                  <th className="px-3 py-2">{t('adminAuditLog.colDetails', 'Details')}</th>
                </tr>
              </thead>
              <tbody>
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
                    <td className="px-3 py-2 text-white/80">
                      {e.actorEmail}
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
                    <td className="px-3 py-2 text-white/70">{auditActionLabel(e.action)}</td>
                    <td
                      className="px-3 py-2 text-white/70 font-mono text-xs"
                      title={`${e.targetType}#${e.targetId}`}
                    >
                      {e.targetType}#{e.targetId.slice(-6)}
                    </td>
                    <td className="px-3 py-2 text-white/70 text-xs max-w-xs break-words">
                      {auditDetails(e.metadata)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        </div>

        <AdminPager page={page} total={data?.total} limit={limit} onPage={setPage} />
      </div>
    </AnimatedBackground>
  );
}

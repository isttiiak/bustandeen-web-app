import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CARD } from '../../bustanStyles.js';
import { ADMIN_INPUT_SM, BTN_SMALL } from '../adminParts.js';
import { OneEntryNote } from '../OneEntryNote.js';
import { useAdminDraft } from '../../../store/useAdminDraftStore.js';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue.js';
import { focusField } from '../../../utils/focusField.js';
import { AdminTable } from '../AdminTable.js';
import { Copyable } from '../CopyButton.js';
import { useListFilters } from '../../../hooks/useListFilters.js';
import { askAdmin } from '../../../store/useAdminConfirmStore.js';
import DonationStatusBadge from '../../DonationStatusBadge.js';
import { useSadaqahStats } from '../../../hooks/useSadaqah.js';
import {
  useAllDonations,
  useDeleteDonation,
  useDownloadReceipt,
  usePendingDonations,
  useReopenDonation,
} from '../../../hooks/useAdminSadaqah.js';
import type { StatementMatches } from '../../../utils/statement.js';
import type { Donation, DonationStatus } from '../../../types/api.js';
import { ExportButton } from '../ExportButton.js';
import { PendingCard } from './PendingCard.js';
import { StatementMatch } from './StatementMatch.js';
import { donorLabel, pendingCardId } from './adminSadaqahUtils.js';
import { QueryState } from '../QueryState.js';
import { AdminPager } from '../AdminPager.js';

const FILTERS = {
  status: ['all', 'pending', 'verified', 'rejected'],
  // One donation, from a link in the audit log.
  id: /^[a-f0-9]{24}$/,
} as const;

function isThisMonth(iso: string | null): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

export function SubmissionsTab({ isServant }: { isServant: boolean }) {
  const { t } = useTranslation();
  const statsQuery = useSadaqahStats();
  const stats = statsQuery.data;
  const pendingQuery = usePendingDonations();
  const pending = pendingQuery.data;
  const recentQuery = useAllDonations({ status: 'verified' }, 1, 100);

  const { filters, page, setFilters, setPage } = useListFilters(FILTERS);
  const filterStatus = filters.status;
  const { id } = filters;
  // Names, addresses and phone numbers, so what is typed stays in memory.
  const [search, setSearch] = useAdminDraft('donation-search', '');
  const settled = useDebouncedValue(search.trim());
  const allQuery = useAllDonations(
    id ? { id } : { ...(filterStatus === 'all' ? {} : { status: filterStatus }), search: settled },
    page
  );
  const allResult = allQuery.data;
  const deleteDonation = useDeleteDonation();
  const reopenDonation = useReopenDonation();
  const downloadReceipt = useDownloadReceipt();
  const what = (d: Donation) => `${d.amount.toLocaleString()} BDT from ${donorLabel(d)}`;
  const askToReopen = async (d: Donation) => {
    const yes = await askAdmin({
      title: 'Reopen this donation?',
      message: `${what(d)} goes back to pending. No email is sent.`,
      confirmLabel: 'Reopen',
    });
    if (yes) reopenDonation.mutate(d._id);
  };
  const askToDelete = async (d: Donation) => {
    const yes = await askAdmin({
      title: 'Delete this donation?',
      message: `${what(d)} (${d.transactionId}) is deleted for good. This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (yes) deleteDonation.mutate(d._id);
  };

  const [matches, setMatches] = useState<StatementMatches | null>(null);

  const verifiedThisMonth = recentQuery.data?.donations.filter((d) =>
    isThisMonth(d.verifiedAt)
  ).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-3">
        <div className={`${CARD} p-4 text-center`}>
          <p className="text-white text-lg sm:text-2xl font-bold">{pending?.length ?? '-'}</p>
          <p className="text-white/70 text-xs mt-1">{t('adminSadaqah.statPending', 'Pending')}</p>
        </div>
        <div className={`${CARD} p-4 text-center`}>
          <p className="text-white text-lg sm:text-2xl font-bold">{verifiedThisMonth ?? '-'}</p>
          <p className="text-white/70 text-xs mt-1">
            {t('adminSadaqah.statThisMonth', 'Verified this month')}
          </p>
        </div>
        <div className={`${CARD} p-4 text-center`}>
          <p className="text-white text-lg sm:text-2xl font-bold">
            {stats?.totalVerifiedAmount.toLocaleString() ?? '-'}
          </p>
          <p className="text-white/70 text-xs mt-1">
            {t('adminSadaqah.statLifetime', 'Lifetime BDT')}
          </p>
        </div>
      </div>

      {recentQuery.isError ? (
        <QueryState query={recentQuery} what="this month's number" />
      ) : (
        statsQuery.isError && <QueryState query={statsQuery} what="the lifetime total" />
      )}

      <section className="space-y-3">
        <h2 className="text-white font-bold text-sm uppercase tracking-widest text-brand-gold">
          {t('adminSadaqah.pendingQueue', 'Pending queue')}
        </h2>
        <QueryState
          query={pendingQuery}
          what="the pending donations"
          empty={
            pending?.length === 0 && t('adminSadaqah.noPending', 'Nothing waiting. All caught up.')
          }
        />
        {!!pending?.length && <StatementMatch pending={pending} onMatches={setMatches} />}
        <div className="grid lg:grid-cols-2 gap-3">
          {pending?.map((d) => (
            <PendingCard key={d._id} donation={d} match={matches?.get(d._id)} />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-white font-bold text-sm uppercase tracking-widest text-white/70">
            {t('adminSadaqah.allSubmissions', 'All submissions')}
          </h2>
          {id ? (
            <OneEntryNote what="donation" onShowAll={() => setFilters({ id: '' })} />
          ) : (
            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  if (page > 1) setPage(1);
                }}
                placeholder="Trx ID, name, email or phone…"
                aria-label="Search the submissions"
                className={`${ADMIN_INPUT_SM} w-64 max-w-full`}
              />
              <select
                value={filterStatus}
                aria-label="Filter by status"
                onChange={(e) => {
                  setFilters({ status: e.target.value as DonationStatus | 'all' });
                }}
                className={ADMIN_INPUT_SM}
              >
                <option value="all">{t('adminSadaqah.filterAll', 'All')}</option>
                <option value="pending">{t('adminSadaqah.statusPending', 'Pending')}</option>
                <option value="verified">{t('adminSadaqah.statusVerified', 'Verified')}</option>
                <option value="rejected">{t('adminSadaqah.statusRejected', 'Rejected')}</option>
              </select>
              {isServant && (
                <ExportButton
                  what="donations"
                  filters={{ status: filterStatus === 'all' ? undefined : filterStatus }}
                  search={settled}
                />
              )}
            </div>
          )}
        </div>
        <p role="status" className="text-xs text-white/70">
          {allQuery.isPlaceholderData
            ? 'Searching…'
            : allResult && `${allResult.total} submission${allResult.total === 1 ? '' : 's'}`}
        </p>

        <div className={`${CARD} overflow-hidden`}>
          <AdminTable
            label="Submissions"
            columns={[
              { label: 'Date' },
              { label: 'Donor' },
              { label: 'Amount', right: true },
              { label: 'Trx ID' },
              { label: 'Status' },
              { label: 'Handled by' },
              ...(isServant ? [{}] : []),
            ]}
          >
            <QueryState
              query={allQuery}
              what="the submissions"
              colSpan={isServant ? 7 : 6}
              empty={allResult?.donations.length === 0 && 'Nothing here.'}
            />
            {allResult?.donations.map((d) => (
              <tr key={d._id} className="border-b border-brand-border/60 last:border-0">
                <td className="px-3 py-2 text-white/70 whitespace-nowrap">
                  {d.createdAt.slice(0, 10)}
                </td>
                <td data-label="Donor" className="px-3 py-2 text-white/80 truncate max-w-[160px]">
                  {donorLabel(d)}
                </td>
                <td
                  data-label="Amount"
                  className="px-3 py-2 text-white text-right font-bold whitespace-nowrap"
                >
                  {d.amount.toLocaleString()}
                </td>
                <td data-label="Trx ID" className="px-3 py-2 text-white/70 font-mono text-xs">
                  <Copyable text={d.transactionId} what="transaction ID" />
                </td>
                <td data-label="Status" className="px-3 py-2">
                  <DonationStatusBadge status={d.status} />
                  {pending?.some((p) => p._id === d._id) && (
                    <button
                      onClick={() => focusField(document.getElementById(pendingCardId(d._id)))}
                      className={`${BTN_SMALL} ml-2`}
                    >
                      Review
                    </button>
                  )}
                </td>
                <td
                  data-label="Handled by"
                  className="px-3 py-2 text-white/70 text-xs max-w-[220px]"
                >
                  <span className="truncate">{d.verifiedBy ?? '-'}</span>
                  {d.status === 'verified' && (
                    <button
                      onClick={() => downloadReceipt.mutate(d._id)}
                      disabled={downloadReceipt.isPending}
                      title={t('adminSadaqah.downloadReceipt', 'Download the signed receipt PDF')}
                      className="ml-2 text-brand-emerald hover:underline disabled:opacity-40"
                    >
                      {t('adminSadaqah.receiptPdf', 'Receipt PDF')}
                    </button>
                  )}
                </td>
                {isServant && (
                  <td className="px-3 py-2 text-right whitespace-nowrap">
                    {d.status !== 'pending' && (
                      <button
                        onClick={() => askToReopen(d)}
                        disabled={reopenDonation.isPending}
                        title={t(
                          'adminSadaqah.reopenHint',
                          'Back to pending, for a decision taken by mistake. No email is sent.'
                        )}
                        className="mr-3 text-white/70 hover:text-white text-xs"
                      >
                        {t('adminSadaqah.reopen', 'Reopen')}
                      </button>
                    )}
                    <button
                      onClick={() => askToDelete(d)}
                      disabled={deleteDonation.isPending}
                      title={t('adminSadaqah.deleteEntry', 'Permanently delete this entry')}
                      className="text-white/70 hover:text-red-400 text-xs"
                    >
                      {t('adminSadaqah.delete', 'Delete')}
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </AdminTable>
        </div>

        {allResult && (
          <AdminPager
            page={page}
            total={allResult.total}
            limit={allResult.limit}
            onPage={setPage}
          />
        )}
      </section>
    </div>
  );
}

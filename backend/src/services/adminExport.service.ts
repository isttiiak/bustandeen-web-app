import AdminAuditLog from '../models/AdminAuditLog.js';
import Donation from '../models/Donation.js';
import SadaqahExpense from '../models/SadaqahExpense.js';
import { csvTime, toCsv } from '../utils/csv.js';
import { auditLogQuery, type AuditLogFilter } from './adminAudit.service.js';
import { donationQuery, type DonationListFilter } from './sadaqah.service.js';

/** Vercel answers with at most 4.5 MB; the newest rows come first. */
const EXPORT_MAX = 10_000;

export interface CsvExport {
  csv: string;
  rows: number;
  /** There are more than EXPORT_MAX: the file has only the newest. */
  cut: boolean;
}

const file = <T>(head: string[], found: T[], row: (item: T) => unknown[]): CsvExport => {
  const kept = found.slice(0, EXPORT_MAX);
  return {
    csv: toCsv([head, ...kept.map(row)]),
    rows: kept.length,
    cut: found.length > EXPORT_MAX,
  };
};

/** The donations of the list's filters. The donor's message is left out: it
 *  is often a personal dua, and no account needs it. */
export const exportDonations = async (filter: DonationListFilter): Promise<CsvExport> =>
  file(
    [
      'Submitted (Bangladesh time)',
      'Status',
      'Amount (BDT)',
      'Method',
      'Transaction ID',
      'Transaction date',
      'Donor',
      'On behalf of',
      'Asked to be anonymous',
      'Email',
      'Phone',
      'Decided (Bangladesh time)',
      'Decided by',
    ],
    await Donation.find(donationQuery(filter))
      .sort({ createdAt: -1 })
      .limit(EXPORT_MAX + 1)
      .lean(),
    (d) => [
      csvTime(d.createdAt),
      d.status,
      d.amount,
      d.paymentMethod,
      d.transactionId,
      d.transactionDate.toISOString().slice(0, 10),
      d.donorName,
      d.onBehalfOf,
      d.isAnonymous ? 'yes' : 'no',
      d.email,
      d.phone,
      csvTime(d.verifiedAt),
      d.verifiedBy,
    ]
  );

export const exportExpenses = async (): Promise<CsvExport> =>
  file(
    ['Date', 'Amount (BDT)', 'Description', 'Recorded by', 'Recorded (Bangladesh time)'],
    await SadaqahExpense.find()
      .sort({ date: -1 })
      .limit(EXPORT_MAX + 1)
      .lean(),
    (e) => [
      e.date.toISOString().slice(0, 10),
      e.amount,
      e.description,
      e.createdBy,
      csvTime(e.createdAt),
    ]
  );

export const exportAuditLog = async (filter: AuditLogFilter): Promise<CsvExport> =>
  file(
    ['When (Bangladesh time)', 'Admin', 'Role', 'Action', 'Target', 'Target ID', 'Details'],
    await AdminAuditLog.find(auditLogQuery(filter))
      .sort({ createdAt: -1 })
      .limit(EXPORT_MAX + 1)
      .lean(),
    (e) => [
      csvTime(e.createdAt),
      e.actorEmail,
      e.actorRole,
      e.action,
      e.targetType,
      e.targetId,
      e.metadata ? JSON.stringify(e.metadata) : '',
    ]
  );

import { DOMAIN_LABELS, STATUS_LABELS } from './adminAuditLabels.js';

/** Longest value shown in the audit log's Details column before it is cut. */
export const AUDIT_DETAIL_MAX = 120;

const KEY_LABELS = new Map(
  Object.entries({
    ansarDomain: 'Area',
    backupCodesLeft: 'Backup codes left',
    before: 'Was',
    after: 'Now',
    firebase: 'Login',
    from: 'Was',
    description: 'For',
    digest: 'Daily email',
    newDonation: 'Email for a new donation',
    opsAlerts: 'Email when something is broken',
    hijriMonth: 'Hijri month',
    hijriYear: 'Hijri year',
    startDate: 'Starts',
  })
);
/** Facts that are a sentence on their own when true. */
const FLAGS = new Map(
  Object.entries({
    emailFailed: 'The email did not go out',
    usedBackupCode: 'With a backup code',
  })
);

/** "backupCodesLeft" as "Backup codes left". */
const inWords = (key: string): string => {
  const words = key.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const show = (key: string, v: unknown): string => {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'boolean') return v ? 'yes' : 'no';
  if (key === 'amount' && typeof v === 'number') return `${v.toLocaleString('en')} BDT`;
  if (key === 'ansarDomain' || key === 'domain') return DOMAIN_LABELS[String(v)] ?? String(v);
  if (typeof v === 'string') {
    if (key === 'status' || key === 'from') return STATUS_LABELS[v] ?? v;
    return v;
  }
  if (Array.isArray(v)) return v.map((item) => show('', item)).join(', ');
  // A small record, such as a reference check: its values say enough.
  if (typeof v === 'object')
    return Object.entries(v)
      .map(([k, value]) => (k === 'by' ? `by ${show(k, value)}` : show(k, value)))
      .filter(Boolean)
      .join(', ');
  return String(v);
};

/**
 * An audit entry's metadata as short lines in plain words ("Reason: spam"), so
 * what an admin recorded is readable without knowing the database. Empty
 * values are left out; long ones are cut.
 */
export function auditDetails(metadata: Record<string, unknown> | undefined): string[] {
  return Object.entries(metadata ?? {}).flatMap(([key, value]) => {
    const flag = FLAGS.get(key);
    if (flag) return value ? [flag] : [];
    const text = show(key, value);
    if (!text) return [];
    const cut = text.length > AUDIT_DETAIL_MAX ? `${text.slice(0, AUDIT_DETAIL_MAX)}…` : text;
    return [`${KEY_LABELS.get(key) ?? inWords(key)}: ${cut}`];
  });
}

import type { ClientErrorReport, OpsHealth, StorageUsage } from '../hooks/useAdminOps.js';

const DAY = 24 * 3_600_000;

/** What needs someone's attention on Ops health, in plain words. */
export function opsProblems(
  {
    health,
    storage,
    errors,
  }: { health?: OpsHealth; storage?: StorageUsage; errors?: ClientErrorReport },
  now = Date.now()
): string[] {
  const problems: string[] = [];
  if (health) {
    if (!health.mongoConnected) problems.push('The database is not connected.');
    if (!health.firebaseInitialized) problems.push('Sign-in (Firebase) is not set up.');
    const missing = Object.entries(health.emailSenders ?? {})
      .filter(([, sender]) => !sender.configured)
      .map(([name]) => name);
    if (missing.length) problems.push(`Cannot send email: ${missing.join(', ')}.`);
    if (health.senderCollisions?.length) problems.push('Two email senders share one mailbox.');
    for (const run of health.cronRuns ?? [])
      if (!run.ok) problems.push(`The scheduled job "${run.job}" failed on its last run.`);
    const failed = (health.recentEmailFailures ?? []).filter(
      (f) => now - Date.parse(f.createdAt) < DAY
    ).length;
    if (failed)
      problems.push(`${failed} email${failed === 1 ? '' : 's'} failed in the last 24 hours.`);
  }
  if (storage?.warn) problems.push('The database is over 70% full.');
  const today = new Date(now).toISOString().slice(0, 10);
  const errorsToday = errors?.daily?.find((d) => d.day === today)?.count ?? 0;
  if (errorsToday)
    problems.push(
      `${errorsToday} app error${errorsToday === 1 ? '' : 's'} on visitors' devices today.`
    );
  return problems;
}

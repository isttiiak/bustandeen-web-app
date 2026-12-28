import { recordCronRun, type CronResult } from './cron.service.js';

/** What the backup workflow in the private repo tells after each run (NL6). */
export interface BackupReport {
  ok: boolean;
  /** Size of the encrypted file. */
  bytes?: number;
  /** Documents that came back in the test restore. */
  documents?: number;
  /** Size of the backups repo with its history. */
  repoBytes?: number;
}

/** GitHub asks to keep a repository under 1 GB. */
const REPO_WARN_BYTES = 1024 ** 3;
const mb = (bytes: number) => `${(bytes / 1024 ** 2).toFixed(1)} MB`;

const describe = ({ ok, bytes, documents, repoBytes }: BackupReport): string => {
  if (!ok)
    return 'The backup did not finish. Its log is in the private backups repo, under Actions.';
  const parts = [
    documents === undefined ? 'Saved and restored as a test' : `${documents} documents restored`,
    ...(bytes === undefined ? [] : [`file ${mb(bytes)}`]),
    ...(repoBytes === undefined ? [] : [`backups repo ${mb(repoBytes)}`]),
  ];
  const full =
    repoBytes !== undefined && repoBytes > REPO_WARN_BYTES
      ? ' The repo is over 1 GB: start a new one (ops/backup/README.md).'
      : '';
  return `${parts.join(', ')}.${full}`;
};

export const recordBackup = async (report: BackupReport): Promise<CronResult> => {
  const result = { ok: report.ok, detail: describe(report) };
  await recordCronRun('database-backup', result);
  return result;
};

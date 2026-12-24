import { useState } from 'react';
import ConfirmDialog from '../ConfirmDialog.js';
import {
  useUpdateEmailCampaign,
  useRetryFailedUpdateEmail,
  useResumeUpdateEmail,
  type NotSetMode,
  type UpdateAudience,
  type UpdateEmailCampaignSummary,
} from '../../hooks/useAdminUpdateEmails.js';
import { BTN_SMALL } from './adminParts.js';
import { QueryState } from './QueryState.js';

const AUDIENCE_LABEL: Record<UpdateAudience, string> = {
  brother: 'Brothers',
  sister: 'Sisters',
  all: 'All (brothers + sisters)',
  custom: 'Custom recipients',
};

const NOT_SET_LABEL: Record<NotSetMode, string> = {
  include: 'included',
  skip: 'skipped',
  selected: 'picked by hand',
};

/** The server's own message, or the given one. */
export const errorText = (err: unknown, fallback: string): string =>
  (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? fallback;

/** One update in the history: who got it, and Resume / Retry for the rest. */
export default function UpdateEmailRow({ c }: { c: UpdateEmailCampaignSummary }) {
  const [open, setOpen] = useState(false);
  const [confirmResume, setConfirmResume] = useState(false);
  const detail = useUpdateEmailCampaign(open ? c._id : null);
  const [progress, setProgress] = useState<UpdateEmailCampaignSummary | null>(null);
  const retry = useRetryFailedUpdateEmail(setProgress);
  const resume = useResumeUpdateEmail(setProgress);
  const busy = retry.isPending || resume.isPending;
  const shown = progress ?? c;

  return (
    <div className="border-b border-brand-border/60 pb-3 last:border-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-white font-bold text-sm">{c.subject}</p>
          <p className="text-white/70 text-xs">
            {AUDIENCE_LABEL[c.audience]}
            {c.notSetMode ? `, not-set accounts ${NOT_SET_LABEL[c.notSetMode]}` : ''}
          </p>
          <p className="text-white/70 text-[10px] mt-0.5">
            {new Date(c.createdAt).toLocaleString()} by {c.createdBy}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs font-bold text-brand-emerald">
            {shown.sent}/{shown.total} sent
          </p>
          {shown.pending > 0 && (
            <p className="text-[11px] text-brand-gold">{shown.pending} not sent yet</p>
          )}
          {shown.skipped > 0 && (
            <p className="text-[11px] text-white/70">{shown.skipped} skipped</p>
          )}
          {shown.failed > 0 && <p className="text-[11px] text-red-300">{shown.failed} failed</p>}
        </div>
      </div>
      <div className="flex gap-2 mt-2">
        <button onClick={() => setOpen((v) => !v)} className={BTN_SMALL}>
          {open ? 'Hide recipients' : 'See recipients'}
        </button>
        {(resume.isPending || (shown.pending > 0 && !retry.isPending)) && (
          <button onClick={() => setConfirmResume(true)} disabled={busy} className={BTN_SMALL}>
            {resume.isPending ? 'Sending…' : `Resume (${shown.pending} left)`}
          </button>
        )}
        {shown.failed > 0 && (
          <button onClick={() => retry.mutate(c._id)} disabled={busy} className={BTN_SMALL}>
            {retry.isPending ? 'Retrying…' : 'Retry failed'}
          </button>
        )}
      </div>
      <ConfirmDialog
        open={confirmResume}
        title="Finish sending this update?"
        message={`"${c.subject}" was started on ${new Date(c.createdAt).toLocaleDateString()}. It will be emailed to the ${shown.pending} account${shown.pending === 1 ? '' : 's'} still waiting. This cannot be undone.`}
        confirmLabel="Resume sending"
        onConfirm={() => {
          setConfirmResume(false);
          resume.mutate(shown);
        }}
        onCancel={() => setConfirmResume(false)}
      />
      {retry.isError && (
        <p role="alert" className="mt-1 text-[11px] text-red-300">
          {errorText(retry.error, 'Retry did not finish. Try again in a minute.')}
        </p>
      )}
      {resume.isError && (
        <p role="alert" className="mt-1 text-[11px] text-red-300">
          {errorText(resume.error, 'Sending stopped again. Resume in a minute.')}
        </p>
      )}
      {open && (
        <div className="mt-2 rounded-control bg-shade/20 p-3 space-y-2">
          <QueryState query={detail} what="the recipients" />
          {detail.data && (
            <>
              <pre className="whitespace-pre-wrap text-white/70 text-[11px] leading-relaxed font-sans max-h-40 overflow-y-auto">
                {detail.data.body}
              </pre>
              <ul className="max-h-56 overflow-y-auto divide-y divide-white/5">
                {detail.data.recipients.map((r) => (
                  <li key={r.uid} className="flex items-center justify-between gap-2 py-1 text-xs">
                    <span className="text-white/70 truncate">
                      {r.name || '(no name)'} <span className="text-white/70">{r.email}</span>
                    </span>
                    <span
                      className={
                        r.status === 'sent'
                          ? 'text-brand-emerald'
                          : r.status === 'failed'
                            ? 'text-red-300'
                            : 'text-white/70'
                      }
                    >
                      {r.status === 'skipped' && r.error ? `skipped: ${r.error}` : r.status}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}

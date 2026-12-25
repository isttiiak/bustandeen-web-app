import { useState } from 'react';
import { BTN_SECONDARY } from '../bustanStyles.js';
import { useEmailPreview, useSendTestEmail, type EmailDraft } from '../../hooks/useEmailPreview.js';
import { actionErrorText } from '../../utils/adminErrors.js';
import AdminDialog from './AdminDialog.js';
import { BTN_SMALL } from './adminParts.js';
import { QueryState } from './QueryState.js';

function PreviewDialog({
  draft,
  onClose,
  onTested,
}: {
  draft: EmailDraft;
  onClose: () => void;
  onTested?: () => void;
}) {
  const query = useEmailPreview(draft);
  const test = useSendTestEmail();
  const shown = query.data;
  return (
    <AdminDialog title="Preview" onClose={onClose} wide>
      <QueryState query={query} what="the preview" />
      {shown && (
        <>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm text-white/80">
            <dt className="text-white/70">From</dt>
            <dd className="break-all">{shown.from ?? 'Sending is not set up on this server'}</dd>
            <dt className="text-white/70">Subject</dt>
            <dd className="break-words">{draft.subject}</dd>
          </dl>
          {/* The email's own HTML, sealed off: no scripts, no access to the panel. */}
          <iframe
            title="The email as it arrives"
            sandbox=""
            srcDoc={shown.html}
            className="w-full h-[50vh] rounded-control border border-brand-border bg-on-color"
          />
        </>
      )}
      <p role="status" className="text-sm text-white/80">
        {test.isSuccess && `Test sent to ${test.data.to}.`}
      </p>
      {test.isError && (
        <p role="alert" className="text-sm text-red-400">
          {actionErrorText(test.error) ?? 'The test was not sent.'}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => test.mutate(draft, { onSuccess: onTested })}
          disabled={!shown || test.isPending}
          className={BTN_SECONDARY}
        >
          {test.isPending ? 'Sending…' : 'Send a test to me'}
        </button>
        <button type="button" onClick={onClose} className={BTN_SECONDARY}>
          Close
        </button>
      </div>
    </AdminDialog>
  );
}

/** Shows an email as it will arrive, and can send it to the admin alone. */
export function EmailPreview({
  kind,
  subject,
  body,
  onTested,
}: EmailDraft & { /** The admin was sent this text as a test. */ onTested?: () => void }) {
  const [open, setOpen] = useState(false);
  const draft = { kind, subject: subject.trim(), body: body.trim() };
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={!draft.subject || !draft.body}
        className={BTN_SMALL}
      >
        Preview and test
      </button>
      {open && <PreviewDialog draft={draft} onClose={() => setOpen(false)} onTested={onTested} />}
    </>
  );
}

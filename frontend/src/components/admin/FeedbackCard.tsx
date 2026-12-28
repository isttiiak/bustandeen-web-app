import { useState } from 'react';
import { m as motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { BTN_PRIMARY, CARD } from '../bustanStyles.js';
import {
  useArchiveFeedback,
  useDeleteFeedback,
  useFeedbackNote,
  useMarkRepliedExternal,
  useReplyFeedback,
  type AdminFeedbackMessage,
} from '../../hooks/useAdminFeedback.js';
import { askAdmin } from '../../store/useAdminConfirmStore.js';
import { useAdminDraft } from '../../store/useAdminDraftStore.js';
import { useAdminStore } from '../../store/useAdminStore.js';
import { waitingTime } from '../../utils/adminWaiting.js';
import { addToDraft } from '../../utils/replyTemplate.js';
import {
  ADMIN_INPUT_SM,
  BTN_DANGER,
  BTN_SMALL,
  PILL_EMERALD,
  PILL_GOLD,
  PILL_MUTED,
} from './adminParts.js';
import { ReplyTemplates } from './ReplyTemplates.js';
import { Copyable } from './CopyButton.js';

/** The team's own note on a message. */
function TeamNote({ message }: { message: AdminFeedbackMessage }) {
  const save = useFeedbackNote();
  const saved = message.adminNote ?? '';
  const [draft, setDraft] = useAdminDraft<string | null>(`feedback-note:${message._id}`, null);
  const id = `note-${message._id}`;

  if (draft === null)
    return (
      <div className="flex items-start justify-between gap-3 text-sm">
        {saved && (
          <p className="min-w-0 text-white/80 whitespace-pre-wrap break-words">
            <span className="font-bold">Team note:</span> {saved}
          </p>
        )}
        <button type="button" onClick={() => setDraft(saved)} className={`${BTN_SMALL} shrink-0`}>
          {saved ? 'Edit note' : 'Add a team note'}
        </button>
      </div>
    );
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-xs text-white/70">
        Team note (never sent)
      </label>
      <textarea
        id={id}
        value={draft}
        maxLength={2000}
        rows={2}
        onChange={(e) => setDraft(e.target.value)}
        className={`${ADMIN_INPUT_SM} w-full`}
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() =>
            save.mutate(
              { id: message._id, note: draft.trim() },
              { onSuccess: () => setDraft(null) }
            )
          }
          disabled={save.isPending}
          className={BTN_SMALL}
        >
          {save.isPending ? '…' : 'Save note'}
        </button>
        <button type="button" onClick={() => setDraft(null)} className={BTN_SMALL}>
          Cancel
        </button>
      </div>
    </div>
  );
}

/** What was already answered. Older answers are only in the mailbox. */
function Answers({ message }: { message: AdminFeedbackMessage }) {
  const replies = message.replies ?? [];
  if (!message.repliedBy && replies.length === 0) return null;
  return (
    <div className="space-y-2 border-l-2 border-brand-emerald/40 pl-3">
      {replies.map((r) => (
        <div key={r.sentAt}>
          <p className="text-xs text-white/70">
            Answered by {r.sentBy}, {new Date(r.sentAt).toLocaleString()}
          </p>
          <p className="text-sm text-white/90 whitespace-pre-wrap break-words">{r.body}</p>
        </div>
      ))}
      {replies.length === 0 && (
        <p className="text-xs text-white/70">
          Replied by {message.repliedBy}
          {message.repliedAt && `, ${new Date(message.repliedAt).toLocaleString()}`}. The text is in
          the mailbox, not here.
        </p>
      )}
    </div>
  );
}

/** Write, look at it once more, send. */
function ReplyForm({ message, onClose }: { message: AdminFeedbackMessage; onClose: () => void }) {
  const { t } = useTranslation();
  const reply = useReplyFeedback();
  const [body, setBody] = useAdminDraft(`feedback:${message._id}`, '');
  const [reviewing, setReviewing] = useState(false);

  const send = () =>
    reply.mutate(
      { id: message._id, body: body.trim() },
      {
        onSuccess: () => {
          setBody('');
          onClose();
        },
      }
    );

  if (reviewing)
    return (
      <div className="space-y-3 pt-3 border-t border-brand-border">
        <p className="text-brand-gold text-xs font-bold">
          Read it once more. An email cannot be taken back.
        </p>
        <p className="text-sm text-white/80 break-words">
          To {message.name} &lt;{message.email}&gt;
        </p>
        <p className="text-sm text-white whitespace-pre-wrap break-words">{body.trim()}</p>
        <div className="flex gap-2">
          <button onClick={send} disabled={reply.isPending} className={BTN_PRIMARY}>
            {reply.isPending ? '…' : t('adminFeedback.send', 'Send reply')}
          </button>
          <button
            onClick={() => setReviewing(false)}
            disabled={reply.isPending}
            className={BTN_SMALL}
          >
            Back to editing
          </button>
        </div>
      </div>
    );
  return (
    <div className="space-y-2 pt-3 border-t border-brand-border">
      <ReplyTemplates
        name={message.name}
        onInsert={(text) => setBody((b) => addToDraft(b, text))}
      />
      <textarea
        className={`${ADMIN_INPUT_SM} w-full`}
        rows={6}
        maxLength={4000}
        placeholder={t('adminFeedback.replyPlaceholder', 'Your reply…')}
        aria-label={t('adminFeedback.replyPlaceholder', 'Your reply…')}
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />
      <div className="flex gap-2">
        <button onClick={() => setReviewing(true)} disabled={!body.trim()} className={BTN_PRIMARY}>
          Review reply
        </button>
        <button onClick={onClose} className={BTN_SMALL}>
          {t('adminZikr.cancel', 'Cancel')}
        </button>
      </div>
    </div>
  );
}

/** What the subject of every email about a message ends with (feedbackRef on the
 *  server). It still finds the mail in Zoho when the name is gone. */
const emailRef = (id: string) => id.slice(-6).toUpperCase();

/** One message of the feedback queue. */
export function FeedbackCard({ message }: { message: AdminFeedbackMessage }) {
  const { t } = useTranslation();
  const isServant = useAdminStore((s) => s.role) === 'servant';
  const markRepliedExternal = useMarkRepliedExternal();
  const archive = useArchiveFeedback();
  const del = useDeleteFeedback();
  const [draft] = useAdminDraft(`feedback:${message._id}`, '');
  const [replying, setReplying] = useState(draft !== '');
  const wait = waitingTime(message.createdAt);
  const isOpen = message.status === 'open';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`${CARD} p-4 space-y-3`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-white font-bold text-sm break-words">
            {message.name}
            {message.email && (
              <span className="text-white/70 font-normal">
                {' · '}
                <Copyable text={message.email} what="email address" />
              </span>
            )}
          </p>
          <p className="text-white/70 text-xs mt-0.5">
            {message.kind === 'contact' ? 'Contact' : 'Feedback'}
            {message.category.length > 0 && `: ${message.category.join(', ')}`}
          </p>
          <p className="text-white/70 text-xs mt-0.5">
            In the email subject:{' '}
            <Copyable text={emailRef(message._id)} what="number">
              #{emailRef(message._id)}
            </Copyable>
          </p>
        </div>
        <span
          className={`shrink-0 uppercase tracking-wide ${
            isOpen ? PILL_GOLD : message.status === 'replied' ? PILL_EMERALD : PILL_MUTED
          }`}
        >
          {message.status}
        </span>
      </div>

      <p className="text-white/90 text-sm leading-relaxed whitespace-pre-wrap break-words">
        {message.message}
      </p>
      <p className="text-white/70 text-xs">
        {new Date(message.createdAt).toLocaleString()}
        {isOpen && (
          <span className={wait.level === 'late' ? 'text-red-400' : ''}>, waiting {wait.text}</span>
        )}
      </p>

      <Answers message={message} />
      <TeamNote message={message} />

      {replying ? (
        <ReplyForm message={message} onClose={() => setReplying(false)} />
      ) : (
        <div className="flex flex-wrap gap-2 pt-1">
          {message.status !== 'archived' && message.email && (
            <button onClick={() => setReplying(true)} className={BTN_PRIMARY}>
              {t('adminFeedback.reply', 'Reply')}
            </button>
          )}
          {isOpen && message.email && (
            <button
              onClick={async () => {
                const yes = await askAdmin({
                  title: 'Mark as replied?',
                  message:
                    'Only if you already answered them yourself, for example from the Zoho mail app. This does not send anything.',
                  confirmLabel: 'Mark replied',
                });
                if (yes) markRepliedExternal.mutate(message._id);
              }}
              className={BTN_SMALL}
              title={t(
                'adminFeedback.markRepliedTitle',
                'Use this if you already replied outside the admin panel'
              )}
            >
              {t('adminFeedback.markReplied', 'Mark replied (sent via Zoho)')}
            </button>
          )}
          {message.status !== 'archived' && (
            <button onClick={() => archive.mutate(message._id)} className={BTN_SMALL}>
              {t('adminFeedback.archive', 'Archive')}
            </button>
          )}
          {isServant && (
            <button
              onClick={async () => {
                const yes = await askAdmin({
                  title: 'Delete this message?',
                  message: `The message from ${message.name} is deleted for good. This cannot be undone.`,
                  confirmLabel: 'Delete',
                  danger: true,
                });
                if (yes) del.mutate(message._id);
              }}
              className={BTN_DANGER}
            >
              {t('adminFeedback.delete', 'Delete')}
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
}

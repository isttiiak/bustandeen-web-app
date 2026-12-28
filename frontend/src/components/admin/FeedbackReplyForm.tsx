import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useReplyFeedback,
  useSameSender,
  type AdminFeedbackMessage,
} from '../../hooks/useAdminFeedback.js';
import { useAdminDraft } from '../../store/useAdminDraftStore.js';
import {
  changeReplyLang,
  hasOwnWords,
  insertIntoReply,
  startReply,
  type ReplyLang,
} from '../../utils/replyTemplate.js';
import { BTN_PRIMARY, OPTION_OFF, OPTION_ON } from '../bustanStyles.js';
import { ADMIN_INPUT_SM, BTN_SMALL, OPTION_CHIP } from './adminParts.js';
import { QueryState } from './QueryState.js';
import { ReplyTemplates } from './ReplyTemplates.js';

const NONE: string[] = [];
const REPLY_LANGS = [
  ['en', 'English'],
  ['bn', 'Bangla'],
] as const;

/** Which other open messages of the same person this reply answers too. None is
 *  ticked at first: one forgotten here stays open and is seen again. */
function AlsoAnswers({
  others,
  chosen,
  onChange,
}: {
  others: AdminFeedbackMessage[];
  chosen: string[];
  onChange: (ids: string[]) => void;
}) {
  const all = chosen.length === others.length;
  return (
    <fieldset className="rounded-control border border-brand-border p-3 space-y-1">
      <legend className="px-1 text-sm font-bold text-white">
        {others.length === 1
          ? '1 more open message from this person'
          : `${others.length} more open messages from this person`}
      </legend>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-white/70">
          Tick what this reply answers too. The rest stay open for their own reply.
        </p>
        {others.length > 1 && (
          <button
            type="button"
            onClick={() => onChange(all ? [] : others.map((m) => m._id))}
            className={BTN_SMALL}
          >
            {all ? 'Untick all' : 'Tick all'}
          </button>
        )}
      </div>
      <ul className="max-h-72 overflow-y-auto divide-y divide-brand-border/60">
        {others.map((m) => (
          <li key={m._id}>
            <label className="flex items-start gap-3 py-2.5 cursor-pointer">
              <input
                type="checkbox"
                className="w-5 h-5 mt-0.5 shrink-0 accent-brand-emerald"
                checked={chosen.includes(m._id)}
                onChange={(e) =>
                  onChange(
                    e.target.checked ? [...chosen, m._id] : chosen.filter((id) => id !== m._id)
                  )
                }
              />
              <span className="min-w-0">
                <span className="block text-sm text-white/90 break-words line-clamp-3">
                  {m.message}
                </span>
                <span className="block text-xs text-white/70">
                  {[...m.category, new Date(m.createdAt).toLocaleDateString()].join(', ')}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

/** Write, look at it once more, send. */
export function FeedbackReplyForm({
  message,
  onClose,
}: {
  message: AdminFeedbackMessage;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const reply = useReplyFeedback();
  const { name } = message;
  const sameSender = useSameSender(message._id);
  const others = sameSender.data ?? [];
  const [lang, setLang] = useAdminDraft<ReplyLang>(
    `feedback-lang:${message._id}`,
    message.lang ?? 'en'
  );
  // null: not touched yet, so the ready-made start and end stand there.
  const [draft, setDraft] = useAdminDraft<string | null>(`feedback:${message._id}`, null);
  const [ticked, setTicked] = useAdminDraft(`feedback-also:${message._id}`, NONE);
  const [reviewing, setReviewing] = useState(false);
  const body = draft ?? startReply(lang, name).text;
  // One that was answered meanwhile is no longer in the list.
  const chosen = others.filter((m) => ticked.includes(m._id));
  const final = body.trim().replace(/\n{3,}/g, '\n\n');

  // "Reply" was just pressed: the cursor waits between the start and the end.
  const box = useRef<HTMLTextAreaElement>(null);
  const cursor = useRef(draft === null ? startReply(lang, name).cursor : null);
  useEffect(() => {
    if (cursor.current === null) return;
    box.current?.focus();
    box.current?.setSelectionRange(cursor.current, cursor.current);
    cursor.current = null;
  }, []);

  const send = () =>
    reply.mutate(
      { id: message._id, body: final, also: chosen.map((m) => m._id) },
      {
        onSuccess: () => {
          setDraft(null);
          setTicked(NONE);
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
          To {name} &lt;{message.email}&gt;
        </p>
        <p className="text-sm text-white whitespace-pre-wrap break-words">{final}</p>
        {chosen.length > 0 && (
          <div className="border-l-2 border-brand-border pl-3 space-y-1">
            <p className="text-xs font-bold text-white/80">
              One email answers these {chosen.length + 1} messages. They are listed below your text,
              and all become replied:
            </p>
            <ul className="list-disc pl-4 text-xs text-white/70 space-y-1">
              {[message, ...chosen].map((m) => (
                <li key={m._id} className="break-words">
                  <span className="line-clamp-2">{m.message}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {others.length > chosen.length && (
          <p className="text-xs text-white/70">
            {others.length - chosen.length === 1
              ? '1 other message from this person stays open.'
              : `${others.length - chosen.length} other messages from this person stay open.`}
          </p>
        )}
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
    <div className="space-y-3 pt-3 border-t border-brand-border">
      <QueryState query={sameSender} what="their other messages" />
      {others.length > 0 && (
        <AlsoAnswers others={others} chosen={chosen.map((m) => m._id)} onChange={setTicked} />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Language of the start and the end" className="flex gap-2">
          {REPLY_LANGS.map(([code, label]) => (
            <button
              key={code}
              type="button"
              aria-pressed={lang === code}
              onClick={() => {
                setLang(code);
                if (draft !== null) setDraft(changeReplyLang(draft, name, code));
              }}
              className={`${OPTION_CHIP} ${lang === code ? OPTION_ON : OPTION_OFF}`}
            >
              {label}
            </button>
          ))}
        </div>
        <ReplyTemplates
          name={name}
          onInsert={(text, of) => {
            if (!hasOwnWords(body, name)) setLang(of);
            setDraft(insertIntoReply(body, text, name, of));
          }}
        />
      </div>
      <textarea
        ref={box}
        className={`${ADMIN_INPUT_SM} w-full`}
        rows={11}
        maxLength={4000}
        placeholder={t('adminFeedback.replyPlaceholder', 'Your reply…')}
        aria-label={t('adminFeedback.replyPlaceholder', 'Your reply…')}
        value={body}
        onChange={(e) => setDraft(e.target.value)}
      />
      <div className="flex gap-2">
        <button
          onClick={() => setReviewing(true)}
          disabled={!hasOwnWords(body, name)}
          className={BTN_PRIMARY}
        >
          Review reply
        </button>
        <button onClick={onClose} className={BTN_SMALL}>
          {t('adminZikr.cancel', 'Cancel')}
        </button>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { HandRaisedIcon } from '@heroicons/react/24/outline';
import { BTN_PRIMARY, BTN_SECONDARY } from '../bustanStyles.js';
import {
  NUDGE_MAX_PER_FRIEND,
  NUDGE_MESSAGE_MAX,
  nudgeFailure,
  useSendNudge,
  type NudgeStatus,
} from '../../hooks/useNudges.js';
import { useSecondsUntil } from '../../hooks/useSecondsUntil.js';
import { formatLocaleNumber } from '../../utils/localeDate.js';
import { Sheet, SheetHeader } from './friendsParts.js';

/** Seconds as m:ss, in the reader's digits. */
function clock(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${formatLocaleNumber(m)}:${formatLocaleNumber(s).padStart(2, formatLocaleNumber(0))}`;
}

/**
 * Compose a nudge to a friend: an optional short message, then send. A friend
 * can be nudged up to seven times a day, a few minutes apart: the sheet stays
 * open after a send, and says when the next one can go and how many are left.
 */
export function NudgeSheet({
  friend,
  onClose,
}: {
  friend: { uid: string; displayName: string; nudgeLeft?: number; nudgeNextAt?: string };
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const send = useSendNudge();
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<NudgeStatus>({
    left: friend.nudgeLeft ?? NUDGE_MAX_PER_FRIEND,
    nextAt: friend.nudgeNextAt ?? null,
  });
  const waiting = useSecondsUntil(status.nextAt);
  const name = friend.displayName;
  const usedUp = status.left <= 0;

  const submit = () => {
    send.mutate(
      { friendUid: friend.uid, message },
      {
        onSuccess: (next) => {
          setStatus(next);
          setMessage('');
          toast.success(t('friends.nudge.toastSent', 'Nudge sent to {{name}}', { name }), {
            id: 'friend-nudge',
          });
        },
        onError: (err) => {
          const { failure, status: next } = nudgeFailure(err);
          if (next) setStatus(next);
          toast.error(
            failure === 'wait'
              ? t(
                  'friends.nudge.errCooldown',
                  'Please wait a few minutes before the next nudge to {{name}}.',
                  { name }
                )
              : failure === 'limit'
                ? t('friends.nudge.errLimit', 'You have used all your nudges for {{name}} today.', {
                    name,
                  })
                : failure === 'unavailable'
                  ? t('friends.nudge.errUnavailable', "You can't nudge this friend right now.")
                  : t('friends.nudge.errGeneric', 'Could not send the nudge. Please try again.'),
            { id: 'friend-nudge' }
          );
          if (failure === 'unavailable') onClose();
        },
      }
    );
  };

  return (
    <Sheet onClose={onClose} labelledBy="friends-nudge-title">
      <SheetHeader
        id="friends-nudge-title"
        Icon={HandRaisedIcon}
        title={t('friends.nudge.title', 'Nudge {{name}}', { name })}
        subtitle={t(
          'friends.nudge.body',
          'A gentle reminder that you are thinking of them. They will see it the next time they open the app.'
        )}
        onClose={onClose}
      />
      <div>
        <label htmlFor="friends-nudge-message" className="block text-white/85 text-xs font-bold">
          {t('friends.nudge.messageLabel', 'Add a short message (optional)')}
        </label>
        <textarea
          id="friends-nudge-message"
          value={message}
          maxLength={NUDGE_MESSAGE_MAX}
          rows={3}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t('friends.nudge.messagePlaceholder', 'Thinking of you. Come back soon!')}
          className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface/60 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-brand-emerald/60 resize-none"
        />
        <p className="mt-1 text-right text-[11px] text-white/70 tabular-nums">
          {t('friends.nudge.counter', '{{n}} / {{max}}', {
            n: formatLocaleNumber(message.length),
            max: formatLocaleNumber(NUDGE_MESSAGE_MAX),
          })}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onClose} className={BTN_SECONDARY}>
          {t('common.cancel')}
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={send.isPending || usedUp || waiting > 0}
          className={BTN_PRIMARY}
        >
          {t('friends.nudge.send', 'Send nudge')}
        </button>
      </div>
      {/* Dim, polite text: why the button waits, and what is left */}
      <div aria-live="polite" className="text-center text-[11px] text-white/60 space-y-0.5">
        {usedUp ? (
          <p>
            {t(
              'friends.nudge.allUsed',
              'You have used all your nudges for {{name}} today. You can nudge again tomorrow.',
              { name }
            )}
          </p>
        ) : (
          <>
            {waiting > 0 && (
              <p className="tabular-nums">
                {t('friends.nudge.waitIn', 'You can send the next nudge in {{time}}', {
                  time: clock(waiting),
                })}
              </p>
            )}
            <p>
              {t('friends.nudge.leftToday', '{{n}} of {{max}} nudges left today', {
                n: formatLocaleNumber(status.left),
                max: formatLocaleNumber(NUDGE_MAX_PER_FRIEND),
              })}
            </p>
          </>
        )}
      </div>
    </Sheet>
  );
}

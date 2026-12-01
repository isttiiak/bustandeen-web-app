import { useTranslation } from 'react-i18next';
import { HandRaisedIcon } from '@heroicons/react/24/outline';
import { BTN_PRIMARY, BTN_SECONDARY } from '../bustanStyles.js';
import { useDismissNudges, type IncomingNudge } from '../../hooks/useNudges.js';
import { formatCountdown, useSecondsUntil } from '../../hooks/useSecondsUntil.js';
import type { FriendStats } from '../../hooks/useSocial.js';
import { formatLocaleDate, formatLocaleNumber, formatLocaleTime } from '../../utils/localeDate.js';
import { Avatar, ROW, Sheet, SheetHeader } from './friendsParts.js';

/**
 * A friend remembered me: who, how many times, when, and their note, with Done
 * and Nudge back. Opening this is what clears the "remembered you" mark, so a
 * closed pop-up or a missed toast never loses a nudge.
 */
export function NudgeReceivedSheet({
  nudge,
  friend,
  onClose,
  onNudgeBack,
}: {
  nudge: IncomingNudge;
  friend: FriendStats;
  onClose: () => void;
  /** Opens the compose sheet for this friend (the nudge counts as seen) */
  onNudgeBack: (f: FriendStats) => void;
}) {
  const { t } = useTranslation();
  const dismiss = useDismissNudges();
  const waiting = useSecondsUntil(friend.nudgeNextAt);
  const usedUp = friend.nudgeLeft === 0;
  const canBack = !usedUp && waiting === 0;
  const at = new Date(nudge.nudgedAt);
  const name = nudge.displayName;

  const done = () => dismiss.mutate([nudge.fromUid], { onSuccess: onClose });
  const back = () =>
    dismiss.mutate([nudge.fromUid], {
      onSuccess: () => {
        onClose();
        onNudgeBack(friend);
      },
    });

  return (
    <Sheet onClose={onClose} labelledBy="friends-nudge-received-title">
      <SheetHeader
        id="friends-nudge-received-title"
        Icon={HandRaisedIcon}
        title={
          nudge.count > 1
            ? t('friends.nudge.times', '{{name}} has nudged you {{n}} times', {
                name,
                n: formatLocaleNumber(nudge.count),
              })
            : t('friends.nudge.once', '{{name}} nudged you', { name })
        }
        subtitle={t(
          'friends.nudge.receivedBody',
          'Your friend is thinking of you. Even one small act today counts.'
        )}
        onClose={onClose}
      />
      <div className={ROW}>
        <div className="flex items-center gap-3">
          <Avatar name={name} photoUrl={nudge.photoUrl} avatarId={nudge.avatarId} />
          <div className="flex-1 min-w-0">
            <p className="text-white font-bold text-sm truncate">{name}</p>
            <p className="text-white/70 text-[11px]">
              {formatLocaleDate(at, { day: 'numeric', month: 'short', year: 'numeric' })}
              {' · '}
              {formatLocaleTime(at, { hour: 'numeric', minute: '2-digit' })}
            </p>
          </div>
        </div>
        {nudge.message && (
          <p className="mt-2 text-white/85 text-sm italic border-l-2 border-brand-emerald/50 pl-3 break-words">
            {nudge.message}
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={done} disabled={dismiss.isPending} className={BTN_SECONDARY}>
          {t('friends.nudge.done', 'Done')}
        </button>
        <button
          type="button"
          onClick={back}
          disabled={dismiss.isPending || !canBack}
          className={BTN_PRIMARY}
        >
          {t('friends.nudge.back', 'Nudge back')}
        </button>
      </div>
      {!canBack && (
        <p aria-live="polite" className="text-center text-[11px] text-white/60 tabular-nums">
          {usedUp
            ? t(
                'friends.nudge.allUsed',
                'You have used all your nudges for {{name}} today. You can nudge again tomorrow.',
                { name }
              )
            : t('friends.nudge.waitIn', 'You can send the next nudge in {{time}}', {
                time: formatCountdown(waiting),
              })}
        </p>
      )}
    </Sheet>
  );
}
